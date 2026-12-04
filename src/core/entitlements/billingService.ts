import { Capacitor } from '@capacitor/core';
import {
  NativePurchases,
  PURCHASE_TYPE,
  type Product,
  type Transaction,
} from '@capgo/native-purchases';
import { useEntitlementsStore, type StoreProductOffer } from './entitlementsStore';
import { PLAY_ANNUAL_BASE_PLAN_ID, PRO_PRODUCT_IDS, type ProPlanType } from './products';

function isTransactionActive(tx: Transaction): boolean {
  if (tx.verificationError) return false;
  if (tx.revocationDate) return false;
  // Android: purchaseState === "1" significa PURCHASED (0 = PENDING)
  if (typeof tx.purchaseState === 'string' && tx.purchaseState !== '1') {
    return false;
  }
  // iOS: isActive === false indica suscripción caducada o reembolsada
  if (tx.isActive === false) return false;
  if (tx.expirationDate) {
    const expMs = Date.parse(tx.expirationDate);
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return false;
    }
  }
  return true;
}

function resolvePlanFromTransactions(transactions: readonly Transaction[]): ProPlanType {
  let hasAnnual = false;
  for (const tx of transactions) {
    if (!isTransactionActive(tx)) continue;
    if (tx.productIdentifier === PRO_PRODUCT_IDS.LIFETIME) {
      return 'lifetime';
    }
    if (tx.productIdentifier === PRO_PRODUCT_IDS.ANNUAL) {
      hasAnnual = true;
    }
  }
  return hasAnnual ? 'annual' : 'free';
}

function mapProductToOffer(product: Product, fallbackId: string): StoreProductOffer {
  // En suscripciones Android, `product.identifier` es el basePlanId y `product.planIdentifier` el productId.
  const isAndroidSub = Boolean(product.planIdentifier);
  return {
    productIdentifier: isAndroidSub ? product.planIdentifier! : product.identifier || fallbackId,
    priceString: product.priceString,
    basePlanId: isAndroidSub ? product.identifier : PLAY_ANNUAL_BASE_PLAN_ID,
    offerToken: product.offerToken,
  };
}

/**
 * Inicializa Google Play Billing (Android) o StoreKit 2 (iOS), carga precios localizados reales
 * y sincroniza silenciosamente las compras activas del usuario.
 */
export async function initializeBilling(): Promise<void> {
  const store = useEntitlementsStore.getState();

  if (!Capacitor.isNativePlatform()) {
    store.setBillingMetadata({
      storeBillingAvailable: false,
      catalogLoaded: true,
    });
    return;
  }

  try {
    const { isBillingSupported } = await NativePurchases.isBillingSupported();
    if (!isBillingSupported) {
      store.setBillingMetadata({
        storeBillingAvailable: false,
        catalogLoaded: true,
      });
      return;
    }

    store.setBillingMetadata({ storeBillingAvailable: true });

    // Consultas secuenciales (nunca Promise.all sobre BillingClient para evitar race conditions)
    try {
      const subsRes = await NativePurchases.getProducts({
        productIdentifiers: [PRO_PRODUCT_IDS.ANNUAL],
        productType: PURCHASE_TYPE.SUBS,
      });
      const annualProd = subsRes.products?.[0];
      if (annualProd) {
        useEntitlementsStore.getState().setBillingMetadata({
          annualOffer: mapProductToOffer(annualProd, PRO_PRODUCT_IDS.ANNUAL),
        });
      }
    } catch {
      // Producto aún no publicado en tienda: mantener precio de referencia
    }

    try {
      const inappRes = await NativePurchases.getProducts({
        productIdentifiers: [PRO_PRODUCT_IDS.LIFETIME],
        productType: PURCHASE_TYPE.INAPP,
      });
      const lifetimeProd = inappRes.products?.[0];
      if (lifetimeProd) {
        useEntitlementsStore.getState().setBillingMetadata({
          lifetimeOffer: mapProductToOffer(lifetimeProd, PRO_PRODUCT_IDS.LIFETIME),
        });
      }
    } catch {
      // Producto aún no publicado en tienda: mantener precio de referencia
    }

    useEntitlementsStore.getState().setBillingMetadata({ catalogLoaded: true });
    await syncExistingPurchases();
  } catch {
    useEntitlementsStore.getState().setBillingMetadata({
      storeBillingAvailable: false,
      catalogLoaded: true,
    });
  }
}

