import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithCredential,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { Capacitor } from "@capacitor/core";
import { SocialLogin } from "@capgo/capacitor-social-login";
import firebaseConfig from '../../firebase-applet-config.json';
import {
  NotificationCampaign,
  NotificationPreferences,
  PlayerSaveData,
} from '../game/types';
import { clampVolume } from './audio';
import { normalizeEmail, sanitizeDisplayName } from './authErrors';
import { DEFAULT_NOTIFICATION_PREFS, hasDuplicateCampaign } from './notifications';
import { createInitialSaveData, hydratePlayerSave } from './storage';

export const firebaseApp = initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(firebaseApp);

const persistenceReadyPromise: Promise<void> = setPersistence(
  auth,
  browserLocalPersistence
).catch(() => {
  // Gracefully fall back to default persistence if browser storage is restricted
});

export async function ensureAuthPersistence(): Promise<void> {
  await persistenceReadyPromise;
}

// Holds chosen display name briefly during registration so initial Firestore profile creation
// captures it deterministically even if onAuthStateChanged fires before updateProfile completes.
const pendingRegistrationNames = new Map<string, string>();

const ADMIN_BOOTSTRAP_EMAIL = 'virarama@gmail.com';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    hasUser: boolean;
    emailVerified: boolean;
    isAnonymous: boolean;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      hasUser: Boolean(auth.currentUser),
      emailVerified: Boolean(auth.currentUser?.emailVerified),
      isAnonymous: Boolean(auth.currentUser?.isAnonymous),
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let socialLoginInitPromise: Promise<void> | null = null;

async function ensureSocialLoginInitialized(): Promise<void> {
  if (!socialLoginInitPromise) {
    socialLoginInitPromise = SocialLogin.initialize({
      google: {
        webClientId: firebaseConfig.oAuthClientId,
        mode: 'online',
      },
    }).catch((err) => {
      socialLoginInitPromise = null;
      throw err;
    });
  }
  await socialLoginInitPromise;
}

export async function signInWithGoogle(): Promise<User> {
  await ensureAuthPersistence();
  if (Capacitor.isNativePlatform()) {
    await ensureSocialLoginInitialized();
    const response = await SocialLogin.login({
      provider: 'google',
      options: {},
    });
    const result = response.result as { idToken?: string | null };
    if (!result?.idToken) {
      throw new Error('Google Sign-In did not return an ID token.');
    }
    const credential = GoogleAuthProvider.credential(result.idToken);
    const userCredential = await signInWithCredential(auth, credential);
    return userCredential.user;
  }
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  await ensureAuthPersistence();
  const normalized = normalizeEmail(email);
  const result = await signInWithEmailAndPassword(auth, normalized, password);
  return result.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  nickname?: string
): Promise<User> {
  await ensureAuthPersistence();
  const normalized = normalizeEmail(email);
  const cleanName = sanitizeDisplayName(nickname || '', normalized);
  pendingRegistrationNames.set(normalized, cleanName);
  try {
    const result = await createUserWithEmailAndPassword(auth, normalized, password);
    try {
      await updateProfile(result.user, { displayName: cleanName });
    } catch {
      // Non-fatal: nickname is also written to Firestore player profile
    }
    sendEmailVerification(result.user).catch(() => {
      // Non-blocking verification email
    });
    return result.user;
  } catch (err) {
    pendingRegistrationNames.delete(normalized);
    throw err;
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  const normalized = normalizeEmail(email);
  await sendPasswordResetEmail(auth, normalized);
}

export async function signOutPlayer(): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await ensureSocialLoginInitialized();
      await SocialLogin.logout({ provider: 'google' });
    } catch {
      // Non-fatal: still sign out of Firebase Auth even if user signed in via email/password
    }
  }
  await signOut(auth);
}

