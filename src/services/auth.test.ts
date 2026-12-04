import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractFirebaseErrorCode,
  isValidEmailFormat,
  mapFirebaseAuthError,
  normalizeEmail,
  sanitizeDisplayName,
  validateEmailPasswordInput,
} from './authErrors';
import { getTranslations } from './i18n';
import {
  clearLegacySharedSave,
  createInitialSaveData,
  loadPlayerSave,
  savePlayerData,
} from './storage';

test('normalizeEmail & isValidEmailFormat validate email formats cleanly', () => {
  assert.equal(normalizeEmail('  Player.One@Example.COM  '), 'player.one@example.com');
  assert.equal(isValidEmailFormat('player@rubimine.app'), true);
  assert.equal(isValidEmailFormat('  USER+1@sub.domain.co  '), true);
  assert.equal(isValidEmailFormat(''), false);
  assert.equal(isValidEmailFormat('not-an-email'), false);
  assert.equal(isValidEmailFormat('missing@tld'), false);
  assert.equal(isValidEmailFormat('space in@email.com'), false);
});

test('sanitizeDisplayName trims, caps length, and derives safe fallback', () => {
  assert.equal(sanitizeDisplayName('  Ruby   Master  '), 'Ruby Master');
  assert.equal(sanitizeDisplayName('', 'explorer99@example.com'), 'explorer99');
  assert.equal(sanitizeDisplayName('   ', null), 'Crystal Miner');
  assert.equal(sanitizeDisplayName('A'.repeat(80)).length, 40);
});

test('validateEmailPasswordInput enforces login, register, and reset rules', () => {
  const t = getTranslations('en');

  assert.equal(
    validateEmailPasswordInput({ mode: 'login', email: 'bad', password: 'secret', t }),
    t.auth.invalidEmail
  );
  assert.equal(
    validateEmailPasswordInput({ mode: 'login', email: 'a@b.co', password: '', t }),
    t.auth.passwordRequired
  );
  assert.equal(
    validateEmailPasswordInput({ mode: 'login', email: 'a@b.co', password: '123', t }),
    null
  );

  assert.equal(
    validateEmailPasswordInput({
      mode: 'register',
      email: 'a@b.co',
      password: '123',
      confirmPassword: '123',
      t,
    }),
    t.auth.weakPassword
  );
  assert.equal(
    validateEmailPasswordInput({
      mode: 'register',
      email: 'a@b.co',
      password: 'password123',
      confirmPassword: 'different123',
      t,
    }),
    t.auth.passwordsMismatch
  );
  assert.equal(
    validateEmailPasswordInput({
      mode: 'register',
      email: 'a@b.co',
      password: 'password123',
      confirmPassword: 'password123',
      t,
    }),
    null
  );

  assert.equal(
    validateEmailPasswordInput({ mode: 'reset', email: 'a@b.co', t }),
    null
  );
});

test('mapFirebaseAuthError maps Firebase codes cleanly in EN & TA without leaking secrets', () => {
  const en = getTranslations('en');
  const ta = getTranslations('ta');

  assert.equal(
    mapFirebaseAuthError({ code: 'auth/invalid-credential' }, en),
    en.auth.invalidCredentials
  );
  assert.equal(
    mapFirebaseAuthError({ code: 'auth/wrong-password' }, ta),
    ta.auth.invalidCredentials
  );
  assert.equal(
    mapFirebaseAuthError({ code: 'auth/email-already-in-use' }, en),
    en.auth.emailAlreadyInUse
  );
  assert.equal(
    mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' }, en),
    en.auth.popupClosed
  );
  assert.equal(
    mapFirebaseAuthError(new Error('Firebase: Error (auth/too-many-requests).'), en),
    en.auth.tooManyRequests
  );
  assert.equal(
    extractFirebaseErrorCode(new Error('PERMISSION_DENIED: Missing permissions')),
    'firestore/permission-denied'
  );
  assert.equal(
    mapFirebaseAuthError(new Error('PERMISSION_DENIED: secret-token-xyz'), en),
    en.auth.profileAccessDenied
  );
  // Native Android Credential Manager / Capacitor SocialLogin errors
  assert.equal(
    mapFirebaseAuthError(
      { message: 'Google Sign-In failed: activity is cancelled by the user.' },
      en
    ),
    en.auth.popupClosed
  );
  assert.equal(
    mapFirebaseAuthError(new Error('GetCredentialCancellationException'), ta),
    ta.auth.popupClosed
  );
  assert.equal(
    mapFirebaseAuthError({ message: 'Google Sign-In failed: network timeout' }, en),
    en.auth.networkError
  );
});

test('storage isolates local saves strictly per UID and rejects cross-account cache reads', () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, val: string) => {
      store.set(key, val);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  (globalThis as unknown as { window: { localStorage: typeof mockLocalStorage } }).window = {
    localStorage: mockLocalStorage,
  };

  const saveA = createInitialSaveData();
  saveA.playerId = 'uid_alpha_001';
  saveA.nickname = 'AlphaMiner';
  saveA.coins = 777;
  saveA.currentLevel = 42;

  const saveB = createInitialSaveData();
  saveB.playerId = 'uid_beta_002';
  saveB.nickname = 'BetaMiner';
  saveB.coins = 55;
  saveB.currentLevel = 3;

  savePlayerData(saveA, 'uid_alpha_001');
  savePlayerData(saveB, 'uid_beta_002');

  const loadedA = loadPlayerSave('uid_alpha_001');
  const loadedB = loadPlayerSave('uid_beta_002');
  assert.equal(loadedA.nickname, 'AlphaMiner');
  assert.equal(loadedA.coins, 777);
  assert.equal(loadedA.currentLevel, 42);
  assert.equal(loadedB.nickname, 'BetaMiner');
  assert.equal(loadedB.coins, 55);
  assert.equal(loadedB.currentLevel, 3);

  // Tampered cache with mismatched UID must be rejected
  store.set('rubi_mine_save_v2_uid_beta_002', JSON.stringify(saveA));
  const rejected = loadPlayerSave('uid_beta_002');
  assert.equal(rejected.playerId, 'uid_beta_002');
  assert.equal(rejected.coins, 50);

  // Legacy shared key cleared cleanly
  store.set('rubi_puzzle_quest_save_v1', JSON.stringify(saveA));
  clearLegacySharedSave();
  assert.equal(store.has('rubi_puzzle_quest_save_v1'), false);
});
