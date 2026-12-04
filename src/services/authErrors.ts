import { Translations } from './i18n';

export type AuthFormMode = 'login' | 'register' | 'reset';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmailFormat(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length >= 5 && email.length <= 254 && EMAIL_PATTERN.test(email);
}

export function sanitizeDisplayName(raw: string, fallbackEmail?: string | null): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 40);
  if (trimmed.length >= 1) return trimmed;
  if (fallbackEmail && fallbackEmail.includes('@')) {
    const prefix = fallbackEmail.split('@')[0].replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 28);
    if (prefix.length >= 1) return prefix;
  }
  return 'Crystal Miner';
}

export function validateEmailPasswordInput(params: {
  mode: AuthFormMode;
  email: string;
  password?: string;
  confirmPassword?: string;
  t: Translations;
}): string | null {
  const { mode, email, password = '', confirmPassword = '', t } = params;

  if (!isValidEmailFormat(email)) {
    return t.auth.invalidEmail;
  }

  if (mode === 'reset') {
    return null;
  }

  if (!password || password.length === 0) {
    return t.auth.passwordRequired;
  }

  if (mode === 'register') {
    if (password.length < 6) {
      return t.auth.weakPassword;
    }
    if (password.length > 128) {
      return t.auth.passwordTooLong;
    }
    if (password !== confirmPassword) {
      return t.auth.passwordsMismatch;
    }
  }

  return null;
}

export function extractFirebaseErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof (err as { code?: unknown }).code === 'string') {
    const rawCode = (err as { code: string }).code;
    if (rawCode.startsWith('auth/') || rawCode.startsWith('firestore/')) {
      return rawCode;
    }
  }

  const message =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string'
        ? (err as { message: string }).message
        : '';

  if (message) {
    const match = message.match(/\((auth\/[a-z0-9-]+)\)/i);
    if (match?.[1]) return match[1].toLowerCase();
    if (
      message.includes('PERMISSION_DENIED') ||
      message.includes('permission-denied') ||
      message.includes('Missing or insufficient permissions')
    ) {
      return 'firestore/permission-denied';
    }
    const lower = message.toLowerCase();
    if (
      lower.includes('cancel') ||
      lower.includes('getcredentialcancellationexception') ||
      lower.includes('user dismissed')
    ) {
      return 'auth/popup-closed-by-user';
    }
    if (
      lower.includes('offline') ||
      lower.includes('unavailable') ||
      lower.includes('network') ||
      lower.includes('timeout')
    ) {
      return 'auth/network-request-failed';
    }
  }
  return 'auth/unknown';
}

/**
 * Maps Firebase Auth & Firestore error codes to clean bilingual user-facing messages.
 * Never exposes passwords, tokens, API keys, or internal stack traces.
 */
export function mapFirebaseAuthError(err: unknown, t: Translations): string {
  const code = extractFirebaseErrorCode(err);

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t.auth.invalidCredentials;
    case 'auth/email-already-in-use':
      return t.auth.emailAlreadyInUse;
    case 'auth/invalid-email':
      return t.auth.invalidEmail;
    case 'auth/weak-password':
      return t.auth.weakPassword;
    case 'auth/user-disabled':
      return t.auth.accountDisabled;
    case 'auth/too-many-requests':
      return t.auth.tooManyRequests;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return t.auth.popupClosed;
    case 'auth/popup-blocked':
      return t.auth.popupBlocked;
    case 'auth/unauthorized-domain':
      return t.auth.unauthorizedDomain;
    case 'auth/operation-not-allowed':
      return t.auth.providerDisabled;
    case 'auth/account-exists-with-different-credential':
      return t.auth.accountExistsDifferentProvider;
    case 'auth/network-request-failed':
      return t.auth.networkError;
    case 'firestore/permission-denied':
      return t.auth.profileAccessDenied;
    default:
      return t.signInError;
  }
}
