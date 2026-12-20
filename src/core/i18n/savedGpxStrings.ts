import type { AppLanguage } from '@/core/i18n/translations';

export interface SavedGpxStrings {
  readonly libraryTitle: string;
  readonly libraryEmpty: string;
  readonly libraryClearAll: string;
  readonly sourceLocalFile: string;
  readonly savedAtLabel: (dateStr: string, timeStr: string) => string;
  readonly loadRouteAria: string;
  readonly deleteRouteAria: string;
  readonly spursBadge: (count: number, meters: number) => string;
  readonly savedToast: string;
  readonly shareGuideTitle: string;
  readonly shareGuideStep1: string;
  readonly shareGuideStep2: string;
  readonly shareGuideStep3: string;
  readonly shareGuideStep3Ios: string;
  readonly shareGuideNote: string;
  readonly shareGuideNoteIos: string;
}

const STRINGS: Record<AppLanguage, SavedGpxStrings> = {
  es: {
    libraryTitle: 'Mis rutas .GPX guardadas',
    libraryEmpty: 'Las rutas que compartas o importes aparecerán aquí con fecha, hora y origen.',
    libraryClearAll: 'Vaciar',
    sourceLocalFile: 'Archivo',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Cargar ruta guardada',
    deleteRouteAria: 'Eliminar ruta guardada',
    spursBadge: (c, m) => `${c} ida/vuelta (~${m} m)`,
    savedToast: 'Guardada en Mis rutas .GPX',
    shareGuideTitle: 'Forma más sencilla: compartir desde Wikiloc u otras apps',
    shareGuideStep1:
      'Abre la ruta en Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd u OruxMaps y pulsa Compartir.',
    shareGuideStep2: 'Elige «Compartir ruta como archivo (.gpx)» (o exporta el .gpx a Archivos).',
    shareGuideStep3: 'Selecciona «MoonWalker · Ruta / .gpx».',
    shareGuideStep3Ios: 'Elige «Copiar a MoonWalker» o «Abrir en MoonWalker».',
    shareGuideNote:
      'Se guarda una copia local con nombre, fecha, hora y origen para reanalizarla cuando quieras (incluso sin conexión).',
    shareGuideNoteIos:
      'Se guarda una copia local con nombre, fecha, hora y origen (offline). Nota iOS: compartir enlaces sin archivo .gpx requiere extensión de compartir (próximamente).',
  },
  ca: {
    libraryTitle: 'Les meves rutes .GPX desades',
    libraryEmpty: 'Les rutes que comparteixis o importis apareixeran aquí amb data, hora i origen.',
    libraryClearAll: 'Buida',
    sourceLocalFile: 'Fitxer',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Carregar ruta desada',
    deleteRouteAria: 'Eliminar ruta desada',
    spursBadge: (c, m) => `${c} anada/tornada (~${m} m)`,
    savedToast: 'Desada a Les meves rutes .GPX',
    shareGuideTitle: 'Manera més senzilla: compartir des de Wikiloc o altres apps',
    shareGuideStep1:
      'Obre la ruta a Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd o OruxMaps i prem Compartir.',
    shareGuideStep2: 'Tria «Compartir ruta com a fitxer (.gpx)» (o desa el .gpx a Fitxers).',
    shareGuideStep3: 'Selecciona «MoonWalker · Ruta / .gpx».',
    shareGuideStep3Ios: 'Tria «Copia a MoonWalker» o «Obre a MoonWalker».',
    shareGuideNote:
      'Es desa una còpia local amb nom, data, hora i origen per tornar-la a analitzar quan vulguis (fins i tot sense connexió).',
    shareGuideNoteIos:
      'Es desa una còpia local amb nom, data, hora i origen (offline). Nota iOS: compartir enllaços sense fitxer .gpx requereix extensió de compartir (pròximament).',
  },
  en: {
    libraryTitle: 'Saved .GPX routes',
    libraryEmpty: 'Routes you share or import will appear here with date, time and source app.',
    libraryClearAll: 'Clear',
    sourceLocalFile: 'File',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Load saved route',
    deleteRouteAria: 'Delete saved route',
    spursBadge: (c, m) => `${c} backtrack (${m} m)`,
    savedToast: 'Saved to .GPX routes',
    shareGuideTitle: 'Easiest way: share from Wikiloc or other apps',
    shareGuideStep1:
      'Open the route in Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd or OruxMaps and tap Share.',
    shareGuideStep2: 'Choose "Share route as file (.gpx)" (or save the .gpx to Files).',
    shareGuideStep3: 'Select "MoonWalker · Ruta / .gpx".',
    shareGuideStep3Ios: 'Choose "Copy to MoonWalker" or "Open in MoonWalker".',
    shareGuideNote:
      'A local copy is saved with route name, date, time and source so you can re-analyze it anytime (even offline).',
    shareGuideNoteIos:
      'A local copy is saved with name, date, time and source (offline). iOS note: sharing route links without a .gpx file requires a Share Extension (coming later).',
  },
  fr: {
    libraryTitle: 'Mes itinéraires .GPX enregistrés',
    libraryEmpty: 'Les itinéraires partagés ou importés apparaîtront ici avec date, heure et source.',
    libraryClearAll: 'Vider',
    sourceLocalFile: 'Fichier',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Charger l’itinéraire enregistré',
    deleteRouteAria: 'Supprimer l’itinéraire enregistré',
    spursBadge: (c, m) => `${c} aller-retour (~${m} m)`,
    savedToast: 'Enregistré dans Mes itinéraires .GPX',
    shareGuideTitle: 'Méthode la plus simple : partager depuis Wikiloc ou d’autres apps',
    shareGuideStep1:
      'Ouvrez la trace dans Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd ou OruxMaps puis Partager.',
    shareGuideStep2: 'Choisissez « Partager l’itinéraire comme fichier (.gpx) » (ou enregistrez-le dans Fichiers).',
    shareGuideStep3: 'Sélectionnez « MoonWalker · Ruta / .gpx ».',
    shareGuideStep3Ios: 'Choisissez « Copier dans MoonWalker » ou « Ouvrir dans MoonWalker ».',
    shareGuideNote:
      'Une copie locale est enregistrée avec nom, date, heure et source pour la réanalyser à tout moment (même hors ligne).',
    shareGuideNoteIos:
      'Une copie locale est enregistrée (hors ligne). Note iOS : le partage de liens sans fichier .gpx nécessite une extension de partage (à venir).',
  },
  de: {
    libraryTitle: 'Gespeicherte .GPX-Routen',
    libraryEmpty: 'Geteilte oder importierte Routen erscheinen hier mit Datum, Uhrzeit und Quelle.',
    libraryClearAll: 'Leeren',
    sourceLocalFile: 'Datei',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Gespeicherte Route laden',
    deleteRouteAria: 'Gespeicherte Route löschen',
    spursBadge: (c, m) => `${c} Hin/Rück (~${m} m)`,
    savedToast: 'In .GPX-Routen gespeichert',
    shareGuideTitle: 'Einfachster Weg: aus Wikiloc oder anderen Apps teilen',
    shareGuideStep1:
      'Öffne die Route in Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd oder OruxMaps und tippe auf Teilen.',
    shareGuideStep2: 'Wähle „Route als Datei teilen (.gpx)“ (oder speichere sie in Dateien).',
    shareGuideStep3: 'Wähle „MoonWalker · Ruta / .gpx“.',
    shareGuideStep3Ios: 'Wähle „In MoonWalker kopieren“ oder „In MoonWalker öffnen“.',
    shareGuideNote:
      'Eine lokale Kopie wird mit Name, Datum, Uhrzeit und Quelle gespeichert (auch offline erneut analysierbar).',
    shareGuideNoteIos:
      'Eine lokale Kopie wird gespeichert (offline). iOS-Hinweis: Links ohne .GPX-Datei erfordern eine Share Extension (folgt später).',
  },
  no: {
    libraryTitle: 'Lagrede .GPX-ruter',
    libraryEmpty: 'Ruter du deler eller importerer vises her med dato, klokkeslett og kilde.',
    libraryClearAll: 'Tøm',
    sourceLocalFile: 'Fil',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: 'Last lagret rute',
    deleteRouteAria: 'Slett lagret rute',
    spursBadge: (c, m) => `${c} frem/tilbake (~${m} m)`,
    savedToast: 'Lagret i .GPX-ruter',
    shareGuideTitle: 'Enkleste måte: del fra Wikiloc eller andre apper',
    shareGuideStep1:
      'Åpne ruten i Wikiloc, Komoot, Strava, AllTrails, Gaia GPS, Outdooractive, OsmAnd eller OruxMaps og trykk Del.',
    shareGuideStep2: 'Velg «Del rute som fil (.gpx)» (eller lagre den i Filer).',
    shareGuideStep3: 'Velg «MoonWalker · Ruta / .gpx».',
    shareGuideStep3Ios: 'Velg «Kopier til MoonWalker» eller «Åpne i MoonWalker».',
    shareGuideNote:
      'En lokal kopi lagres med navn, dato, klokkeslett og kilde slik at du kan analysere den igjen når som helst.',
    shareGuideNoteIos:
      'En lokal kopi lagres (offline). iOS-merknad: deling av lenker uten .gpx-fil krever Share Extension (kommer senere).',
  },
  zh: {
    libraryTitle: '已保存的 .GPX 路线',
    libraryEmpty: '你分享或导入的路线会显示在这里，包含日期、时间和来源。',
    libraryClearAll: '清空',
    sourceLocalFile: '文件',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: '加载已保存路线',
    deleteRouteAria: '删除已保存路线',
    spursBadge: (c, m) => `${c} 处折返 (~${m} 米)`,
    savedToast: '已保存到 .GPX 路线',
    shareGuideTitle: '最简单方式：从 Wikiloc 等应用直接分享',
    shareGuideStep1:
      '在 Wikiloc、Komoot、Strava、AllTrails、Gaia GPS、Outdooractive、OsmAnd 或 OruxMaps 打开路线并点击分享。',
    shareGuideStep2: '选择「作为文件分享路线 (.gpx)」（或保存到“文件”）。',
    shareGuideStep3: '选择「MoonWalker · Ruta / .gpx」。',
    shareGuideStep3Ios: '选择「拷贝到 MoonWalker」或「在 MoonWalker 中打开」。',
    shareGuideNote: '应用会在本地保存路线名称、分享日期、时间和来源，离线也可随时重新分析。',
    shareGuideNoteIos: '会在本地保存副本（支持离线）。iOS 提示：不含 .gpx 的路线链接分享需要 Share Extension（后续支持）。',
  },
  ja: {
    libraryTitle: '保存済みの .GPX ルート',
    libraryEmpty: '共有または読み込んだルートが日時・アプリ名付きでここに表示されます。',
    libraryClearAll: '消去',
    sourceLocalFile: 'ファイル',
    savedAtLabel: (d, t) => `${d} · ${t}`,
    loadRouteAria: '保存済みルートを読み込む',
    deleteRouteAria: '保存済みルートを削除',
    spursBadge: (c, m) => `折り返し ${c}件 (~${m} m)`,
    savedToast: '.GPX ルートに保存しました',
    shareGuideTitle: '最も簡単な方法：Wikiloc などから共有',
    shareGuideStep1:
      'Wikiloc・Komoot・Strava・AllTrails・Gaia GPS・Outdooractive・OsmAnd・OruxMaps でルートを開き「共有」をタップ。',
    shareGuideStep2: '「ファイルとしてルートを共有 (.gpx)」を選択（または「ファイル」に保存）。',
    shareGuideStep3: '「MoonWalker · Ruta / .gpx」を選択。',
    shareGuideStep3Ios: '「MoonWalker にコピー」または「MoonWalker で開く」を選択。',
    shareGuideNote: 'ルート名・共有日時・送信元アプリをローカル保存し、オフラインでも再解析できます。',
    shareGuideNoteIos: 'ローカルに保存されます（オフライン対応）。iOS補足：.gpx なしのリンク共有は Share Extension が必要です（今後対応予定）。',
  },
};

export function getSavedGpxStrings(lang: AppLanguage): SavedGpxStrings {
  return STRINGS[lang] ?? STRINGS.en;
}
