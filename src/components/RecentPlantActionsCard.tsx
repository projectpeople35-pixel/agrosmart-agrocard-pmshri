import React, { useState } from 'react';
import {
  History,
  Sprout,
  Coins,
  Sparkles,
  Droplets,
  CheckCircle2,
  FileBarChart2,
  Bluetooth,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { TranslateFn } from './AuthAndPhoneViews';
import type {
  PlantActionCategory,
  PlantActionEntry,
  PlantProfile,
} from '../types/agrosmart';

interface RecentPlantActionsCardProps {
  actions: PlantActionEntry[];
  activePlant: PlantProfile;
  onClearActions: () => void;
  onSelectPlant?: (plantId: string) => void;
  t: TranslateFn;
}

const CATEGORY_STYLE: Record<
  PlantActionCategory,
  {
    icon: React.ComponentType<{ className?: string }>;
    badgeCls: string;
    iconBoxCls: string;
  }
> = {
  monitoring: {
    icon: Sprout,
    badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-[#10B981] border-emerald-500/30',
    iconBoxCls: 'bg-emerald-500/15 text-[#10B981]',
  },
  enrollment: {
    icon: Coins,
    badgeCls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    iconBoxCls: 'bg-amber-500/15 text-amber-500 dark:text-amber-400',
  },
  growth: {
    icon: Sparkles,
    badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    iconBoxCls: 'bg-emerald-500/15 text-emerald-500 dark:text-emerald-400',
  },
  irrigation: {
    icon: Droplets,
    badgeCls: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
    iconBoxCls: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
  },
  detector: {
    icon: CheckCircle2,
    badgeCls: 'bg-teal-500/15 text-teal-700 dark:text-teal-300 border-teal-500/30',
    iconBoxCls: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
  },
  report: {
    icon: FileBarChart2,
    badgeCls: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30',
    iconBoxCls: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  },
  bluetooth: {
    icon: Bluetooth,
    badgeCls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    iconBoxCls: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
};

export function RecentPlantActionsCard({
  actions,
  activePlant,
  onClearActions,
  onSelectPlant,
  t,
}: RecentPlantActionsCardProps) {
  const [filterScope, setFilterScope] = useState<'all' | 'current'>('all');
  const [showAll, setShowAll] = useState(false);

  const categoryLabel = (category: PlantActionCategory) => {
    switch (category) {
      case 'monitoring':
        return t('actionCatMonitoring');
      case 'enrollment':
        return t('actionCatEnrollment');
      case 'growth':
        return t('actionCatGrowth');
      case 'irrigation':
        return t('actionCatIrrigation');
      case 'detector':
        return t('actionCatDetector');
      case 'report':
        return t('actionCatReport');
      case 'bluetooth':
        return t('actionCatBluetooth');
    }
  };

  const filtered =
    filterScope === 'current'
      ? actions.filter((a) => a.plantId === activePlant.id)
      : actions;

  const visibleActions = showAll ? filtered : filtered.slice(0, 5);

  return (
    <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-4 sm:p-5 space-y-3.5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#10B981] shrink-0" />
            <h3 className="text-sm font-bold tracking-tight">{t('recentActionsTitle')}</h3>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-mono tabular-nums font-bold text-emerald-700 dark:text-[#10B981]">
              {filtered.length}
            </span>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t('recentActionsDesc')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex p-0.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
            <button
              type="button"
              onClick={() => setFilterScope('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                filterScope === 'all'
                  ? 'bg-[#10B981] text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('recentActionsAllTab')}
            </button>
            <button
              type="button"
              onClick={() => setFilterScope('current')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                filterScope === 'current'
                  ? 'bg-[#10B981] text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t('recentActionsCurrentTab', { plant: activePlant.name })}
            </button>
          </div>

          {actions.length > 0 && (
            <button
              type="button"
              onClick={onClearActions}
              className="px-2.5 py-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('recentActionsClear')}</span>
            </button>
          )}
        </div>
      </div>

      {visibleActions.length === 0 ? (
        <div className="rounded-lg border border-dashed border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] px-4 py-4 text-xs text-slate-600 dark:text-slate-400">
          {t('recentActionsEmpty')}
        </div>
      ) : (
        <div className="divide-y divide-emerald-100 dark:divide-emerald-900/40 rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
          {visibleActions.map((action) => {
            const meta = CATEGORY_STYLE[action.category];
            const Icon = meta.icon;
            return (
              <div
                key={action.id}
                className="px-3.5 py-2.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${meta.iconBoxCls}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {action.title}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${meta.badgeCls}`}
                      >
                        {categoryLabel(action.category)}
                      </span>
                      {action.plantName && (
                        <button
                          type="button"
                          onClick={() => onSelectPlant?.(action.plantId)}
                          className="text-[11px] font-semibold text-emerald-700 dark:text-[#10B981] hover:underline cursor-pointer"
                        >
                          {action.plantName}
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                      {action.detail}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0 pt-0.5">
                  {action.time}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length > 5 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowAll((s) => !s)}
            className="text-xs font-semibold text-emerald-700 dark:text-[#10B981] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            {showAll ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>{t('recentActionsShowLess')}</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>{t('recentActionsShowMore', { count: filtered.length })}</span>
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
