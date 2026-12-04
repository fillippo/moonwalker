import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Transaction } from '@capgo/native-purchases';

const mocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => true),
  getPurchases: vi.fn(),
  acknowledgePurchase: vi.fn(),
  isBillingSupported: vi.fn(),
  getProducts: vi.fn(),
  purchaseProduct: vi.fn(),
  restorePurchases: vi.fn(),
  manageSubscriptions: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: mocks.isNativePlatform,
  },
}));

vi.mock('@capgo/native-purchases', () => ({
  PURCHASE_TYPE: {
    INAPP: 'inapp',
    SUBS: 'subs',
  },
  NativePurchases: {
    getPurchases: mocks.getPurchases,
    acknowledgePurchase: mocks.acknowledgePurchase,
    isBillingSupported: mocks.isBillingSupported,
    getProducts: mocks.getProducts,
    purchaseProduct: mocks.purchaseProduct,
    restorePurchases: mocks.restorePurchases,
    manageSubscriptions: mocks.manageSubscriptions,
  },
}));

import { syncExistingPurchases } from '../billingService';
import { useEntitlementsStore } from '../entitlementsStore';
import { PRO_PRODUCT_IDS } from '../products';

function makeTx(overrides: Partial<Transaction> = {}): Transaction {
  return {
    transactionId: 'tok_promo_123',
    purchaseToken: 'tok_promo_123',
    productIdentifier: PRO_PRODUCT_IDS.LIFETIME,
    purchaseDate: '2026-12-04T12:00:00Z',
    willCancel: null,
    purchaseState: '1',
    isAcknowledged: false,
    productType: 'inapp',
    ...overrides,
  };
}

describe('billingService.syncExistingPurchases', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isNativePlatform.mockReturnValue(true);
    mocks.acknowledgePurchase.mockResolvedValue(undefined);
    useEntitlementsStore.getState().resetDailyUsageForTests();
  });

  it('auto-acknowledges an externally redeemed promo code (unacknowledged lifetime) and activates Pro', async () => {
    mocks.getPurchases
      .mockResolvedValueOnce({ purchases: [makeTx({ isAcknowledged: false })] })
      .mockResolvedValueOnce({ purchases: [] });

    const plan = await syncExistingPurchases();

    expect(plan).toBe('lifetime');
    expect(useEntitlementsStore.getState().isPro).toBe(true);
    expect(useEntitlementsStore.getState().planType).toBe('lifetime');
    expect(mocks.acknowledgePurchase).toHaveBeenCalledTimes(1);
    expect(mocks.acknowledgePurchase).toHaveBeenCalledWith({
      purchaseToken: 'tok_promo_123',
    });
  });

  it('does not re-acknowledge purchases already acknowledged by Google Play', async () => {
    mocks.getPurchases
      .mockResolvedValueOnce({ purchases: [makeTx({ isAcknowledged: true })] })
      .mockResolvedValueOnce({ purchases: [] });

    const plan = await syncExistingPurchases();

    expect(plan).toBe('lifetime');
    expect(mocks.acknowledgePurchase).not.toHaveBeenCalled();
  });

  it('does NOT revoke Pro when Play Billing fails transiently (offline / mountain without signal)', async () => {
    useEntitlementsStore.getState().setPlanType('lifetime');

    mocks.getPurchases
      .mockRejectedValueOnce(new Error('SERVICE_UNAVAILABLE'))
      .mockResolvedValueOnce({ purchases: [] });

    const plan = await syncExistingPurchases();

    expect(plan).toBe('lifetime');
    expect(useEntitlementsStore.getState().isPro).toBe(true);
    expect(useEntitlementsStore.getState().planType).toBe('lifetime');
  });

  it('downgrades to free ONLY when both INAPP and SUBS store queries succeed with no active purchases', async () => {
    useEntitlementsStore.getState().setPlanType('annual');

    mocks.getPurchases
      .mockResolvedValueOnce({ purchases: [] })
      .mockResolvedValueOnce({ purchases: [] });

    const plan = await syncExistingPurchases();

    expect(plan).toBe('free');
    expect(useEntitlementsStore.getState().isPro).toBe(false);
  });

  it('ignores pending purchases (purchaseState !== "1") and does not acknowledge them', async () => {
    mocks.getPurchases
      .mockResolvedValueOnce({ purchases: [makeTx({ purchaseState: '0', isAcknowledged: false })] })
      .mockResolvedValueOnce({ purchases: [] });

    const plan = await syncExistingPurchases();

    expect(plan).toBe('free');
    expect(useEntitlementsStore.getState().isPro).toBe(false);
    expect(mocks.acknowledgePurchase).not.toHaveBeenCalled();
  });
});
