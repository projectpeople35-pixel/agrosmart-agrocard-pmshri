import React, { useState, useRef, useEffect } from 'react';
import {
  Waves,
  RefreshCw,
  Zap,
  Play,
  Square,
  Power,
  ShieldCheck,
  Bluetooth,
  Download,
  Terminal,
  Trash2,
  Send,
  Printer,
  Bot,
  Volume2,
  Mic,
  MicOff,
  BookOpen,
  Award,
  Cpu,
  Globe,
  Users,
  Loader2,
  AlertCircle,
  Mail,
  Copy,
  Check,
  ExternalLink,
  Edit3,
} from 'lucide-react';
import {
  INSPIRATIONAL_MENTORS,
  QUIZ_QUESTIONS,
  REVIEW_EMAIL,
  SCIENCE_LESSONS,
  WATER_SOURCES,
  getGrade,
} from '../data/agrosmart';
import {
  buildPeriodTrendPoints,
  createReportSnapshotPayload,
  downloadHealthReportPdf,
} from '../utils/pdfReport';
import { apiFetchJson } from '../utils/apiClient';
import type { TranslateFn } from './AuthAndPhoneViews';
import type {
  ChatMessage,
  LanguageOption,
  PlantProfile,
  ReportPeriod,
  SavedHealthReport,
  SensorReadings,
  TerminalLogEntry,
  WaterSourceKey,
} from '../types/agrosmart';

interface IrrigationViewProps {
  activePlant: PlantProfile;
  sensors: SensorReadings;
  irrigationMode: 'auto' | 'manual';
  setIrrigationMode: (mode: 'auto' | 'manual') => void;
  reservoirLiters: number;
  onRefillReservoir: () => void;
  waterSource: WaterSourceKey;
  setWaterSource: (src: WaterSourceKey) => void;
  pumpActive: boolean;
  onPumpOn: () => void;
  onPumpOff: () => void;
  pulseSecondsLeft: number;
  onTriggerWaterPulse: () => void;
  litersSaved: number;
  terminalLogs: TerminalLogEntry[];
  onSendCommand: (cmd: string) => void;
  t: TranslateFn;
}

