// ═══════════════════════════════════════════════════════════════
// Aurora — Stats Dashboard (Block D)
// Visual overview of bookmark collection
// ═══════════════════════════════════════════════════════════════

import { useState, useEffect, useMemo } from 'react';
import { BarChart3, TrendingUp, Tags, Globe, Star, Clock } from 'lucide-react';
import { useBookmarkStore } from '@/stores/bookmark-store';
import { useTagStore } from '@/stores/tag-store';
import { useCollectionStore } from '@/stores/collection-store';
import type { Bookmark } from '@/types';

// ── Stat card ─────────────────────────────────────────────────
function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = 'var(--aurora-primary)',
}: {
  icon: typeof BarChart3;
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}) {
  return (
    <div
      className="rounded-lg border p-3"
      style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
    >
      <div className="flex items-center gap-2 mb-2">
        <div
          className="w-7 h-7 rounded-md flex items-center justify-center"
          style={{ backgroundColor: color + '22' }}
        >
          <Icon size={14} style={{ color }} />
        </div>
        <span className="text-xs text-aurora-text-muted">{label}</span>
      </div>
      <p className="text-xl font-semibold text-aurora-text tabular-nums">{value}</p>
      {sub && <p className="text-2xs text-aurora-text-muted mt-0.5">{sub}</p>}
    </div>
  );
}

