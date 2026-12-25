import type { AppLanguage } from './translations';

export interface CloudSyncStrings {
  readonly cardTitle: string;
  readonly cardDesc: string;
  readonly enableBtn: string;
  readonly haveCodeBtn: string;
  readonly codeInputPlaceholder: string;
  readonly linkBtn: string;
  readonly cancelBtn: string;
  readonly syncNowBtn: string;
  readonly syncingBtn: string;
  readonly copyBtn: string;
  readonly copiedOk: string;
  readonly showCode: string;
  readonly hideCode: string;
  readonly saveCodeWarning: string;
  readonly lastSynced: (when: string) => string;
  readonly neverSynced: string;
  readonly unlinkBtn: string;
  readonly deleteBtn: string;
  readonly deleteConfirmTitle: string;
  readonly deleteConfirmBody: string;
  readonly deleteConfirmYes: string;
  readonly errorInvalidCode: string;
  readonly errorNotConfigured: string;
  readonly errorNetwork: string;
  readonly deletedOk: string;
}

const ES: CloudSyncStrings = {
  cardTitle: 'Sincronización en la nube',
  cardDesc: 'Guarda tus ubicaciones y ajustes entre móvil, tablet y Web con un código privado (sin correo ni contraseña).',
  enableBtn: 'Activar copia en la nube',
  haveCodeBtn: 'Ya tengo un código',
  codeInputPlaceholder: 'MW-XXXX-XXXX-XXXX',
  linkBtn: 'Vincular y descargar',
  cancelBtn: 'Cancelar',
  syncNowBtn: 'Sincronizar ahora',
  syncingBtn: 'Sincronizando…',
  copyBtn: 'Copiar',
  copiedOk: 'Código copiado',
  showCode: 'Mostrar',
  hideCode: 'Ocultar',
  saveCodeWarning: 'Guarda este código en un lugar seguro: es tu llave para recuperar tus ajustes si cambias de móvil o reinstalas.',
  lastSynced: (w) => `Última copia: ${w}`,
  neverSynced: 'Pendiente de primera copia',
  unlinkBtn: 'Desvincular aquí',
  deleteBtn: 'Eliminar datos en la nube',
  deleteConfirmTitle: '¿Eliminar copia en la nube?',
  deleteConfirmBody: 'Se borrarán tus ajustes y lugares del servidor. Tus datos locales en este dispositivo no se tocan.',
  deleteConfirmYes: 'Eliminar',
  errorInvalidCode: 'Formato de código no válido (usa MW-XXXX-XXXX-XXXX).',
  errorNotConfigured: 'La base de datos D1 aún no está activada en el servidor.',
  errorNetwork: 'Sin conexión con la nube. Tus datos siguen seguros en local.',
  deletedOk: 'Datos en la nube eliminados.',
};

const CA: CloudSyncStrings = {
  ...ES,
  cardTitle: 'Sincronització al núvol',
  cardDesc: 'Desa ubicacions i ajustos entre mòbil, tauleta i Web amb un codi privat (sense correu ni contrasenya).',
  enableBtn: 'Activar còpia al núvol',
  haveCodeBtn: 'Ja tinc un codi',
  linkBtn: 'Vincular i descarregar',
  cancelBtn: 'Cancel·lar',
  syncNowBtn: 'Sincronitzar ara',
  syncingBtn: 'Sincronitzant…',
  copyBtn: 'Copiar',
  copiedOk: 'Codi copiat',
  showCode: 'Mostrar',
  hideCode: 'Amagar',
  saveCodeWarning: 'Desa aquest codi en un lloc segur: és la teva clau per recuperar ajustos si canvies de mòbil o reinstal·les.',
  lastSynced: (w) => `Última còpia: ${w}`,
  neverSynced: 'Pendent de primera còpia',
  unlinkBtn: 'Desvincular aquí',
  deleteBtn: 'Eliminar dades al núvol',
  deleteConfirmTitle: 'Eliminar còpia al núvol?',
  deleteConfirmBody: 'S’esborraran els teus ajustos i llocs del servidor. Les dades locals no es toquen.',
  deleteConfirmYes: 'Eliminar',
  errorInvalidCode: 'Format de codi no vàlid (usa MW-XXXX-XXXX-XXXX).',
  errorNotConfigured: 'La base de dades D1 encara no està activada al servidor.',
  errorNetwork: 'Sense connexió amb el núvol. Les dades continuen en local.',
  deletedOk: 'Dades al núvol eliminades.',
};

