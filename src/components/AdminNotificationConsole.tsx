import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Edit3,
  FilePlus2,
  Lock,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  CampaignAudience,
  CampaignLanguageTarget,
  NotificationCampaign,
  NotificationCategory,
} from '../game/types';
import {
  deleteAdminCampaign,
  saveAdminCampaign,
  subscribeAdminCampaigns,
  verifyAdminAccess,
} from '../services/firebase';
import { NOTIFICATION_CATEGORIES, NOTIFICATION_TEMPLATES } from '../services/notifications';
import { RubiLogoLockup } from './LogoEmblem';

interface AdminNotificationConsoleProps {
  user: User | null;
  onGoogleSignIn: () => void;
  onBackToGame: () => void;
}

export const AdminNotificationConsole: React.FC<AdminNotificationConsoleProps> = ({
  user,
  onGoogleSignIn,
  onBackToGame,
}) => {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [campaigns, setCampaigns] = useState<NotificationCampaign[]>([]);
  const [fcmServerConfigured, setFcmServerConfigured] = useState<boolean | null>(null);

  const [editingId, setEditingId] = useState<string>('');
  const [titleEn, setTitleEn] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [bodyEn, setBodyEn] = useState('');
  const [bodyTa, setBodyTa] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('/?screen=inbox');
  const [category, setCategory] = useState<NotificationCategory>('game_updates');
  const [targetAudience, setTargetAudience] = useState<CampaignAudience>('all_opted_in');
  const [languageTarget, setLanguageTarget] = useState<CampaignLanguageTarget>('all');
  const [dedupeKey, setDedupeKey] = useState('');
  const [scheduleAtStr, setScheduleAtStr] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    setChecking(true);
    verifyAdminAccess(user).then((ok) => {
      if (mounted) {
        setIsAdmin(ok);
        setChecking(false);
      }
    });
    return () => {
      mounted = false;
    };
  }, [user]);

  useEffect(() => {
    if (!isAdmin) return;
    const unsub = subscribeAdminCampaigns(setCampaigns);
    fetch('/api/admin/fcm-status')
      .then((r) => r.json())
      .then((d) => setFcmServerConfigured(Boolean(d.configured)))
      .catch(() => setFcmServerConfigured(false));
    return () => unsub();
  }, [isAdmin]);

  const resetForm = () => {
    setEditingId('');
    setTitleEn('');
    setTitleTa('');
    setBodyEn('');
    setBodyTa('');
    setImageUrl('');
    setDestinationUrl('/?screen=inbox');
    setCategory('game_updates');
    setTargetAudience('all_opted_in');
    setLanguageTarget('all');
    setDedupeKey('');
    setScheduleAtStr('');
  };

  const applyTemplate = (tplKey: string) => {
    const tpl = NOTIFICATION_TEMPLATES.find((x) => x.key === tplKey);
    if (!tpl) return;
    setTitleEn(tpl.titleEn);
    setTitleTa(tpl.titleTa);
    setBodyEn(tpl.bodyEn);
    setBodyTa(tpl.bodyTa);
    setCategory(tpl.category);
    setTargetAudience(tpl.targetAudience);
    setDestinationUrl(tpl.destinationUrl);
    setDedupeKey(`${tpl.key}_${new Date().toISOString().slice(0, 10)}`);
  };

  const loadDraft = (c: NotificationCampaign) => {
    setEditingId(c.id);
    setTitleEn(c.titleEn);
    setTitleTa(c.titleTa);
    setBodyEn(c.bodyEn);
    setBodyTa(c.bodyTa);
    setImageUrl(c.imageUrl || '');
    setDestinationUrl(c.destinationUrl || '/?screen=inbox');
    setCategory(c.category);
    setTargetAudience(c.targetAudience);
    setLanguageTarget(c.languageTarget);
    setDedupeKey(c.dedupeKey);
    if (c.scheduledAt) {
      setScheduleAtStr(new Date(c.scheduledAt).toISOString().slice(0, 16));
    } else {
      setScheduleAtStr('');
    }
  };

  const handleSave = async (status: 'draft' | 'scheduled' | 'sent') => {
    if (!user) return;
    setErrorMsg(null);
    setFeedbackMsg(null);

    if (!titleEn.trim() || !bodyEn.trim()) {
      setErrorMsg('English Title and Message Description are required.');
      return;
    }

    let scheduledAt: number | null = null;
    if (status === 'scheduled') {
      const parsed = scheduleAtStr ? Date.parse(scheduleAtStr) : NaN;
      if (Number.isNaN(parsed) || parsed <= Date.now()) {
        setErrorMsg('Select a valid future date & time to schedule this notification.');
        return;
      }
      scheduledAt = parsed;
    }

    setBusy(true);
    try {
      const finalDedupe =
        dedupeKey.trim() ||
        `${category}_${titleEn.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)}_${new Date().toISOString().slice(0, 10)}`;

      const res = await saveAdminCampaign(
        user,
        {
          id: editingId || '',
          titleEn,
          titleTa,
          bodyEn,
          bodyTa,
          imageUrl,
          destinationUrl,
          category,
          targetAudience,
          languageTarget,
          status,
          dedupeKey: finalDedupe,
          scheduledAt,
          sentAt: status === 'sent' ? Date.now() : null,
        },
        campaigns
      );

      if (status === 'sent') {
        if (res.fcmDispatch?.configured) {
          setFeedbackMsg(
            `Campaign published & dispatched via FCM (${res.fcmDispatch.sent}/${res.fcmDispatch.targeted} devices).`
          );
        } else {
          setFeedbackMsg(
            'Campaign published to Firestore In-App Inbox. Configure FIREBASE_SERVICE_ACCOUNT_JSON on the server to enable external FCM device push dispatch.'
          );
        }
      } else {
        setFeedbackMsg(status === 'draft' ? 'Draft saved.' : 'Campaign scheduled.');
      }

      resetForm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('DUPLICATE_CAMPAIGN')) {
        setErrorMsg('Duplicate campaign blocked: a sent campaign already uses this deduplication key.');
      } else {
        setErrorMsg('Unable to save campaign. Verify admin Firestore permissions.');
      }
    } finally {
      setBusy(false);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen w-full bg-[#090A12] text-slate-200 flex items-center justify-center p-6">
        Verifying RUBI TECH PARK admin access...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-md rounded-3xl p-7 bg-[#121526] border border-rose-500/40 shadow-2xl space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-300">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display font-bold text-xl text-white">
            RUBI TECH PARK Admin Console
          </h1>
          <p className="text-sm text-slate-300">
            {!user
              ? 'Administrator Google authentication is required to manage push campaigns.'
              : 'Your signed-in Google account is not authorized for admin notification publishing.'}
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            {!user && (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-white text-slate-900 font-bold text-sm cursor-pointer"
              >
                Sign In with Google
              </button>
            )}
            <button
              type="button"
              onClick={onBackToGame}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] border border-slate-700 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              Return to RUBI MINE
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sentCampaigns = campaigns.filter((c) => c.status === 'sent');
  const totalFcmSent = sentCampaigns.reduce((s, c) => s + (c.deliveryStats?.sent || 0), 0);

  return (
    <div className="min-h-screen w-full bg-[#090A12] text-slate-100 flex flex-col">
      <header className="sticky top-0 z-30 bg-[#090A12]/95 border-b border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToGame}
            className="min-h-[44px] px-3 rounded-xl bg-[#151829] border border-slate-800 hover:border-slate-600 flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Game</span>
          </button>
          <RubiLogoLockup compact />
        </div>
        <span className="text-xs font-semibold text-emerald-400">
          Admin Console · {user.email}
        </span>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Reporting & Server Status */}
        <section className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl p-4 bg-[#121526] border border-slate-800">
            <div className="text-xs text-slate-400">Sent Announcements</div>
            <div className="font-mono-num font-bold text-2xl text-white mt-1">
              {sentCampaigns.length}
            </div>
          </div>
          <div className="rounded-2xl p-4 bg-[#121526] border border-slate-800">
            <div className="text-xs text-slate-400">Device Pushes Dispatched</div>
            <div className="font-mono-num font-bold text-2xl text-emerald-400 mt-1">
              {totalFcmSent}
            </div>
          </div>
          <div className="rounded-2xl p-4 bg-[#121526] border border-slate-800">
            <div className="text-xs text-slate-400">FCM Server Credentials</div>
            <div className="text-sm font-semibold mt-1.5 flex items-center gap-1.5">
              {fcmServerConfigured ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">Admin SDK Configured</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span className="text-amber-300">In-App Ready (Admin SDK Secret Needed for External Push)</span>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Compose Announcement */}
        <section className="lg:col-span-7 rounded-3xl p-6 bg-[#121526] border border-slate-800 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-white">
              {editingId ? 'Edit Announcement' : 'Compose Announcement'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
              >
                New Blank Draft
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {NOTIFICATION_TEMPLATES.map((tpl) => (
              <button
                key={tpl.key}
                type="button"
                onClick={() => applyTemplate(tpl.key)}
                className="px-3 py-1.5 rounded-lg bg-[#1A1F36] hover:bg-[#232A48] border border-slate-700 text-xs font-semibold text-amber-200 cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="rounded-xl p-3 bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}
          {feedbackMsg && (
            <div className="rounded-xl p-3 bg-emerald-950/50 border border-emerald-500/40 text-xs text-emerald-200">
              {feedbackMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Title (English)*</label>
              <input
                type="text"
                maxLength={120}
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="RUBI MINE UPDATE 💎"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Title (Tamil)</label>
              <input
                type="text"
                maxLength={120}
                value={titleTa}
                onChange={(e) => setTitleTa(e.target.value)}
                placeholder="RUBI MINE புதிய பதிப்பு 💎"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Description (English)*</label>
              <textarea
                rows={3}
                maxLength={500}
                value={bodyEn}
                onChange={(e) => setBodyEn(e.target.value)}
                placeholder="New levels and exciting challenges are now available!"
                className="w-full p-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Description (Tamil)</label>
              <textarea
                rows={3}
                maxLength={500}
                value={bodyTa}
                onChange={(e) => setBodyTa(e.target.value)}
                placeholder="புதிய நிலைகளும் சவாலான புதிர்களும் இப்போது தயாராக உள்ளன!"
                className="w-full p-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              >
                {NOTIFICATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as CampaignAudience)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              >
                <option value="all_opted_in">All Opted-In Players</option>
                {NOTIFICATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    Subscribers: {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Language Target</label>
              <select
                value={languageTarget}
                onChange={(e) => setLanguageTarget(e.target.value as CampaignLanguageTarget)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              >
                <option value="all">English + Tamil</option>
                <option value="en">English Only</option>
                <option value="ta">Tamil Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Destination URL / Deep Link</label>
              <input
                type="text"
                maxLength={500}
                value={destinationUrl}
                onChange={(e) => setDestinationUrl(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Optional Promo Image URL</label>
              <input
                type="url"
                maxLength={500}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Campaign Dedupe Key</label>
              <input
                type="text"
                maxLength={120}
                value={dedupeKey}
                onChange={(e) => setDedupeKey(e.target.value)}
                placeholder="auto-generated if empty"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Schedule Time (Local)</label>
              <input
                type="datetime-local"
                value={scheduleAtStr}
                onChange={(e) => setScheduleAtStr(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#0B0D18] border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave('sent')}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send Immediately</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave('scheduled')}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <CalendarClock className="w-4 h-4" />
              <span>Schedule</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleSave('draft')}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E233A] hover:bg-[#272D4B] border border-slate-700 text-slate-100 font-semibold text-xs flex items-center gap-2 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Save Draft</span>
            </button>
          </div>
        </section>

        {/* Campaign History */}
        <section className="lg:col-span-5 rounded-3xl p-6 bg-[#121526] border border-slate-800 flex flex-col gap-3 max-h-[760px] overflow-y-auto">
          <h2 className="font-display font-bold text-lg text-white">Campaign History</h2>
          {campaigns.length === 0 ? (
            <p className="text-xs text-slate-400">No announcements yet.</p>
          ) : (
            campaigns.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl p-4 bg-[#0B0D18] border border-slate-800 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono-num">
                  <span className="uppercase font-bold text-amber-300">{c.status}</span>
                  <span className="text-slate-400">{c.category}</span>
                </div>
                <div className="font-semibold text-sm text-white">{c.titleEn}</div>
                <p className="text-xs text-slate-400 line-clamp-2">{c.bodyEn}</p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>
                    Targeted: {c.deliveryStats.targeted} · Sent: {c.deliveryStats.sent}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadDraft(c)}
                      aria-label={`Edit ${c.titleEn}`}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-sky-300 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAdminCampaign(c.id)}
                      aria-label={`Delete ${c.titleEn}`}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
};
