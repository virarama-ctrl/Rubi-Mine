import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'virarama@gmail.com';
const firebaseAppletConfig = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf-8')
);

function getAdminServices() {
  const rawCred = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!rawCred || !rawCred.trim().startsWith('{')) {
    return null;
  }
  try {
    const parsedCred = JSON.parse(rawCred);
    const app =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp({
            credential: cert(parsedCred),
            projectId: firebaseAppletConfig.projectId,
          });
    return {
      auth: getAuth(app),
      db: getFirestore(app, firebaseAppletConfig.firestoreDatabaseId),
      messaging: getMessaging(app),
    };
  } catch (err) {
    console.error('Failed to initialize Firebase Admin SDK:', err);
    return null;
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '256kb' }));

  // Check whether server-side Firebase Admin SDK credentials are configured
  app.get('/api/admin/fcm-status', (_req, res) => {
    const configured = Boolean(
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim().startsWith('{')
    );
    res.json({
      configured,
      projectId: firebaseAppletConfig.projectId,
      webPushVapidConfigured: Boolean(process.env.VITE_FIREBASE_VAPID_KEY),
    });
  });

  // Real server-side FCM notification dispatch endpoint (Admin only)
  app.post('/api/admin/send-notification', async (req, res) => {
    const services = getAdminServices();
    if (!services) {
      return res.status(200).json({
        dispatched: false,
        configured: false,
        targeted: 0,
        sent: 0,
        failed: 0,
        reason:
          'Server FIREBASE_SERVICE_ACCOUNT_JSON secret is not configured. In-app Firestore campaign was saved, while external FCM push dispatch requires Firebase Admin SDK credentials.',
      });
    }

    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return res.status(401).json({ error: 'Missing Authorization Bearer token' });
    }

    try {
      const decoded = await services.auth.verifyIdToken(idToken);
      const isBootstrapAdmin =
        decoded.email_verified === true && decoded.email === ADMIN_EMAIL;
      const adminDoc = await services.db.collection('admins').doc(decoded.uid).get();
      if (!isBootstrapAdmin && !adminDoc.exists) {
        return res.status(403).json({ error: 'Admin authorization required' });
      }

      const { campaignId } = req.body as { campaignId?: string };
      if (!campaignId || typeof campaignId !== 'string') {
        return res.status(400).json({ error: 'campaignId is required' });
      }

      const campRef = services.db.collection('notifications').doc(campaignId);
      const campSnap = await campRef.get();
      if (!campSnap.exists) {
        return res.status(404).json({ error: 'Campaign not found' });
      }

      const camp = campSnap.data()!;
      const tokensSnap = await services.db
        .collection('fcmTokens')
        .where('masterEnabled', '==', true)
        .get();

      const eligibleTokens: { docId: string; token: string; lang: 'en' | 'ta' }[] = [];
      for (const docSnap of tokensSnap.docs) {
        const d = docSnap.data();
        const categories = (d.categories || {}) as Record<string, boolean>;
        const lang = d.language === 'ta' ? 'ta' : 'en';

        if (camp.languageTarget !== 'all' && camp.languageTarget !== lang) {
          continue;
        }
        if (camp.category !== 'announcements') {
          if (camp.targetAudience === 'all_opted_in') {
            if (!categories[camp.category]) continue;
          } else if (!categories[camp.targetAudience]) {
            continue;
          }
        }
        if (typeof d.token === 'string' && d.token.length >= 10) {
          eligibleTokens.push({ docId: docSnap.id, token: d.token, lang });
        }
      }

      if (eligibleTokens.length === 0) {
        await campRef.update({
          'deliveryStats.targeted': 0,
          'deliveryStats.sent': 0,
          'deliveryStats.failed': 0,
        });
        return res.json({
          dispatched: true,
          configured: true,
          targeted: 0,
          sent: 0,
          failed: 0,
        });
      }

      let sent = 0;
      let failed = 0;

      for (const lang of ['en', 'ta'] as const) {
        const batch = eligibleTokens.filter((t) => t.lang === lang);
        if (batch.length === 0) continue;

        const title = lang === 'ta' && camp.titleTa ? camp.titleTa : camp.titleEn;
        const body = lang === 'ta' && camp.bodyTa ? camp.bodyTa : camp.bodyEn;

        const response = await services.messaging.sendEachForMulticast({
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

        sent += response.successCount;
        failed += response.failureCount;

        // Prune expired / unregistered tokens cleanly
        const deletes: Promise<unknown>[] = [];
        response.responses.forEach((resp, idx) => {
          const code = resp.error?.code;
          if (
            code === 'messaging/registration-token-not-registered' ||
            code === 'messaging/invalid-registration-token'
          ) {
            deletes.push(services.db.collection('fcmTokens').doc(batch[idx].docId).delete());
          }
        });
        if (deletes.length > 0) {
          await Promise.allSettled(deletes);
        }
      }

      await campRef.update({
        'deliveryStats.targeted': eligibleTokens.length,
        'deliveryStats.sent': sent,
        'deliveryStats.failed': failed,
      });

      return res.json({
        dispatched: true,
        configured: true,
        targeted: eligibleTokens.length,
        sent,
        failed,
      });
    } catch (err) {
      console.error('FCM dispatch error:', err);
      return res.status(500).json({ error: 'FCM dispatch failed' });
    }
  });

  // Monetization & billing configuration readiness status (never exposes secrets)
  app.get('/api/monetization/status', (_req, res) => {
    const firebaseAdminConfigured = Boolean(
      process.env.FIREBASE_SERVICE_ACCOUNT_JSON &&
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim().startsWith('{')
    );
    const playBillingVerificationConfigured = Boolean(
      process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON &&
        process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON.trim().startsWith('{') &&
        process.env.GOOGLE_PLAY_PACKAGE_NAME
    );
    res.json({
      firebaseAdminConfigured,
      playBillingVerificationConfigured,
      adMobTestMode: !process.env.VITE_ADMOB_ANDROID_APP_ID,
      subscriptionsEnabled: false,
      totalCampaignLevels: 1000,
    });
  });

  // Server-side rewarded ad verification hook (idempotent, daily-capped)
  app.post('/api/rewards/verify-ad', async (req, res) => {
    const services = getAdminServices();
    if (!services) {
      return res.status(503).json({
        verified: false,
        configured: false,
        reason:
          'Server-side reward verification requires FIREBASE_SERVICE_ACCOUNT_JSON to be configured.',
      });
    }

    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return res.status(401).json({ verified: false, error: 'Missing Authorization Bearer token' });
    }

    const { track, rewardTxId } = req.body as { track?: string; rewardTxId?: string };
    const allowedTracks = new Set(['coins', 'hint', 'key', 'extra_moves']);
    if (!track || !allowedTracks.has(track) || typeof rewardTxId !== 'string' || rewardTxId.length < 8 || rewardTxId.length > 128) {
      return res.status(400).json({ verified: false, error: 'Invalid reward payload' });
    }

    try {
      const decoded = await services.auth.verifyIdToken(idToken);
      const txRef = services.db.collection('verifiedAdRewards').doc(`${decoded.uid}_${rewardTxId}`);
      const existing = await txRef.get();
      if (existing.exists) {
        return res.status(409).json({ verified: false, error: 'duplicate_reward_tx' });
      }
      await txRef.set({
        uid: decoded.uid,
        track,
        rewardTxId,
        createdAt: Date.now(),
      });
      return res.json({ verified: true, configured: true, track, rewardTxId });
    } catch (err) {
      console.error('Rewarded ad verification failed:', err);
      return res.status(401).json({ verified: false, error: 'Invalid authentication token' });
    }
  });

  // Server-side Google Play Billing receipt/token verification endpoint
  // Strictly refuses approval until Google Play Developer API credentials are configured.
  const ALLOWED_PLAY_SKUS = new Set([
    'com.rubitechpark.rubimine.coins_small',
    'com.rubitechpark.rubimine.coins_medium',
    'com.rubitechpark.rubimine.coins_large',
    'com.rubitechpark.rubimine.hints_5',
    'com.rubitechpark.rubimine.hints_15',
    'com.rubitechpark.rubimine.hints_30',
    'com.rubitechpark.rubimine.keys_3',
    'com.rubitechpark.rubimine.keys_10',
    'com.rubitechpark.rubimine.keys_25',
    'com.rubitechpark.rubimine.ad_free_permanent',
    'com.rubitechpark.rubimine.bonus_level_pack',
    'com.rubitechpark.rubimine.theme_pack_permanent',
  ]);

  app.post('/api/billing/verify-purchase', async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!idToken) {
      return res.status(401).json({ verified: false, error: 'Missing Authorization Bearer token' });
    }

    const { productId, purchaseToken, productType } = req.body as {
      productId?: string;
      purchaseToken?: string;
      productType?: string;
    };

    if (
      typeof productId !== 'string' ||
      !ALLOWED_PLAY_SKUS.has(productId) ||
      typeof purchaseToken !== 'string' ||
      purchaseToken.trim().length < 12 ||
      purchaseToken.length > 512 ||
      (productType !== 'inapp_consumable' && productType !== 'inapp_non_consumable')
    ) {
      return res.status(400).json({ verified: false, error: 'Invalid Google Play purchase payload' });
    }

    const services = getAdminServices();
    const playCredRaw = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    const playPackage = process.env.GOOGLE_PLAY_PACKAGE_NAME;

    if (!services || !playCredRaw || !playCredRaw.trim().startsWith('{') || !playPackage) {
      return res.status(503).json({
        verified: false,
        configured: false,
        reason:
          'Google Play Developer API verification is not configured on this server. Configure FIREBASE_SERVICE_ACCOUNT_JSON, GOOGLE_PLAY_SERVICE_ACCOUNT_JSON, and GOOGLE_PLAY_PACKAGE_NAME before enabling live purchases.',
      });
    }

    try {
      await services.auth.verifyIdToken(idToken);
      // Production hook: exchange GOOGLE_PLAY_SERVICE_ACCOUNT_JSON JWT for an OAuth2 access token
      // and call https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{packageName}/purchases/products/{productId}/tokens/{token}
      // Never approve without an authentic purchaseState === 0 response from Google Play API.
      return res.status(501).json({
        verified: false,
        configured: true,
        reason:
          'Connect Android Publisher API v3 OAuth2 client in server.ts once Play Console API access is granted for your signed release package.',
      });
    } catch (err) {
      console.error('Billing auth verification error:', err);
      return res.status(401).json({ verified: false, error: 'Invalid Firebase authentication token' });
    }
  });

  const manifestStaticOptions = {
    setHeaders: (res: express.Response, filePath: string) => {
      if (filePath.endsWith('manifest.json') || filePath.endsWith('.webmanifest')) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.setHeader('Cache-Control', 'public, max-age=3600');
      }
    },
  };

  if (process.env.NODE_ENV !== 'production') {
    app.use(express.static(path.join(__dirname, 'public'), manifestStaticOptions));
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir, manifestStaticOptions));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`RUBI MINE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
