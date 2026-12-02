import React, { useState } from 'react';
import { MessageSquare, Star, X } from 'lucide-react';
import { Translations } from '../services/i18n';

interface FeedbackModalProps {
  t: Translations;
  onRateSubmit: (stars: number) => Promise<void>;
  onFeedbackSubmit: (message: string) => Promise<void>;
  onDismiss: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  t,
  onRateSubmit,
  onFeedbackSubmit,
  onDismiss,
}) => {
  const [mode, setMode] = useState<'prompt' | 'rate' | 'feedback' | 'thanks'>('prompt');
  const [selectedStars, setSelectedStars] = useState(5);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRateClick = async () => {
    // Attempt native Capacitor Play In-App Review if available on Android wrapper
    const cap = (window as unknown as {
      Capacitor?: { Plugins?: { InAppReview?: { requestReview?: () => Promise<void> } } };
    }).Capacitor;
    if (cap?.Plugins?.InAppReview?.requestReview) {
      try {
        await cap.Plugins.InAppReview.requestReview();
        await onRateSubmit(5);
        setMode('thanks');
        return;
      } catch {
        // Fallback to in-app rating selector below
      }
    }
    setMode('rate');
  };

  const submitRating = async () => {
    setSubmitting(true);
    try {
      await onRateSubmit(selectedStars);
      setMode('thanks');
    } finally {
      setSubmitting(false);
    }
  };

  const submitText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    setSubmitting(true);
    try {
      await onFeedbackSubmit(message.trim());
      setMode('thanks');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.feedbackTitle}
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md rounded-3xl p-6 bg-[#141728] border border-amber-400/40 shadow-2xl text-center">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            aria-label={t.close}
            className="min-h-[36px] min-w-[36px] rounded-xl hover:bg-white/10 flex items-center justify-center text-slate-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'prompt' && (
          <>
            <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 mb-3">
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
            </div>
            <h2 className="font-display font-bold text-xl text-white">
              {t.feedbackQuestion}
            </h2>
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleRateClick}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                {t.rateUs}
              </button>
              <button
                type="button"
                onClick={() => setMode('feedback')}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] border border-slate-700 text-slate-100 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>{t.sendFeedback}</span>
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl text-slate-400 hover:text-white text-xs font-medium cursor-pointer"
              >
                {t.maybeLater}
              </button>
            </div>
          </>
        )}

        {mode === 'rate' && (
          <>
            <h2 className="font-display font-bold text-xl text-white">{t.rateUs}</h2>
            <div className="mt-5 flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedStars(s)}
                  aria-label={`${s} ${t.stars}`}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                >
                  <Star
                    className={`w-8 h-8 transition-transform ${
                      s <= selectedStars
                        ? 'text-amber-400 fill-amber-400 scale-110'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={submitRating}
              className="mt-6 w-full min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm cursor-pointer"
            >
              {t.submitFeedback}
            </button>
          </>
        )}

        {mode === 'feedback' && (
          <form onSubmit={submitText} className="flex flex-col gap-3 text-left">
            <h2 className="font-display font-bold text-xl text-white text-center">
              {t.sendFeedback}
            </h2>
            <textarea
              rows={4}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t.feedbackPlaceholder}
              className="w-full rounded-2xl p-3 bg-[#0B0D18] border border-slate-700 text-sm text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-sm cursor-pointer"
            >
              {t.submitFeedback}
            </button>
          </form>
        )}

        {mode === 'thanks' && (
          <div className="py-4 space-y-4">
            <p className="font-display font-bold text-lg text-emerald-300">{t.feedbackThanks}</p>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[46px] px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm cursor-pointer"
            >
              {t.close}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
