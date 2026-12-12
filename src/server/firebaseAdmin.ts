import { initializeApp, getApps, getApp, cert, applicationDefault, App, ServiceAccount } from 'firebase-admin/app';
import { getAuth, Auth, DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore, Firestore } from 'firebase-admin/firestore';

let adminApp: App | null = null;

export function initializeFirebaseAdmin(): App {
  if (adminApp) {
    return adminApp;
  }

  const existingApps = getApps();
  if (existingApps.length > 0 && existingApps[0]) {
    adminApp = existingApps[0];
    return adminApp;
  }

  const serviceAccountEnv = process.env.FIREBASE_SERVICE_ACCOUNT;
  const projectId = process.env.FIREBASE_PROJECT_ID || 'gen-lang-client-0620321480';

  try {
    if (serviceAccountEnv && serviceAccountEnv.trim().length > 0) {
      let credentialsObj: ServiceAccount;
      try {
        const rawJson = serviceAccountEnv.trim().startsWith('{')
          ? serviceAccountEnv
          : Buffer.from(serviceAccountEnv, 'base64').toString('utf8');
        credentialsObj = JSON.parse(rawJson);
      } catch (parseErr) {
        throw new Error(`Failed to parse FIREBASE_SERVICE_ACCOUNT JSON: ${(parseErr as Error).message}`);
      }

      adminApp = initializeApp({
        credential: cert(credentialsObj),
        projectId: credentialsObj.projectId || projectId,
      });
      console.log('[FirebaseAdmin] Initialized successfully with provided service account credential.');
      return adminApp;
    }

    if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
      adminApp = initializeApp({
        credential: applicationDefault(),
        projectId,
      });
      console.log('[FirebaseAdmin] Initialized successfully with GOOGLE_APPLICATION_CREDENTIALS.');
      return adminApp;
    }

    // Local development fallback
    adminApp = initializeApp({
      projectId,
    });
    console.log(`[FirebaseAdmin] Initialized in local development mode for project "${projectId}". Note: For production on Render, set FIREBASE_SERVICE_ACCOUNT.`);
    return adminApp;
  } catch (err: unknown) {
    console.warn('[FirebaseAdmin] Initialization warning:', (err as Error).message);
    const fallbackApps = getApps();
    if (fallbackApps.length > 0 && fallbackApps[0]) {
      adminApp = fallbackApps[0];
      return adminApp;
    }
    throw err;
  }
}

export function getAdminAuth(): Auth {
  const appInstance = initializeFirebaseAdmin();
  return getAuth(appInstance);
}

export function getAdminFirestore(): Firestore {
  const appInstance = initializeFirebaseAdmin();
  const db = getFirestore(appInstance);
  return db;
}

export async function verifyFirebaseIdToken(token: string): Promise<DecodedIdToken> {
  const authInstance = getAdminAuth();
  return await authInstance.verifyIdToken(token);
}
