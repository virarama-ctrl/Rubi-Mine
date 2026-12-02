import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';

const app = initializeApp();
const FIRESTORE_DATABASE_ID = 'ai-studio-rubipuzzlequest-fda5e3cc-fd69-43b0-aeeb-0a150264e2a2';
const db = getFirestore(app, FIRESTORE_DATABASE_ID);
const messaging = getMessaging(app);

async function dispatchCampaignById(campaignId: string, camp: FirebaseFirestore.DocumentData) {
  // Prevent duplicate delivery if already counted unless forced reset
  const stats = (camp.deliveryStats || {}) as { targeted?: number; sent?: number };
  if ((stats.sent ?? 0) > 0 && camp.sentAt) {
    return;
  }

  const tokensSnap = await db
    .collection('fcmTokens')
    .where('masterEnabled', '==', true)
    .get();

  const eligible: { docId: string; token: string; lang: 'en' | 'ta' }[] = [];
  for (const snap of tokensSnap.docs) {
    const d = snap.data();
    const cats = (d.categories || {}) as Record<string, boolean>;
    const lang: 'en' | 'ta' = d.language === 'ta' ? 'ta' : 'en';

    if (camp.languageTarget !== 'all' && camp.languageTarget !== lang) continue;
    if (camp.category !== 'announcements') {
      if (camp.targetAudience === 'all_opted_in') {
        if (!cats[camp.category]) continue;
      } else if (!cats[camp.targetAudience]) {
        continue;
      }
    }
    if (typeof d.token === 'string' && d.token.length >= 10) {
      eligible.push({ docId: snap.id, token: d.token, lang });
    }
  }

  let sent = 0;
  let failed = 0;

  for (const lang of ['en', 'ta'] as const) {
    const batch = eligible.filter((t) => t.lang === lang);
    if (batch.length === 0) continue;

    const title = lang === 'ta' && camp.titleTa ? camp.titleTa : camp.titleEn;
    const body = lang === 'ta' && camp.bodyTa ? camp.bodyTa : camp.bodyEn;

    const resp = await messaging.sendEachForMulticast({
      tokens: batch.map((b) => b.token),
      notification: {
        title,
        body,
        ...(camp.imageUrl ? { imageUrl: camp.imageUrl } : {}),
      },
      data: {
        campaignId,
        category: String(camp.category || 'announcements'),
        destinationUrl: String(camp.destinationUrl || '/?screen=inbox'),
        title,
        body,
      },
      android: {
        priority: 'high',
        notification: {
          channelId: 'rubi_mine_alerts',
          color: '#E11D48',
        },
      },
    });

    sent += resp.successCount;
    failed += resp.failureCount;

    const cleanups: Promise<unknown>[] = [];
    resp.responses.forEach((r, idx) => {
      const code = r.error?.code;
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        cleanups.push(db.collection('fcmTokens').doc(batch[idx].docId).delete());
      }
    });
    if (cleanups.length > 0) {
      await Promise.allSettled(cleanups);
    }
  }

  await db.collection('notifications').doc(campaignId).update({
    'deliveryStats.targeted': eligible.length,
    'deliveryStats.sent': sent,
    'deliveryStats.failed': failed,
  });
}

// Automatically dispatches push notifications when a campaign becomes status='sent'
export const onNotificationCampaignSent = onDocumentWritten(
  {
    document: 'notifications/{campaignId}',
    database: FIRESTORE_DATABASE_ID,
  },
  async (event) => {
    const after = event.data?.after;
    if (!after?.exists) return;
    const data = after.data();
    if (!data || data.status !== 'sent') return;
    await dispatchCampaignById(event.params.campaignId, data);
  }
);

// Processes scheduled notifications every 5 minutes
export const dispatchScheduledNotifications = onSchedule('every 5 minutes', async () => {
  const now = Date.now();
  const snap = await db
    .collection('notifications')
    .where('status', '==', 'scheduled')
    .get();

  for (const docSnap of snap.docs) {
    const d = docSnap.data();
    if (typeof d.scheduledAt === 'number' && d.scheduledAt <= now) {
      await docSnap.ref.update({
        status: 'sent',
        sentAt: now,
      });
    }
  }
});