export function IrrigationView({
  activePlant,
  sensors,
  irrigationMode,
  setIrrigationMode,
  reservoirLiters,
  onRefillReservoir,
  waterSource,
  setWaterSource,
  pumpActive,
  onPumpOn,
  onPumpOff,
  pulseSecondsLeft,
  onTriggerWaterPulse,
  litersSaved,
  terminalLogs,
  onSendCommand,
  t,
}: IrrigationViewProps) {
  const tankPct = Math.round((reservoirLiters / 200) * 100);
  const rootHealthOk = sensors.moisture <= activePlant.moisture[1] && sensors.moisture >= activePlant.moisture[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('irrigationTitle')}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('irrigationDesc')}
          </p>
        </div>
        <div className="inline-flex p-1 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16]">
          {(['auto', 'manual'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setIrrigationMode(m);
                onSendCommand(m === 'auto' ? 'AUTO' : 'MANUAL');
              }}
              className={`px-4 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                irrigationMode === m
                  ? 'bg-[#10B981] text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {m === 'auto' ? t('smartAuto') : t('manualMode')}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Water Reservoir Tank */}
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <Waves className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />
                {t('reservoirTank')}
              </h3>
              <span className="text-xs font-mono tabular-nums text-cyan-700 dark:text-cyan-400">
                {reservoirLiters.toFixed(1)} / 200 L
              </span>
            </div>

            <div className="h-36 w-full rounded-lg border border-cyan-300 dark:border-cyan-500/30 bg-cyan-50 dark:bg-[#0A0F0D] relative overflow-hidden flex items-end">
              <div
                className="w-full bg-gradient-to-t from-cyan-500/75 to-emerald-400/55 transition-all duration-300"
                style={{ height: `${tankPct}%` }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {tankPct}%
                </span>
                <span className="text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  TDS: {WATER_SOURCES[waterSource].ppm} PPM
                </span>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold block mb-1.5 text-slate-600 dark:text-slate-400">
                {t('waterSourceLabel')}
              </label>
              <select
                value={waterSource}
                onChange={(e) => setWaterSource(e.target.value as WaterSourceKey)}
                className="w-full px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm focus:outline-none focus:border-[#10B981]"
              >
                {(Object.keys(WATER_SOURCES) as WaterSourceKey[]).map((src) => (
                  <option key={src} value={src}>
                    {WATER_SOURCES[src].label} ({WATER_SOURCES[src].ppm} PPM)
                  </option>
                ))}
              </select>
              <p className="text-xs mt-1.5 text-slate-600 dark:text-slate-400">
                {WATER_SOURCES[waterSource].note}
              </p>
            </div>
          </div>

          <button
            onClick={onRefillReservoir}
            className="w-full py-2.5 px-4 rounded-lg border border-cyan-500/40 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-800 dark:text-cyan-300 font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> {t('refillReservoir')}
          </button>
        </section>

        {/* Card 2: Irrigation Pump & Relay */}
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#10B981]" />
                {t('pumpRelayTitle')}
              </h3>
              <span
                className={`text-xs font-mono font-semibold ${
                  pumpActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {pumpActive ? 'RELAY HIGH' : 'RELAY LOW'}
              </span>
            </div>

            <div className="divide-y divide-emerald-100 dark:divide-emerald-900/40 text-sm">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t('relayPin')}</span>
                <span className="font-mono">GPIO 26 / D7</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t('currentSoilMoisture')}</span>
                <span className="font-mono font-bold text-[#10B981] tabular-nums">{sensors.moisture.toFixed(1)}%</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t('targetLabel')} ({activePlant.name})</span>
                <span className="font-mono tabular-nums">
                  {activePlant.moisture[0]}–{activePlant.moisture[1]}%
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">{t('flowRate')}</span>
                <span className="font-mono tabular-nums">{pumpActive ? '1.8 L/min' : '0.0 L/min'}</span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-center py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
              <span className={pumpActive ? 'text-[#10B981]' : 'text-slate-500 dark:text-slate-400'}>
                {pumpActive ? t('pumpStatusOn') : t('pumpStatusOff')}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onPumpOn}
                disabled={pumpActive || reservoirLiters < 1}
                className={`py-2.5 px-3 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  pumpActive
                    ? 'bg-[#10B981] text-slate-950 ring-2 ring-[#10B981]/40'
                    : 'bg-[#10B981] hover:bg-emerald-600 disabled:opacity-50 text-slate-950'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {t('startPump')}
              </button>

              <button
                type="button"
                onClick={onPumpOff}
                disabled={!pumpActive}
                className={`py-2.5 px-3 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  pumpActive
                    ? 'border-rose-500/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300'
                    : 'border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-400 dark:text-slate-500 disabled:opacity-60'
                }`}
              >
                <Square className="w-3.5 h-3.5" />
                {t('stopPump')}
              </button>
            </div>

            <button
              type="button"
              onClick={onTriggerWaterPulse}
              disabled={pulseSecondsLeft > 0 || reservoirLiters < 2}
              className="w-full py-2 px-4 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] disabled:opacity-60 text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 text-[#10B981]" />
              {pulseSecondsLeft > 0
                ? t('waterPulseActive', { sec: pulseSecondsLeft })
                : t('triggerWaterPulse')}
            </button>
          </div>
        </section>

        {/* Card 3: Water Conservation Impact */}
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <h3 className="font-bold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#10B981]" />
              {t('conservationTitle')}
            </h3>

            <div className="divide-y divide-emerald-100 dark:divide-emerald-900/40">
              <div className="py-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('freshwaterSaved')}</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-[#10B981] mt-1">
                  {litersSaved.toFixed(1)} L
                </p>
              </div>
              <div className="py-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('runoffReduction')}</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">68%</p>
              </div>
              <div className="py-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">{t('rootHealthStatus')}</p>
                <p
                  className={`text-sm font-semibold mt-1 ${
                    rootHealthOk ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {rootHealthOk
                    ? t('rootOptimal')
                    : sensors.moisture < activePlant.moisture[0]
                    ? t('rootDry')
                    : t('rootWet')}
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Live BT Terminal Pump & Moisture Feed inside Irrigation */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold flex items-center gap-2 text-emerald-700 dark:text-[#10B981]">
            <Terminal className="w-4 h-4" />
            <span>{t('btLiveFeedTitle')}</span>
          </h3>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {activePlant.name} · {sensors.moisture.toFixed(1)}% · {pumpActive ? 'PUMP ON' : 'PUMP OFF'}
          </span>
        </div>
        <div className="rounded-lg bg-[#060908] p-3 font-mono text-xs text-slate-200 space-y-1 max-h-36 overflow-y-auto">
          {terminalLogs.slice(-5).map((log) => (
            <div key={log.id} className="flex gap-2">
              <span className="text-slate-500 tabular-nums shrink-0">[{log.time}]</span>
              <span
                className={`font-semibold shrink-0 w-7 ${
                  log.dir === 'RX'
                    ? 'text-emerald-400'
                    : log.dir === 'TX'
                    ? 'text-cyan-400'
                    : log.dir === 'ERR'
                    ? 'text-rose-400'
                    : 'text-amber-400'
                }`}
              >
                {log.dir}
              </span>
              <span className="break-all">{log.text}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export type BtLineEnding = 'CRLF' | 'LF' | 'CR' | 'NONE';

interface BtMacroItem {
  id: string;
  label: string;
  command: string;
}

const DEFAULT_BT_MACROS: BtMacroItem[] = [
  { id: 'M1', label: 'M1 · STATUS', command: 'STATUS' },
  { id: 'M2', label: 'M2 · PUMP ON', command: 'PUMP_ON' },
  { id: 'M3', label: 'M3 · PUMP OFF', command: 'PUMP_OFF' },
  { id: 'M4', label: 'M4 · AUTO', command: 'AUTO' },
  { id: 'M5', label: 'M5 · MANUAL', command: 'MANUAL' },
  { id: 'M6', label: 'M6 · RX TEST', command: 'MOIST:42,TEMP:29.5,HUM:48,LUX:41000,PH:6.4,EC:1.7' },
];

function toHexBytes(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return Array.from(bytes)
    .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

interface TerminalViewProps {
  btStatus: 'disconnected' | 'connecting' | 'connected';
  btTransport: 'none' | 'ble' | 'serial';
  btDeviceName: string;
  btError: { message: string; isIframeBlocked?: boolean } | null;
  serialBaudRate: number;
  btLineEnding: BtLineEnding;
  localEcho: boolean;
  onChangeSerialBaudRate: (baud: number) => void;
  onChangeBtLineEnding: (ending: BtLineEnding) => void;
  onChangeLocalEcho: (echo: boolean) => void;
  onConnectBluetooth: () => void;
  onConnectSerial: () => void;
  onDismissBtError: () => void;
  sensors: SensorReadings;
  terminalLogs: TerminalLogEntry[];
  onClearLogs: () => void;
  onExportLogs: (format: 'csv' | 'txt') => void;
  onSendCommand: (cmd: string) => void;
  onSimulatePacket: (line: string) => void;
  t: TranslateFn;
}

export function BluetoothTerminalView({
  btStatus,
  btTransport,
  btDeviceName,
  btError,
  serialBaudRate,
  btLineEnding,
  localEcho,
  onChangeSerialBaudRate,
  onChangeBtLineEnding,
  onChangeLocalEcho,
  onConnectBluetooth,
  onConnectSerial,
  onDismissBtError,
  sensors,
  terminalLogs,
  onClearLogs,
  onExportLogs,
  onSendCommand,
  onSimulatePacket,
  t,
}: TerminalViewProps) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [displayMode, setDisplayMode] = useState<'ascii' | 'hex'>('ascii');
  const [cmdInput, setCmdInput] = useState('');
  const [editingMacros, setEditingMacros] = useState(false);
  const [macros, setMacros] = useState<BtMacroItem[]>(() => {
    try {
      const raw = window.localStorage.getItem('agrosmart_bt_macros_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length === 6) {
          return parsed as BtMacroItem[];
        }
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_BT_MACROS;
  });
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (autoScroll && endRef.current) {
      endRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLogs, autoScroll]);

  const handleSaveMacros = () => {
    setEditingMacros(false);
    try {
      window.localStorage.setItem('agrosmart_bt_macros_v1', JSON.stringify(macros));
    } catch {
      // Ignore storage quota errors
    }
  };

  const telemetryStrip = [
    { label: t('idealMoisture'), value: `${sensors.moisture.toFixed(1)}%` },
    { label: t('idealTemp'), value: `${sensors.temp.toFixed(1)}°C` },
    { label: t('metricHumidity'), value: `${sensors.humidity.toFixed(0)}%` },
    { label: t('idealSunlight'), value: `${Math.round(sensors.lux).toLocaleString()} Lux` },
    { label: t('idealSoilPh'), value: sensors.ph.toFixed(1) },
    { label: t('metricEc'), value: `${sensors.ec.toFixed(1)} mS/cm` },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">{t('terminalTitle')}</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('terminalDesc')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {btStatus === 'connected' ? (
            <button
              type="button"
              onClick={onConnectBluetooth}
              className="px-4 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 hover:bg-rose-500/25 text-rose-700 dark:text-rose-300 font-semibold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Bluetooth className="w-4 h-4" />
              {btTransport === 'serial' ? t('disconnectSerialPort') : t('disconnectBle')} ({btDeviceName})
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={btStatus === 'connecting'}
                onClick={onConnectBluetooth}
                className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                {btStatus === 'connecting' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Bluetooth className="w-4 h-4" />
                )}
                {btStatus === 'connecting' ? t('connecting') : t('connectBleSerial')}
              </button>

              <div className="inline-flex items-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 overflow-hidden">
                <button
                  type="button"
                  disabled={btStatus === 'connecting'}
                  onClick={onConnectSerial}
                  className="px-3 py-2 hover:bg-cyan-500/20 disabled:opacity-60 text-cyan-800 dark:text-cyan-300 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  {t('connectSerialPort')}
                </button>
                <select
                  value={serialBaudRate}
                  onChange={(e) => onChangeSerialBaudRate(Number(e.target.value))}
                  aria-label="Serial baud rate"
                  className="px-2 py-2 bg-transparent border-l border-cyan-500/30 text-xs font-mono font-semibold text-cyan-800 dark:text-cyan-300 focus:outline-none cursor-pointer"
                >
                  <option value={9600} className="bg-white dark:bg-[#121A16]">9600</option>
                  <option value={115200} className="bg-white dark:bg-[#121A16]">115200</option>
                </select>
              </div>
            </>
          )}
          <button
            type="button"
            onClick={() => onExportLogs('csv')}
            className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t('exportCsv')}
          </button>
          <button
            type="button"
            onClick={() => onExportLogs('txt')}
            className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t('exportTxt')}
          </button>
        </div>
      </div>

      {/* Kai Morich Serial Bluetooth Terminal Integration Card & Direct App Link */}
      <section className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-xs font-bold flex items-center gap-2 text-emerald-800 dark:text-[#10B981]">
            <Terminal className="w-4 h-4 shrink-0" />
            <span>{t('kaiMorichTitle')}</span>
          </h3>
          <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            {t('kaiMorichNote')}
          </p>
        </div>
        <a
          href="https://play.google.com/store/apps/details?id=de.kai_morich.serial_bluetooth_terminal"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start md:self-center"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>{t('kaiMorichOpenAppBtn')}</span>
        </a>
      </section>

      {btError && (
        <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{btError.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {btError.isIframeBlocked && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                {t('openInNewTab')}
              </a>
            )}
            <button
              type="button"
              onClick={onDismissBtError}
              className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 font-semibold text-xs cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-600 dark:text-slate-400 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] px-3.5 py-2.5">
        {t('btTroubleTip')}
      </p>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {telemetryStrip.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-3"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className="text-lg font-bold font-mono tabular-nums text-[#10B981] mt-0.5">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Serial Console (Kai Morich Style) */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] overflow-hidden">
        <div className="px-4 py-3 border-b border-emerald-100 dark:border-emerald-900/40 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-[#0D1411]">
          <div className="flex items-center gap-2 text-xs font-mono">
            <Terminal className="w-4 h-4 text-[#10B981]" />
            <span>{t('serialConsole')}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* ASCII / HEX Display Toggle */}
            <div className="inline-flex rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#0A0F0D] p-0.5">
              {(['ascii', 'hex'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDisplayMode(m)}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                    displayMode === m
                      ? 'bg-[#10B981] text-slate-950'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {m === 'ascii' ? t('displayAscii') : t('displayHex')}
                </button>
              ))}
            </div>

            {/* Line Ending Selector */}
            <label className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">{t('newlineLabel')}:</span>
              <select
                value={btLineEnding}
                onChange={(e) => onChangeBtLineEnding(e.target.value as BtLineEnding)}
                aria-label={t('newlineLabel')}
                className="px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#0A0F0D] font-mono text-[11px] focus:outline-none cursor-pointer"
              >
                <option value="CRLF">CR+LF (\r\n)</option>
                <option value="LF">LF (\n)</option>
                <option value="CR">CR (\r)</option>
                <option value="NONE">None</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={showTimestamps}
                onChange={(e) => setShowTimestamps(e.target.checked)}
                className="accent-[#10B981]"
              />
              {t('timestampsLabel')}
            </label>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={localEcho}
                onChange={(e) => onChangeLocalEcho(e.target.checked)}
                className="accent-[#10B981]"
              />
              {t('localEchoLabel')}
            </label>

            <label className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="accent-[#10B981]"
              />
              {t('autoScroll')}
            </label>

            <button
              type="button"
              onClick={onClearLogs}
              className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> {t('clearLog')}
            </button>
          </div>
        </div>

        <div className="h-80 overflow-y-auto p-4 font-mono text-xs bg-[#060908] text-slate-200 space-y-1.5">
          {terminalLogs.length === 0 ? (
            <p className="text-slate-500">{t('serialEmpty')}</p>
          ) : (
            terminalLogs.map((log) => (
              <div key={log.id} className="flex gap-2.5">
                {showTimestamps && (
                  <span className="text-slate-500 shrink-0 tabular-nums">[{log.time}]</span>
                )}
                <span
                  className={`font-semibold shrink-0 w-7 ${
                    log.dir === 'RX'
                      ? 'text-emerald-400'
                      : log.dir === 'TX'
                      ? 'text-cyan-400'
                      : log.dir === 'ERR'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {log.dir}
                </span>
                <span className="break-all">
                  {displayMode === 'hex' ? toHexBytes(log.text) : log.text}
                </span>
              </div>
            ))
          )}
          <div ref={endRef} />
        </div>

        {/* Kai Morich M1–M6 Macro Row & Input Bar */}
        <div className="p-4 border-t border-emerald-100 dark:border-emerald-900/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('macrosTitle')}
            </span>
            <button
              type="button"
              onClick={() => (editingMacros ? handleSaveMacros() : setEditingMacros(true))}
              className="text-[11px] font-semibold text-[#10B981] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {editingMacros ? <Check className="w-3 h-3" /> : <Edit3 className="w-3 h-3" />}
              <span>{editingMacros ? t('saveMacrosBtn') : t('editMacrosBtn')}</span>
            </button>
          </div>

          {editingMacros ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {macros.map((macro, idx) => (
                <div
                  key={macro.id}
                  className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] space-y-1.5"
                >
                  <input
                    type="text"
                    value={macro.label}
                    onChange={(e) =>
                      setMacros((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, label: e.target.value } : m))
                      )
                    }
                    placeholder={`${macro.id} Label`}
                    className="w-full px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={macro.command}
                    onChange={(e) =>
                      setMacros((prev) =>
                        prev.map((m, i) => (i === idx ? { ...m, command: e.target.value } : m))
                      )
                    }
                    placeholder="Command or RX test payload"
                    className="w-full px-2 py-1 rounded border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] text-xs font-mono"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {macros.map((macro) => (
                <button
                  key={macro.id}
                  type="button"
                  onClick={() => {
                    if (macro.command.includes('MOIST:')) {
                      onSimulatePacket(macro.command);
                    } else {
                      onSendCommand(macro.command);
                    }
                  }}
                  title={macro.command}
                  className="px-2.5 py-1.5 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-mono font-semibold cursor-pointer"
                >
                  {macro.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onSimulatePacket('MOIST:42,TEMP:29.5,HUM:48,LUX:41000,PH:6.4,EC:1.7')}
                className="px-2.5 py-1.5 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-xs font-mono hover:border-[#10B981] cursor-pointer"
              >
                {t('testRxFrame')}
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!cmdInput.trim()) return;
              onSendCommand(cmdInput);
              setCmdInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder={t('sendCmdPlaceholder')}
              className="flex-1 px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm font-mono focus:outline-none focus:border-[#10B981]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-4 h-4" /> {t('sendBtn')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

interface ReportViewProps {
  activePlant: PlantProfile;
  sensors: SensorReadings;
  healthMetrics: {
    total: number;
    moisture: number;
    lux: number;
    temp: number;
    humidity: number;
    ph: number;
  };
  litersSaved: number;
  ownerName?: string;
  ownerPhone?: string;
  onSaveReport: (
    payload: ReturnType<typeof createReportSnapshotPayload>
  ) => Promise<SavedHealthReport | null>;
  t: TranslateFn;
}

export function HealthReportView({
  activePlant,
  sensors,
  healthMetrics,
  litersSaved,
  ownerName,
  ownerPhone,
  onSaveReport,
  t,
}: ReportViewProps) {
  const [chartRange, setChartRange] = useState<ReportPeriod>('24h');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [savingPdf, setSavingPdf] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const grade = getGrade(healthMetrics.total);

  const trendPoints = buildPeriodTrendPoints(chartRange, sensors, healthMetrics.total);
  const step = trendPoints.length > 1 ? 560 / (trendPoints.length - 1) : 90;

  const periodLabel = (period: ReportPeriod) => {
    if (period === '24h') return t('daily24hTab');
    if (period === '7d') return t('weekly7dTab');
    if (period === 'monthly') return t('monthlyReportTab');
    return t('yearlyReportTab');
  };

  const handleSaveAndDownloadPdf = async () => {
    setSavingPdf(true);
    setSavedNotice('');
    try {
      const payload = createReportSnapshotPayload({
        plant: activePlant,
        period: chartRange,
        sensors,
        healthMetrics,
        gradeLabel: grade.label,
        litersSaved: chartRange === 'yearly' ? litersSaved * 12 : litersSaved,
      });
      const saved = await onSaveReport(payload);
      downloadHealthReportPdf({
        ...(saved || payload),
        ownerName,
        ownerPhone,
      });
      setSavedNotice(t('reportSavedNotice'));
    } finally {
      setSavingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {t('reportTitle', { plant: activePlant.name })}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('reportDesc', { range: periodLabel(chartRange) })}
          </p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            disabled={savingPdf}
            onClick={() => void handleSaveAndDownloadPdf()}
            className="px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            {savingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {t('saveDownloadPdfBtn')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] hover:border-[#10B981] font-semibold text-sm inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#10B981]" /> {t('printSavePdf')}
          </button>
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 flex flex-col items-center justify-center">
          <div className="relative w-44 h-44 flex items-center justify-center">
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(16,185,129,0.15)" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#10B981"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${(healthMetrics.total / 100) * 314} 314`}
              />
            </svg>
            <div className="absolute text-center">
              <div className="text-4xl font-bold font-mono tabular-nums">{healthMetrics.total}</div>
              <div className={`text-xs font-bold tracking-wider mt-0.5 ${grade.color}`}>
                {t('gradeLabel')}: {grade.label}
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs text-center text-slate-600 dark:text-slate-400">
            {t('healthIndexNote')}
          </p>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-4">
          <h3 className="font-bold text-lg">{t('weightedBreakdown')}</h3>
          {[
            { label: t('metricMoisture'), weight: '30%', score: healthMetrics.moisture },
            { label: t('metricLux'), weight: '25%', score: healthMetrics.lux },
            { label: t('metricTemp'), weight: '20%', score: healthMetrics.temp },
            { label: t('metricHumidity'), weight: '15%', score: healthMetrics.humidity },
            { label: t('metricPh'), weight: '10%', score: healthMetrics.ph },
          ].map((factor) => (
            <div key={factor.label}>
              <div className="flex justify-between text-sm mb-1.5">
                <span>
                  {factor.label}{' '}
                  <span className="text-xs text-slate-500 dark:text-slate-400">({factor.weight})</span>
                </span>
                <span className="font-mono font-bold tabular-nums text-[#10B981]">{factor.score}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 overflow-hidden">
                <div
                  className="h-full bg-[#10B981] rounded-full transition-all duration-300"
                  style={{ width: `${factor.score}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 24h / 7d / Monthly / Yearly Trend Chart */}
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-lg">{t('trendChartTitle')}</h3>
            {hoveredIdx !== null && trendPoints[hoveredIdx] && (
              <p className="text-xs font-mono text-[#10B981] mt-0.5 tabular-nums">
                {trendPoints[hoveredIdx].label} · {t('healthIndexLabel')} {trendPoints[hoveredIdx].health}/100 · {t('metricMoisture')}{' '}
                {trendPoints[hoveredIdx].moisture}%
              </p>
            )}
          </div>
          <div className="no-print inline-flex flex-wrap p-1 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
            {(['24h', '7d', 'monthly', 'yearly'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setChartRange(r)}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  chartRange === r ? 'bg-[#10B981] text-slate-950' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {periodLabel(r)}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 660 200" className="w-full min-w-[460px] h-52 cursor-crosshair">
            {[25, 50, 75, 100].map((v) => {
              const y = 170 - v * 1.4;
              return (
                <g key={v}>
                  <line x1="40" y1={y} x2="640" y2={y} stroke="rgba(16,185,129,0.14)" strokeDasharray="4 4" />
                  <text x="8" y={y + 4} fill="#64748b" fontSize="10" className="font-mono">
                    {v}
                  </text>
                </g>
              );
            })}
            <polyline
              fill="none"
              stroke="#10B981"
              strokeWidth="3"
              points={trendPoints.map((pt, i) => `${60 + i * step},${170 - pt.health * 1.4}`).join(' ')}
            />
            <polyline
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              strokeDasharray="5 3"
              points={trendPoints.map((pt, i) => `${60 + i * step},${170 - pt.moisture * 1.4}`).join(' ')}
            />
            {trendPoints.map((pt, i) => {
              const x = 60 + i * step;
              return (
                <g
                  key={pt.label}
                  onMouseEnter={() => setHoveredIdx(i)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <line
                    x1={x}
                    y1="20"
                    x2={x}
                    y2="175"
                    stroke={hoveredIdx === i ? 'rgba(16,185,129,0.35)' : 'transparent'}
                    strokeWidth="1"
                  />
                  <circle cx={x} cy={170 - pt.health * 1.4} r={hoveredIdx === i ? 6 : 4} fill="#10B981" />
                  <circle cx={x} cy={170 - pt.moisture * 1.4} r={hoveredIdx === i ? 5.5 : 3.5} fill="#06b6d4" />
                  <rect x={x - 20} y="15" width="40" height="165" fill="transparent" />
                  <text x={x} y="192" textAnchor="middle" fill="#94a3b8" fontSize="10.5">
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex gap-6 text-xs mt-2 text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#10B981] inline-block" /> {t('healthIndexLabel')}
          </span>
          <span className="flex items-center gap-2">
            <span className="w-3 h-0.5 bg-cyan-500 inline-block" /> {t('metricMoisture')} (%)
          </span>
        </div>
      </div>
    </div>
  );
}

interface AssistantViewProps {
  authToken: string;
  onSessionExpired: (reason?: string) => void;
  activePlant: PlantProfile;
  sensors: SensorReadings;
  healthScore: number;
  currentLang: LanguageOption;
  issueLabels: string[];
  t: TranslateFn;
}

export function PlantCareAssistantView({
  authToken,
  onSessionExpired,
  activePlant,
  sensors,
  healthScore,
  currentLang,
  issueLabels,
  t,
}: AssistantViewProps) {
  const welcomeText = t('welcomeBotMsg', {
    plant: activePlant.name,
    score: healthScore,
    lang: currentLang.name,
  });
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'bot',
      text: welcomeText,
    },
  ]);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome-msg') {
        return [{ id: 'welcome-msg', sender: 'bot', text: welcomeText }];
      }
      return prev;
    });
  }, [welcomeText]);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = currentLang.code;
    const voices = window.speechSynthesis.getVoices();
    const baseLang = currentLang.code.split('-')[0].toLowerCase();
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
    if (match) utter.voice = match;
    window.speechSynthesis.speak(utter);
  };

  const askAssistant = async (queryText: string) => {
    const clean = queryText.trim();
    if (!clean || loading) return;

    setSpeechError('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: clean }]);
    setInput('');
    setLoading(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await apiFetchJson<{ reply?: string; error?: string }>('/api/assistant', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: clean,
          plant: activePlant,
          sensors,
          healthScore,
          languageName: currentLang.name,
          languageCode: currentLang.code,
          issues: issueLabels,
        }),
      });
      if (res.status === 401) {
        onSessionExpired(res.data?.error || 'Your session has expired.');
        return;
      }
      if (!res.ok) {
        throw new Error(res.data?.error || 'Assistant request failed.');
      }
      const reply = String(res.data?.reply || '');
      setMessages((prev) => [...prev, { id: `b-${Date.now()}`, sender: 'bot', text: reply }]);
      speakText(reply);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to reach Plant Care Assistant.';
      setMessages((prev) => [...prev, { id: `err-${Date.now()}`, sender: 'bot', text: errMsg, isError: true }]);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechError('Voice microphone input requires Chrome or Edge.');
      return;
    }
    setSpeechError('');
    const recognition = new SpeechRec();
    recognition.lang = currentLang.code;
    recognition.interimResults = false;
    setIsListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0]?.[0]?.transcript || '';
      setIsListening(false);
      if (transcript) {
        void askAssistant(transcript);
      }
    };
    recognition.onerror = () => {
      setIsListening(false);
      setSpeechError('Microphone permission denied or audio unavailable.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const lastBotMsg = [...messages].reverse().find((m) => m.sender === 'bot' && !m.isError);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-500/15 text-[#10B981]">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg">{t('assistantTitle')}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {activePlant.name} · {t('plantHealth')} <span className="font-mono tabular-nums">{healthScore}/100</span> · {t('idealMoisture')}{' '}
              <span className="font-mono tabular-nums">{sensors.moisture.toFixed(0)}%</span> · {t('voiceLabel')}: {currentLang.name}
            </p>
          </div>
        </div>
        <button
          onClick={() => lastBotMsg && speakText(lastBotMsg.text)}
          className="px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          <Volume2 className="w-4 h-4 text-[#10B981]" /> {t('speakReply')}
        </button>
      </div>

      {speechError && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {speechError}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          t('chipYellowLeaves'),
          t('chipWaterOften'),
          t('chipSunlight'),
          t('chipPhEc'),
        ].map((chip) => (
          <button
            key={chip}
            onClick={() => void askAssistant(chip)}
            className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-medium cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] flex flex-col h-[420px]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#10B981] text-slate-950 font-medium'
                    : msg.isError
                    ? 'border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                    : 'border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D]'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-2.5 text-sm border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] flex items-center gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#10B981]" />{' '}
                {t('analyzingTelemetry', { plant: activePlant.name })}
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askAssistant(input);
          }}
          className="p-3 border-t border-emerald-100 dark:border-emerald-900/40 flex gap-2"
        >
          <button
            type="button"
            onClick={startVoiceInput}
            className={`p-2.5 rounded-lg border cursor-pointer ${
              isListening
                ? 'bg-rose-500/20 border-rose-500 text-rose-500'
                : 'border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]'
            }`}
            aria-label="Voice microphone input"
            title="Speak question"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#10B981]" />}
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('askPlaceholder')}
            className="flex-1 px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm focus:outline-none focus:border-[#10B981]"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-semibold text-sm flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-4 h-4" /> {t('askBtn')}
          </button>
        </form>
      </div>
    </div>
  );
}

export function LearnToGrowView({ t }: { t: TranslateFn }) {
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const score = QUIZ_QUESTIONS.filter((q, i) => quizAnswers[i] === q.answer).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-[#10B981]" />
          {t('learnTitle')}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {t('learnDesc')}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {SCIENCE_LESSONS.map((lesson) => (
          <article
            key={lesson.title}
            className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5"
          >
            <h3 className="font-bold text-base text-emerald-700 dark:text-[#10B981]">{lesson.title}</h3>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">{lesson.subtitle}</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{lesson.summary}</p>
          </article>
        ))}
      </div>

      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500 dark:text-amber-400" />
            {t('quizTitle')}
          </h3>
          {quizSubmitted && (
            <span className="text-sm font-bold font-mono tabular-nums text-[#10B981]">
              {t('scoreLabel')}: {score} / {QUIZ_QUESTIONS.length}
            </span>
          )}
        </div>

        <div className="space-y-4">
          {QUIZ_QUESTIONS.map((q, idx) => (
            <div
              key={q.q}
              className="p-4 rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D]"
            >
              <p className="font-semibold text-sm mb-3">
                {idx + 1}. {q.q}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const picked = quizAnswers[idx] === optIdx;
                  const isCorrect = optIdx === q.answer;
                  let cls =
                    'border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] hover:border-[#10B981]';
                  if (quizSubmitted) {
                    if (isCorrect) cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300';
                    else if (picked) cls = 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-300';
                  } else if (picked) {
                    cls = 'border-[#10B981] bg-[#10B981]/15 text-emerald-700 dark:text-[#10B981]';
                  }
                  return (
                    <button
                      key={opt}
                      disabled={quizSubmitted}
                      onClick={() => setQuizAnswers((p) => ({ ...p, [idx]: optIdx }))}
                      className={`text-left px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quizSubmitted && <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400">{q.explain}</p>}
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          {!quizSubmitted ? (
            <button
              onClick={() => setQuizSubmitted(true)}
              className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              {t('submitQuiz')}
            </button>
          ) : (
            <button
              onClick={() => {
                setQuizAnswers({});
                setQuizSubmitted(false);
              }}
              className="px-5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 text-sm font-semibold cursor-pointer"
            >
              {t('retryQuiz')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

interface StudentInnovatorsViewProps {
  students: string[];
  t: TranslateFn;
}

export function StudentInnovatorsView({ students, t }: StudentInnovatorsViewProps) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
          {INSPIRATIONAL_MENTORS.school}
        </p>
        <h2 className="text-2xl font-bold mt-1 flex items-center gap-2.5">
          <Users className="w-6 h-6 text-[#10B981]" />
          {t('innovatorsTitle')}
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          {t('innovatorsDesc')}
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {students.map((name, idx) => (
          <article
            key={name}
            className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center font-mono font-bold tabular-nums text-[#10B981]">
                {idx + 1}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t('studentCreatorRole')}</p>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Guided & Inspired By */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-5">
        <div>
          <h3 className="text-xl font-bold tracking-tight">{t('guidedInspiredBy')}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {t('guidedDesc', { school: INSPIRATIONAL_MENTORS.school })}
          </p>
        </div>

        {/* Featured Principal Card */}
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-[#0D1E17] p-5 space-y-1.5">
          <p className="text-xs font-semibold text-[#10B981]">{t('principalLabel')}</p>
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            {INSPIRATIONAL_MENTORS.principal}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {INSPIRATIONAL_MENTORS.principalNote}
          </p>
        </div>

        {/* 3-Column Teachers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {INSPIRATIONAL_MENTORS.teachers.map((teacher) => (
            <div
              key={teacher}
              className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-5 space-y-1.5"
            >
              <p className="text-base font-bold text-slate-900 dark:text-white">{teacher}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {INSPIRATIONAL_MENTORS.teacherNote}
              </p>
            </div>
          ))}
        </div>
      </section>

      <ReviewContactCard t={t} />
    </div>
  );
}

function ReviewContactCard({ t }: { t: TranslateFn }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(REVIEW_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 dark:bg-[#0D1E17] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981] flex items-center gap-1.5">
          <Mail className="w-3.5 h-3.5" /> {t('reviewSectionTag')}
        </p>
        <h3 className="text-base font-bold text-slate-900 dark:text-white">
          {t('reviewSectionTitle')}
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          {t('reviewDesc')}{' '}
          <a
            href={`mailto:${REVIEW_EMAIL}?subject=${encodeURIComponent('AGROSMART V2.5 Project Review & Feedback')}`}
            className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 underline underline-offset-2"
          >
            {REVIEW_EMAIL}
          </a>
        </p>
      </div>
      <div className="flex flex-wrap gap-2 shrink-0">
        <a
          href={`mailto:${REVIEW_EMAIL}?subject=${encodeURIComponent('AGROSMART V2.5 Project Review & Feedback')}`}
          className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Mail className="w-3.5 h-3.5" /> {t('sendReviewEmail')}
        </a>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#10B981]" /> {t('copied')}
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" /> {t('copyEmail')}
            </>
          )}
        </button>
      </div>
    </section>
  );
}

export function AboutProjectView({ t }: { t: TranslateFn }) {
  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">{t('ourGreenMission')}</p>
        <h2 className="text-2xl font-bold mt-1">{t('aboutTitle')}</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-3xl">
          {t('aboutDesc')}
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            icon: Cpu,
            title: t('aboutCard1Title'),
            desc: t('aboutCard1Desc'),
          },
          {
            icon: Globe,
            title: t('aboutCard2Title'),
            desc: t('aboutCard2Desc'),
          },
          {
            icon: Users,
            title: t('aboutCard3Title'),
            desc: t('aboutCard3Desc'),
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <article
              key={card.title}
              className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5"
            >
              <Icon className="w-6 h-6 text-[#10B981] mb-3" />
              <h3 className="font-bold">{card.title}</h3>
              <p className="text-sm mt-1.5 text-slate-600 dark:text-slate-400">{card.desc}</p>
            </article>
          );
        })}
      </div>

      <ReviewContactCard t={t} />
    </div>
  );
}
