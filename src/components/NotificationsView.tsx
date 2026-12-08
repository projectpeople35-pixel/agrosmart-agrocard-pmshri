import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  BellOff,
  CheckCheck,
  Trash2,
  Droplets,
  Activity,
  Waves,
  AlertTriangle,
  Info,
  Sparkles,
  Bluetooth,
  BluetoothConnected,
  Terminal,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Power,
  ExternalLink,
} from 'lucide-react';
import type { TranslateFn } from './AuthAndPhoneViews';
import type {
  PlantNotificationItem,
  PlantProfile,
  SensorReadings,
  TerminalLogEntry,
} from '../types/agrosmart';

export type BrowserNotifPermission = 'default' | 'granted' | 'denied' | 'unsupported';

interface NotificationsViewProps {
  activePlant: PlantProfile;
  notifications: PlantNotificationItem[];
  permission: BrowserNotifPermission;
  onRequestPermission: () => Promise<void>;
  onSendTestNotification: () => void;
  onScanPlantNeeds: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onClearAll: () => void;
  onNotificationAction: (item: PlantNotificationItem) => void;
  t: TranslateFn;
}

export function NotificationsView({
  activePlant,
  notifications,
  permission,
  onRequestPermission,
  onSendTestNotification,
  onScanPlantNeeds,
  onMarkAllRead,
  onMarkRead,
  onClearAll,
  onNotificationAction,
  t,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <BellRing className="w-6 h-6 text-[#10B981]" />
            <span>{t('notificationsTitle')}</span>
            {unreadCount > 0 && (
              <span className="text-xs font-mono tabular-nums px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-400">
                {unreadCount}
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {t('notificationsDesc', { plant: activePlant.name })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onScanPlantNeeds}
            className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {t('scanPlantNeedsBtn')}
          </button>
          {notifications.length > 0 && (
            <>
              <button
                type="button"
                onClick={onMarkAllRead}
                className="px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#10B981]" />
                {t('markAllReadBtn')}
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t('clearNotificationsBtn')}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Browser Notification Permission Card */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-500/15 text-[#10B981] shrink-0">
            {permission === 'denied' ? (
              <BellOff className="w-5 h-5 text-amber-500" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-bold flex items-center gap-2">
              <span>{t('notifPermissionTitle')}</span>
              {permission === 'granted' && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-[#10B981]">
                  {t('notificationsAllowedBadge')}
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              {permission === 'granted'
                ? t('notifPermissionPrompt')
                : permission === 'denied'
                ? t('notificationsBlockedMsg')
                : permission === 'unsupported'
                ? t('notificationsUnsupportedMsg')
                : t('notifPermissionPrompt')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          {permission === 'default' && (
            <button
              type="button"
              onClick={() => void onRequestPermission()}
              className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-3.5 h-3.5" />
              {t('allowNotificationsBtn')}
            </button>
          )}
          {permission === 'granted' && (
            <button
              type="button"
              onClick={onSendTestNotification}
              className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Bell className="w-3.5 h-3.5 text-[#10B981]" />
              {t('sendTestAlertBtn')}
            </button>
          )}
        </div>
      </section>

      {/* Alerts List */}
      {notifications.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-8 text-center space-y-2">
          <Bell className="w-8 h-8 text-[#10B981] mx-auto opacity-75" />
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            {t('noNotificationsMsg', { plant: activePlant.name })}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const isCritical = item.severity === 'critical';
            const isWarning = item.severity === 'warning';
            return (
              <article
                key={item.id}
                onClick={() => !item.read && onMarkRead(item.id)}
                className={`rounded-xl border p-4 transition-colors bg-white dark:bg-[#121A16] flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !item.read
                    ? isCritical
                      ? 'border-rose-500/60 ring-1 ring-rose-500/20'
                      : 'border-[#10B981]/60 ring-1 ring-[#10B981]/20'
                    : 'border-emerald-200 dark:border-emerald-900/40 opacity-85'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                      isCritical
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                        : isWarning
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-emerald-500/15 text-[#10B981]'
                    }`}
                  >
                    {isCritical || isWarning ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : (
                      <Info className="w-4 h-4" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.read && (
                        <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
                      )}
                      <h3 className="text-sm font-bold">{item.title}</h3>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {item.time}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.message}
                    </p>
                  </div>
                </div>

                {item.actionType && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkRead(item.id);
                        onNotificationAction(item);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {item.actionType === 'pump_on' && <Power className="w-3.5 h-3.5" />}
                      {item.actionType === 'open_irrigation' && <Droplets className="w-3.5 h-3.5" />}
                      {item.actionType === 'open_detector' && <Activity className="w-3.5 h-3.5" />}
                      {item.actionType === 'refill_tank' && <Waves className="w-3.5 h-3.5" />}
                      <span>
                        {item.actionType === 'pump_on'
                          ? t('notifActionPumpOn')
                          : item.actionType === 'open_irrigation'
                          ? t('notifActionIrrigation')
                          : item.actionType === 'refill_tank'
                          ? t('notifActionRefill')
                          : t('notifActionDetector')}
                      </span>
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface SharedBtTerminalStripProps {
  btStatus: 'disconnected' | 'connecting' | 'connected';
  btDeviceName: string;
  btError?: { message: string; isIframeBlocked?: boolean } | null;
  activePlant: PlantProfile;
  sensors: SensorReadings;
  pumpActive: boolean;
  terminalLogs: TerminalLogEntry[];
  onConnectBluetooth: () => void;
  onConnectSerial?: () => void;
  onDismissBtError?: () => void;
  onRequestStatus: () => void;
  onOpenTerminal: () => void;
  t: TranslateFn;
}

export function SharedBtTerminalStrip({
  btStatus,
  btDeviceName,
  btError,
  activePlant,
  sensors,
  pumpActive,
  terminalLogs,
  onConnectBluetooth,
  onConnectSerial,
  onDismissBtError,
  onRequestStatus,
  onOpenTerminal,
  t,
}: SharedBtTerminalStripProps) {
  const [expanded, setExpanded] = useState(false);
  const recentLogs = terminalLogs.slice(-5);
  const latestRx = [...terminalLogs].reverse().find((l) => l.dir === 'RX') || terminalLogs[terminalLogs.length - 1];

  return (
    <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] px-4 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-md border ${
              btStatus === 'connected'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-[#10B981]'
                : 'bg-[#F4F8F6] dark:bg-[#0A0F0D] border-emerald-200 dark:border-emerald-900/40 text-slate-700 dark:text-slate-300'
            }`}
          >
            {btStatus === 'connected' ? (
              <BluetoothConnected className="w-3.5 h-3.5 text-[#10B981]" />
            ) : (
              <Bluetooth className="w-3.5 h-3.5 text-[#10B981]" />
            )}
            <span>
              {btStatus === 'connected'
                ? `${t('connectedTo')} ${btDeviceName}`
                : t('btLiveFeedTitle')}
            </span>
          </span>

          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {activePlant.name}
          </span>

          <span
            className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded ${
              pumpActive
                ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35'
                : 'bg-slate-100 dark:bg-[#0A0F0D] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-emerald-900/40'
            }`}
          >
            {pumpActive ? 'PUMP ON' : 'PUMP OFF'}
          </span>
        </div>

        {/* Live 6-Sensor Summary from BT Terminal */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-300">
          <span>M: <strong className="text-[#10B981]">{sensors.moisture.toFixed(1)}%</strong></span>
          <span>T: <strong>{sensors.temp.toFixed(1)}°C</strong></span>
          <span>H: <strong>{sensors.humidity.toFixed(0)}%</strong></span>
          <span>Lux: <strong>{Math.round(sensors.lux).toLocaleString()}</strong></span>
          <span>pH: <strong>{sensors.ph.toFixed(1)}</strong></span>
          <span>EC: <strong>{sensors.ec.toFixed(1)}</strong></span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onRequestStatus}
            className="px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3 text-[#10B981]" />
            {t('btRequestStatus')}
          </button>
          {btStatus !== 'connected' && (
            <>
              <button
                type="button"
                onClick={onConnectBluetooth}
                disabled={btStatus === 'connecting'}
                className="px-2.5 py-1 rounded-md bg-[#10B981]/15 border border-[#10B981]/40 text-emerald-700 dark:text-[#10B981] disabled:opacity-60 text-[11px] font-semibold cursor-pointer"
              >
                {btStatus === 'connecting' ? t('connecting') : t('connectBluetooth')}
              </button>
              {onConnectSerial && (
                <button
                  type="button"
                  onClick={onConnectSerial}
                  disabled={btStatus === 'connecting'}
                  className="px-2.5 py-1 rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 disabled:opacity-60 text-[11px] font-semibold cursor-pointer"
                >
                  {t('connectSerialPort')}
                </button>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Terminal className="w-3 h-3 text-[#10B981]" />
            <span>{expanded ? t('btHideLogs') : t('btShowLogs')}</span>
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          <a
            href="https://play.google.com/store/apps/details?id=de.kai_morich.serial_bluetooth_terminal"
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-[11px] font-semibold inline-flex items-center gap-1"
            title={t('kaiMorichTitle')}
          >
            <ExternalLink className="w-3 h-3 text-[#10B981]" />
            <span>{t('kaiMorichOpenAppBtn')}</span>
          </a>
        </div>
      </div>

      {btError && (
        <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{btError.message}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {btError.isIframeBlocked && typeof window !== 'undefined' && (
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded-md bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-400"
              >
                {t('openInNewTab')}
              </a>
            )}
            {onDismissBtError && (
              <button
                type="button"
                onClick={onDismissBtError}
                className="text-[11px] font-semibold underline cursor-pointer"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      )}

      {/* Latest single line preview */}
      {latestRx && !expanded && (
        <div className="flex items-center justify-between gap-3 rounded-lg bg-[#060908] px-3 py-1.5 text-[11px] font-mono text-slate-200">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-slate-500 tabular-nums shrink-0">[{latestRx.time}]</span>
            <span className="text-emerald-400 font-semibold shrink-0">{latestRx.dir}</span>
            <span className="truncate">{latestRx.text}</span>
          </div>
          <button
            type="button"
            onClick={onOpenTerminal}
            className="text-emerald-400 hover:underline shrink-0 text-[11px] font-sans font-semibold cursor-pointer"
          >
            {t('openFullTerminal')}
          </button>
        </div>
      )}

      {/* Expanded BT Serial Stream visible inside any section */}
      {expanded && (
        <div className="rounded-lg bg-[#060908] p-3 font-mono text-xs text-slate-200 space-y-1">
          {recentLogs.map((log) => (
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
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={onOpenTerminal}
              className="text-emerald-400 hover:underline font-sans text-xs font-semibold cursor-pointer"
            >
              {t('openFullTerminal')} →
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
