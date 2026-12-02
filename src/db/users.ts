import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { roles, users } from './schema.ts';

const rawBootstrapEmail = (process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase();
const OWNER_BOOTSTRAP_EMAIL =
  rawBootstrapEmail &&
  rawBootstrapEmail !== 'basoomatawfiq1427@gmail.com' &&
  rawBootstrapEmail !== 'info@jalsasalana.ug'
    ? rawBootstrapEmail
    : 'info@jalsasalana.org';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null
) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email: normalizedEmail,
          displayName: displayName || existing[0].displayName,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    // Check if an admin invited this email before first login
    const invitedByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (invitedByEmail.length > 0 && invitedByEmail[0].uid.startsWith('pending:')) {
      const claimed = await db
        .update(users)
        .set({
          uid,
          displayName: displayName || invitedByEmail[0].displayName,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(users.id, invitedByEmail[0].id))
        .returning();
      return claimed[0];
    }

    // Determine initial role: super_admin for owner bootstrap email or if no super_admin exists yet
    const isBootstrapOwner = normalizedEmail === OWNER_BOOTSTRAP_EMAIL;
    let initialRoleSlug = isBootstrapOwner ? 'super_admin' : 'member';

    if (!isBootstrapOwner) {
      const anySuperAdmin = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.roleSlug, 'super_admin'))
        .limit(1);
      if (anySuperAdmin.length === 0) {
        initialRoleSlug = 'super_admin';
      }
    }

    const matchedRoles = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, initialRoleSlug))
      .limit(1);

    const roleId = matchedRoles[0]?.id ?? null;

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        displayName: displayName || normalizedEmail.split('@')[0],
        roleId,
        roleSlug: initialRoleSlug,
        isActive: true,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          displayName: displayName || undefined,
          lastLoginAt: new Date(),
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Failed to synchronize user account.', { cause: error });
  }
}

export async function getUserWithRole(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    if (rows.length === 0) return null;
    const user = rows[0];
    const roleRows = await db.select().from(roles).where(eq(roles.slug, user.roleSlug)).limit(1);
    return {
      ...user,
      role: roleRows[0] ?? null,
    };
  } catch (error) {
    console.error('Database query failed in getUserWithRole:', error);
    throw new Error('Failed to retrieve user profile.', { cause: error });
  }
}
