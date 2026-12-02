import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { Language } from '../game/types';
import { AuthFormMode, validateEmailPasswordInput } from '../services/authErrors';
import { Translations } from '../services/i18n';
import { LegalModal, LegalModalKind } from './LegalModals';
import { LauncherIconArtwork, RubiLogoLockup } from './LogoEmblem';
import TITLE_BACKDROP_SRC from '../assets/images/rubi_title_backdrop_1794600646511.jpg';

interface GoogleSignInScreenProps {
  t: Translations;
  language: Language;
  loading: boolean;
  restoring: boolean;
  error: string | null;
  profileLoadFailed: boolean;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailRegister: (email: string, password: string, nickname: string) => Promise<void>;
  onPasswordReset: (email: string) => Promise<boolean>;
  onGoogleSignIn: () => Promise<void>;
  onRetryRestore: () => Promise<void>;
  onSwitchAccount: () => Promise<void>;
  onClearError: () => void;
  onToggleLanguage: () => void;
}

const GoogleGIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.74-2.48 1.18-4.22 1.18-3.25 0-6-2.19-6.98-5.14H1.02v3.14C3.03 21.17 7.18 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.02 14.03A7.18 7.18 0 0 1 4.64 12c0-.7.13-1.39.38-2.03V6.83H1.02A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.02 5.17l4-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.83c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.18 0 3.03 2.83 1.02 6.83l4 3.14C6 7.02 8.75 4.83 12 4.83Z"
    />
  </svg>
);