let inFlightSync: Promise<ProPlanType> | null = null;

function isOurProProduct(productIdentifier: string | undefined): boolean {
  return (
    productIdentifier === PRO_PRODUCT_IDS.LIFETIME ||
    productIdentifier === PRO_PRODUCT_IDS.ANNUAL
  );
}

/**
 * Confirma (acknowledge) ante Google Play cualquier compra o código promocional activo
 * que haya sido canjeado fuera de la app (p. ej. enlace `play.google.com/redeem?code=...`),
 * evitando la revocación automática de Google Play a las 72 horas.
 */
async function acknowledgeUnacknowledgedPurchases(
  transactions: readonly Transaction[],
): Promise<void> {
  for (const tx of transactions) {
    if (!isTransactionActive(tx)) continue;
    if (!isOurProProduct(tx.productIdentifier)) continue;
    if (tx.isAcknowledged !== false) continue;

    const token = tx.purchaseToken || tx.transactionId;
    if (!token) continue;

    try {
      await NativePurchases.acknowledgePurchase({ purchaseToken: token });
    } catch {
      // Se reintentará automáticamente en el siguiente arranque o regreso a primer plano
    }
  }
}

/**
 * Consulta las compras activas del usuario en Google Play / App Store, confirma códigos
 * promocionales canjeados externamente y actualiza el estado Pro sin degradar ante fallos offline.
 */
export async function syncExistingPurchases(): Promise<ProPlanType> {
  if (!Capacitor.isNativePlatform()) {
    return useEntitlementsStore.getState().planType;
  }

  if (inFlightSync) {
    return inFlightSync;
  }

  inFlightSync = (async () => {
    try {
      const allTx: Transaction[] = [];
      let inappSucceeded = false;
      let subsSucceeded = false;

      // Consultas secuenciales sobre BillingClient para evitar race conditions
      try {
        const inapp = await NativePurchases.getPurchases({
          productType: PURCHASE_TYPE.INAPP,
          onlyCurrentEntitlements: true,
        });
        allTx.push(...(inapp.purchases ?? []));
        inappSucceeded = true;
      } catch {
        // Error transitorio o sin conexión: no asumir "sin compras"
      }

      try {
        const subs = await NativePurchases.getPurchases({
          productType: PURCHASE_TYPE.SUBS,
          onlyCurrentEntitlements: true,
        });
        allTx.push(...(subs.purchases ?? []));
        subsSucceeded = true;
      } catch {
        // Error transitorio o sin conexión: no asumir "sin compras"
      }

      await acknowledgeUnacknowledgedPurchases(allTx);

      const resolved = resolvePlanFromTransactions(allTx);
      const currentPlan = useEntitlementsStore.getState().planType;

      if (resolved !== 'free') {
        useEntitlementsStore.getState().setPlanType(resolved);
        return resolved;
      }

      // Solo revocar a 'free' si AMBAS consultas a la tienda tuvieron éxito
      if (inappSucceeded && subsSucceeded) {
        useEntitlementsStore.getState().setPlanType('free');
        return 'free';
      }

      return currentPlan;
    } catch {
      return useEntitlementsStore.getState().planType;
    } finally {
      inFlightSync = null;
    }
  })();

  return inFlightSync;
}

/**
 * Lanza la hoja nativa de pago de Google Play Billing o App Store para Anual o Vitalicio.
 */
