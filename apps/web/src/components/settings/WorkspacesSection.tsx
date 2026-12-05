// ═══════════════════════════════════════════════════════════════
// Aurora — Workspaces + Smart Rules + Read Later (Block D)
// IFTTT-style automation for bookmark organization
// ═══════════════════════════════════════════════════════════════

import { useState, useCallback } from 'react';
import {
  Layout,
  Zap,
  BookmarkPlus,
  Plus,
  Trash2,
  ChevronDown,
  ChevronRight,
  Clock,
  Power,
  PowerOff,
} from 'lucide-react';
import type { Workspace, SmartRule, SmartRuleCondition, SmartRuleAction, ReadLaterItem } from '@/types';

// ── Local state (IndexedDB integration deferred) ─────────────
let nextId = 0;
const genId = () => `local-${++nextId}-${Date.now()}`;

// ── Workspace manager ─────────────────────────────────────────
function WorkspaceManager() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([
    {
      id: 'default',
      name: 'Personal',
      icon: '🏠',
      filterPreset: {},
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ]);
  const [editing, setEditing] = useState<string | null>(null);

  const addWorkspace = () => {
    const name = prompt('Workspace name:');
    if (!name?.trim()) return;
    setWorkspaces((prev) => [
      ...prev,
      {
        id: genId(),
        name: name.trim(),
        icon: '📁',
        filterPreset: {},
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
    ]);
  };

  const removeWorkspace = (id: string) => {
    if (id === 'default') return;
    setWorkspaces((prev) => prev.filter((w) => w.id !== id));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Layout size={14} className="text-aurora-primary" />
          <span className="text-sm font-medium text-aurora-text">Workspaces</span>
        </div>
        <button
          onClick={addWorkspace}
          className="p-1 rounded hover:bg-aurora-surface-hover text-aurora-text-muted hover:text-aurora-text"
        >
          <Plus size={14} />
        </button>
      </div>
      <p className="text-xs text-aurora-text-muted">
        Workspaces are saved filter + view presets you can switch between.
      </p>
      <div className="space-y-1">
        {workspaces.map((ws) => (
          <div
            key={ws.id}
            className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-aurora-surface-hover group"
          >
            <span className="text-sm">{ws.icon}</span>
            <span className="flex-1 text-sm text-aurora-text">{ws.name}</span>
            {ws.id !== 'default' && (
              <button
                onClick={() => removeWorkspace(ws.id)}
                className="hidden group-hover:block p-0.5 text-aurora-text-muted hover:text-aurora-error"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Smart rules (IFTTT) ──────────────────────────────────────
function SmartRulesManager() {
  const [rules, setRules] = useState<SmartRule[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  const addRule = () => {
    const rule: SmartRule = {
      id: genId(),
      name: 'New Rule',
      enabled: true,
      conditions: [{ field: 'domain', operator: 'contains', value: '' }],
      actions: [{ type: 'add-tag', value: '' }],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    setRules((prev) => [...prev, rule]);
    setExpanded(rule.id);
  };

  const toggleRule = (id: string) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled, updatedAt: Date.now() } : r)),
    );
  };

  const removeRule = (id: string) => {
    setRules((prev) => prev.filter((r) => r.id !== id));
    if (expanded === id) setExpanded(null);
  };

  const updateCondition = (ruleId: string, idx: number, patch: Partial<SmartRuleCondition>) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        const conditions = [...r.conditions];
        conditions[idx] = { ...conditions[idx], ...patch };
        return { ...r, conditions, updatedAt: Date.now() };
      }),
    );
  };

  const updateAction = (ruleId: string, idx: number, patch: Partial<SmartRuleAction>) => {
    setRules((prev) =>
      prev.map((r) => {
        if (r.id !== ruleId) return r;
        const actions = [...r.actions];
        actions[idx] = { ...actions[idx], ...patch };
        return { ...r, actions, updatedAt: Date.now() };
      }),
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Zap size={14} className="text-aurora-accent" />
          <span className="text-sm font-medium text-aurora-text">Smart Rules</span>
        </div>
        <button
          onClick={addRule}
          className="p-1 rounded hover:bg-aurora-surface-hover text-aurora-text-muted hover:text-aurora-text"
        >
          <Plus size={14} />
        </button>
      </div>
      <p className="text-xs text-aurora-text-muted">
        Auto-organize new bookmarks with IF/THEN rules (like IFTTT).
      </p>

      {rules.length === 0 && (
        <div className="text-center py-4">
          <Zap size={20} className="text-aurora-text-muted mx-auto mb-1" />
          <p className="text-xs text-aurora-text-muted">
            No rules yet. Create one to auto-tag, move or archive bookmarks.
          </p>
        </div>
      )}

      <div className="space-y-2">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className="rounded-lg border overflow-hidden"
            style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-aurora-surface-hover"
              onClick={() => setExpanded(expanded === rule.id ? null : rule.id)}
            >
              {expanded === rule.id ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              <span className="flex-1 text-sm text-aurora-text">{rule.name}</span>
              <button
                onClick={(e) => { e.stopPropagation(); toggleRule(rule.id); }}
                className={rule.enabled ? 'text-aurora-primary' : 'text-aurora-text-muted'}
              >
                {rule.enabled ? <Power size={13} /> : <PowerOff size={13} />}
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); removeRule(rule.id); }}
                className="text-aurora-text-muted hover:text-aurora-error"
              >
                <Trash2 size={13} />
              </button>
            </div>

            {/* Expanded detail */}
            {expanded === rule.id && (
              <div className="px-3 pb-3 space-y-3 border-t" style={{ borderColor: 'var(--aurora-border)' }}>
                {/* Name */}
                <input
                  type="text"
                  value={rule.name}
                  onChange={(e) =>
                    setRules((prev) =>
                      prev.map((r) => (r.id === rule.id ? { ...r, name: e.target.value } : r)),
                    )
                  }
                  className="w-full mt-2 px-2 py-1 text-sm rounded bg-aurora-bg border text-aurora-text"
                  style={{ borderColor: 'var(--aurora-border)' }}
                  placeholder="Rule name"
                />

                {/* IF conditions */}
                <div>
                  <span className="text-2xs font-semibold uppercase text-aurora-primary tracking-wider">IF</span>
                  {rule.conditions.map((cond, i) => (
                    <div key={i} className="flex items-center gap-1 mt-1">
                      <select
                        value={cond.field}
                        onChange={(e) => updateCondition(rule.id, i, { field: e.target.value as SmartRuleCondition['field'] })}
                        className="px-1.5 py-1 text-xs rounded bg-aurora-bg border text-aurora-text"
                        style={{ borderColor: 'var(--aurora-border)' }}
                      >
                        <option value="domain">Domain</option>
                        <option value="title">Title</option>
                        <option value="url">URL</option>
                        <option value="type">Type</option>
                      </select>
                      <select
                        value={cond.operator}
                        onChange={(e) => updateCondition(rule.id, i, { operator: e.target.value as SmartRuleCondition['operator'] })}
                        className="px-1.5 py-1 text-xs rounded bg-aurora-bg border text-aurora-text"
                        style={{ borderColor: 'var(--aurora-border)' }}
                      >
                        <option value="contains">contains</option>
                        <option value="equals">equals</option>
                        <option value="starts-with">starts with</option>
                        <option value="regex">regex</option>
                      </select>
                      <input
                        type="text"
                        value={cond.value}
                        onChange={(e) => updateCondition(rule.id, i, { value: e.target.value })}
                        className="flex-1 px-2 py-1 text-xs rounded bg-aurora-bg border text-aurora-text"
                        style={{ borderColor: 'var(--aurora-border)' }}
                        placeholder="value…"
                      />
                    </div>
                  ))}
                </div>

                {/* THEN actions */}
                <div>
                  <span className="text-2xs font-semibold uppercase text-aurora-accent tracking-wider">THEN</span>
                  {rule.actions.map((act, i) => (
                    <div key={i} className="flex items-center gap-1 mt-1">
                      <select
                        value={act.type}
                        onChange={(e) => updateAction(rule.id, i, { type: e.target.value as SmartRuleAction['type'] })}
                        className="px-1.5 py-1 text-xs rounded bg-aurora-bg border text-aurora-text"
                        style={{ borderColor: 'var(--aurora-border)' }}
                      >
                        <option value="add-tag">Add tag</option>
                        <option value="move-collection">Move to collection</option>
                        <option value="set-favorite">Set favorite</option>
                        <option value="archive">Archive</option>
                      </select>
                      {(act.type === 'add-tag' || act.type === 'move-collection') && (
                        <input
                          type="text"
                          value={act.value || ''}
                          onChange={(e) => updateAction(rule.id, i, { value: e.target.value })}
                          className="flex-1 px-2 py-1 text-xs rounded bg-aurora-bg border text-aurora-text"
                          style={{ borderColor: 'var(--aurora-border)' }}
                          placeholder={act.type === 'add-tag' ? 'tag name…' : 'collection id…'}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Read Later queue ──────────────────────────────────────────
function ReadLaterQueue() {
  const [items, setItems] = useState<ReadLaterItem[]>([]);

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <BookmarkPlus size={14} className="text-aurora-primary" />
        <span className="text-sm font-medium text-aurora-text">Read Later</span>
      </div>
      <p className="text-xs text-aurora-text-muted">
        Queue of bookmarks to read. Items with reminders will notify you.
      </p>
      {items.length === 0 ? (
        <div className="text-center py-4">
          <Clock size={20} className="text-aurora-text-muted mx-auto mb-1" />
          <p className="text-xs text-aurora-text-muted">
            Nothing queued. Right-click a bookmark → "Read later" to add.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {items.map((it) => (
            <div
              key={it.id}
              className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-aurora-surface-hover group"
            >
              <span className="text-xs text-aurora-text flex-1 aurora-truncate">
                {it.bookmarkId}
              </span>
              {it.remindAt && (
                <span className="text-2xs text-aurora-text-muted">
                  {new Date(it.remindAt).toLocaleDateString()}
                </span>
              )}
              <button
                onClick={() => removeItem(it.id)}
                className="hidden group-hover:block p-0.5 text-aurora-text-muted hover:text-aurora-error"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Combined export ──────────────────────────────────────────
export function WorkspacesSection() {
  return (
    <div className="space-y-6">
      <WorkspaceManager />
      <div className="h-px" style={{ backgroundColor: 'var(--aurora-border)' }} />
      <SmartRulesManager />
      <div className="h-px" style={{ backgroundColor: 'var(--aurora-border)' }} />
      <ReadLaterQueue />
    </div>
  );
}
