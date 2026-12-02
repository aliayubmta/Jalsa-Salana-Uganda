import { type Request, type Response, type NextFunction } from 'express';
import { type DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';
import { hasPermission, isAdminRole } from '../lib/permissions.ts';

export interface DbUserRecord {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  roleSlug: string;
  isActive: boolean;
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: DbUserRecord;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) {
      return res.status(401).json({ error: 'Verified email address is required.' });
    }
    const dbUser = await getOrCreateUser(decoded.uid, decoded.email, decoded.name);
    if (!dbUser.isActive) {
      return res.status(403).json({ error: 'This administrator account has been deactivated.' });
    }
    req.user = decoded;
    req.dbUser = dbUser;
    next();
  } catch (error) {
    console.error('Token verification failed:', error);
    return res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const requireAdminPermission = (permission: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.dbUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!isAdminRole(req.dbUser.roleSlug)) {
      return res.status(403).json({ error: 'Administrator privileges required.' });
    }
    if (!hasPermission(req.dbUser.roleSlug, permission)) {
      return res.status(403).json({
        error: `Access restricted. Missing required permission: ${permission}.`,
      });
    }
    next();
  };
};
