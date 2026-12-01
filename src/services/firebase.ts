import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  type ConfirmationResult,
  type UserCredential,
} from 'firebase/auth';

/**
 * Firebase configuration for the Roost project (roost-82903).
 * Uses the same project as the Android app — the web client ID is the
 * OAuth 2.0 "Web client" from google-services.json (client_type: 3).
 */
const firebaseConfig = {
  apiKey: 'AIzaSyD3YH7grGwJ3hxcFqYtPhlNQJB-7xB7fw0',
  authDomain: 'roost-82903.firebaseapp.com',
  projectId: 'roost-82903',
  storageBucket: 'roost-82903.firebasestorage.app',
  messagingSenderId: '1085731102031',
  appId: '1:1085731102031:android:be35d872c26bc5258c393a',
};

// Initialize Firebase (only once)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);

/**
 * Google sign-in via Firebase popup.
 *
 * Mirrors the Android flow:
 *   1. User picks their Google account (popup)
 *   2. Firebase mints a Firebase ID token
 *   3. We return the Firebase ID token for exchange with our backend
 *
 * The backend endpoint POST /api/auth/google expects: { idToken: <firebaseIdToken> }
 */
export async function firebaseGoogleSignIn(): Promise<{
  firebaseIdToken: string;
  displayName: string | null;
  email: string | null;
  cancelled?: boolean;
}> {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');

  let result: UserCredential;
  try {
    result = await signInWithPopup(auth, provider);
  } catch (err: unknown) {
    const firebaseErr = err as { code?: string };
    if (
      firebaseErr.code === 'auth/popup-closed-by-user' ||
      firebaseErr.code === 'auth/cancelled-popup-request'
    ) {
      return { firebaseIdToken: '', displayName: null, email: null, cancelled: true };
    }
    throw err;
  }

  const firebaseIdToken = await result.user.getIdToken(true);
  if (!firebaseIdToken) {
    throw new Error('Firebase did not return an ID token.');
  }

  return {
    firebaseIdToken,
    displayName: result.user.displayName,
    email: result.user.email,
  };
}

/**
 * Sign out from Firebase (best-effort, used during logout).
 */
export async function firebaseSignOut(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // Best-effort — doesn't block app-level logout
  }
}

/** An SMS code that has been sent and is waiting to be confirmed. */
export interface PhoneCodeSession {
  /** Checks the code and returns a Firebase ID token for the verified number. */
  confirm(code: string): Promise<string>;
}

/**
 * Texts a 6-digit code to a full international number ("+254712345678").
 * Firebase guards the send with an invisible reCAPTCHA attached to `recaptchaContainer`.
 */
export async function startPhoneVerification(
  phoneE164: string,
  recaptchaContainer: HTMLElement,
): Promise<PhoneCodeSession> {
  const verifier = new RecaptchaVerifier(auth, recaptchaContainer, { size: 'invisible' });
  let confirmation: ConfirmationResult;
  try {
    confirmation = await signInWithPhoneNumber(auth, phoneE164, verifier);
  } catch (err) {
    verifier.clear();
    throw err;
  }
  return {
    async confirm(code: string) {
      const credential = await confirmation.confirm(code);
      const idToken = await credential.user.getIdToken();
      if (!idToken) throw new Error('Could not obtain a verification token.');
      return idToken;
    },
  };
}

/** Friendly text for the Firebase phone-auth errors a person can act on. */
export function phoneAuthErrorMessage(err: unknown, fallback: string): string {
  const code = (err as { code?: string } | null)?.code;
  switch (code) {
    case 'auth/invalid-phone-number':
      return "That phone number doesn't look right. Check it and try again.";
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/invalid-verification-code':
      return "That code isn't right. Check it and try again.";
    case 'auth/code-expired':
      return 'That code has expired. Go back and request a new one.';
    case 'auth/captcha-check-failed':
    case 'auth/invalid-app-credential':
      return "Couldn't verify this browser. Refresh the page and try again.";
    default:
      return fallback;
  }
}

export { auth };