export async function purchaseProPlan(plan: 'annual' | 'lifetime'): Promise<boolean> {
  const store = useEntitlementsStore.getState();

  if (!Capacitor.isNativePlatform()) {
    store.setBillingMetadata({ billingFeedbackKey: 'webOnlyNotice' });
    return false;
  }

  if (!store.storeBillingAvailable) {
    store.setBillingMetadata({ billingFeedbackKey: 'storeNotReady' });
    return false;
  }

  store.setBillingMetadata({ isBusy: true, billingFeedbackKey: null });

  try {
    const isAnnual = plan === 'annual';
    const offer = isAnnual ? store.annualOffer : store.lifetimeOffer;

    const tx = await NativePurchases.purchaseProduct({
      productIdentifier: isAnnual ? PRO_PRODUCT_IDS.ANNUAL : PRO_PRODUCT_IDS.LIFETIME,
      productType: isAnnual ? PURCHASE_TYPE.SUBS : PURCHASE_TYPE.INAPP,
      planIdentifier: isAnnual ? offer.basePlanId ?? PLAY_ANNUAL_BASE_PLAN_ID : undefined,
      offerToken: offer.offerToken,
      autoAcknowledgePurchases: true,
    });

    if (isTransactionActive(tx)) {
      await acknowledgeUnacknowledgedPurchases([tx]);
      useEntitlementsStore.getState().setPlanType(plan);
      useEntitlementsStore.getState().setBillingMetadata({
        isBusy: false,
        billingFeedbackKey: 'purchaseSuccess',
      });
      return true;
    }

    useEntitlementsStore.getState().setBillingMetadata({
      isBusy: false,
      billingFeedbackKey: 'purchaseError',
    });
    return false;
  } catch (err: unknown) {
    const errObj = err as { code?: string; message?: string } | null;
    const code = errObj?.code ?? '';

    if (code === 'USER_CANCELED') {
      useEntitlementsStore.getState().setBillingMetadata({
        isBusy: false,
        billingFeedbackKey: null,
      });
      return false;
    }

    if (code === 'ITEM_ALREADY_OWNED') {
      const restored = await syncExistingPurchases();
      useEntitlementsStore.getState().setBillingMetadata({
        isBusy: false,
        billingFeedbackKey: restored !== 'free' ? 'restoredSuccess' : 'purchaseError',
      });
      return restored !== 'free';
    }

    if (code === 'PRODUCT_NOT_FOUND' || code === 'ITEM_UNAVAILABLE' || code === 'BILLING_UNAVAILABLE') {
      useEntitlementsStore.getState().setBillingMetadata({
        isBusy: false,
        billingFeedbackKey: 'storeNotReady',
      });
      return false;
    }

    useEntitlementsStore.getState().setBillingMetadata({
      isBusy: false,
      billingFeedbackKey: 'purchaseError',
    });
    return false;
  }
}

/**
 * Restaura compras previas vinculadas a la cuenta de Google Play o Apple ID del usuario.
 */
export async function restoreProPurchases(): Promise<boolean> {
  const store = useEntitlementsStore.getState();

  if (!Capacitor.isNativePlatform()) {
    store.setBillingMetadata({ billingFeedbackKey: 'webOnlyNotice' });
    return false;
  }

  store.setBillingMetadata({ isBusy: true, billingFeedbackKey: null });
  try {
    await NativePurchases.restorePurchases();
    const plan = await syncExistingPurchases();
    useEntitlementsStore.getState().setBillingMetadata({
      isBusy: false,
      billingFeedbackKey: plan !== 'free' ? 'restoredSuccess' : 'nothingToRestore',
    });
    return plan !== 'free';
  } catch {
    useEntitlementsStore.getState().setBillingMetadata({
      isBusy: false,
      billingFeedbackKey: 'purchaseError',
    });
    return false;
  }
}

/**
 * Abre la pantalla nativa de gestión de suscripciones de Google Play / App Store.
 */
export async function openManageSubscriptions(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await NativePurchases.manageSubscriptions();
  } catch {
    // Silencioso si el dispositivo no soporta gestión directa
  }
}
