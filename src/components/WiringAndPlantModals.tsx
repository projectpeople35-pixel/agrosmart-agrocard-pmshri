import React, { useEffect, useRef, useState } from 'react';
import { Cpu, ImagePlus, Loader2, Sparkles, X } from 'lucide-react';
import {
  CATEGORY_DEFAULT_RANGES,
  PLANT_CATEGORIES,
  WIRING_CONNECTIONS,
  lookupBotanicalByName,
} from '../data/agrosmart';
import { readAndResizeImageFile } from '../utils/imageUpload';
import { apiFetchJson } from '../utils/apiClient';
import type { TranslateFn } from './AuthAndPhoneViews';
import type { PlantProfile } from '../types/agrosmart';

interface WiringModalProps {
  open: boolean;
  t: TranslateFn;
  onClose: () => void;
}

export function HardwareWiringModal({ open, t, onClose }: WiringModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Hardware Wiring Guide"
    >
      <div className="w-full max-w-3xl rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] text-slate-900 dark:text-slate-100 p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-emerald-100 dark:border-emerald-900/40">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-[#10B981]" />
            <h3 className="text-lg font-bold">{t('wiringModalTitle')}</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            aria-label="Close hardware wiring modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-emerald-200 dark:border-emerald-900/50 text-[#10B981]">
                <th className="py-2.5 pr-3 font-semibold">{t('sensorModuleCol')}</th>
                <th className="py-2.5 pr-3 font-semibold">{t('esp32PinCol')}</th>
                <th className="py-2.5 pr-3 font-semibold">{t('arduinoPinCol')}</th>
                <th className="py-2.5 font-semibold">{t('powerCol')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/30">
              {WIRING_CONNECTIONS.map((row) => (
                <tr key={row.module} className="hover:bg-emerald-50/60 dark:hover:bg-emerald-950/20">
                  <td className="py-2.5 pr-3 font-medium">{row.module}</td>
                  <td className="py-2.5 pr-3 font-mono text-emerald-700 dark:text-emerald-400">{row.esp32}</td>
                  <td className="py-2.5 pr-3 font-mono text-cyan-700 dark:text-cyan-400">{row.arduino}</td>
                  <td className="py-2.5 text-slate-600 dark:text-slate-400">{row.power}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 pt-4 border-t border-emerald-100 dark:border-emerald-900/40 space-y-2 text-xs text-slate-600 dark:text-slate-300">
          <p>
            <strong className="text-slate-900 dark:text-white">Breadboard &amp; Jumper Wire Connections:</strong>{' '}
            Mount the ESP32 or route Arduino UNO <code className="font-mono">3.3V / 5V</code> and <code className="font-mono">GND</code> to the 830-point breadboard <code className="font-mono">+</code> and <code className="font-mono">-</code> power rails using <strong className="text-slate-900 dark:text-white">Male-to-Male (M-M)</strong> jumper wires. Connect sensor modules and the 5V relay via <strong className="text-slate-900 dark:text-white">Male-to-Female (M-F)</strong> or <strong className="text-slate-900 dark:text-white">Female-to-Female (F-F)</strong> Dupont leads so all sensors share a common ground.
          </p>
          <p>
            <strong className="text-slate-900 dark:text-white">Serial Packet Format (9600 / 115200 baud):</strong>{' '}
            <code className="font-mono text-emerald-700 dark:text-[#10B981] bg-emerald-50 dark:bg-[#0A0F0D] px-2 py-0.5 rounded">
              MOIST:64,TEMP:24.2,HUM:62,LUX:36558,PH:6.5,EC:1.8
            </code>
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            Browser Web Bluetooth connects to BLE GATT UART services (ESP32 Nordic UART or HM-10 / HC-06 BLE bridge modules).
            Supported commands from dashboard: <code className="font-mono">STATUS</code>, <code className="font-mono">PUMP_ON</code>,{' '}
            <code className="font-mono">PUMP_OFF</code>, and <code className="font-mono">AUTO</code>.
          </p>
        </div>
      </div>
    </div>
  );
}

interface AddPlantModalProps {
  open: boolean;
  authToken: string;
  monthlyPlantsAdded: number;
  plantLimit: number;
  monthlyAgroCard: number;
  t: TranslateFn;
  onClose: () => void;
  onAddPlant: (plant: PlantProfile) => Promise<void>;
}

const INITIAL_FORM = {
  name: '',
  scientific: '',
  category: 'Vegetable' as PlantProfile['category'],
  moistureMin: 50,
  moistureMax: 70,
  tempMin: 18,
  tempMax: 28,
  humidityMin: 45,
  humidityMax: 75,
  luxMin: 15000,
  luxMax: 40000,
  phMin: 6.0,
  phMax: 7.0,
  ecMin: 1.0,
  ecMax: 2.0,
  fact: '',
  imageUrl: '',
};

const VALID_CATEGORIES = new Set<PlantProfile['category']>([
  'Vegetable',
  'Herb',
  'Flowering',
  'Indoor Foliage',
  'Medicinal',
  'Succulent',
]);

export function AddCustomPlantModal({
  open,
  authToken,
  monthlyPlantsAdded,
  plantLimit,
  monthlyAgroCard,
  t,
  onClose,
  onAddPlant,
}: AddPlantModalProps) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [manualScientific, setManualScientific] = useState(false);
  const [manualRanges, setManualRanges] = useState(false);
  const [lookupStatus, setLookupStatus] = useState<string>('');
  const [lookingUp, setLookingUp] = useState(false);
  const [imageError, setImageError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const latestNameRef = useRef('');
  const limitReached = monthlyPlantsAdded >= plantLimit;

  const applyCategoryRanges = (cat: PlantProfile['category']) => {
    const r = CATEGORY_DEFAULT_RANGES[cat];
    return {
      moistureMin: r.moisture[0],
      moistureMax: r.moisture[1],
      tempMin: r.temp[0],
      tempMax: r.temp[1],
      humidityMin: r.humidity[0],
      humidityMax: r.humidity[1],
      luxMin: r.lux[0],
      luxMax: r.lux[1],
      phMin: r.ph[0],
      phMax: r.ph[1],
      ecMin: r.ec[0],
      ecMax: r.ec[1],
    };
  };

  const handlePlantPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    try {
      const dataUrl = await readAndResizeImageFile(file, 480);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const runBotanicalLookup = async (rawName: string, force = false) => {
    const query = rawName.trim();
    if (query.length < 2) return;

    const localMatch = lookupBotanicalByName(query);
    if (localMatch) {
      setForm((prev) => ({
        ...prev,
        scientific: localMatch.scientific,
        category: localMatch.category,
        fact: prev.fact.trim() && !force ? prev.fact : localMatch.fact,
        moistureMin: localMatch.moisture[0],
        moistureMax: localMatch.moisture[1],
        tempMin: localMatch.temp[0],
        tempMax: localMatch.temp[1],
        humidityMin: localMatch.humidity[0],
        humidityMax: localMatch.humidity[1],
        luxMin: localMatch.lux[0],
        luxMax: localMatch.lux[1],
        phMin: localMatch.ph[0],
        phMax: localMatch.ph[1],
        ecMin: localMatch.ec[0],
        ecMax: localMatch.ec[1],
      }));
      setManualRanges(false);
      setLookupStatus(`Auto-filled: ${localMatch.scientific}`);
      return;
    }

    if (query.length < 3) return;
    setLookingUp(true);
    setLookupStatus('Looking up botanical ranges & scientific name...');

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await apiFetchJson<{
        scientific?: string;
        category?: PlantProfile['category'];
        fact?: string;
        moistureMin?: number;
        moistureMax?: number;
        tempMin?: number;
        tempMax?: number;
        humidityMin?: number;
        humidityMax?: number;
        luxMin?: number;
        luxMax?: number;
        phMin?: number;
        phMax?: number;
        ecMin?: number;
        ecMax?: number;
      }>('/api/plant-lookup', {
        method: 'POST',
        headers,
        body: JSON.stringify({ plantName: query }),
      });

      if (!res.ok) {
        setForm((prev) => ({
          ...prev,
          ...(manualRanges && !force ? {} : applyCategoryRanges(prev.category)),
        }));
        setLookupStatus('Calibrated ranges filled by category. Enter scientific name or edit ranges if needed.');
        return;
      }

      const data = res.data;
      if (latestNameRef.current.trim().toLowerCase() !== query.toLowerCase() && !force) {
        return;
      }

      const scientificTrimmed = typeof data?.scientific === 'string' ? data.scientific.trim() : '';
      if (scientificTrimmed) {
        const nextCategory =
          data.category && VALID_CATEGORIES.has(data.category)
            ? data.category
            : undefined;
        setForm((prev) => {
          const catFallback = CATEGORY_DEFAULT_RANGES[nextCategory ?? prev.category];
          return {
            ...prev,
            scientific: scientificTrimmed,
            ...(nextCategory ? { category: nextCategory } : {}),
            ...(typeof data.fact === 'string' && data.fact.trim() ? { fact: data.fact.trim() } : {}),
            moistureMin: typeof data.moistureMin === 'number' ? data.moistureMin : catFallback.moisture[0],
            moistureMax: typeof data.moistureMax === 'number' ? data.moistureMax : catFallback.moisture[1],
            tempMin: typeof data.tempMin === 'number' ? data.tempMin : catFallback.temp[0],
            tempMax: typeof data.tempMax === 'number' ? data.tempMax : catFallback.temp[1],
            humidityMin: typeof data.humidityMin === 'number' ? data.humidityMin : catFallback.humidity[0],
            humidityMax: typeof data.humidityMax === 'number' ? data.humidityMax : catFallback.humidity[1],
            luxMin: typeof data.luxMin === 'number' ? data.luxMin : catFallback.lux[0],
            luxMax: typeof data.luxMax === 'number' ? data.luxMax : catFallback.lux[1],
            phMin: typeof data.phMin === 'number' ? data.phMin : catFallback.ph[0],
            phMax: typeof data.phMax === 'number' ? data.phMax : catFallback.ph[1],
            ecMin: typeof data.ecMin === 'number' ? data.ecMin : catFallback.ec[0],
            ecMax: typeof data.ecMax === 'number' ? data.ecMax : catFallback.ec[1],
          };
        });
        setManualRanges(false);
        setLookupStatus(`Auto-filled: ${scientificTrimmed}`);
      }
    } catch {
      setForm((prev) => ({
        ...prev,
        ...(manualRanges && !force ? {} : applyCategoryRanges(prev.category)),
      }));
      setLookupStatus('');
    } finally {
      setLookingUp(false);
    }
  };

  useEffect(() => {
    latestNameRef.current = form.name;
    if (!open || manualScientific) return;

    const trimmed = form.name.trim();
    if (!trimmed) {
      setForm((prev) => ({ ...prev, scientific: '' }));
      setLookupStatus('');
      return;
    }

    const localMatch = lookupBotanicalByName(trimmed);
    if (localMatch) {
      setForm((prev) => ({
        ...prev,
        scientific: localMatch.scientific,
        category: localMatch.category,
        fact: localMatch.fact,
        moistureMin: localMatch.moisture[0],
        moistureMax: localMatch.moisture[1],
        tempMin: localMatch.temp[0],
        tempMax: localMatch.temp[1],
        humidityMin: localMatch.humidity[0],
        humidityMax: localMatch.humidity[1],
        luxMin: localMatch.lux[0],
        luxMax: localMatch.lux[1],
        phMin: localMatch.ph[0],
        phMax: localMatch.ph[1],
        ecMin: localMatch.ec[0],
        ecMax: localMatch.ec[1],
      }));
      setManualRanges(false);
      setLookupStatus(`Auto-filled: ${localMatch.scientific}`);
      return;
    }

    if (trimmed.length < 3) {
      setLookupStatus('');
      return;
    }

    const timer = setTimeout(() => {
      void runBotanicalLookup(trimmed);
    }, 500);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.name, manualScientific, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitError('');
    setSubmitting(true);
    const id = `${form.name.trim().toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`;
    try {
      await onAddPlant({
        id,
        name: form.name.trim(),
        scientific: form.scientific.trim() || 'Custom botanical cultivar',
        category: form.category,
        moisture: [Math.min(form.moistureMin, form.moistureMax), Math.max(form.moistureMin, form.moistureMax)],
        temp: [Math.min(form.tempMin, form.tempMax), Math.max(form.tempMin, form.tempMax)],
        humidity: [Math.min(form.humidityMin, form.humidityMax), Math.max(form.humidityMin, form.humidityMax)],
        lux: [Math.min(form.luxMin, form.luxMax), Math.max(form.luxMin, form.luxMax)],
        ph: [Math.min(form.phMin, form.phMax), Math.max(form.phMin, form.phMax)],
        ec: [Math.min(form.ecMin, form.ecMax), Math.max(form.ecMin, form.ecMax)],
        fact: form.fact.trim() || 'Custom plant profile monitored via AGROSMART V2.5.',
        ...(form.imageUrl ? { imageUrl: form.imageUrl } : {}),
      });
      setForm(INITIAL_FORM);
      setManualScientific(false);
      setLookupStatus('');
      setImageError('');
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to enroll plant.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-[#10B981]';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom Plant"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-lg rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] text-slate-900 dark:text-slate-100 p-6 space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
      >
        <div className="flex items-center justify-between pb-3 border-b border-emerald-100 dark:border-emerald-900/40">
          <div>
            <h3 className="text-lg font-bold">{t('addCustomPlantTitle')}</h3>
            <p className="text-[11px] text-emerald-700 dark:text-[#10B981] font-semibold mt-0.5 tabular-nums">
              +20 AgroCard · {t('agroCardPlantSlotsLabel')}: {monthlyPlantsAdded}/{plantLimit} · AgroCard: {monthlyAgroCard}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {(limitReached || submitError) && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
            {submitError || t('plantLimitReachedMsg', { limit: plantLimit })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t('plantNameLabel')}
            </label>
            <input
              required
              placeholder="e.g., Hibiscus, Mango, Neem"
              value={form.name}
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
              }}
              className={inputCls}
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                {t('scientificNameAutoLabel')}
              </label>
              <button
                type="button"
                disabled={lookingUp || form.name.trim().length < 2}
                onClick={() => {
                  setManualScientific(false);
                  void runBotanicalLookup(form.name, true);
                }}
                className="text-[11px] font-semibold text-[#10B981] hover:underline disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
              >
                {lookingUp ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3" />
                )}
                {t('autoFillBtn')}
              </button>
            </div>
            <input
              placeholder="Auto-fills from plant name..."
              value={form.scientific}
              onChange={(e) => {
                const val = e.target.value;
                setManualScientific(val.trim().length > 0);
                setForm({ ...form, scientific: val });
              }}
              className={`${inputCls} italic`}
            />
          </div>

          {lookupStatus && (
            <p className="sm:col-span-2 text-xs text-emerald-700 dark:text-[#10B981] flex items-center gap-1.5">
              {lookingUp && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />}
              <span>{lookupStatus}</span>
            </p>
          )}

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t('categoryLabel')}
            </label>
            <select
              value={form.category}
              onChange={(e) => {
                const nextCat = e.target.value as PlantProfile['category'];
                setForm((prev) => ({
                  ...prev,
                  category: nextCat,
                  ...(manualRanges ? {} : applyCategoryRanges(nextCat)),
                }));
              }}
              className={inputCls}
            >
              {PLANT_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t('addPlantImageOptional')}
            </label>
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {form.imageUrl ? (
                  <img
                    src={form.imageUrl}
                    alt={form.name || 'Custom plant'}
                    className="w-12 h-12 rounded-lg object-cover border border-[#10B981]/50 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-lg border border-dashed border-emerald-400 dark:border-emerald-700 flex items-center justify-center text-[#10B981] shrink-0">
                    <ImagePlus className="w-5 h-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {form.imageUrl ? form.name || 'Plant Photo' : t('addPlantImageOptional')}
                  </p>
                  {imageError && <p className="text-[11px] text-rose-500">{imageError}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  <ImagePlus className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>{t('choosePhotoBtn')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePlantPhotoChange(e)}
                    className="sr-only"
                  />
                </label>
                {form.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                    className="px-2.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs font-semibold cursor-pointer"
                  >
                    {t('removeImageBtn')}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2 flex items-center justify-between pt-1">
            <span className="text-[11px] font-semibold text-emerald-700 dark:text-[#10B981]">
              {manualRanges ? 'Custom Ranges' : 'Auto-Filled Target Ranges'}
            </span>
            {manualRanges && form.name.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setManualRanges(false);
                  void runBotanicalLookup(form.name, true);
                }}
                className="text-[11px] font-semibold text-[#10B981] hover:underline cursor-pointer"
              >
                {t('autoFillBtn')}
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Moisture Min–Max (%)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.moistureMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, moistureMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={form.moistureMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, moistureMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Temperature Min–Max (°C)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.tempMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, tempMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={form.tempMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, tempMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Humidity Min–Max (%)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.humidityMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, humidityMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={form.humidityMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, humidityMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Sunlight Min–Max (Lux)</label>
            <div className="flex gap-2">
              <input
                type="number"
                value={form.luxMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, luxMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                value={form.luxMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, luxMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Soil pH Min–Max</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={form.phMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, phMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                step="0.1"
                value={form.phMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, phMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">Soil EC Min–Max (mS/cm)</label>
            <div className="flex gap-2">
              <input
                type="number"
                step="0.1"
                value={form.ecMin}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, ecMin: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
              <input
                type="number"
                step="0.1"
                value={form.ecMax}
                onChange={(e) => {
                  setManualRanges(true);
                  setForm({ ...form, ecMax: Number(e.target.value) });
                }}
                className={`${inputCls} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">{t('botanicalFactLabel')}</label>
            <textarea
              placeholder="Interesting plant biology fact..."
              value={form.fact}
              onChange={(e) => setForm({ ...form, fact: e.target.value })}
              rows={2}
              className={inputCls}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 text-sm font-medium cursor-pointer"
          >
            {t('cancelBtn')}
          </button>
          <button
            type="submit"
            disabled={limitReached || submitting}
            className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-55 text-slate-950 font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {t('saveMonitorBtn')}
          </button>
        </div>
      </form>
    </div>
  );
}
