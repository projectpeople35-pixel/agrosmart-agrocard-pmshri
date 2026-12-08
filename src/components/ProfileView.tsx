import React, { useMemo, useState } from 'react';
import {
  User,
  Camera,
  Phone,
  Globe,
  FileText,
  Download,
  Trash2,
  Calendar,
  TrendingUp,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  X,
  Coins,
  Sprout,
  Award,
  Sparkles,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { LANGUAGES, getGrade } from '../data/agrosmart';
import { readAndResizeImageFile } from '../utils/imageUpload';
import {
  buildPeriodTrendPoints,
  createReportSnapshotPayload,
  downloadHealthReportPdf,
} from '../utils/pdfReport';
import type { TranslateFn } from './AuthAndPhoneViews';
import type {
  AgroCardState,
  AuthUser,
  PlantProfile,
  ReportPeriod,
  SavedHealthReport,
  SensorReadings,
} from '../types/agrosmart';

interface ProfileViewProps {
  user: AuthUser;
  isGuest?: boolean;
  loginUrl?: string;
  onOpenLogin?: () => void;
  isMainMobile: boolean;
  userImage: string | null;
  langCode: string;
  translatingUi: boolean;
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
  savedReports: SavedHealthReport[];
  agroCardState: AgroCardState | null;
  onLogPlantGrowth: (enrolledPlantId?: string) => Promise<void>;
  onChangeLanguage: (code: string) => void;
  onUpdateProfilePhoto: (dataUrl: string | null) => Promise<void>;
  onChangePhoneNumber: (currentPassword: string, newPhone: string) => Promise<void>;
  onSaveReport: (
    payload: ReturnType<typeof createReportSnapshotPayload>
  ) => Promise<SavedHealthReport | null>;
  onDeleteReport: (reportId: string) => Promise<void>;
  t: TranslateFn;
}

export function ProfileView({
  user,
  isGuest = false,
  loginUrl = '',
  onOpenLogin,
  isMainMobile,
  userImage,
  langCode,
  translatingUi,
  activePlant,
  sensors,
  healthMetrics,
  litersSaved,
  savedReports,
  agroCardState,
  onLogPlantGrowth,
  onChangeLanguage,
  onUpdateProfilePhoto,
  onChangePhoneNumber,
  onSaveReport,
  onDeleteReport,
  t,
}: ProfileViewProps) {
  // Phone change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [phoneSuccess, setPhoneSuccess] = useState('');

  // Photo state
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Monthly / Yearly viewer state
  const [summaryPeriod, setSummaryPeriod] = useState<'monthly' | 'yearly'>('monthly');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [generatingPeriod, setGeneratingPeriod] = useState<ReportPeriod | null>(null);
  const [reportNotice, setReportNotice] = useState('');

  // Saved PDF Archive filter
  const [archiveFilter, setArchiveFilter] = useState<'all' | ReportPeriod>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [growthBusy, setGrowthBusy] = useState(false);
  const [copiedLoginLink, setCopiedLoginLink] = useState(false);

  const pendingGrowthPlants = useMemo(() => {
    if (!agroCardState) return 0;
    return agroCardState.enrolledPlants.filter(
      (ep) => !ep.creditedGrowthDays.includes(agroCardState.todayKey)
    ).length;
  }, [agroCardState]);

  const grade = getGrade(healthMetrics.total);

  const summaryPoints = useMemo(
    () => buildPeriodTrendPoints(summaryPeriod, sensors, healthMetrics.total),
    [summaryPeriod, sensors, healthMetrics.total]
  );

  const avgHealth = useMemo(() => {
    if (summaryPoints.length === 0) return healthMetrics.total;
    return Math.round(summaryPoints.reduce((acc, p) => acc + p.health, 0) / summaryPoints.length);
  }, [summaryPoints, healthMetrics.total]);

  const avgMoisture = useMemo(() => {
    if (summaryPoints.length === 0) return Math.round(sensors.moisture);
    return Math.round(summaryPoints.reduce((acc, p) => acc + p.moisture, 0) / summaryPoints.length);
  }, [summaryPoints, sensors.moisture]);

  const periodWaterSaved = useMemo(() => {
    const multiplier = summaryPeriod === 'yearly' ? 12 : 1;
    return Number((litersSaved * multiplier).toFixed(1));
  }, [litersSaved, summaryPeriod]);

  const filteredReports = useMemo(() => {
    if (archiveFilter === 'all') return savedReports;
    return savedReports.filter((r) => r.period === archiveFilter);
  }, [savedReports, archiveFilter]);

  const handlePhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    setPhotoBusy(true);
    try {
      const dataUrl = await readAndResizeImageFile(file, 360);
      await onUpdateProfilePhoto(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Unable to upload photo.');
    } finally {
      setPhotoBusy(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPhoneError('');
    setPhoneSuccess('');
    setPhoneBusy(true);
    try {
      await onChangePhoneNumber(currentPassword, newPhone);
      setPhoneSuccess(t('phoneUpdatedMsg'));
      setCurrentPassword('');
      setNewPhone('');
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Failed to update phone number.');
    } finally {
      setPhoneBusy(false);
    }
  };

  const handleGenerateAndDownload = async (period: ReportPeriod) => {
    setGeneratingPeriod(period);
    setReportNotice('');
    try {
      const payload = createReportSnapshotPayload({
        plant: activePlant,
        period,
        sensors,
        healthMetrics,
        gradeLabel: grade.label,
        litersSaved: period === 'yearly' ? litersSaved * 12 : litersSaved,
      });
      const saved = await onSaveReport(payload);
      downloadHealthReportPdf({
        ...(saved || payload),
        ownerName: user.name,
        ownerPhone: user.phone,
      });
      setReportNotice(t('reportSavedNotice'));
    } finally {
      setGeneratingPeriod(null);
    }
  };

  const periodLabel = (period: ReportPeriod) => {
    if (period === '24h') return t('daily24hTab');
    if (period === '7d') return t('weekly7dTab');
    if (period === 'monthly') return t('monthlyReportTab');
    return t('yearlyReportTab');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {userImage ? (
              <img
                src={userImage}
                alt={user.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-[#10B981] shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center text-[#10B981] shrink-0">
                <User className="w-7 h-7" />
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-[#10B981]">
                {isMainMobile ? t('mainMobile') : t('linkedMobile')} · {user.phone}
              </p>
              <h2 className="text-2xl font-bold tracking-tight">{t('profileTitle')}</h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                {t('profileDesc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Top Row: Photo + Language + Change Phone Number */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Card 1: Profile Photo & Language Change */}
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 space-y-5">
          <div className="space-y-3">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Camera className="w-4 h-4 text-[#10B981]" />
              {t('profilePhotoTitle')}
            </h3>
            <div className="flex items-center gap-4">
              {userImage ? (
                <img
                  src={userImage}
                  alt={user.name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#10B981] shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-full border border-dashed border-emerald-400 dark:border-emerald-700 bg-[#F4F8F6] dark:bg-[#0A0F0D] flex items-center justify-center text-[#10B981] shrink-0">
                  <User className="w-6 h-6" />
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <label className="px-3.5 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                  {photoBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                  <span>{userImage ? t('changePhotoBtn') : t('uploadImageBtn')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handlePhotoFile(e)}
                    className="sr-only"
                  />
                </label>

                {userImage && (
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => void onUpdateProfilePhoto(null)}
                    className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> {t('removeImageBtn')}
                  </button>
                )}
              </div>
            </div>
            {photoError && <p className="text-xs text-rose-500">{photoError}</p>}
          </div>

          <div className="pt-4 border-t border-emerald-100 dark:border-emerald-900/40 space-y-2">
            <label className="font-bold text-sm flex items-center gap-2">
              {translatingUi ? (
                <Loader2 className="w-4 h-4 text-[#10B981] animate-spin" />
              ) : (
                <Globe className="w-4 h-4 text-[#10B981]" />
              )}
              {t('languageSettingsTitle')}
            </label>
            <select
              value={langCode}
              onChange={(e) => onChangeLanguage(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm font-medium focus:outline-none focus:border-[#10B981] cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-white dark:bg-[#121A16] text-slate-900 dark:text-white">
                  {l.name} ({l.native})
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Card 2 & 3: Separate Login Link (when in Direct Access mode) or Change Phone Number */}
        {isGuest ? (
          <section className="lg:col-span-2 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 space-y-4">
            <h3 className="font-bold text-base flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#10B981]" />
              {t('directAccessTitle')}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t('separateLoginLinkDesc')}
            </p>
            {loginUrl && (
              <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] px-3.5 py-2.5 text-xs font-mono break-all text-slate-700 dark:text-slate-300">
                {loginUrl}
              </div>
            )}
            <div className="flex flex-wrap gap-2.5">
              <a
                href={loginUrl || '?login=1'}
                onClick={(e) => {
                  if (onOpenLogin) {
                    e.preventDefault();
                    onOpenLogin();
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{t('openLoginLinkBtn')}</span>
              </a>
              {loginUrl && (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(loginUrl)
                      .then(() => {
                        setCopiedLoginLink(true);
                        setTimeout(() => setCopiedLoginLink(false), 2000);
                      })
                      .catch(() => {});
                  }}
                  className="px-4 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedLoginLink ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedLoginLink ? t('copied') : t('copyLoginLinkBtn')}</span>
                </button>
              )}
            </div>
          </section>
        ) : (
          <section className="lg:col-span-2 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-base flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#10B981]" />
                {t('changeNumberTitle')}
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {t('phoneNumber')}: <strong className="text-slate-900 dark:text-white">{user.phone}</strong>
              </span>
            </div>

            {phoneError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{phoneError}</span>
              </div>
            )}

            {phoneSuccess && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{phoneSuccess}</span>
              </div>
            )}

            <form onSubmit={(e) => void handlePhoneSubmit(e)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t('newPhoneLabel')}
                </label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="e.g., 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm focus:outline-none focus:border-[#10B981]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t('currentPasswordLabel')}
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-sm focus:outline-none focus:border-[#10B981]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    aria-label="Toggle password visibility"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={phoneBusy}
                  className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {phoneBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{t('updateNumberBtn')}</span>
                </button>
              </div>
            </form>
          </section>
        )}
      </div>

      {/* All AgroCard Wallet & Activity History */}
      {agroCardState && (
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#10B981]" />
                {t('agroCardAllTimeLabel')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t('agroCardSubtitle')} {t('agroCardMonthlyResetNote')}
              </p>
            </div>

            {agroCardState.totalEnrolledPlants > 0 && (
              <button
                type="button"
                disabled={growthBusy || pendingGrowthPlants === 0}
                onClick={async () => {
                  setGrowthBusy(true);
                  try {
                    await onLogPlantGrowth();
                  } finally {
                    setGrowthBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-55 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {growthBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {pendingGrowthPlants > 0
                    ? t('logAllGrowthBtn', { amount: pendingGrowthPlants * 10 })
                    : t('allGrowthLoggedToday')}
                </span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('agroCardAllTimeLabel')}</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-[#10B981] mt-1">
                {agroCardState.lifetimeAgroCard.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {agroCardState.ledger.length} total transactions
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('agroCardMonthlyLabel')} ({agroCardState.monthKey})
              </p>
              <p className="text-3xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
                {agroCardState.monthlyAgroCard.toLocaleString()}
              </p>
              <div className="mt-2">
                <div className="w-full h-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
                  <div
                    className="h-full bg-[#10B981] rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((agroCardState.monthlyAgroCard / 300) * 100))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {agroCardState.limitUnlocked
                    ? t('agroCardUnlockReached', { limit: agroCardState.plantLimit })
                    : t('agroCardUnlockRemaining', { remaining: agroCardState.agroCardToUnlock })}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">{t('agroCardPlantSlotsLabel')}</p>
              <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                {agroCardState.monthlyPlantsAdded} / {agroCardState.plantLimit}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-[#10B981] font-semibold mt-1 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 shrink-0" />
                {agroCardState.limitUnlocked
                  ? t('agroCardUnlockReached', { limit: agroCardState.plantLimit })
                  : t('agroCardRuleLimit')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            <span className="px-2.5 py-1 rounded-md border border-emerald-500/30 bg-emerald-500/10">
              {t('agroCardRuleEnroll')}
            </span>
            <span className="px-2.5 py-1 rounded-md border border-cyan-500/30 bg-cyan-500/10 text-cyan-800 dark:text-cyan-300">
              {t('agroCardRuleGrowth')}
            </span>
            <span className="px-2.5 py-1 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300">
              {t('agroCardRuleLimit')}
            </span>
          </div>

          {agroCardState.monthlyArchive.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t('agroCardMonthlyHistoryTitle')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {agroCardState.monthlyArchive.map((m) => (
                  <div
                    key={m.monthKey}
                    className="rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-3 text-xs flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white font-mono">{m.monthKey}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {m.plantsEnrolledCount} plants · {m.growthDaysLogged} growth days
                      </p>
                    </div>
                    <span className="font-bold font-mono tabular-nums text-[#10B981] text-sm">
                      +{m.agroCardEarned}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {t('agroCardLedgerTitle')} ({agroCardState.ledger.length})
            </h4>
            {agroCardState.ledger.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 rounded-lg border border-dashed border-emerald-200 dark:border-emerald-900/40 p-4 text-center">
                {t('agroCardNoActivity')}
              </p>
            ) : (
              <div className="max-h-60 overflow-y-auto divide-y divide-emerald-100 dark:divide-emerald-900/40 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
                {agroCardState.ledger.slice(0, 60).map((tx) => (
                  <div key={tx.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Sprout
                        className={`w-4 h-4 shrink-0 ${
                          tx.type === 'enrollment' ? 'text-[#10B981]' : 'text-cyan-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {tx.plantName} ·{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            {tx.type === 'enrollment'
                              ? t('agroCardEnrollAction')
                              : t('agroCardGrowthAction')}
                          </span>
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {tx.dateKey} ({tx.monthKey})
                        </p>
                      </div>
                    </div>
                    <span className="font-bold font-mono tabular-nums text-[#10B981] shrink-0">
                      +{tx.amount} AgroCard
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Monthly & Yearly Report Explorer */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#10B981]" />
              {summaryPeriod === 'monthly' ? t('monthlyReportTab') : t('yearlyReportTab')} — {activePlant.name}
            </h3>
            {hoveredIdx !== null && summaryPoints[hoveredIdx] && (
              <p className="text-xs font-mono text-[#10B981] mt-0.5 tabular-nums">
                {summaryPoints[hoveredIdx].label} · {t('healthIndexLabel')} {summaryPoints[hoveredIdx].health}/100 · {t('metricMoisture')}{' '}
                {summaryPoints[hoveredIdx].moisture}%
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex p-1 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
              {(['monthly', 'yearly'] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setSummaryPeriod(period)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    summaryPeriod === period
                      ? 'bg-[#10B981] text-slate-950'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {period === 'monthly' ? t('monthlyReportTab') : t('yearlyReportTab')}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={generatingPeriod !== null}
              onClick={() => void handleGenerateAndDownload(summaryPeriod)}
              className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {generatingPeriod === summaryPeriod ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>
                {summaryPeriod === 'monthly'
                  ? t('generateMonthlyPdfBtn')
                  : t('generateYearlyPdfBtn')}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('avgHealthLabel')}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#10B981] mt-1">
              {avgHealth} / 100
            </p>
          </div>
          <div className="rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('avgMoistureLabel')}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400 mt-1">
              {avgMoisture}%
            </p>
          </div>
          <div className="rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t('waterSavedPeriodLabel')}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              {periodWaterSaved} L
            </p>
          </div>
        </div>

        {/* Dynamic SVG Chart for Monthly (7 intervals) or Yearly (12 months) */}
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 680 200" className="w-full min-w-[480px] h-52 cursor-crosshair">
            {[25, 50, 75, 100].map((v) => {
              const y = 170 - v * 1.4;
              return (
                <g key={v}>
                  <line x1="40" y1={y} x2="660" y2={y} stroke="rgba(16,185,129,0.14)" strokeDasharray="4 4" />
                  <text x="8" y={y + 4} fill="#64748b" fontSize="10" className="font-mono">
                    {v}
                  </text>
                </g>
              );
            })}
            {(() => {
              const step = summaryPoints.length > 1 ? 580 / (summaryPoints.length - 1) : 100;
              return (
                <>
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="3"
                    points={summaryPoints
                      .map((pt, i) => `${60 + i * step},${170 - pt.health * 1.4}`)
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2.5"
                    strokeDasharray="5 3"
                    points={summaryPoints
                      .map((pt, i) => `${60 + i * step},${170 - pt.moisture * 1.4}`)
                      .join(' ')}
                  />
                  {summaryPoints.map((pt, i) => {
                    const x = 60 + i * step;
                    return (
                      <g
                        key={pt.label}
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                      >
                        <circle cx={x} cy={170 - pt.health * 1.4} r={hoveredIdx === i ? 6 : 4} fill="#10B981" />
                        <circle cx={x} cy={170 - pt.moisture * 1.4} r={hoveredIdx === i ? 5.5 : 3.5} fill="#06b6d4" />
                        <rect x={x - 20} y="15" width="40" height="165" fill="transparent" />
                        <text x={x} y="192" textAnchor="middle" fill="#94a3b8" fontSize="10.5">
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
        </div>
      </section>

      {/* All Saved PDF Reports Archive */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#10B981]" />
              {t('allPdfReportsTitle')} ({savedReports.length})
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t('allPdfReportsDesc')}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['24h', '7d', 'monthly', 'yearly'] as const).map((period) => (
              <button
                key={period}
                type="button"
                disabled={generatingPeriod !== null}
                onClick={() => void handleGenerateAndDownload(period)}
                className="px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3 h-3 text-[#10B981]" />
                {periodLabel(period)}
              </button>
            ))}
          </div>
        </div>

        {reportNotice && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{reportNotice}</span>
          </div>
        )}

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(['all', '24h', '7d', 'monthly', 'yearly'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setArchiveFilter(filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                archiveFilter === filter
                  ? 'bg-[#10B981] text-slate-950'
                  : 'border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-600 dark:text-slate-300'
              }`}
            >
              {filter === 'all' ? t('periodAll') : periodLabel(filter)}
            </button>
          ))}
        </div>

        {filteredReports.length === 0 ? (
          <div className="rounded-xl border border-dashed border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-6 text-center text-xs text-slate-600 dark:text-slate-400">
            {t('noSavedReports')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReports.map((rep) => (
              <article
                key={rep.id}
                className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[11px] font-semibold text-[#10B981]">
                      <span>{periodLabel(rep.period)}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">
                        {rep.healthScore}/100 ({rep.grade})
                      </span>
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5 truncate">
                      {rep.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                      <Calendar className="w-3 h-3" />
                      {t('savedOnLabel')}: {new Date(rep.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-200/70 dark:border-emerald-900/40">
                  <button
                    type="button"
                    onClick={() =>
                      downloadHealthReportPdf({
                        ...rep,
                        ownerName: user.name,
                        ownerPhone: user.phone,
                      })
                    }
                    className="px-3.5 py-1.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> {t('downloadPdfBtn')}
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === rep.id}
                    onClick={async () => {
                      setDeletingId(rep.id);
                      try {
                        await onDeleteReport(rep.id);
                      } finally {
                        setDeletingId(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    {deletingId === rep.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                    {t('deleteReportBtn')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