function sanitizeLevelProgress(
  lp: Record<number, { completed: boolean; stars: 0 | 1 | 2 | 3; bestMoves?: number }>
) {
  const clean: Record<string, { completed: boolean; stars: number; bestMoves?: number }> = {};
  const entries = Object.entries(lp || {}).slice(0, 1000);
  for (const [k, v] of entries) {
    if (!v || typeof v !== 'object') continue;
    clean[String(k)] = {
      completed: Boolean(v.completed),
      stars: Math.max(0, Math.min(3, Math.floor(v.stars || 0))),
      ...(typeof v.bestMoves === 'number' ? { bestMoves: Math.max(1, Math.floor(v.bestMoves)) } : {}),
    };
  }
  return clean;
}

function sanitizeNotificationPrefs(np?: NotificationPreferences): NotificationPreferences {
  const cats = np?.categories || DEFAULT_NOTIFICATION_PREFS.categories;
  return {
    masterEnabled: Boolean(np?.masterEnabled),
    permissionAsked: Boolean(np?.permissionAsked),
    permissionState:
      np?.permissionState === 'granted' || np?.permissionState === 'denied'
        ? np.permissionState
        : 'default',
    categories: {
      game_updates: Boolean(cats.game_updates),
      new_games: Boolean(cats.new_games),
      new_apps: Boolean(cats.new_apps),
      new_websites: Boolean(cats.new_websites),
      offers: Boolean(cats.offers),
      announcements: Boolean(cats.announcements),
    },
  };
}

