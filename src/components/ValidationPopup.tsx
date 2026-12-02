import React, { useEffect } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  HelpCircle,
  Info,
  X,
} from 'lucide-react';
import { ValidationPopupType } from '../game/types';
import { Translations } from '../services/i18n';
import { ActiveValidationPopup } from '../services/validation';

interface ValidationPopupModalProps {
  popup: ActiveValidationPopup;
  t: Translations;
  onDismiss: () => void;
}

const STYLE_BY_TYPE: Record<
  ValidationPopupType,
  {
    border: string;
    glow: string;
    iconBg: string;
    accentText: string;
    btnBg: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    border: 'border-emerald-400/60',
    glow: 'shadow-[0_20px_60px_rgba(16,185,129,0.28)]',
    iconBg: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300',
    accentText: 'text-emerald-300',
    btnBg: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    Icon: CheckCircle2,
  },
  warning: {
    border: 'border-amber-400/60',
    glow: 'shadow-[0_20px_60px_rgba(245,158,11,0.28)]',
    iconBg: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    accentText: 'text-amber-300',
    btnBg: 'bg-amber-500 hover:bg-amber-400 text-slate-950',
    Icon: AlertTriangle,
  },
  error: {
    border: 'border-rose-500/65',
    glow: 'shadow-[0_20px_60px_rgba(225,29,72,0.32)]',
    iconBg: 'bg-rose-500/15 border-rose-400/45 text-rose-300',
    accentText: 'text-rose-300',
    btnBg: 'bg-rose-600 hover:bg-rose-500 text-white',
    Icon: AlertCircle,
  },
  info: {
    border: 'border-violet-400/55',
    glow: 'shadow-[0_20px_60px_rgba(139,92,246,0.28)]',
    iconBg: 'bg-violet-500/15 border-violet-400/40 text-violet-300',
    accentText: 'text-violet-300',
    btnBg: 'bg-violet-600 hover:bg-violet-500 text-white',
    Icon: Info,
  },
  confirm: {
    border: 'border-amber-400/60',
    glow: 'shadow-[0_20px_60px_rgba(245,158,11,0.26)]',
    iconBg: 'bg-amber-500/15 border-amber-400/40 text-amber-300',
    accentText: 'text-amber-300',
    btnBg: 'bg-rose-600 hover:bg-rose-500 text-white',
    Icon: HelpCircle,
  },
};

export const ValidationPopupModal: React.FC<ValidationPopupModalProps> = ({
  popup,
  t,
  onDismiss,
}) => {
  const theme = STYLE_BY_TYPE[popup.type];
  const Icon = theme.Icon;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        popup.onCancel?.();
        onDismiss();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss, popup]);

  const handleConfirm = () => {
    const cb = popup.onConfirm;
    onDismiss();
    cb?.();
  };

  const handleCancel = () => {
    const cb = popup.onCancel;
    onDismiss();
    cb?.();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="validation-popup-title"
      data-testid="validation-popup"
      className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4 transition-opacity duration-200"
    >
      <div
        className={`w-full max-w-sm rounded-3xl p-6 bg-gradient-to-b from-[#171B30] to-[#0E1120] border ${theme.border} ${theme.glow} text-center transform transition-transform duration-200 scale-100`}
      >
        <div className="flex justify-end -mt-2 -mr-2">
          <button
            type="button"
            onClick={handleCancel}
            aria-label={t.close}
            className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`w-14 h-14 mx-auto rounded-2xl border flex items-center justify-center animate-pulse-glow ${theme.iconBg}`}
        >
          <Icon className="w-7 h-7" />
        </div>

        <h2
          id="validation-popup-title"
          className={`mt-4 font-display font-bold text-xl ${theme.accentText}`}
        >
          {popup.title}
        </h2>

        <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">{popup.message}</p>

        <div className="mt-6 flex items-center justify-center gap-3">
          {popup.type === 'confirm' && (
            <button
              type="button"
              onClick={handleCancel}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] border border-slate-700 text-slate-200 font-semibold text-sm cursor-pointer"
            >
              {popup.cancelLabel || t.cancel}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            className={`flex-1 min-h-[46px] px-5 py-2.5 rounded-xl font-display font-bold text-sm transition-transform active:scale-[0.98] cursor-pointer ${theme.btnBg}`}
          >
            {popup.confirmLabel || (popup.type === 'confirm' ? t.confirm : t.ok)}
          </button>
        </div>
      </div>
    </div>
  );
};

interface NotificationPermissionModalProps {
  t: Translations;
  onAllow: () => void;
  onDecline: () => void;
}

export const NotificationPermissionModal: React.FC<NotificationPermissionModalProps> = ({
  t,
  onAllow,
  onDecline,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label={t.permissionBenefitTitle}
    className="fixed inset-0 z-[70] bg-black/80 flex items-center justify-center p-4"
  >
    <div className="w-full max-w-md rounded-3xl p-6 bg-gradient-to-b from-[#171B30] to-[#0E1120] border border-amber-400/50 shadow-[0_20px_60px_rgba(245,158,11,0.22)] text-center">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 animate-pulse-glow">
        <Bell className="w-7 h-7" />
      </div>
      <h2 className="mt-4 font-display font-bold text-xl text-white">
        {t.permissionBenefitTitle}
      </h2>
      <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
        {t.permissionBenefitBody}
      </p>
      <div className="mt-6 flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onAllow}
          className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-sm cursor-pointer"
        >
          {t.enableNotificationsBtn}
        </button>
        <button
          type="button"
          onClick={onDecline}
          className="w-full min-h-[44px] px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-semibold cursor-pointer"
        >
          {t.notNowBtn}
        </button>
      </div>
    </div>
  </div>
);
