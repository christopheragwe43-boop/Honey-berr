/**
 * Bear Money — Firebase Service Integration
 * Connects to Firebase Firestore and Firebase Authentication using firebase-applet-config.json.
 * Provides defensive error handling, test connection, and live sync.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut as fbSignOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// CRITICAL: Must pass firebaseConfig.firestoreDatabaseId to getFirestore
export const db: Firestore = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Error Handling Specification from SKILL.md
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// CRITICAL CONSTRAINT: Test connection to Firestore on initialization
export async function testConnection(): Promise<boolean> {
  const maxRetries = 3;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      console.log('Firebase Firestore connection verified.');
      return true;
    } catch (error: any) {
      const isUnavailable =
        error?.code === 'unavailable' ||
        (error instanceof Error &&
          (error.message.includes('the client is offline') ||
           error.message.includes('Could not reach Cloud Firestore backend')));

      if (attempt < maxRetries && isUnavailable) {
        // Wait briefly before retrying in case the backend socket or SSL handshake is initializing
        await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
        continue;
      }

      if (isUnavailable || (error instanceof Error && error.message.includes('the client is offline'))) {
        console.warn('Firestore operating in offline/client mode.');
      } else {
        console.warn('Firestore connection check notice:', error?.message || error);
      }
      return false;
    }
  }
  return false;
}

// Run test connection
testConnection();

// ==========================================
// FIRESTORE SYNC HELPERS
// ==========================================

export async function syncUserToFirestore(userData: {
  id: string;
  name?: string;
  email: string;
  role?: string;
  coinsBalance: number;
  status?: string;
  country?: string;
  lifetimeCoinsEarned?: number;
  lifetimeCashWithdrawn?: number;
}) {
  if (!userData.id) return;
  const path = `users/${userData.id}`;
  try {
    await setDoc(
      doc(db, 'users', userData.id),
      {
        ...userData,
        role: userData.role || 'USER',
        updatedAt: Date.now(),
      },
      { merge: true }
    );
  } catch (err) {
    // If permission or offline, log with standard error handler format but don't break local fallback
    console.warn('Firestore syncUser warning:', err);
  }
}

export async function syncCampaignToFirestore(campaignData: any) {
  if (!campaignData.id) return;
  try {
    await setDoc(doc(db, 'campaigns', campaignData.id), campaignData, { merge: true });
  } catch (err) {
    console.warn('Firestore syncCampaign warning:', err);
  }
}

export async function syncWithdrawalToFirestore(withdrawalData: any) {
  if (!withdrawalData.id) return;
  try {
    await setDoc(doc(db, 'withdrawals', withdrawalData.id), withdrawalData, { merge: true });
  } catch (err) {
    console.warn('Firestore syncWithdrawal warning:', err);
  }
}

export async function syncLedgerToFirestore(ledgerData: any) {
  if (!ledgerData.id) return;
  try {
    await setDoc(doc(db, 'ledger', ledgerData.id), ledgerData, { merge: true });
  } catch (err) {
    console.warn('Firestore syncLedger warning:', err);
  }
}

export async function syncReferralToFirestore(referralData: any) {
  if (!referralData.id) return;
  try {
    await setDoc(doc(db, 'referrals', referralData.id), referralData, { merge: true });
  } catch (err) {
    console.warn('Firestore syncReferral warning:', err);
  }
}

export async function syncAuditLogToFirestore(auditData: any) {
  if (!auditData.id) return;
  try {
    await setDoc(doc(db, 'audit_logs', auditData.id), auditData, { merge: true });
  } catch (err) {
    console.warn('Firestore syncAuditLog warning:', err);
  }
}

export async function fetchUserFromFirestore(userId: string): Promise<any | null> {
  if (!userId) return null;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    if (snap.exists()) {
      return snap.data();
    }
  } catch (err) {
    console.warn('Firestore fetchUser warning:', err);
  }
  return null;
}

export function subscribeToUserDoc(userId: string, callback: (data: any) => void): () => void {
  if (!userId) return () => {};
  try {
    const unsub = onSnapshot(
      doc(db, 'users', userId),
      (snapshot) => {
        if (snapshot.exists()) {
          callback(snapshot.data());
        }
      },
      (err) => {
        console.warn('Firestore user listener warning:', err);
      }
    );
    return unsub;
  } catch (err) {
    console.warn('Could not establish Firestore snapshot listener:', err);
    return () => {};
  }
}
