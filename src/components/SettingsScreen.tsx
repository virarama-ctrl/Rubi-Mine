import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  ChevronRight,
  Crown,
  FileText,
  Globe,
  History,
  Info,
  LogOut,
  Music,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Volume2,
} from 'lucide-react';
import { Language, NotificationCategory, PlayerSaveData } from '../game/types';
import { Translations } from '../services/i18n';
import { NOTIFICATION_CATEGORIES } from '../services/notifications';
import { LegalModal, LegalModalKind } from './LegalModals';

interface SettingsScreenProps {
  t: Translations;
  save: PlayerSaveData;
  unreadNotificationsCount: number;
  restoringPurchases: boolean;
  onChangeLanguage: (lang: Language) => void;
  onToggleSetting: (key: 'soundEnabled' | 'musicEnabled' | 'hapticsEnabled') => void;
  onChangeVolume: (key: 'soundVolume' | 'musicVolume', value: number) => void;
  onToggleMasterNotifications: () => void;
  onToggleNotificationCategory: (cat: NotificationCategory) => void;
  onOpenInbox: () => void;
  onClearNotificationHistory: () => void;
  onRestorePurchases: () => void;
  onOpenHowToPlay: () => void;
  onSignOut: () => void;
  onBack: () => void;
}

const ToggleSwitch: React.FC<{
  enabled: boolean;
  label: string;
  onLabel: string;
  offLabel: string;
  onClick: () => void;
}> = ({ enabled, label, onLabel, offLabel, onClick }) => (
  <button
    type="button"
    role="switch"
    aria-checked={enabled}
    aria-label={label}
    onClick={onClick}
    className={`relative min-h-[36px] min-w-[74px] px-3 rounded-full text-xs font-bold transition-colors flex items-center justify-center cursor-pointer ${
      enabled
        ? 'bg-emerald-600 text-white shadow-[0_0_16px_rgba(16,185,129,0.35)]'
        : 'bg-slate-800 text-slate-400 border border-slate-700'
    }`}
  >
    {enabled ? onLabel : offLabel}
  </button>
);

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  t,
  save,
  unreadNotificationsCount,
  restoringPurchases,
  onChangeLanguage,
  onToggleSetting,
  onChangeVolume,
  onToggleMasterNotifications,
  onToggleNotificationCategory,
  onOpenInbox,
  onClearNotificationHistory,
  onRestorePurchases,
  onOpenHowToPlay,
  onSignOut,
  onBack,
}) => {
  const [legalKind, setLegalKind] = useState<LegalModalKind | null>(null);
  const prefs = save.notificationPrefs;

  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#090A12]/95 border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.back}
          className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display font-bold text-lg sm:text-xl text-white">
          {t.settings}
        </h1>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 pb-12">
        {/* 1-5: Background Music + Music Volume, Sound Effects + Sound Volume, Vibration */}
        <section className="rounded-3xl p-5 bg-[#121526] border border-slate-800 flex flex-col divide-y divide-slate-800/80">
          {/* 1 & 2: Background Music & Music Volume */}
          <div className="pb-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Music className="w-5 h-5 text-violet-400" />
                <span className="font-semibold text-sm sm:text-base text-white">
                  {t.backgroundMusic}
                </span>
              </div>
              <ToggleSwitch
                enabled={save.musicEnabled}
                label={t.backgroundMusic}
                onLabel={t.on}
                offLabel={t.off}
                onClick={() => onToggleSetting('musicEnabled')}
              />
            </div>

            <div className="flex items-center justify-between gap-4 pl-8">
              <label htmlFor="music-volume-slider" className="text-xs text-slate-400 whitespace-nowrap">
                {t.musicVolume}
              </label>
              <div className="flex items-center gap-3 flex-1 max-w-[220px]">
                <input
                  id="music-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={save.musicVolume}
                  onChange={(e) => onChangeVolume('musicVolume', Number(e.target.value))}
                  aria-label={t.musicVolume}
                  className="w-full accent-violet-500 cursor-pointer"
                />
                <span className="w-10 text-right font-mono-num text-xs text-slate-300">
                  {save.musicVolume}%
                </span>
              </div>
            </div>
          </div>

          {/* 3 & 4: Sound Effects & Sound Volume */}
          <div className="py-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Volume2 className="w-5 h-5 text-amber-400" />
                <span className="font-semibold text-sm sm:text-base text-white">
                  {t.soundEffects}
                </span>
              </div>
              <ToggleSwitch
                enabled={save.soundEnabled}
                label={t.soundEffects}
                onLabel={t.on}
                offLabel={t.off}
                onClick={() => onToggleSetting('soundEnabled')}
              />
            </div>

            <div className="flex items-center justify-between gap-4 pl-8">
              <label htmlFor="sound-volume-slider" className="text-xs text-slate-400 whitespace-nowrap">
                {t.soundVolume}
              </label>
              <div className="flex items-center gap-3 flex-1 max-w-[220px]">
                <input
                  id="sound-volume-slider"
                  type="range"
                  min={0}
                  max={100}
                  value={save.soundVolume}
                  onChange={(e) => onChangeVolume('soundVolume', Number(e.target.value))}
                  aria-label={t.soundVolume}
                  className="w-full accent-amber-400 cursor-pointer"
                />
                <span className="w-10 text-right font-mono-num text-xs text-slate-300">
                  {save.soundVolume}%
                </span>
              </div>
            </div>
          </div>

          {/* 5: Vibration */}
          <div className="pt-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-sky-400" />
              <span className="font-semibold text-sm sm:text-base text-white">
                {t.hapticFeedback}
              </span>
            </div>
            <ToggleSwitch
              enabled={save.hapticsEnabled}
              label={t.hapticFeedback}
              onLabel={t.on}
              offLabel={t.off}
              onClick={() => onToggleSetting('hapticsEnabled')}
            />
          </div>
        </section>

        {/* 6: Notifications */}
        <section className="rounded-3xl p-5 bg-[#121526] border border-slate-800 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-rose-400" />
              <div>
                <div className="font-display font-bold text-base text-white">
                  {t.notifications}
                </div>
                <div className="text-xs text-slate-400">{t.notificationsMaster}</div>
              </div>
            </div>
            <ToggleSwitch
              enabled={prefs.masterEnabled}
              label={t.notificationsMaster}
              onLabel={t.on}
              offLabel={t.off}
              onClick={onToggleMasterNotifications}
            />
          </div>

          {prefs.permissionState === 'denied' && (
            <p className="text-xs text-amber-300 bg-amber-950/35 border border-amber-500/35 rounded-xl p-3">
              {t.permissionBlockedNotice}
            </p>
          )}

          <div className="flex flex-col divide-y divide-slate-800/70">
            {NOTIFICATION_CATEGORIES.map((cat) => (
              <div key={cat} className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-xs sm:text-sm text-slate-200">{t.categoryLabels[cat]}</span>
                <ToggleSwitch
                  enabled={prefs.categories[cat]}
                  label={t.categoryLabels[cat]}
                  onLabel={t.on}
                  offLabel={t.off}
                  onClick={() => onToggleNotificationCategory(cat)}
                />
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenInbox}
              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-slate-700 text-xs font-semibold text-slate-100 flex items-center justify-center gap-2 cursor-pointer"
            >
              <History className="w-4 h-4 text-emerald-400" />
              <span>
                {t.notificationInbox}
                {unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={onClearNotificationHistory}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1A1F36] hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-rose-300 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>{t.clearHistory}</span>
            </button>
          </div>
        </section>

        {/* 7: Language — Tamil / English */}
        <section className="rounded-3xl p-5 bg-[#121526] border border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="font-display font-bold text-base text-white">{t.language}</div>
              <div className="text-xs text-slate-400">English / தமிழ்</div>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0D18] border border-slate-800">
            <button
              type="button"
              onClick={() => onChangeLanguage('en')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                save.language === 'en' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLanguage('ta')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                save.language === 'ta' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              தமிழ்
            </button>
          </div>
        </section>

        {/* Purchases & Help */}
        <section className="rounded-3xl bg-[#121526] border border-slate-800 flex flex-col divide-y divide-slate-800/80 overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Crown className="w-5 h-5 text-amber-400" />
              <div>
                <div className="font-semibold text-sm sm:text-base text-white">
                  {t.playBillingSectionTitle}
                </div>
                <div className="text-xs text-slate-400">
                  {save.entitlements.adFree ? t.adFreeActiveBadge : t.freeToPlayBanner}
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={restoringPurchases}
              onClick={onRestorePurchases}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#1A1F36] hover:bg-[#232A48] border border-slate-700 text-xs font-semibold text-slate-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${restoringPurchases ? 'animate-spin' : ''}`} />
              <span>{t.restorePurchases}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHowToPlay}
            className="min-h-[56px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#181C32] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-sky-400" />
              <span className="font-semibold text-sm sm:text-base text-white">
                {t.howToPlay}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </section>

        {/* 8-10: Privacy Policy, Terms & Conditions, About RUBI MINE */}
        <section className="rounded-3xl bg-[#121526] border border-slate-800 flex flex-col divide-y divide-slate-800/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setLegalKind('privacy')}
            className="min-h-[56px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#181C32] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <span className="font-semibold text-sm sm:text-base text-white">
                {t.privacyPolicy}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => setLegalKind('terms')}
            className="min-h-[56px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#181C32] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-sky-400" />
              <span className="font-semibold text-sm sm:text-base text-white">
                {t.termsAndConditions}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => setLegalKind('about')}
            className="min-h-[56px] px-5 py-3 flex items-center justify-between text-left hover:bg-[#181C32] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Info className="w-5 h-5 text-amber-400" />
              <span className="font-semibold text-sm sm:text-base text-white">
                {t.aboutGame}
              </span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>
        </section>

        {/* 11: Sign Out */}
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[52px] w-full px-5 py-3 rounded-2xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/40 text-rose-200 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{t.signOut}</span>
        </button>
      </main>

      {legalKind && (
        <LegalModal
          kind={legalKind}
          language={save.language}
          t={t}
          onClose={() => setLegalKind(null)}
        />
      )}
    </div>
  );
};
