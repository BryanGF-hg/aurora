export type ShortcutAction =
  | 'toggle-palette'
  | 'focus-search'
  | 'move-down'
  | 'move-up'
  | 'top'
  | 'bottom'
  | 'inspect'
  | 'toggle-selection'
  | 'toggle-favorite'
  | 'open-link'
  | 'clear-selection'
  | null;

export interface ShortcutEventLike {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  targetTagName?: string;
  isContentEditable?: boolean;
  paletteOpen?: boolean;
}

export function getShortcutAction(event: ShortcutEventLike): ShortcutAction {
  const modified = Boolean(event.ctrlKey || event.metaKey);
  if (modified && event.key.toLowerCase() === 'k') return 'toggle-palette';
  if (modified || event.paletteOpen) return null;
  if (event.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.targetTagName ?? '')) return null;

  switch (event.key) {
    case '/': return 'focus-search';
    case 'j': case 'ArrowDown': return 'move-down';
    case 'k': case 'ArrowUp': return 'move-up';
    case 'G': return 'bottom';
    case 'Enter': return 'inspect';
    case ' ': return 'toggle-selection';
    case 'x': return 'toggle-favorite';
    case 'o': return 'open-link';
    case 'Escape': return 'clear-selection';
    default: return null;
  }
}