function buildCloudPayload(uid: string, save: PlayerSaveData, includeCreatedAt: boolean) {
  const nickname = (save.nickname || 'Crystal Miner').trim().slice(0, 40) || 'Crystal Miner';
  const payload: Record<string, unknown> = {
    uid,
    nickname,
    ...(save.photoUrl ? { photoUrl: save.photoUrl.slice(0, 500) } : {}),
    language: save.language === 'ta' ? 'ta' : 'en',
    currentLevel: Math.max(1, Math.min(1000, Math.floor(save.currentLevel || 1))),
    coins: Math.max(0, Math.min(10000000, Math.floor(save.coins || 0))),
    levelKeys: Math.max(0, Math.min(9999, Math.floor(save.levelKeys ?? 0))),
    dailyStreak: Math.max(0, Math.min(10000, Math.floor(save.dailyStreak || 0))),
    lastDailyClaimDate: save.lastDailyClaimDate ? save.lastDailyClaimDate.slice(0, 20) : null,
    adsWatchedCount: Math.max(0, Math.min(100000, Math.floor(save.adsWatchedCount || 0))),
    adDailyDate: save.adDailyDate ? save.adDailyDate.slice(0, 20) : null,
    adDailyCount: Math.max(0, Math.min(100, Math.floor(save.adDailyCount || 0))),
    adHintProgress: Math.max(0, Math.min(10, Math.floor(save.adHintProgress || 0))),
    adKeyProgress: Math.max(0, Math.min(10, Math.floor(save.adKeyProgress || 0))),
    activeTheme: save.activeTheme || 'obsidian',
    tutorialSeen: Boolean(save.tutorialSeen),
    soundEnabled: Boolean(save.soundEnabled),
    soundVolume: clampVolume(save.soundVolume, 85),
    musicEnabled: Boolean(save.musicEnabled),
    musicVolume: clampVolume(save.musicVolume, 70),
    hapticsEnabled: Boolean(save.hapticsEnabled),
    notificationPrefs: sanitizeNotificationPrefs(save.notificationPrefs),
    inboxReadIds: (save.inboxReadIds || []).slice(-300),
    inboxClearedAt: Math.max(0, Math.floor(save.inboxClearedAt || 0)),
    feedbackSubmitted: Boolean(save.feedbackSubmitted),
    ratingPromptDismissed: Boolean(save.ratingPromptDismissed),
    boosters: {
      hint: Math.max(0, Math.min(9999, Math.floor(save.boosters?.hint ?? 0))),
      undo: Math.max(0, Math.min(9999, Math.floor(save.boosters?.undo ?? 0))),
      shuffle: Math.max(0, Math.min(9999, Math.floor(save.boosters?.shuffle ?? 0))),
      extraMoves: Math.max(0, Math.min(9999, Math.floor(save.boosters?.extraMoves ?? 0))),
    },
    levelProgress: sanitizeLevelProgress(save.levelProgress),
    claimedChapterRewards: (save.claimedChapterRewards || []).slice(0, 100),
    claimedAchievements: (save.claimedAchievements || []).slice(0, 40),
    completedDailyDates: (save.completedDailyDates || []).slice(0, 400),
    completedWeeklyKeys: (save.completedWeeklyKeys || []).slice(0, 120),
    keyUnlockedLevels: (save.keyUnlockedLevels || []).slice(0, 1000),
    unlockedBonusLevels: (save.unlockedBonusLevels || []).slice(0, 20),
    completedBonusLevels: (save.completedBonusLevels || []).slice(0, 20),
    claimedRewardKeys: (save.claimedRewardKeys || []).slice(-300),
    updatedAt: serverTimestamp(),
  };
  if (includeCreatedAt) {
    // Paid entitlements & verified purchase tokens are initialized to empty/false on create
    // and can ONLY be modified by trusted server-side Play Billing verification.
    payload.entitlements = { adFree: false, bonusPack: false, themePack: false };
    payload.verifiedPurchaseTokens = [];
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function loadOrCreateCloudPlayer(
  user: User,
  preferredLanguage: 'en' | 'ta' = 'en'
): Promise<PlayerSaveData> {
  const path = `players/${user.uid}`;
  const docRef = doc(db, 'players', user.uid);
  const normalizedEmail = user.email ? normalizeEmail(user.email) : null;

  let snap;
  let confirmedAbsentOnServer = false;
  try {
    snap = await getDocFromServer(docRef);
    if (!snap.exists()) {
      confirmedAbsentOnServer = true;
    }
  } catch (serverErr) {
    const code =
      serverErr && typeof serverErr === 'object' && 'code' in serverErr
        ? String((serverErr as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied') {
      handleFirestoreError(serverErr, OperationType.GET, path);
    }
    // Offline/transient fallback: ONLY restore an existing cached document, NEVER create a new blank account
    try {
      const cachedSnap = await getDoc(docRef);
      if (cachedSnap.exists()) {
        snap = cachedSnap;
      } else {
        handleFirestoreError(serverErr, OperationType.GET, path);
      }
    } catch {
      handleFirestoreError(serverErr, OperationType.GET, path);
    }
  }

  if (snap && snap.exists()) {
    if (normalizedEmail) {
      pendingRegistrationNames.delete(normalizedEmail);
    }
    const data = snap.data();
    const restoredProgress: PlayerSaveData['levelProgress'] = {};
    if (data.levelProgress && typeof data.levelProgress === 'object') {
      for (const [k, v] of Object.entries(
        data.levelProgress as Record<string, { completed?: boolean; stars?: number; bestMoves?: number }>
      )) {
        const idNum = Number(k);
        if (!Number.isNaN(idNum) && v) {
          restoredProgress[idNum] = {
            completed: Boolean(v.completed),
            stars: Math.max(0, Math.min(3, Number(v.stars || 0))) as 0 | 1 | 2 | 3,
            ...(typeof v.bestMoves === 'number' ? { bestMoves: v.bestMoves } : {}),
          };
        }
      }
    }

    return hydratePlayerSave({
      playerId: user.uid,
      nickname:
        typeof data.nickname === 'string' && data.nickname.trim()
          ? data.nickname
          : sanitizeDisplayName(user.displayName || '', user.email),
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : user.photoURL || undefined,
      language: data.language === 'ta' ? 'ta' : 'en',
      currentLevel: typeof data.currentLevel === 'number' ? data.currentLevel : 1,
      coins: typeof data.coins === 'number' ? data.coins : 50,
      levelKeys: typeof data.levelKeys === 'number' ? data.levelKeys : 1,
      dailyStreak: typeof data.dailyStreak === 'number' ? data.dailyStreak : 0,
      lastDailyClaimDate:
        typeof data.lastDailyClaimDate === 'string' ? data.lastDailyClaimDate : null,
      adsWatchedCount: typeof data.adsWatchedCount === 'number' ? data.adsWatchedCount : 0,
      adDailyDate: typeof data.adDailyDate === 'string' ? data.adDailyDate : null,
      adDailyCount: typeof data.adDailyCount === 'number' ? data.adDailyCount : 0,
      adHintProgress: typeof data.adHintProgress === 'number' ? data.adHintProgress : 0,
      adKeyProgress: typeof data.adKeyProgress === 'number' ? data.adKeyProgress : 0,
      entitlements:
        data.entitlements && typeof data.entitlements === 'object'
          ? {
              adFree: Boolean(data.entitlements.adFree),
              bonusPack: Boolean(data.entitlements.bonusPack),
              themePack: Boolean(data.entitlements.themePack),
            }
          : undefined,
      verifiedPurchaseTokens: Array.isArray(data.verifiedPurchaseTokens)
        ? data.verifiedPurchaseTokens
        : [],
      activeTheme: typeof data.activeTheme === 'string' ? (data.activeTheme as PlayerSaveData['activeTheme']) : 'obsidian',
      tutorialSeen: Boolean(data.tutorialSeen),
      soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true,
      soundVolume: typeof data.soundVolume === 'number' ? data.soundVolume : 85,
      musicEnabled: typeof data.musicEnabled === 'boolean' ? data.musicEnabled : false,
      musicVolume: typeof data.musicVolume === 'number' ? data.musicVolume : 70,
      hapticsEnabled: typeof data.hapticsEnabled === 'boolean' ? data.hapticsEnabled : true,
      notificationPrefs: data.notificationPrefs as NotificationPreferences | undefined,
      inboxReadIds: Array.isArray(data.inboxReadIds) ? data.inboxReadIds : [],
      inboxClearedAt: typeof data.inboxClearedAt === 'number' ? data.inboxClearedAt : 0,
      feedbackSubmitted: Boolean(data.feedbackSubmitted),
      ratingPromptDismissed: Boolean(data.ratingPromptDismissed),
      boosters: data.boosters,
      levelProgress: restoredProgress,
      claimedChapterRewards: Array.isArray(data.claimedChapterRewards)
        ? data.claimedChapterRewards
        : [],
      claimedAchievements: Array.isArray(data.claimedAchievements)
        ? data.claimedAchievements
        : [],
      completedDailyDates: Array.isArray(data.completedDailyDates)
        ? data.completedDailyDates
        : [],
      completedWeeklyKeys: Array.isArray(data.completedWeeklyKeys)
        ? data.completedWeeklyKeys
        : [],
      keyUnlockedLevels: Array.isArray(data.keyUnlockedLevels) ? data.keyUnlockedLevels : [],
      unlockedBonusLevels: Array.isArray(data.unlockedBonusLevels) ? data.unlockedBonusLevels : [],
      completedBonusLevels: Array.isArray(data.completedBonusLevels)
        ? data.completedBonusLevels
        : [],
      claimedRewardKeys: Array.isArray(data.claimedRewardKeys) ? data.claimedRewardKeys : [],
    });
  }

  if (!confirmedAbsentOnServer) {
    handleFirestoreError(
      new Error('Could not verify player profile existence on server.'),
      OperationType.GET,
      path
    );
  }

  // Confirmed brand-new user on Firestore server: create fresh profile seeded with UID & display name
  const pendingName = normalizedEmail ? pendingRegistrationNames.get(normalizedEmail) : undefined;
  if (normalizedEmail) {
    pendingRegistrationNames.delete(normalizedEmail);
  }

  const fresh = createInitialSaveData();
  fresh.playerId = user.uid;
  fresh.language = preferredLanguage;
  fresh.nickname = sanitizeDisplayName(pendingName || user.displayName || '', user.email);
  fresh.photoUrl = user.photoURL || undefined;

  try {
    await setDoc(docRef, buildCloudPayload(user.uid, fresh, true));
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
  return fresh;
}

export async function syncPlayerSaveToCloud(uid: string, save: PlayerSaveData): Promise<void> {
  if (!uid || save.playerId !== uid) {
    return;
  }
  const path = `players/${uid}`;
  const docRef = doc(db, 'players', uid);
  try {
    const payload = buildCloudPayload(uid, save, false);
    await updateDoc(docRef, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitPlayerFeedback(params: {
  uid: string;
  category: 'rating' | 'feedback';
  levelsCompleted: number;
  rating?: number;
  message?: string;
}): Promise<void> {
  const feedbackId = `fb_${params.uid.slice(0, 12)}_${Date.now()}`;
  const path = `feedback/${feedbackId}`;
  try {
    await setDoc(doc(db, 'feedback', feedbackId), {
      uid: params.uid,
      category: params.category,
      levelsCompleted: Math.max(0, Math.min(1000, Math.floor(params.levelsCompleted))),
      ...(typeof params.rating === 'number'
        ? { rating: Math.max(1, Math.min(5, Math.floor(params.rating))) }
        : {}),
      ...(params.message ? { message: params.message.trim().slice(0, 1000) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function upsertFcmTokenRecord(params: {
  uid: string;
  token: string;
  platform: 'web' | 'android';
  language: 'en' | 'ta';
  prefs: NotificationPreferences;
}): Promise<void> {
  const safeDocId = `${params.uid.slice(0, 16)}_${params.platform}`;
  const path = `fcmTokens/${safeDocId}`;
  const ref = doc(db, 'fcmTokens', safeDocId);
  try {
    const existing = await getDoc(ref);
    const cleanPrefs = sanitizeNotificationPrefs(params.prefs);
    if (existing.exists()) {
      await updateDoc(ref, {
        token: params.token.slice(0, 512),
        platform: params.platform,
        language: params.language,
        masterEnabled: cleanPrefs.masterEnabled,
        categories: cleanPrefs.categories,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: params.uid,
        token: params.token.slice(0, 512),
        platform: params.platform,
        language: params.language,
        masterEnabled: cleanPrefs.masterEnabled,
        categories: cleanPrefs.categories,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function removeUserFcmTokens(uid: string): Promise<void> {
  const path = 'fcmTokens';
  try {
    const q = query(collection(db, 'fcmTokens'), where('uid', '==', uid));
    const snaps = await getDocs(q);
    await Promise.all(snaps.docs.map((d) => deleteDoc(d.ref)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function mapCampaignDoc(id: string, data: Record<string, unknown>): NotificationCampaign {
  const stats = (data.deliveryStats || {}) as Record<string, number>;
  return {
    id,
    titleEn: String(data.titleEn || ''),
    titleTa: String(data.titleTa || ''),
    bodyEn: String(data.bodyEn || ''),
    bodyTa: String(data.bodyTa || ''),
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    destinationUrl:
      typeof data.destinationUrl === 'string' && data.destinationUrl
        ? data.destinationUrl
        : undefined,
    category: (data.category as NotificationCampaign['category']) || 'announcements',
    targetAudience:
      (data.targetAudience as NotificationCampaign['targetAudience']) || 'all_opted_in',
    languageTarget: (data.languageTarget as NotificationCampaign['languageTarget']) || 'all',
    status: (data.status as NotificationCampaign['status']) || 'sent',
    dedupeKey: String(data.dedupeKey || id),
    scheduledAt: typeof data.scheduledAt === 'number' ? data.scheduledAt : null,
    sentAt: typeof data.sentAt === 'number' ? data.sentAt : null,
    createdByUid: String(data.createdByUid || ''),
    deliveryStats: {
      targeted: Number(stats.targeted || 0),
      sent: Number(stats.sent || 0),
      failed: Number(stats.failed || 0),
      opened: Number(stats.opened || 0),
    },
    createdAt: typeof data.sentAt === 'number' ? data.sentAt : Date.now(),
    updatedAt: Date.now(),
  };
}

export function subscribePublishedCampaigns(
  onUpdate: (campaigns: NotificationCampaign[]) => void
): () => void {
  const path = 'notifications';
  const q = query(collection(db, path), where('status', '==', 'sent'));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => mapCampaignDoc(d.id, d.data() as Record<string, unknown>));
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === ADMIN_BOOTSTRAP_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeAdminCampaigns(
  onUpdate: (campaigns: NotificationCampaign[]) => void
): () => void {
  const path = 'notifications';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list = snap.docs
        .map((d) => mapCampaignDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.sentAt || b.scheduledAt || b.createdAt) - (a.sentAt || a.scheduledAt || a.createdAt));
      onUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveAdminCampaign(
  user: User,
  input: Omit<NotificationCampaign, 'createdByUid' | 'deliveryStats' | 'createdAt' | 'updatedAt'>,
  existingCampaigns: NotificationCampaign[]
): Promise<{
  campaignId: string;
  fcmDispatch?: { dispatched: boolean; configured: boolean; sent: number; targeted: number; reason?: string };
}> {
  if (input.status === 'sent' && hasDuplicateCampaign(existingCampaigns, input.dedupeKey, input.id)) {
    throw new Error('DUPLICATE_CAMPAIGN');
  }

  const campaignId = input.id || `camp_${Date.now()}`;
  const path = `notifications/${campaignId}`;
  const docRef = doc(db, 'notifications', campaignId);
  const existing = await getDoc(docRef);

  const payload: Record<string, unknown> = {
    titleEn: input.titleEn.trim().slice(0, 120),
    titleTa: input.titleTa.trim().slice(0, 120),
    bodyEn: input.bodyEn.trim().slice(0, 500),
    bodyTa: input.bodyTa.trim().slice(0, 500),
    ...(input.imageUrl?.trim() ? { imageUrl: input.imageUrl.trim().slice(0, 500) } : {}),
    ...(input.destinationUrl?.trim()
      ? { destinationUrl: input.destinationUrl.trim().slice(0, 500) }
      : {}),
    category: input.category,
    targetAudience: input.targetAudience,
    languageTarget: input.languageTarget,
    status: input.status,
    dedupeKey: input.dedupeKey.trim().slice(0, 120) || campaignId,
    scheduledAt: input.scheduledAt ?? null,
    sentAt: input.status === 'sent' ? Date.now() : null,
    createdByUid: existing.exists() ? existing.data().createdByUid : user.uid,
    deliveryStats: existing.exists()
      ? existing.data().deliveryStats
      : { targeted: 0, sent: 0, failed: 0, opened: 0 },
    updatedAt: serverTimestamp(),
  };

  try {
    if (existing.exists()) {
      await updateDoc(docRef, payload);
    } else {
      await setDoc(docRef, { ...payload, createdAt: serverTimestamp() });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }

  if (input.status === 'sent') {
    try {
      const idToken = await user.getIdToken();
      const resp = await fetch('/api/admin/send-notification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ campaignId }),
      });
      if (resp.ok) {
        const fcmDispatch = await resp.json();
        return { campaignId, fcmDispatch };
      }
    } catch {
      // Server push endpoint unreachable; Firestore in-app delivery still active
    }
  }

  return { campaignId };
}

export async function deleteAdminCampaign(campaignId: string): Promise<void> {
  const path = `notifications/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'notifications', campaignId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
