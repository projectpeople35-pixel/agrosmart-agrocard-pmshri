import React, { useState, useEffect, useMemo } from 'react';
import {
  Smartphone,
  ShieldCheck,
  Trash2,
  RefreshCw,
  LogOut,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  UserPlus,
  LogIn,
  Globe,
  ImagePlus,
  Search,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  X,
  ArrowLeft,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { AppLogo } from './AppLogo';
import { LANGUAGES } from '../data/agrosmart';
import type { UiTranslationKey } from '../data/translations';
import { readAndResizeImageFile } from '../utils/imageUpload';
import { apiFetchJson } from '../utils/apiClient';
import type { AuthSessionState, AuthUser, MobileDeviceInfo } from '../types/agrosmart';

export type TranslateFn = (key: UiTranslationKey, vars?: Record<string, string | number>) => string;

function detectDefaultDeviceName(): string {
  if (typeof navigator === 'undefined') return 'Mobile Device';
  const ua = navigator.userAgent;
  if (/iPhone/i.test(ua)) return 'iPhone Mobile';
  if (/iPad/i.test(ua)) return 'iPad Tablet';
  if (/Android/i.test(ua)) return 'Android Mobile';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Mac/i.test(ua)) return 'Mac Computer';
  return 'Web Device';
}

interface AuthStartingPageProps {
  deviceId: string;
  initialHasAccount: boolean;
  sessionNotice: string;
  langCode: string;
  onChangeLanguage: (code: string) => void;
  onBackToApp?: () => void;
  t: TranslateFn;
  onAuthenticated: (session: AuthSessionState) => void;
}