const EN: CloudSyncStrings = {
  ...ES,
  cardTitle: 'Cloud sync',
  cardDesc: 'Sync your saved locations and preferences across phone, tablet & Web using a private code (no email or password).',
  enableBtn: 'Enable cloud backup',
  haveCodeBtn: 'I have a code',
  linkBtn: 'Link & download',
  cancelBtn: 'Cancel',
  syncNowBtn: 'Sync now',
  syncingBtn: 'Syncing…',
  copyBtn: 'Copy',
  copiedOk: 'Code copied',
  showCode: 'Show',
  hideCode: 'Hide',
  saveCodeWarning: 'Keep this code somewhere safe: it is your key to restore settings after reinstalling or switching devices.',
  lastSynced: (w) => `Last synced: ${w}`,
  neverSynced: 'Waiting for first sync',
  unlinkBtn: 'Unlink this device',
  deleteBtn: 'Delete cloud data',
  deleteConfirmTitle: 'Delete cloud backup?',
  deleteConfirmBody: 'Your synced settings and locations will be removed from the server. Local data stays intact.',
  deleteConfirmYes: 'Delete',
  errorInvalidCode: 'Invalid code format (use MW-XXXX-XXXX-XXXX).',
  errorNotConfigured: 'Cloud D1 storage is not yet enabled on the server.',
  errorNetwork: 'Could not reach the cloud. Your local data is safe.',
  deletedOk: 'Cloud data deleted.',
};

const FR: CloudSyncStrings = {
  ...EN,
  cardTitle: 'Synchronisation cloud',
  cardDesc: 'Synchronisez lieux et réglages entre mobile, tablette et Web avec un code privé (sans e-mail ni mot de passe).',
  enableBtn: 'Activer la sauvegarde cloud',
  haveCodeBtn: 'J’ai déjà un code',
  linkBtn: 'Lier et télécharger',
  cancelBtn: 'Annuler',
  syncNowBtn: 'Synchroniser',
  syncingBtn: 'Synchronisation…',
  copyBtn: 'Copier',
  copiedOk: 'Code copié',
  unlinkBtn: 'Délier ici',
  deleteBtn: 'Supprimer les données cloud',
  deletedOk: 'Données cloud supprimées.',
};

const DE: CloudSyncStrings = {
  ...EN,
  cardTitle: 'Cloud-Synchronisierung',
  cardDesc: 'Synchronisiere Orte & Einstellungen zwischen Handy, Tablet & Web mit privatem Code (ohne E-Mail/Passwort).',
  enableBtn: 'Cloud-Backup aktivieren',
  haveCodeBtn: 'Ich habe einen Code',
  linkBtn: 'Verknüpfen & laden',
  cancelBtn: 'Abbrechen',
  syncNowBtn: 'Jetzt sync.',
  syncingBtn: 'Synchronisiert…',
  copyBtn: 'Kopieren',
  copiedOk: 'Code kopiert',
  unlinkBtn: 'Hier trennen',
  deleteBtn: 'Cloud-Daten löschen',
  deletedOk: 'Cloud-Daten gelöscht.',
};

const NO: CloudSyncStrings = {
  ...EN,
  cardTitle: 'Skysynkronisering',
  cardDesc: 'Synkroniser steder og innstillinger mellom mobil, nettbrett og Web med privat kode.',
  enableBtn: 'Aktiver skysikkerhetskopi',
  haveCodeBtn: 'Jeg har en kode',
  linkBtn: 'Koble og last ned',
  cancelBtn: 'Avbryt',
  syncNowBtn: 'Synkroniser nå',
  unlinkBtn: 'Koble fra her',
  deleteBtn: 'Slett skydata',
};

const ZH: CloudSyncStrings = {
  ...EN,
  cardTitle: '云端同步',
  cardDesc: '使用专属同步码在手机、平板与网页端自动同步地点和设置（无需邮箱或密码）。',
  enableBtn: '开启云端备份',
  haveCodeBtn: '我已有同步码',
  linkBtn: '关联并下载',
  cancelBtn: '取消',
  syncNowBtn: '立即同步',
  copyBtn: '复制',
  unlinkBtn: '解除此设备绑定',
  deleteBtn: '删除云端数据',
};

const JA: CloudSyncStrings = {
  ...EN,
  cardTitle: 'クラウド同期',
  cardDesc: '専用コードでスマホ・タブレット・Web間の場所と設定を自動同期（メール・パスワード不要）。',
  enableBtn: 'クラウド同期を有効化',
  haveCodeBtn: 'コードを持っている',
  linkBtn: '連携してダウンロード',
  cancelBtn: 'キャンセル',
  syncNowBtn: '今すぐ同期',
  copyBtn: 'コピー',
  unlinkBtn: 'この端末を解除',
  deleteBtn: 'クラウドデータを削除',
};

const MAP: Record<AppLanguage, CloudSyncStrings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getCloudSyncStrings(lang: AppLanguage): CloudSyncStrings {
  return MAP[lang] ?? EN;
}
