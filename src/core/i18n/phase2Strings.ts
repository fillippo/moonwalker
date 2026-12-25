import type { AppLanguage } from './translations';

export interface Phase2Strings {
  readonly overflowWaterWarn: (distM: number) => string;
  readonly northForestWarn: (distM: number) => string;
  readonly lowBatteryWarn: (pct: number) => string;
  readonly lowBatterySaved: string;
  readonly starsRedSuggest: string;
  readonly starsRedEnableBtn: string;
  readonly returnToCarBtn: string;
}

const ES: Phase2Strings = {
  overflowWaterWarn: (d) => `Riesgo de agua bajo hielo (overflow) · cauce a ~${d} m`,
  northForestWarn: (d) => `Bosque al norte (~${d} m) puede tapar la aurora`,
  lowBatteryWarn: (p) => `Batería baja (${p}%) · copia .gpx preventiva guardada`,
  lowBatterySaved: 'Copia guardada',
  starsRedSuggest: 'Para ver estrellas/aurora, ¿activar Rojo OLED?',
  starsRedEnableBtn: 'Activar',
  returnToCarBtn: 'Volver al coche',
};

const CA: Phase2Strings = {
  overflowWaterWarn: (d) => `Risc d’aigua sota gel (overflow) · llera a ~${d} m`,
  northForestWarn: (d) => `Bosc al nord (~${d} m) pot tapar l’aurora`,
  lowBatteryWarn: (p) => `Bateria baixa (${p}%) · còpia .gpx preventiva desada`,
  lowBatterySaved: 'Còpia desada',
  starsRedSuggest: 'Per a estrelles/aurora, activar Vermell OLED?',
  starsRedEnableBtn: 'Activar',
  returnToCarBtn: 'Tornar al cotxe',
};

const EN: Phase2Strings = {
  overflowWaterWarn: (d) => `Overflow / water-under-ice risk · water ~${d} m away`,
  northForestWarn: (d) => `Dense trees north (~${d} m) may block the aurora`,
  lowBatteryWarn: (p) => `Low battery (${p}%) · preventive .gpx draft saved`,
  lowBatterySaved: 'Draft saved',
  starsRedSuggest: 'Watching stars/aurora? Turn on OLED Red?',
  starsRedEnableBtn: 'Turn on',
  returnToCarBtn: 'Back to car',
};

const FR: Phase2Strings = {
  overflowWaterWarn: (d) => `Risque d’eau sous glace (overflow) · eau à ~${d} m`,
  northForestWarn: (d) => `Forêt au nord (~${d} m) peut masquer l’aurore`,
  lowBatteryWarn: (p) => `Batterie faible (${p} %) · copie .gpx enregistrée`,
  lowBatterySaved: 'Copie sauvée',
  starsRedSuggest: 'Pour étoiles/aurores, activer le Rouge OLED ?',
  starsRedEnableBtn: 'Activer',
  returnToCarBtn: 'Retour voiture',
};

const DE: Phase2Strings = {
  overflowWaterWarn: (d) => `Überlauf-/Eiswasser-Risiko · Gewässer in ~${d} m`,
  northForestWarn: (d) => `Wald im Norden (~${d} m) kann Polarlicht verdecken`,
  lowBatteryWarn: (p) => `Akku schwach (${p} %) · .gpx-Sicherung gespeichert`,
  lowBatterySaved: 'Gesichert',
  starsRedSuggest: 'Für Sterne/Aurora OLED-Rot aktivieren?',
  starsRedEnableBtn: 'Aktivieren',
  returnToCarBtn: 'Zum Auto',
};

const NO: Phase2Strings = {
  overflowWaterWarn: (d) => `Overvann-/isrisiko · vann ca. ${d} m unna`,
  northForestWarn: (d) => `Skog i nord (~${d} m) kan blokkere nordlys`,
  lowBatteryWarn: (p) => `Lavt batteri (${p} %) · .gpx-sikkerhetskopi lagret`,
  lowBatterySaved: 'Lagret',
  starsRedSuggest: 'For stjerner/nordlys, slå på OLED-rød?',
  starsRedEnableBtn: 'Slå på',
  returnToCarBtn: 'Tilbake til bil',
};

const ZH: Phase2Strings = {
  overflowWaterWarn: (d) => `冰下暗水风险（overflow）· 距水体约 ${d} 米`,
  northForestWarn: (d) => `北方约 ${d} 米有密林，可能遮挡极光`,
  lowBatteryWarn: (p) => `电量低（${p}%）· 已自动保存 .gpx 备份`,
  lowBatterySaved: '已备份',
  starsRedSuggest: '观星/极光建议开启 OLED 红光模式',
  starsRedEnableBtn: '开启',
  returnToCarBtn: '返回停车点',
};

const JA: Phase2Strings = {
  overflowWaterWarn: (d) => `氷下溢水リスク · 水辺まで約 ${d} m`,
  northForestWarn: (d) => `北側約 ${d} m の森林がオーロラを遮る恐れ`,
  lowBatteryWarn: (p) => `バッテリー低下（${p}%）· .gpx 予備保存済み`,
  lowBatterySaved: '保存済み',
  starsRedSuggest: '星空・オーロラ用に OLED レッドを有効化？',
  starsRedEnableBtn: 'オンにする',
  returnToCarBtn: '車へ戻る',
};

const MAP: Record<AppLanguage, Phase2Strings> = {
  es: ES,
  ca: CA,
  en: EN,
  fr: FR,
  de: DE,
  no: NO,
  zh: ZH,
  ja: JA,
};

export function getPhase2Strings(lang: AppLanguage): Phase2Strings {
  return MAP[lang] ?? EN;
}
