import { Request, Response, NextFunction } from 'express';
import { verifyFirebaseIdToken, getAdminFirestore } from '../firebaseAdmin';

export const PRIMARY_ADMIN_EMAIL = 'matutechrisan@gmail.com';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    role?: string;
    isAdmin?: boolean;
    [key: string]: unknown;
  };
}

export async function verifyFirebaseToken(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized: Missing or malformed Authorization header with Bearer token',
    });
    return;
  }

  const token = authHeader.substring(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty token' });
    return;
  }

  try {
    const decoded = await verifyFirebaseIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role: (decoded.role as string) || (decoded.admin ? 'ADMIN' : 'USER'),
      isAdmin: decoded.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() || decoded.admin === true,
    };
    next();
  } catch (err: unknown) {
    // In local dev without service account, support diagnostic token for tests
    if (process.env.NODE_ENV !== 'production' && !process.env.FIREBASE_SERVICE_ACCOUNT) {
      if (token.startsWith('dev_admin_token:')) {
        const email = token.replace('dev_admin_token:', '').trim();
        req.user = {
          uid: 'usr_dev_' + Buffer.from(email).toString('hex').slice(0, 10),
          email,
          role: email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase() ? 'ADMIN' : 'USER',
          isAdmin: email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase(),
        };
        return next();
      }
      if (token.startsWith('dev_user_token:')) {
        const email = token.replace('dev_user_token:', '').trim();
        req.user = {
          uid: 'usr_dev_' + Buffer.from(email).toString('hex').slice(0, 10),
          email,
          role: 'USER',
          isAdmin: false,
        };
        return next();
      }
    }

    console.warn('[AuthMiddleware] Token verification failed:', (err as Error).message);
    res.status(401).json({
      error: 'Unauthorized: Invalid or expired Firebase ID token',
      details: (err as Error).message,
    });
  }
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized: User not authenticated' });
    return;
  }

  const userEmail = req.user.email?.toLowerCase();

  // 1. Primary admin check
  if (userEmail === PRIMARY_ADMIN_EMAIL.toLowerCase()) {
    req.user.isAdmin = true;
    req.user.role = 'ADMIN';
    return next();
  }

  // 2. Custom claim check
  if (req.user.isAdmin || req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  // 3. Firestore database check
  try {
    const db = getAdminFirestore();
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    if (userDoc.exists) {
      const userData = userDoc.data();
      if (userData?.role === 'ADMIN' || userData?.role === 'SUPER_ADMIN') {
        req.user.isAdmin = true;
        req.user.role = userData.role;
        return next();
      }
    }

    const adminDoc = await db.collection('admins').doc(req.user.uid).get();
    if (adminDoc.exists && adminDoc.data()?.active !== false) {
      req.user.isAdmin = true;
      req.user.role = 'ADMIN';
      return next();
    }
  } catch (dbErr) {
    console.warn('[RequireAdmin] Database role lookup failed:', (dbErr as Error).message);
  }

  res.status(403).json({
    error: 'Forbidden: Administrative clearance required. Operation restricted to verified administrators.',
  });
}
