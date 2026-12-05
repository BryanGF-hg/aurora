// ═══════════════════════════════════════════════════════════════
// Aurora — i18n (Internationalization) skeleton
// Lightweight key-based translation system
// ═══════════════════════════════════════════════════════════════

export type Locale = 'en' | 'es' | 'ja' | 'zh' | 'fr' | 'de';

export interface TranslationSet {
  // ── App chrome ──────────────────────────────────────────────
  'app.name': string;
  'nav.all': string;
  'nav.unsorted': string;
  'nav.favorites': string;
  'nav.recent': string;
  'nav.archived': string;
  'nav.trash': string;
  'nav.collections': string;
  'nav.tags': string;
  // ── Actions ────────────────────────────────────────────────
  'action.add': string;
  'action.edit': string;
  'action.delete': string;
  'action.archive': string;
  'action.favorite': string;
  'action.copy-link': string;
  'action.open': string;
  'action.search': string;
  'action.settings': string;
  'action.cancel': string;
  'action.save': string;
  'action.reset': string;
  // ── Settings ───────────────────────────────────────────────
  'settings.title': string;
  'settings.appearance': string;
  'settings.actions': string;
  'settings.shortcuts': string;
  'settings.storage': string;
  'settings.backups': string;
  'settings.account': string;
  'settings.sync': string;
  'settings.ai': string;
  'settings.stats': string;
  'settings.workspaces': string;
  // ── Misc ───────────────────────────────────────────────────
  'misc.items': string;
  'misc.empty': string;
  'misc.loading': string;
  'misc.noResults': string;
}

// ── English (base) ──────────────────────────────────────────
const en: TranslationSet = {
  'app.name': 'Aurora',
  'nav.all': 'All bookmarks',
  'nav.unsorted': 'Unsorted',
  'nav.favorites': 'Favorites',
  'nav.recent': 'Recent',
  'nav.archived': 'Archived',
  'nav.trash': 'Trash',
  'nav.collections': 'Collections',
  'nav.tags': 'Tags',
  'action.add': 'Add',
  'action.edit': 'Edit',
  'action.delete': 'Delete',
  'action.archive': 'Archive',
  'action.favorite': 'Favorite',
  'action.copy-link': 'Copy link',
  'action.open': 'Open',
  'action.search': 'Search',
  'action.settings': 'Settings',
  'action.cancel': 'Cancel',
  'action.save': 'Save',
  'action.reset': 'Reset',
  'settings.title': 'Settings',
  'settings.appearance': 'Appearance',
  'settings.actions': 'Actions',
  'settings.shortcuts': 'Shortcuts',
  'settings.storage': 'Storage',
  'settings.backups': 'Backups',
  'settings.account': 'Account',
  'settings.sync': 'Sync',
  'settings.ai': 'AI Features',
  'settings.stats': 'Statistics',
  'settings.workspaces': 'Workspaces',
  'misc.items': 'items',
  'misc.empty': 'No bookmarks here yet',
  'misc.loading': 'Loading…',
  'misc.noResults': 'No results found',
};

// ── Spanish ─────────────────────────────────────────────────
const es: TranslationSet = {
  'app.name': 'Aurora',
  'nav.all': 'Todos los marcadores',
  'nav.unsorted': 'Sin clasificar',
  'nav.favorites': 'Favoritos',
  'nav.recent': 'Recientes',
  'nav.archived': 'Archivados',
  'nav.trash': 'Papelera',
  'nav.collections': 'Colecciones',
  'nav.tags': 'Etiquetas',
  'action.add': 'Añadir',
  'action.edit': 'Editar',
  'action.delete': 'Eliminar',
  'action.archive': 'Archivar',
  'action.favorite': 'Favorito',
  'action.copy-link': 'Copiar enlace',
  'action.open': 'Abrir',
  'action.search': 'Buscar',
  'action.settings': 'Ajustes',
  'action.cancel': 'Cancelar',
  'action.save': 'Guardar',
  'action.reset': 'Restablecer',
  'settings.title': 'Ajustes',
  'settings.appearance': 'Apariencia',
  'settings.actions': 'Acciones',
  'settings.shortcuts': 'Atajos',
  'settings.storage': 'Almacenamiento',
  'settings.backups': 'Copias de seguridad',
  'settings.account': 'Cuenta',
  'settings.sync': 'Sincronización',
  'settings.ai': 'IA',
  'settings.stats': 'Estadísticas',
  'settings.workspaces': 'Espacios de trabajo',
  'misc.items': 'elementos',
  'misc.empty': 'No hay marcadores aquí',
  'misc.loading': 'Cargando…',
  'misc.noResults': 'Sin resultados',
};

// ── Japanese ────────────────────────────────────────────────
const ja: TranslationSet = {
  'app.name': 'Aurora',
  'nav.all': 'すべてのブックマーク',
  'nav.unsorted': '未分類',
  'nav.favorites': 'お気に入り',
  'nav.recent': '最近',
  'nav.archived': 'アーカイブ',
  'nav.trash': 'ゴミ箱',
  'nav.collections': 'コレクション',
  'nav.tags': 'タグ',
  'action.add': '追加',
  'action.edit': '編集',
  'action.delete': '削除',
  'action.archive': 'アーカイブ',
  'action.favorite': 'お気に入り',
  'action.copy-link': 'リンクをコピー',
  'action.open': '開く',
  'action.search': '検索',
  'action.settings': '設定',
  'action.cancel': 'キャンセル',
  'action.save': '保存',
  'action.reset': 'リセット',
  'settings.title': '設定',
  'settings.appearance': '外観',
  'settings.actions': 'アクション',
  'settings.shortcuts': 'ショートカット',
  'settings.storage': 'ストレージ',
  'settings.backups': 'バックアップ',
  'settings.account': 'アカウント',
  'settings.sync': '同期',
  'settings.ai': 'AI機能',
  'settings.stats': '統計',
  'settings.workspaces': 'ワークスペース',
  'misc.items': '件',
  'misc.empty': 'ブックマークがありません',
  'misc.loading': '読み込み中…',
  'misc.noResults': '結果なし',
};

// ── Registry ────────────────────────────────────────────────
const TRANSLATIONS: Record<Locale, TranslationSet> = {
  en,
  es,
  ja,
  zh: en, // fallback — extend later
  fr: en,
  de: en,
};

// ── API ─────────────────────────────────────────────────────
let currentLocale: Locale = 'en';

export function setLocale(locale: Locale) {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function t(key: keyof TranslationSet): string {
  return TRANSLATIONS[currentLocale]?.[key] || TRANSLATIONS.en[key] || key;
}

export function getAvailableLocales(): { code: Locale; name: string }[] {
  return [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
    { code: 'ja', name: '日本語' },
    { code: 'zh', name: '中文' },
    { code: 'fr', name: 'Français' },
    { code: 'de', name: 'Deutsch' },
  ];
}