export function AuthStartingPage({
  deviceId,
  initialHasAccount,
  sessionNotice,
  langCode,
  onChangeLanguage,
  onBackToApp,
  t,
  onAuthenticated,
}: AuthStartingPageProps) {
  const [mode, setMode] = useState<'register' | 'login' | 'forgot'>(initialHasAccount ? 'login' : 'register');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [deviceName] = useState(detectDefaultDeviceName);
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');

  useEffect(() => {
    setMode((prev) => (prev === 'forgot' ? 'forgot' : initialHasAccount ? 'login' : 'register'));
  }, [initialHasAccount]);

  const validatePhoneOnly = (raw: string): boolean => {
    if (raw.includes('@')) return false;
    const digits = raw.replace(/[^\d]/g, '');
    return digits.length >= 7 && digits.length <= 15;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessNotice('');

    if (!validatePhoneOnly(phone)) {
      setError(t('phoneNumberNoEmailError'));
      return;
    }

    if (mode === 'forgot') {
      if (newPassword !== confirmPassword) {
        setError(t('passwordMismatchError'));
        return;
      }
      setSubmitting(true);
      try {
        const res = await apiFetchJson<{ error?: string }>('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, phone, newPassword, confirmPassword }),
        });
        if (!res.ok) {
          throw new Error(res.data?.error || 'Unable to reset password.');
        }
        setPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setSuccessNotice(t('passwordResetSuccess'));
        setMode('login');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reset password.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name, phone, password, deviceId, deviceName }
          : { phone, password, deviceId, deviceName };

      const res = await apiFetchJson<{
        error?: string;
        token: string;
        user: AuthUser;
        currentDevice: MobileDeviceInfo;
        devices: MobileDeviceInfo[];
      }>(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(res.data?.error || 'Authentication failed.');
      }
      onAuthenticated({
        token: res.data.token,
        user: res.data.user,
        currentDevice: res.data.currentDevice,
        devices: res.data.devices,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete authentication.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:border-[#10B981]';

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] p-6 sm:p-8 shadow-xl space-y-5">
        {onBackToApp && (
          <div className="flex justify-start">
            <a
              href="?"
              onClick={(e) => {
                e.preventDefault();
                onBackToApp();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-[#10B981] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('backToAppBtn')}</span>
            </a>
          </div>
        )}
        <div className="flex flex-col items-center text-center space-y-3">
          <AppLogo sizeClass="w-20 h-20" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              AGROSMART <span className="text-[#10B981]">V2.5</span>
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {t('appSubtitle')}
            </p>
          </div>
        </div>

        {/* Language Selector */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#10B981]" />
            {t('chooseLanguageLabel')}
          </label>
          <select
            value={langCode}
            onChange={(e) => onChangeLanguage(e.target.value)}
            aria-label={t('chooseLanguageLabel')}
            className={inputCls}
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-white dark:bg-[#121A16]">
                {l.name} ({l.native})
              </option>
            ))}
          </select>
        </div>

        {/* Mode Toggle: One-Time Registration vs Sign In */}
        {mode !== 'forgot' ? (
          <>
            <div className="grid grid-cols-2 p-1 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D]">
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setSuccessNotice('');
                }}
                className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'register'
                    ? 'bg-[#10B981] text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> {t('oneTimeRegister')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setSuccessNotice('');
                }}
                className={`py-2 px-3 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'login'
                    ? 'bg-[#10B981] text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" /> {t('signIn')}
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {mode === 'register' ? t('registerDesc') : t('loginDesc')}
            </p>
          </>
        ) : (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-3.5 space-y-1">
            <h2 className="text-sm font-bold flex items-center gap-2 text-emerald-700 dark:text-[#10B981]">
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>{t('resetPasswordTitle')}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {t('resetPasswordDesc')}
            </p>
          </div>
        )}

        {sessionNotice && !error && !successNotice && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{sessionNotice}</span>
          </div>
        )}

        {successNotice && !error && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successNotice}</span>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'register' || mode === 'forgot') && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('fullName')}
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('fullNamePlaceholder')}
                className={inputCls}
              />
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t('phoneNumber')}
              </label>
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-[#10B981]">
                {t('phoneOnlyNote')}
              </span>
            </div>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g., 9876543210"
              className={inputCls}
            />
          </div>

          {mode === 'forgot' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('newPasswordLabel')}
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    maxLength={128}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('passwordPlaceholder')}
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('confirmPasswordLabel')}
                </label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  maxLength={128}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
                  className={inputCls}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {t('resetPasswordBtn')}
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
                className="w-full py-2 px-4 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-[#10B981] cursor-pointer"
              >
                {t('backToSignInBtn')}
              </button>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t('password')}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setSuccessNotice('');
                        setPassword('');
                      }}
                      className="text-xs font-semibold text-[#10B981] hover:underline cursor-pointer"
                    >
                      {t('forgotPasswordLink')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('passwordPlaceholder')}
                    className={`${inputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === 'register' ? t('completeRegistration') : t('signInBtn')}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

interface PostLoginSetupScreenProps {
  userName: string;
  langCode: string;
  onChangeLanguage: (code: string) => void;
  translating: boolean;
  userImage: string | null;
  onChangeUserImage: (dataUrl: string | null) => void;
  t: TranslateFn;
  onProceed: () => void;
}

export function PostLoginSetupScreen({
  userName,
  langCode,
  onChangeLanguage,
  translating,
  userImage,
  onChangeUserImage,
  t,
  onProceed,
}: PostLoginSetupScreenProps) {
  const [langSearch, setLangSearch] = useState('');
  const [imageError, setImageError] = useState('');

  const filteredLanguages = useMemo(() => {
    const q = langSearch.trim().toLowerCase();
    if (!q) return LANGUAGES;
    return LANGUAGES.filter(
      (l) => l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q)
    );
  }, [langSearch]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError('');
    try {
      const dataUrl = await readAndResizeImageFile(file, 360);
      onChangeUserImage(dataUrl);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to upload image.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-3xl rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-emerald-100 dark:border-emerald-900/40 pb-5">
          <div className="flex items-center gap-3.5">
            <AppLogo sizeClass="w-14 h-14" />
            <div>
              <p className="text-xs font-semibold text-[#10B981]">{userName}</p>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">{t('setupTitle')}</h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t('setupSubtitle')}
              </p>
            </div>
          </div>
          {translating && (
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#10B981]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t('translatingUi')}</span>
            </div>
          )}
        </div>

        {/* Step 1: Choose Language */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-sm font-bold flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#10B981]" />
              {t('chooseLanguageLabel')}
            </label>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] sm:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
                placeholder={t('searchLanguagePlaceholder')}
                className="bg-transparent w-full text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 max-h-60 overflow-y-auto pr-1">
            {filteredLanguages.map((lang) => {
              const selected = lang.code === langCode;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => onChangeLanguage(lang.code)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#10B981] bg-[#10B981]/15 text-emerald-800 dark:text-[#10B981]'
                      : 'border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981]/70'
                  }`}
                >
                  <div className="text-xs font-bold truncate">{lang.native}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{lang.name}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2: Optional Image Upload */}
        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {userImage ? (
              <img
                src={userImage}
                alt={userName}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#10B981]"
              />
            ) : (
              <div className="w-14 h-14 rounded-full border border-dashed border-emerald-400 dark:border-emerald-700 bg-white dark:bg-[#121A16] flex items-center justify-center text-[#10B981] shrink-0">
                <ImagePlus className="w-6 h-6" />
              </div>
            )}
            <div>
              <h2 className="text-sm font-bold">{t('addImageOptionalTitle')}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {t('addImageOptionalDesc')}
              </p>
              {imageError && <p className="text-xs text-rose-500 mt-1">{imageError}</p>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <label className="px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
              <ImagePlus className="w-3.5 h-3.5 text-[#10B981]" />
              <span>{t('uploadImageBtn')}</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="sr-only"
              />
            </label>
            {userImage && (
              <button
                type="button"
                onClick={() => onChangeUserImage(null)}
                className="px-3 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" /> {t('removeImageBtn')}
              </button>
            )}
          </div>
        </section>

        {/* Proceed Button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-1">
          <button
            type="button"
            disabled={translating}
            onClick={onProceed}
            className="px-6 py-3 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {translating && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{userImage ? t('continueToApp') : t('skipAndContinue')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

interface WelcomeTransitionScreenProps {
  userName: string;
  userImage: string | null;
  t: TranslateFn;
  onComplete: () => void;
}

export function WelcomeTransitionScreen({
  userName,
  userImage,
  t,
  onComplete,
}: WelcomeTransitionScreenProps) {
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onCompleteRef.current();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-slate-900 dark:text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] p-8 shadow-xl text-center space-y-6">
        <div className="flex justify-center">
          {userImage ? (
            <div className="relative">
              <img
                src={userImage}
                alt={userName}
                className="w-28 h-28 rounded-full object-cover border-4 border-[#10B981] shadow-lg"
              />
              <div className="absolute -bottom-1 -right-1 rounded-full bg-white dark:bg-[#121A16] p-1 border border-emerald-200 dark:border-emerald-900/50 shadow">
                <AppLogo sizeClass="w-8 h-8" />
              </div>
            </div>
          ) : (
            <AppLogo sizeClass="w-24 h-24" />
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#10B981]">
            AGROSMART V2.5
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance">
            {t('welcomeUserTitle', { name: userName })}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('openingDashboard')}
          </p>
        </div>

        <div className="w-full h-1.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 overflow-hidden">
          <div className="h-full bg-[#10B981] rounded-full animate-pulse w-full" />
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{t('openDashboardNow')}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface PhoneManagementViewProps {
  user: AuthUser | null;
  currentDevice: MobileDeviceInfo | null;
  devices: MobileDeviceInfo[];
  loginUrl: string;
  onOpenLogin: () => void;
  onRefreshDevices: () => Promise<void>;
  onRemoveDevice: (deviceId: string) => Promise<void>;
  onLogout: () => Promise<void>;
  t: TranslateFn;
}

export function PhoneManagementView({
  user,
  currentDevice,
  devices,
  loginUrl,
  onOpenLogin,
  onRefreshDevices,
  onRemoveDevice,
  onLogout,
  t,
}: PhoneManagementViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyLoginLink = async () => {
    try {
      await navigator.clipboard.writeText(loginUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!user || !currentDevice) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-[#10B981]" />
            {t('phoneMgmtTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('separateLoginLinkDesc')}
          </p>
        </div>

        <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-[#10B981]">
            <ShieldCheck className="w-4 h-4" />
            <span>{t('directAccessTitle')}</span>
          </div>
          <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] px-3.5 py-2.5 text-xs font-mono break-all text-slate-700 dark:text-slate-300">
            {loginUrl}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={loginUrl}
              onClick={(e) => {
                e.preventDefault();
                onOpenLogin();
              }}
              className="px-4 py-2 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t('openLoginLinkBtn')}</span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyLoginLink()}
              className="px-4 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-[#F4F8F6] dark:bg-[#0A0F0D] hover:border-[#10B981] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? t('copied') : t('copyLoginLinkBtn')}</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  const handleRefresh = async () => {
    setError('');
    setRefreshing(true);
    try {
      await onRefreshDevices();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh devices.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRemove = async (targetId: string) => {
    setError('');
    setBusyId(targetId);
    try {
      await onRemoveDevice(targetId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove mobile.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Smartphone className="w-6 h-6 text-[#10B981]" />
            {t('phoneMgmtTitle')}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t('phoneMgmtDesc')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-[#121A16] hover:border-[#10B981] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#10B981] ${refreshing ? 'animate-spin' : ''}`} />
            {t('refreshList')}
          </button>
          <button
            onClick={() => void onLogout()}
            className="px-3.5 py-2 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> {t('signOutMobile')}
          </button>
        </div>
      </div>

      {/* Account Summary */}
      <section className="rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-white dark:bg-[#121A16] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#10B981]">{t('accountHolder')}</p>
          <p className="text-lg font-bold">{user.name}</p>
          <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400">
            {user.phone} · {currentDevice.name} ({currentDevice.isMain ? t('mainMobile') : t('linkedMobile')})
          </p>
        </div>

        <div className="px-4 py-3 rounded-lg border border-emerald-200 dark:border-emerald-900/40 bg-[#F4F8F6] dark:bg-[#0A0F0D] text-right">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t('activeMobileSlots')}</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#10B981]">
            {devices.length}
          </p>
        </div>
      </section>

      {!currentDevice.isMain && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{t('managedByMain')}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Connected Mobiles List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {devices.map((device, idx) => {
          const isCurrent = device.id === currentDevice.id;
          const canRemove = currentDevice.isMain && !device.isMain;
          return (
            <article
              key={device.id}
              className={`rounded-xl border p-5 flex flex-col justify-between gap-4 bg-white dark:bg-[#121A16] ${
                device.isMain
                  ? 'border-[#10B981]/60'
                  : 'border-emerald-200 dark:border-emerald-900/40'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smartphone className={`w-5 h-5 ${device.isMain ? 'text-[#10B981]' : 'text-slate-400'}`} />
                    <span className="text-xs font-semibold text-emerald-700 dark:text-[#10B981]">
                      {device.isMain ? t('mainMobile') : `Mobile ${idx + 1}`}
                    </span>
                  </div>
                  {isCurrent && (
                    <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                      {t('linkedMobile')}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold">{device.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  {new Date(device.lastActiveAt).toLocaleString()}
                </p>
              </div>

              {canRemove ? (
                <button
                  onClick={() => void handleRemove(device.id)}
                  disabled={busyId === device.id}
                  className="w-full py-2 px-3 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-60 text-rose-700 dark:text-rose-300 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {busyId === device.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="w-3.5 h-3.5" />
                  )}
                  {t('removeMobile')}
                </button>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-emerald-100 dark:border-emerald-900/40">
                  {device.isMain ? t('primaryAdminDevice') : t('managedByMain')}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