export const GoogleSignInScreen: React.FC<GoogleSignInScreenProps> = ({
  t,
  language,
  loading,
  restoring,
  error,
  profileLoadFailed,
  onEmailSignIn,
  onEmailRegister,
  onPasswordReset,
  onGoogleSignIn,
  onRetryRestore,
  onSwitchAccount,
  onClearError,
  onToggleLanguage,
}) => {
  const [bgFailed, setBgFailed] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalKind | null>(null);
  const [mode, setMode] = useState<AuthFormMode>('login');
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [activeAction, setActiveAction] = useState<'email' | 'google' | null>(null);

  const isBusy = loading || restoring;
  const displayedError = localValidationError || error;

  const switchMode = (nextMode: AuthFormMode) => {
    setMode(nextMode);
    setLocalValidationError(null);
    setResetSent(false);
    setPassword('');
    setConfirmPassword('');
    onClearError();
  };

  const clearFeedbackOnInput = () => {
    if (localValidationError) setLocalValidationError(null);
    if (resetSent) setResetSent(false);
    if (error) onClearError();
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    const validationMsg = validateEmailPasswordInput({
      mode,
      email,
      password,
      confirmPassword,
      t,
    });
    if (validationMsg) {
      setLocalValidationError(validationMsg);
      return;
    }

    setLocalValidationError(null);
    setResetSent(false);
    setActiveAction('email');
    try {
      if (mode === 'login') {
        await onEmailSignIn(email, password);
      } else if (mode === 'register') {
        await onEmailRegister(email, password, nickname);
      } else {
        const sent = await onPasswordReset(email);
        if (sent) {
          setResetSent(true);
        }
      }
    } finally {
      setActiveAction(null);
    }
  };

  const handleGoogleClick = async () => {
    if (isBusy) return;
    setLocalValidationError(null);
    setResetSent(false);
    setActiveAction('google');
    try {
      await onGoogleSignIn();
    } finally {
      setActiveAction(null);
    }
  };

  const submitLabel = (() => {
    if (restoring) return t.restoringProgress;
    if (loading && activeAction === 'email') {
      if (mode === 'register') return t.auth.creatingAccount;
      if (mode === 'reset') return t.auth.sendingReset;
      return t.signingIn;
    }
    if (mode === 'register') return t.auth.registerBtn;
    if (mode === 'reset') return t.auth.sendResetBtn;
    return t.auth.signInBtn;
  })();

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between bg-[#090A12]">
      {/* Full-screen gaming backdrop */}
      {!bgFailed ? (
        <img
          src={TITLE_BACKDROP_SRC}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(139,92,246,0.28),_#090A12_65%)]"
        />
      )}

      {/* Atmospheric gradient scrim & subtle ambient crystal glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#090A12]/80 via-[#090A12]/55 to-[#090A12]/95"
      />

      {/* Top language switcher */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 pt-4 flex items-center justify-end">
        <button
          type="button"
          onClick={onToggleLanguage}
          aria-label={t.language}
          className="min-h-[42px] px-4 rounded-xl bg-[#151829]/90 border border-slate-700/70 text-xs font-semibold text-slate-200 hover:border-amber-400/60 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Globe className="w-4 h-4 text-emerald-400" />
          <span>{language === 'en' ? 'தமிழ் / EN' : 'EN / தமிழ்'}</span>
        </button>
      </div>

      {/* Center Welcome & Authentication Card */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-5 text-center">
        {/* Animated Glowing Crystal Crest */}
        <div className="relative mb-3 animate-float-slow">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-rose-500/35 via-violet-500/30 to-emerald-400/35 blur-xl animate-pulse-glow"
          />
          <LauncherIconArtwork className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto" />
        </div>

        <RubiLogoLockup />

        <p
          className={`mt-2 text-xs sm:text-sm font-semibold text-amber-300/95 ${
            language === 'en' ? 'tracking-[0.26em] uppercase' : 'tracking-normal'
          }`}
        >
          {t.tagline}
        </p>

        {/* Auth Surface */}
        <div className="mt-5 w-full max-w-md rounded-3xl p-5 sm:p-6 bg-[#131628]/92 border border-slate-700/80 shadow-2xl backdrop-blur-md">
          {profileLoadFailed ? (
            <div className="space-y-4">
              <h1 className="font-display font-bold text-xl text-white">
                {t.welcomeTitle}
              </h1>
              {displayedError && (
                <div
                  role="alert"
                  data-testid="auth-error-banner"
                  className="rounded-xl p-3.5 bg-rose-950/60 border border-rose-500/45 text-xs sm:text-sm text-rose-200 text-left leading-relaxed"
                >
                  {displayedError}
                </div>
              )}
              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isBusy}
                  data-testid="auth-retry-restore-btn"
                  onClick={() => void onRetryRestore()}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 hover:brightness-110 active:scale-[0.98] disabled:opacity-70 text-white font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  <span>{restoring ? t.restoringProgress : t.auth.retryRestoreBtn}</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  data-testid="auth-switch-account-btn"
                  onClick={() => void onSwitchAccount()}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-slate-800/80 hover:bg-slate-700/80 border border-slate-600/70 text-slate-200 font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-slate-300" />
                  <span>{t.auth.switchAccountBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <h1 className="font-display font-bold text-lg sm:text-xl text-white">
                {mode === 'reset' ? t.auth.resetTitle : t.welcomeTitle}
              </h1>
              <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                {mode === 'reset' ? t.auth.resetSubtitle : t.welcomeSubtitle}
              </p>

              {/* Mode Switcher Tabs (Sign In / Create Account) */}
              {mode !== 'reset' && (
                <div
                  role="tablist"
                  aria-label="Authentication mode"
                  className="mt-4 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#0B0D18] border border-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    data-testid="auth-tab-login"
                    disabled={isBusy}
                    onClick={() => switchMode('login')}
                    className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      mode === 'login'
                        ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.auth.signInTab}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'register'}
                    data-testid="auth-tab-register"
                    disabled={isBusy}
                    onClick={() => switchMode('register')}
                    className={`min-h-[40px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      mode === 'register'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-md'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t.auth.registerTab}
                  </button>
                </div>
              )}

              {displayedError && (
                <div
                  role="alert"
                  data-testid="auth-error-banner"
                  className="mt-3.5 rounded-xl p-3 bg-rose-950/60 border border-rose-500/45 text-xs text-rose-200 text-left leading-relaxed"
                >
                  {displayedError}
                </div>
              )}

              {resetSent && (
                <div
                  role="status"
                  data-testid="auth-success-banner"
                  className="mt-3.5 rounded-xl p-3 bg-emerald-950/60 border border-emerald-500/45 text-xs text-emerald-200 text-left leading-relaxed flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{t.auth.resetEmailSent}</span>
                </div>
              )}

              <form onSubmit={handleFormSubmit} noValidate className="mt-4 space-y-3 text-left">
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="rubi-auth-nickname"
                      className="block text-[11px] font-semibold text-slate-300 mb-1"
                    >
                      {t.auth.playerNameLabel}
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="rubi-auth-nickname"
                        data-testid="auth-nickname-input"
                        type="text"
                        maxLength={40}
                        autoComplete="nickname"
                        disabled={isBusy}
                        value={nickname}
                        onChange={(e) => {
                          setNickname(e.target.value);
                          clearFeedbackOnInput();
                        }}
                        placeholder={t.auth.playerNamePlaceholder}
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#0B0D18] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/80 transition-colors"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="rubi-auth-email"
                    className="block text-[11px] font-semibold text-slate-300 mb-1"
                  >
                    {t.auth.emailLabel}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="rubi-auth-email"
                      data-testid="auth-email-input"
                      type="email"
                      required
                      autoComplete="email"
                      inputMode="email"
                      disabled={isBusy}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFeedbackOnInput();
                      }}
                      placeholder={t.auth.emailPlaceholder}
                      className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#0B0D18] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/80 transition-colors"
                    />
                  </div>
                </div>

                {mode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="rubi-auth-password"
                        className="block text-[11px] font-semibold text-slate-300"
                      >
                        {t.auth.passwordLabel}
                      </label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          data-testid="auth-forgot-link"
                          disabled={isBusy}
                          onClick={() => switchMode('reset')}
                          className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 hover:underline cursor-pointer"
                        >
                          {t.auth.forgotPassword}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="rubi-auth-password"
                        data-testid="auth-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        disabled={isBusy}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          clearFeedbackOnInput();
                        }}
                        placeholder={t.auth.passwordPlaceholder}
                        className="w-full min-h-[44px] pl-10 pr-11 rounded-xl bg-[#0B0D18] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400/80 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="rubi-auth-confirm-password"
                      className="block text-[11px] font-semibold text-slate-300 mb-1"
                    >
                      {t.auth.confirmPasswordLabel}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="rubi-auth-confirm-password"
                        data-testid="auth-confirm-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        disabled={isBusy}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          clearFeedbackOnInput();
                        }}
                        placeholder={t.auth.confirmPasswordPlaceholder}
                        className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl bg-[#0B0D18] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/80 transition-colors"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  data-testid="auth-submit-btn"
                  className={`mt-1 w-full min-h-[48px] px-5 py-2.5 rounded-2xl active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait text-white font-bold text-sm sm:text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    mode === 'register'
                      ? 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-500 hover:brightness-110'
                      : 'bg-gradient-to-r from-rose-600 via-rose-500 to-amber-500 hover:brightness-110'
                  }`}
                >
                  {isBusy && (activeAction === 'email' || restoring) ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : null}
                  <span>{submitLabel}</span>
                </button>
              </form>

              {mode === 'reset' ? (
                <button
                  type="button"
                  data-testid="auth-back-to-login"
                  disabled={isBusy}
                  onClick={() => switchMode('login')}
                  className="mt-4 w-full min-h-[40px] text-xs font-semibold text-slate-300 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{t.auth.backToSignIn}</span>
                </button>
              ) : (
                <>
                  <div className="my-4 flex items-center gap-3">
                    <div className="h-px flex-1 bg-slate-700/70" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t.auth.orContinueWith}
                    </span>
                    <div className="h-px flex-1 bg-slate-700/70" />
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    data-testid="google-signin-btn"
                    onClick={() => void handleGoogleClick()}
                    className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-white hover:bg-slate-100 active:scale-[0.98] disabled:opacity-70 disabled:cursor-wait text-slate-900 font-semibold text-sm shadow-lg transition-all flex items-center justify-center gap-3 cursor-pointer"
                  >
                    {isBusy && activeAction === 'google' ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin text-rose-600" />
                        <span>{t.signingIn}</span>
                      </>
                    ) : (
                      <>
                        <GoogleGIcon />
                        <span>{t.continueWithGoogle}</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </>
          )}

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{t.brandOwner}</span>
          </div>
        </div>
      </main>

      {/* Footer Privacy & Terms Links */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-5 pb-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-400">
        <button
          type="button"
          onClick={() => setLegalModal('privacy')}
          className="min-h-[36px] px-2 hover:text-white underline-offset-4 hover:underline cursor-pointer"
        >
          {t.privacyPolicy}
        </button>
        <span aria-hidden="true" className="hidden sm:inline">·</span>
        <button
          type="button"
          onClick={() => setLegalModal('terms')}
          className="min-h-[36px] px-2 hover:text-white underline-offset-4 hover:underline cursor-pointer"
        >
          {t.termsAndConditions}
        </button>
      </footer>

      {legalModal && (
        <LegalModal
          kind={legalModal}
          language={language}
          t={t}
          onClose={() => setLegalModal(null)}
        />
      )}
    </div>
  );
};