// ── Mini bar chart ────────────────────────────────────────────
function MiniBarChart({
  data,
  label,
}: {
  data: { label: string; value: number; color?: string }[];
  label: string;
}) {
  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <div
      className="rounded-lg border p-3"
      style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
    >
      <p className="text-xs text-aurora-text-muted mb-3">{label}</p>
      <div className="space-y-2">
        {data.map((d) => (
          <div key={d.label} className="flex items-center gap-2">
            <span className="text-2xs text-aurora-text-muted w-16 shrink-0 truncate text-right">
              {d.label}
            </span>
            <div className="flex-1 h-4 rounded-sm overflow-hidden" style={{ backgroundColor: 'var(--aurora-bg)' }}>
              <div
                className="h-full rounded-sm transition-all duration-300"
                style={{
                  width: `${(d.value / max) * 100}%`,
                  backgroundColor: d.color || 'var(--aurora-primary)',
                  minWidth: d.value > 0 ? '4px' : '0',
                }}
              />
            </div>
            <span className="text-2xs text-aurora-text-muted tabular-nums w-8">{d.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Activity heatmap (last 12 weeks) ──────────────────────────
function ActivityHeatmap({ bookmarks }: { bookmarks: Bookmark[] }) {
  const weeks = 12;
  const days = weeks * 7;
  const now = Date.now();
  const msPerDay = 86_400_000;

  // Count bookmarks per day
  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const bm of bookmarks) {
      const dayAgo = Math.floor((now - bm.createdAt) / msPerDay);
      if (dayAgo < days) {
        map.set(dayAgo, (map.get(dayAgo) || 0) + 1);
      }
    }
    return map;
  }, [bookmarks, now]);

  const maxCount = Math.max(...counts.values(), 1);

  // Build grid: 7 rows (Mon-Sun) × 12 cols (weeks)
  const cells: { dayAgo: number; count: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    for (let d = 6; d >= 0; d--) {
      const dayAgo = w * 7 + d;
      cells.push({ dayAgo, count: counts.get(dayAgo) || 0 });
    }
  }

  return (
    <div
      className="rounded-lg border p-3"
      style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
    >
      <p className="text-xs text-aurora-text-muted mb-2">Activity (last {weeks} weeks)</p>
      <div
        className="grid gap-[2px]"
        style={{ gridTemplateColumns: `repeat(${weeks}, 1fr)`, gridTemplateRows: 'repeat(7, 1fr)' }}
      >
        {cells.map((cell, i) => {
          const intensity = cell.count / maxCount;
          const opacity = cell.count === 0 ? 0.08 : 0.2 + intensity * 0.8;
          return (
            <div
              key={i}
              className="aspect-square rounded-[2px]"
              style={{ backgroundColor: `rgba(168, 230, 207, ${opacity})` }}
              title={`${cell.count} bookmark${cell.count !== 1 ? 's' : ''} · ${cell.dayAgo}d ago`}
            />
          );
        })}
      </div>
      <div className="flex justify-between mt-1">
        <span className="text-2xs text-aurora-text-muted">12w ago</span>
        <span className="text-2xs text-aurora-text-muted">Today</span>
      </div>
    </div>
  );
}

// ── Main stats section ─────────────────────────────────────────
export function StatsSection() {
  const bookmarks = useBookmarkStore((s) => s.bookmarks);
  const tags = useTagStore((s) => s.tags);
  const collections = useCollectionStore((s) => s.tree);

  const stats = useMemo(() => {
    const favorites = bookmarks.filter((b) => b.isFavorite).length;
    const withNotes = bookmarks.filter((b) => b.note).length;
    const withTags = bookmarks.filter((b) => b.tagIds.length > 0).length;

    // Type distribution
    const typeMap = new Map<string, number>();
    for (const bm of bookmarks) {
      typeMap.set(bm.type, (typeMap.get(bm.type) || 0) + 1);
    }

    // Top domains
    const domainMap = new Map<string, number>();
    for (const bm of bookmarks) {
      if (bm.domain) domainMap.set(bm.domain, (domainMap.get(bm.domain) || 0) + 1);
    }
    const topDomains = [...domainMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([label, value]) => ({ label, value }));

    // Top tags
    const tagCountMap = new Map<string, number>();
    for (const bm of bookmarks) {
      for (const tid of bm.tagIds) {
        tagCountMap.set(tid, (tagCountMap.get(tid) || 0) + 1);
      }
    }
    const topTags = [...tagCountMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([id, value]) => {
        const tag = tags.find((t) => t.id === id);
        return { label: tag?.name || id.slice(0, 8), value, color: tag?.color };
      });

    // Types chart
    const typeColors: Record<string, string> = {
      link: '#A8E6CF',
      article: '#88D4AB',
      image: '#FF8A3D',
      video: '#FF6B6B',
      document: '#6B88FF',
      note: '#C084FC',
    };
    const typeChart = [...typeMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value, color: typeColors[label] || '#888' }));

    // Per month (last 6 months)
    const monthMap = new Map<string, number>();
    for (const bm of bookmarks) {
      const d = new Date(bm.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(key, (monthMap.get(key) || 0) + 1);
    }
    const months = [...monthMap.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([label, value]) => ({
        label: new Date(label + '-01').toLocaleDateString('en', { month: 'short' }),
        value,
      }));

    return { favorites, withNotes, withTags, topDomains, topTags, typeChart, months };
  }, [bookmarks, tags]);

  return (
    <div className="space-y-4">
      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={BarChart3} label="Total bookmarks" value={bookmarks.length} />
        <StatCard icon={Star} label="Favorites" value={stats.favorites} color="#FFD700" />
        <StatCard icon={Tags} label="With tags" value={stats.withTags} sub={`${bookmarks.length > 0 ? Math.round((stats.withTags / bookmarks.length) * 100) : 0}% tagged`} color="#A8E6CF" />
        <StatCard icon={Globe} label="Unique domains" value={stats.topDomains.length > 0 ? new Set(bookmarks.map((b) => b.domain)).size : 0} color="#FF8A3D" />
      </div>

      {/* Activity heatmap */}
      <ActivityHeatmap bookmarks={bookmarks} />

      {/* Charts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {stats.typeChart.length > 0 && (
          <MiniBarChart data={stats.typeChart} label="By type" />
        )}
        {stats.months.length > 0 && (
          <MiniBarChart data={stats.months} label="By month" />
        )}
        {stats.topDomains.length > 0 && (
          <MiniBarChart data={stats.topDomains} label="Top domains" />
        )}
        {stats.topTags.length > 0 && (
          <MiniBarChart data={stats.topTags} label="Top tags" />
        )}
      </div>

      {/* Summary row */}
      <div
        className="rounded-lg border p-3 flex items-center gap-4 flex-wrap text-xs text-aurora-text-muted"
        style={{ backgroundColor: 'var(--aurora-surface)', borderColor: 'var(--aurora-border)' }}
      >
        <span>{collections.length} collections</span>
        <span>·</span>
        <span>{tags.length} tags</span>
        <span>·</span>
        <span>{stats.withNotes} with notes</span>
      </div>
    </div>
  );
}
