import React from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  ExternalLink,
  Megaphone,
  Trash2,
} from 'lucide-react';
import { InboxNotificationItem } from '../game/types';
import { Translations } from '../services/i18n';

interface NotificationInboxScreenProps {
  t: Translations;
  items: InboxNotificationItem[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClearHistory: () => void;
  onOpenDestination: (item: InboxNotificationItem) => void;
  onBack: () => void;
}

export const NotificationInboxScreen: React.FC<NotificationInboxScreenProps> = ({
  t,
  items,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onClearHistory,
  onOpenDestination,
  onBack,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#090A12]/95 border-b border-slate-800/80 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={t.back}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display font-bold text-lg sm:text-xl text-white">
              {t.notificationInbox}
            </h1>
            <p className="text-xs text-slate-400 font-mono-num">
              {unreadCount} {t.unreadCountLabel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="min-h-[40px] px-3 rounded-xl bg-[#151829] border border-slate-700 hover:border-emerald-400/60 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span className="hidden sm:inline">{t.markAllRead}</span>
            </button>
          )}
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              aria-label={t.clearHistory}
              className="min-h-[40px] px-3 rounded-xl bg-[#151829] border border-slate-700 hover:border-rose-400/60 text-xs font-semibold text-rose-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t.clearHistory}</span>
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-3.5 pb-12">
        {items.length === 0 ? (
          <div className="rounded-3xl p-10 bg-[#121526] border border-slate-800 text-center flex flex-col items-center gap-3 mt-4">
            <div className="w-12 h-12 rounded-2xl bg-slate-800/70 flex items-center justify-center text-slate-400">
              <Bell className="w-6 h-6" />
            </div>
            <p className="text-sm text-slate-300">{t.noNotifications}</p>
          </div>
        ) : (
          items.map((item) => {
            const dateStr = new Date(item.timestamp).toLocaleString(undefined, {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <article
                key={item.id}
                onClick={() => {
                  if (!item.read) onMarkRead(item.id);
                }}
                className={`rounded-2xl p-4 sm:p-5 border transition-colors ${
                  item.read
                    ? 'bg-[#111424] border-slate-800/80'
                    : 'bg-[#171C34] border-amber-400/45 shadow-[0_10px_30px_rgba(245,158,11,0.1)]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-amber-300 font-semibold">
                        {t.categoryLabels[item.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{dateStr}</span>
                      {!item.read && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400 font-bold">NEW</span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-display font-bold text-base sm:text-lg text-white">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-300 leading-relaxed">{item.body}</p>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-400/30 flex items-center justify-center text-rose-400 shrink-0">
                    <Megaphone className="w-5 h-5" />
                  </div>
                </div>

                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="mt-3 w-full max-h-48 rounded-xl object-cover border border-slate-800"
                  />
                )}

                {item.destinationUrl && (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenDestination(item);
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{t.openAction}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </article>
            );
          })
        )}
      </main>
    </div>
  );
};
