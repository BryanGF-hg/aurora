import { describe, expect, it, beforeEach } from 'vitest';
import { readDragId, resolveDropIds, DND_MIME } from '@/lib/dnd';
import { useSelectionStore } from '@/stores/selection-store';
import { getShortcutAction } from '@/lib/keyboard-shortcuts';
import { DEFAULT_SETTINGS } from '@/types';
import { useSettingsStore } from '@/stores/settings-store';

describe('bookmark drag and drop', () => {
  beforeEach(() => useSelectionStore.getState().deselectAll());
  it('reads the Firefox text fallback', () => {
    const event = { dataTransfer: { getData: (type: string) => type === 'text/plain' ? 'bookmark-1' : '' } };
    expect(readDragId(event as never)).toBe('bookmark-1');
    expect(DND_MIME).toBe('application/x-aurora-bookmark');
  });
  it('moves a selected group together', () => {
    useSelectionStore.getState().selectAll(['a', 'b']);
    expect(resolveDropIds('a')).toEqual(['a', 'b']);
    expect(resolveDropIds('c')).toEqual(['c']);
  });
});

describe('keyboard shortcuts', () => {
  it('keeps Ctrl/Cmd+K unique and ignores normal typing', () => {
    expect(getShortcutAction({ key: 'k', ctrlKey: true })).toBe('toggle-palette');
    expect(getShortcutAction({ key: 'j', targetTagName: 'INPUT' })).toBeNull();
    expect(getShortcutAction({ key: 'Enter' })).toBe('inspect');
  });
});

describe('settings persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({ settings: { ...DEFAULT_SETTINGS, cardVisibility: { ...DEFAULT_SETTINGS.cardVisibility } } });
  });
  it('persists and merges settings', () => {
    useSettingsStore.getState().setSetting('defaultViewMode', 'moodboard');
    expect(JSON.parse(localStorage.getItem('aurora-settings') ?? '{}').defaultViewMode).toBe('moodboard');
    useSettingsStore.getState().importSettings({ density: 'compact' });
    expect(useSettingsStore.getState().settings.defaultViewMode).toBe('moodboard');
    expect(useSettingsStore.getState().settings.density).toBe('compact');
  });
});
