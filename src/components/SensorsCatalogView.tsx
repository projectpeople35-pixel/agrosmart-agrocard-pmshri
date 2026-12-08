import React, { useMemo, useState } from 'react';
import {
  Cpu,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Check,
} from 'lucide-react';
import {
  SENSOR_CATALOG_CATEGORIES,
  SENSOR_HARDWARE_CATALOG,
} from '../data/agrosmart';
import type { TranslateFn } from './AuthAndPhoneViews';
import type { SensorCategory } from '../types/agrosmart';

interface SensorsCatalogViewProps {
  t: TranslateFn;
  onOpenWiringModal: () => void;
}

const DEFAULT_QUANTITIES: Record<string, number> = Object.fromEntries(
  SENSOR_HARDWARE_CATALOG.map((item) => [item.id, 1])
);

export function SensorsCatalogView({ t, onOpenWiringModal }: SensorsCatalogViewProps) {
  const [category, setCategory] = useState<SensorCategory>('All');
  const [quantities, setQuantities] = useState<Record<string, number>>(DEFAULT_QUANTITIES);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const filteredSensors = useMemo(() => {
    if (category === 'All') return SENSOR_HARDWARE_CATALOG;
    return SENSOR_HARDWARE_CATALOG.filter((item) => item.category === category);
  }, [category]);

  const includedItems = useMemo(
    () =>
      SENSOR_HARDWARE_CATALOG.map((item) => ({
        ...item,
        qty: quantities[item.id] ?? 0,
        subtotal: item.priceInr * (quantities[item.id] ?? 0),
      })).filter((item) => item.qty > 0),
    [quantities]
  );

  const totalUnits = useMemo(
    () => includedItems.reduce((sum, item) => sum + item.qty, 0),
    [includedItems]
  );

  const totalPriceInr = useMemo(
    () => includedItems.reduce((sum, item) => sum + item.subtotal, 0),
    [includedItems]
  );

  const defaultKitTotal = useMemo(
    () => SENSOR_HARDWARE_CATALOG.reduce((sum, item) => sum + item.priceInr, 0),
    []
  );

  const updateQty = (id: string, nextQty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(25, nextQty)),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Kit Total Summary */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
              {t('sensorsHeaderTag')}
            </p>
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-balance">
              <ShoppingBag className="w-6 h-6 text-[#10B981]" />
              {t('sensorsTitle')}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              {t('sensorsDesc')}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 dark:bg-[#0A0F0D] px-5 py-4 min-w-[260px] flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>{t('selectedModules')} ({includedItems.length}/{SENSOR_HARDWARE_CATALOG.length})</span>
              <span className="font-mono tabular-nums">{totalUnits}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
                {t('totalPrice')}
              </span>
              <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                ₹{totalPriceInr.toLocaleString('en-IN')}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-emerald-200 dark:border-emerald-900/40">
              <button
                type="button"
                onClick={() => setQuantities(DEFAULT_QUANTITIES)}
                className="text-xs font-semibold text-emerald-700 dark:text-[#10B981] hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" /> {t('resetKit')} (₹{defaultKitTotal.toLocaleString('en-IN')})
              </button>
              <button
                type="button"
                onClick={onOpenWiringModal}
                className="text-xs font-semibold text-cyan-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Cpu className="w-3 h-3" /> {t('wiringPins')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {SENSOR_CATALOG_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#10B981] text-slate-950'
                  : 'border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] text-slate-600 dark:text-slate-300 hover:border-[#10B981]'
              }`}
            >
              {cat === 'All' ? t('catAll') : cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() =>
            setQuantities(
              Object.fromEntries(
                SENSOR_HARDWARE_CATALOG.map((item) => [item.id, includedItems.length === SENSOR_HARDWARE_CATALOG.length ? 0 : 1])
              )
            )
          }
          className="px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          {includedItems.length === SENSOR_HARDWARE_CATALOG.length ? t('clearAll') : t('includeAllSensors')}
        </button>
      </div>

      {/* Sensor Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredSensors.map((item) => {
          const qty = quantities[item.id] ?? 0;
          const isIncluded = qty > 0;
          const hasFailed = Boolean(imgFailed[item.id]);

          return (
            <article
              key={item.id}
              className={`rounded-xl border overflow-hidden flex flex-col justify-between bg-white dark:bg-[#121A16] transition-all duration-200 hover:-translate-y-0.5 ${
                isIncluded
                  ? 'border-[#10B981]/60'
                  : 'border-emerald-200 dark:border-emerald-900/40 opacity-85'
              }`}
            >
              <div>
                {/* 4:3 Studio Product Image */}
                <div className="aspect-[4/3] w-full bg-[#0A0F0D] overflow-hidden relative border-b border-emerald-100 dark:border-emerald-900/40">
                  {hasFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-emerald-950/80 to-slate-950 p-4 text-center">
                      <Cpu className="w-10 h-10 text-[#10B981]" />
                      <span className="text-xs font-medium text-slate-300">{item.name}</span>
                    </div>
                  ) : (
                    <img
                      src={item.imageUrl}
                      alt={`${item.name} — ${item.model}`}
                      referrerPolicy="no-referrer"
                      onError={() => setImgFailed((prev) => ({ ...prev, [item.id]: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                {/* Metadata & Details */}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {item.category} · {item.parameter}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, isIncluded ? 0 : 1)}
                      className={`inline-flex items-center gap-1 font-semibold cursor-pointer whitespace-nowrap ${
                        isIncluded ? 'text-emerald-700 dark:text-[#10B981]' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {isIncluded && <Check className="w-3.5 h-3.5" />}
                      {isIncluded ? t('inKit') : t('excluded')}
                    </button>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {item.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.model}</p>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.description}
                  </p>

                  <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    {t('pinLabel')}: {item.pin}
                  </p>
                </div>
              </div>

              {/* Price, Qty Stepper & Amazon Link */}
              <div className="px-5 pb-5 pt-3 border-t border-emerald-100 dark:border-emerald-900/30 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t('approxUnitPrice')}</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-[#10B981]">
                      ₹{item.priceInr.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="inline-flex items-center rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, qty - 1)}
                      aria-label={`Decrease quantity of ${item.name}`}
                      className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#10B981] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-2.5 text-xs font-mono font-bold tabular-nums min-w-[28px] text-center">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, qty + 1)}
                      aria-label={`Increase quantity of ${item.name}`}
                      className="p-2 text-slate-600 dark:text-slate-300 hover:text-[#10B981] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <a
                  href={item.amazonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                >
                  <span>{t('viewOnAmazon')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </div>

      {/* Itemized Total Price Breakdown Table */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-bold">{t('costBreakdownTitle')}</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t('costBreakdownDesc')}
            </p>
          </div>
          <span className="text-lg font-bold font-mono tabular-nums text-[#10B981]">
            {t('totalPrice')}: ₹{totalPriceInr.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-emerald-200 dark:border-emerald-900/50 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">{t('sensorModuleCol')}</th>
                <th className="py-2.5 pr-3 font-semibold">{t('parameterCol')}</th>
                <th className="py-2.5 pr-3 font-semibold text-right">{t('unitPriceCol')}</th>
                <th className="py-2.5 pr-3 font-semibold text-right">{t('qtyCol')}</th>
                <th className="py-2.5 pr-3 font-semibold text-right">{t('subtotalCol')}</th>
                <th className="py-2.5 font-semibold text-right">{t('amazonCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/30">
              {SENSOR_HARDWARE_CATALOG.map((item) => {
                const qty = quantities[item.id] ?? 0;
                const subtotal = item.priceInr * qty;
                return (
                  <tr key={item.id} className={qty === 0 ? 'opacity-45' : ''}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                      {item.name}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-400">{item.parameter}</td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      ₹{item.priceInr.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">{qty}</td>
                    <td className="py-2.5 pr-3 text-right font-mono font-semibold tabular-nums text-emerald-700 dark:text-[#10B981]">
                      ₹{subtotal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 text-right">
                      <a
                        href={item.amazonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-cyan-700 dark:text-cyan-400 hover:underline whitespace-nowrap"
                      >
                        Amazon <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-emerald-200 dark:border-emerald-900/50">
                <td colSpan={3} className="py-3 pr-3 font-bold text-sm text-slate-900 dark:text-white">
                  {t('grandTotal')} ({totalUnits})
                </td>
                <td className="py-3 pr-3 text-right font-mono font-bold tabular-nums">{totalUnits}</td>
                <td className="py-3 pr-3 text-right font-mono font-bold text-base tabular-nums text-[#10B981]">
                  ₹{totalPriceInr.toLocaleString('en-IN')}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
