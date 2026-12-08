import React from 'react';
import {
  Sliders,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { getGrade, scoreParameter } from '../data/agrosmart';
import type { TranslateFn } from './AuthAndPhoneViews';
import type { DiagnosticItem, LanguageOption, PlantProfile, SensorReadings } from '../types/agrosmart';

interface StudentSimulationLabViewProps {
  activePlant: PlantProfile;
  liveSensors: SensorReadings;
  simSensors: SensorReadings;
  setSimSensors: React.Dispatch<React.SetStateAction<SensorReadings>>;
  healthMetrics: {
    total: number;
    moisture: number;
    lux: number;
    temp: number;
    humidity: number;
    ph: number;
    ec: number;
  };
  diagnostics: DiagnosticItem[];
  currentLang: LanguageOption;
  t: TranslateFn;
}

export function StudentSimulationLabView({
  activePlant,
  liveSensors,
  simSensors,
  setSimSensors,
  healthMetrics,
  diagnostics,
  currentLang,
  t,
}: StudentSimulationLabViewProps) {
  const grade = getGrade(healthMetrics.total);
  const allNormal = diagnostics.every((d) => d.ok);

  const mid = ([min, max]: [number, number], decimals = 1) =>
    Number(((min + max) / 2).toFixed(decimals));

  const applyOptimalPreset = () => {
    setSimSensors({
      moisture: mid(activePlant.moisture, 0),
      temp: mid(activePlant.temp, 1),
      humidity: mid(activePlant.humidity, 0),
      lux: mid(activePlant.lux, 0),
      ph: mid(activePlant.ph, 1),
      ec: mid(activePlant.ec, 1),
    });
  };

  const presets: Array<{ label: string; apply: () => void }> = [
    { label: t('scenarioOptimal'), apply: applyOptimalPreset },
    {
      label: t('scenarioDrought'),
      apply: () =>
        setSimSensors((p) => ({
          ...p,
          moisture: Math.max(8, activePlant.moisture[0] - 25),
          humidity: Math.max(15, activePlant.humidity[0] - 20),
        })),
    },
    {
      label: t('scenarioHeatwave'),
      apply: () =>
        setSimSensors((p) => ({
          ...p,
          temp: Math.min(48, activePlant.temp[1] + 10),
          lux: Math.min(78000, activePlant.lux[1] + 18000),
        })),
    },
    {
      label: t('scenarioAcidic'),
      apply: () =>
        setSimSensors((p) => ({
          ...p,
          ph: Math.max(4.0, Number((activePlant.ph[0] - 1.5).toFixed(1))),
        })),
    },
    {
      label: t('scenarioSalt'),
      apply: () =>
        setSimSensors((p) => ({
          ...p,
          ec: Math.min(4.8, Number((activePlant.ec[1] + 1.8).toFixed(1))),
        })),
    },
    {
      label: t('scenarioLowSun'),
      apply: () =>
        setSimSensors((p) => ({
          ...p,
          lux: Math.max(1200, Math.round(activePlant.lux[0] * 0.25)),
        })),
    },
  ];

  const sliders: Array<{
    key: keyof SensorReadings;
    label: string;
    target: string;
    min: number;
    max: number;
    step: number;
    unit: string;
  }> = [
    {
      key: 'moisture',
      label: t('metricMoisture'),
      target: `${activePlant.moisture[0]}–${activePlant.moisture[1]}%`,
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
    },
    {
      key: 'temp',
      label: t('metricTemp'),
      target: `${activePlant.temp[0]}–${activePlant.temp[1]}°C`,
      min: 0,
      max: 50,
      step: 0.5,
      unit: '°C',
    },
    {
      key: 'humidity',
      label: t('metricHumidity'),
      target: `${activePlant.humidity[0]}–${activePlant.humidity[1]}%`,
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
    },
    {
      key: 'lux',
      label: t('metricLux'),
      target: `${activePlant.lux[0].toLocaleString()}–${activePlant.lux[1].toLocaleString()} Lux`,
      min: 0,
      max: 80000,
      step: 500,
      unit: ' Lux',
    },
    {
      key: 'ph',
      label: t('metricPh'),
      target: `${activePlant.ph[0]}–${activePlant.ph[1]}`,
      min: 3.5,
      max: 9.5,
      step: 0.1,
      unit: '',
    },
    {
      key: 'ec',
      label: t('metricEc'),
      target: `${activePlant.ec[0]}–${activePlant.ec[1]} mS/cm`,
      min: 0.1,
      max: 5.0,
      step: 0.1,
      unit: ' mS/cm',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
            <span className="text-emerald-700 dark:text-[#10B981]">{t('interactiveLab')}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className={allNormal ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {t('statusLabel')}: {allNormal ? currentLang.normal : currentLang.attention}
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight mt-1 flex items-center gap-2">
            <Sliders className="w-6 h-6 text-[#10B981]" />
            {t('simLabTitle', { plant: activePlant.name })}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {t('simLabDesc', { plant: activePlant.name })}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <div className="px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-right">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('simulatedHealth')}</p>
            <p className="text-xl font-bold font-mono tabular-nums text-[#10B981]">
              {healthMetrics.total} / 100{' '}
              <span className={`text-xs ml-1 ${grade.color}`}>{grade.label}</span>
            </p>
          </div>

          <button
            onClick={() => setSimSensors({ ...liveSensors })}
            className="px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#10B981]" /> {t('resetToLive')}
          </button>
        </div>
      </section>

      {/* Scenario Presets */}
      <section className="space-y-2">
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">{t('quickStressScenarios')}</p>
        <div className="flex flex-wrap gap-2">
          {presets.map((preset) => (
            <button
              key={preset.label}
              onClick={preset.apply}
              className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold cursor-pointer transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </section>

      {/* 6 Interactive Parameter Sliders */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sliders.map((slider) => {
            const range = activePlant[slider.key];
            const score = scoreParameter(simSensors[slider.key], range);
            return (
              <div
                key={slider.key}
                className="p-4 rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] space-y-2.5"
              >
                <div className="flex justify-between items-baseline text-xs font-semibold">
                  <span>{slider.label}</span>
                  <span className="font-mono tabular-nums text-sm text-[#10B981]">
                    {slider.key === 'lux'
                      ? Math.round(simSensors[slider.key]).toLocaleString()
                      : simSensors[slider.key]}
                    {slider.unit}
                  </span>
                </div>

                <input
                  type="range"
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  value={simSensors[slider.key]}
                  onChange={(e) =>
                    setSimSensors((prev) => ({
                      ...prev,
                      [slider.key]: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-[#10B981] cursor-pointer"
                />

                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  <span>{t('targetLabel')}: {slider.target}</span>
                  <span className={score === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                    {t('scoreLabel')}: {score}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Simulated Biological Impact Cards */}
      <section className="space-y-3">
        <h3 className="text-base font-bold">{t('simulatedResponse')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {diagnostics.map((d) => (
            <article
              key={d.key}
              className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {d.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
                  )}
                  <h4 className="font-bold text-sm">{d.label}</h4>
                </div>
                <span
                  className={`text-xs font-bold ${
                    d.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {d.ok ? t('normalTag') : d.low ? t('tooLow') : t('tooHigh')}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">{d.advice}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
