import express from 'express';
import { desc, eq, asc, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  accommodations,
  announcements,
  auditLogs,
  contactEnquiries,
  eventEditions,
  galleries,
  languages,
  livestreams,
  mediaAssets,
  newsArticles,
  programmeSessions,
  qrRegistrationTokens,
  registrations,
  roles,
  siteSettings,
  speakers,
  translations,
  users,
  venues,
  volunteerDepartments,
  volunteers,
} from '../db/schema.ts';
import { ensureDatabaseSeeded } from '../db/seed.ts';
import { type AuthRequest, requireAdminPermission, requireAuth } from '../middleware/auth.ts';
import { writeAuditLog } from '../lib/audit.ts';
import { ROLE_DEFINITIONS, type RoleSlug } from '../lib/permissions.ts';
import { extractYouTubeVideoId, isSafeHttpUrl } from '../lib/rateLimit.ts';

const router = express.Router();

function csvEscape(val: unknown): string {
  let str = val == null ? '' : String(val);
  if (/^[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replaceAll('"', '""')}"`;
}

// Seed guard for authenticated endpoints
router.use(async (_req, _res, next) => {
  try {
    await ensureDatabaseSeeded();
    next();
  } catch (error) {
    next(error);
  }
});

// Current authenticated user & permissions
router.get('/auth/me', requireAuth, async (req: AuthRequest, res) => {
  const dbUser = req.dbUser!;
  const roleDef = ROLE_DEFINITIONS[dbUser.roleSlug as RoleSlug] ?? ROLE_DEFINITIONS.member;
  res.json({
    user: dbUser,
    role: roleDef,
  });
});

// Dashboard Overview
router.get('/admin/overview', requireAuth, requireAdminPermission('overview'), async (req, res) => {
  try {
    const editionIdParam = req.query.editionId ? Number(req.query.editionId) : null;
    const editionsList = await db.select().from(eventEditions).orderBy(desc(eventEditions.year));
    const activeEdition =
      editionsList.find((e) => (editionIdParam ? e.id === editionIdParam : e.isCurrent)) ||
      editionsList[0];

    if (!activeEdition) {
      return res.status(404).json({ error: 'No event edition found.' });
    }

    const [
      regRows,
      volRows,
      sessionCountRows,
      announcementCountRows,
      mediaCountRows,
      enquiryRows,
      recentAuditRows,
    ] = await Promise.all([
      db
        .select({
          status: registrations.status,
          scope: registrations.participantScope,
          type: registrations.registrationType,
          createdAt: registrations.createdAt,
        })
        .from(registrations)
        .where(eq(registrations.editionId, activeEdition.id)),
      db
        .select({ status: volunteers.status })
        .from(volunteers)
        .where(eq(volunteers.editionId, activeEdition.id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(programmeSessions)
        .where(eq(programmeSessions.editionId, activeEdition.id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(announcements)
        .where(eq(announcements.editionId, activeEdition.id)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(mediaAssets)
        .where(eq(mediaAssets.editionId, activeEdition.id)),
      db.select({ status: contactEnquiries.status }).from(contactEnquiries),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(12),
    ]);

    const regStats = {
      total: regRows.length,
      confirmed: regRows.filter((r) => r.status === 'confirmed' || r.status === 'checked_in').length,
      pending: regRows.filter((r) => r.status === 'pending').length,
      checkedIn: regRows.filter((r) => r.status === 'checked_in').length,
      local: regRows.filter((r) => r.scope === 'local').length,
      international: regRows.filter((r) => r.scope === 'international').length,
      family: regRows.filter((r) => r.type === 'family').length,
    };

    const volStats = {
      total: volRows.length,
      pending: volRows.filter((v) => v.status === 'pending').length,
      approved: volRows.filter((v) => v.status === 'approved' || v.status === 'assigned').length,
    };

    res.json({
      edition: activeEdition,
      editions: editionsList,
      metrics: {
        registrations: regStats,
        volunteers: volStats,
        programmeSessions: sessionCountRows[0]?.count ?? 0,
        announcements: announcementCountRows[0]?.count ?? 0,
        mediaAssets: mediaCountRows[0]?.count ?? 0,
        openEnquiries: enquiryRows.filter((e) => e.status !== 'resolved').length,
      },
      recentActivity: recentAuditRows,
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// Event Editions Management
router.get('/admin/editions', requireAuth, requireAdminPermission('overview'), async (_req, res) => {
  try {
    const items = await db.select().from(eventEditions).orderBy(desc(eventEditions.year));
    res.json({ editions: items });
  } catch (error) {
    console.error('Editions list error:', error);
    res.status(500).json({ error: 'Failed to fetch event editions.' });
  }
});

const editionSchema = z.object({
  slug: z.string().trim().min(2).max(40),
  year: z.number().int().min(2025).max(2100),
  title: z.string().trim().min(3).max(200),
  subtitle: z.string().trim().min(3).max(250),
  tagline: z.string().trim().min(5).max(600),
  description: z.string().trim().min(5).max(2000),
  startDate: z.string().nullable().optional(),
  endDate: z.string().nullable().optional(),
  timezone: z.string().trim().default('Africa/Kampala'),
  datesAnnounced: z.boolean().default(false),
  venueAnnounced: z.boolean().default(false),
  venueSummary: z.string().trim().max(300).default('Venue details to be announced'),
  durationText: z.string().trim().max(120).default('To be announced'),
  registrationOpen: z.boolean().default(true),
  registrationOpensAt: z.string().nullable().optional(),
  registrationClosesAt: z.string().nullable().optional(),
  allowFamilyRegistration: z.boolean().default(true),
  mandatoryFields: z.array(z.string()).default(['fullName', 'email', 'phone', 'country']),
  isActive: z.boolean().default(true),
  isCurrent: z.boolean().default(false),
});

router.post('/admin/editions', requireAuth, requireAdminPermission('editions'), async (req: AuthRequest, res) => {
  try {
    const parsed = editionSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid edition data.' });

    const d = parsed.data;
    if (d.isCurrent) {
      await db.update(eventEditions).set({ isCurrent: false });
    }

    const [created] = await db
      .insert(eventEditions)
      .values({
        slug: d.slug,
        year: d.year,
        title: d.title,
        subtitle: d.subtitle,
        tagline: d.tagline,
        description: d.description,
        startDate: d.startDate ? new Date(d.startDate) : null,
        endDate: d.endDate ? new Date(d.endDate) : null,
        timezone: d.timezone,
        datesAnnounced: d.datesAnnounced,
        venueAnnounced: d.venueAnnounced,
        venueSummary: d.venueSummary,
        durationText: d.durationText,
        registrationOpen: d.registrationOpen,
        registrationOpensAt: d.registrationOpensAt ? new Date(d.registrationOpensAt) : null,
        registrationClosesAt: d.registrationClosesAt ? new Date(d.registrationClosesAt) : null,
        allowFamilyRegistration: d.allowFamilyRegistration,
        mandatoryFields: d.mandatoryFields,
        isActive: d.isActive,
        isCurrent: d.isCurrent,
      })
      .returning();

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'CREATE_EDITION',
      resourceType: 'event_edition',
      resourceId: created.id,
      details: { slug: created.slug, year: created.year },
    });

    res.status(201).json({ edition: created });
  } catch (error) {
    console.error('Create edition error:', error);
    res.status(500).json({ error: 'Failed to create event edition.' });
  }
});

router.patch('/admin/editions/:id', requireAuth, requireAdminPermission('editions'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = editionSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid edition payload.' });

    const d = parsed.data;
    if (d.isCurrent) {
      await db.update(eventEditions).set({ isCurrent: false });
    }

    const updateFields: Record<string, unknown> = { updatedAt: new Date() };
    if (d.title !== undefined) updateFields.title = d.title;
    if (d.subtitle !== undefined) updateFields.subtitle = d.subtitle;
    if (d.tagline !== undefined) updateFields.tagline = d.tagline;
    if (d.description !== undefined) updateFields.description = d.description;
    if (d.startDate !== undefined) updateFields.startDate = d.startDate ? new Date(d.startDate) : null;
    if (d.endDate !== undefined) updateFields.endDate = d.endDate ? new Date(d.endDate) : null;
    if (d.timezone !== undefined) updateFields.timezone = d.timezone;
    if (d.datesAnnounced !== undefined) updateFields.datesAnnounced = d.datesAnnounced;
    if (d.venueAnnounced !== undefined) updateFields.venueAnnounced = d.venueAnnounced;
    if (d.venueSummary !== undefined) updateFields.venueSummary = d.venueSummary;
    if (d.durationText !== undefined) updateFields.durationText = d.durationText;
    if (d.registrationOpen !== undefined) updateFields.registrationOpen = d.registrationOpen;
    if (d.registrationOpensAt !== undefined)
      updateFields.registrationOpensAt = d.registrationOpensAt ? new Date(d.registrationOpensAt) : null;
    if (d.registrationClosesAt !== undefined)
      updateFields.registrationClosesAt = d.registrationClosesAt ? new Date(d.registrationClosesAt) : null;
    if (d.allowFamilyRegistration !== undefined)
      updateFields.allowFamilyRegistration = d.allowFamilyRegistration;
    if (d.mandatoryFields !== undefined) updateFields.mandatoryFields = d.mandatoryFields;
    if (d.isActive !== undefined) updateFields.isActive = d.isActive;
    if (d.isCurrent !== undefined) updateFields.isCurrent = d.isCurrent;

    const [updated] = await db
      .update(eventEditions)
      .set(updateFields)
      .where(eq(eventEditions.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Edition not found.' });

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'UPDATE_EDITION',
      resourceType: 'event_edition',
      resourceId: id,
      details: { slug: updated.slug },
    });

    res.json({ edition: updated });
  } catch (error) {
    console.error('Update edition error:', error);
    res.status(500).json({ error: 'Failed to update event edition.' });
  }
});

// Registrations & Participants
router.get('/admin/registrations', requireAuth, requireAdminPermission('registrations'), async (req, res) => {
  try {
    const editionId = req.query.editionId ? Number(req.query.editionId) : undefined;
    const rows = editionId
      ? await db
          .select()
          .from(registrations)
          .where(eq(registrations.editionId, editionId))
          .orderBy(desc(registrations.createdAt))
      : await db.select().from(registrations).orderBy(desc(registrations.createdAt));

    res.json({ registrations: rows });
  } catch (error) {
    console.error('List registrations error:', error);
    res.status(500).json({ error: 'Failed to load registrations.' });
  }
});

router.patch('/admin/registrations/:id', requireAuth, requireAdminPermission('registrations'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['pending', 'confirmed', 'waitlisted', 'cancelled', 'checked_in']).optional(),
      adminNotes: z.string().max(1000).optional(),
      accommodationRequired: z.boolean().optional(),
      accommodationPreference: z.string().max(250).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid registration update.' });

    const [updated] = await db
      .update(registrations)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(eq(registrations.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'Registration not found.' });

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'UPDATE_REGISTRATION',
      resourceType: 'registration',
      resourceId: id,
      details: { referenceCode: updated.referenceCode, status: updated.status },
    });

    res.json({ registration: updated });
  } catch (error) {
    console.error('Update registration error:', error);
    res.status(500).json({ error: 'Failed to update registration.' });
  }
});

router.get('/admin/registrations/export', requireAuth, requireAdminPermission('reports'), async (req: AuthRequest, res) => {
  try {
    const editionId = req.query.editionId ? Number(req.query.editionId) : undefined;
    const rows = editionId
      ? await db
          .select()
          .from(registrations)
          .where(eq(registrations.editionId, editionId))
          .orderBy(desc(registrations.createdAt))
      : await db.select().from(registrations).orderBy(desc(registrations.createdAt));

    const headers = [
      'Reference',
      'Full Name',
      'Email',
      'Phone',
      'Type',
      'Scope',
      'Country',
      'City/Region',
      'Family Members',
      'Accommodation Needed',
      'Status',
      'Created At',
    ];
    const lines = [
      headers.map(csvEscape).join(','),
      ...rows.map((r) =>
        [
          r.referenceCode,
          r.fullName,
          r.email,
          r.phone,
          r.registrationType,
          r.participantScope,
          r.country,
          r.cityRegion || '',
          Array.isArray(r.familyMembers) ? r.familyMembers.length : 0,
          r.accommodationRequired ? 'Yes' : 'No',
          r.status,
          r.createdAt.toISOString(),
        ]
          .map(csvEscape)
          .join(',')
      ),
    ];

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'EXPORT_REGISTRATIONS_CSV',
      resourceType: 'registration_report',
      details: { count: rows.length },
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="jalsa-salana-uganda-registrations.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: 'Failed to export registrations.' });
  }
});

// QR Check-In Verification
router.post('/admin/checkin/verify', requireAuth, requireAdminPermission('checkin'), async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(3).max(128),
      markCheckedIn: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Enter a valid QR token or reference code.' });

    const code = parsed.data.code;
    let regRows = await db
      .select()
      .from(registrations)
      .where(eq(registrations.referenceCode, code.toUpperCase()))
      .limit(1);

    let tokenRecord = null;
    if (regRows.length === 0) {
      const tRows = await db
        .select()
        .from(qrRegistrationTokens)
        .where(eq(qrRegistrationTokens.token, code))
        .limit(1);
      if (tRows.length > 0) {
        tokenRecord = tRows[0];
        regRows = await db
          .select()
          .from(registrations)
          .where(eq(registrations.id, tokenRecord.registrationId))
          .limit(1);
      }
    } else {
      const tRows = await db
        .select()
        .from(qrRegistrationTokens)
        .where(eq(qrRegistrationTokens.registrationId, regRows[0].id))
        .limit(1);
      tokenRecord = tRows[0] || null;
    }

    if (regRows.length === 0) {
      return res.status(404).json({ error: 'No matching participant registration found.' });
    }
    if (tokenRecord?.isRevoked) {
      return res.status(400).json({ error: 'This QR registration pass has been revoked.' });
    }

    let reg = regRows[0];
    if (parsed.data.markCheckedIn) {
      const [updated] = await db
        .update(registrations)
        .set({
          status: 'checked_in',
          checkedInAt: new Date(),
          checkedInByUid: req.dbUser!.uid,
          updatedAt: new Date(),
        })
        .where(eq(registrations.id, reg.id))
        .returning();
      reg = updated;

      if (tokenRecord) {
        await db
          .update(qrRegistrationTokens)
          .set({
            scanCount: tokenRecord.scanCount + 1,
            lastScannedAt: new Date(),
            lastScannedByUid: req.dbUser!.uid,
          })
          .where(eq(qrRegistrationTokens.id, tokenRecord.id));
      }

      await writeAuditLog({
        actorUid: req.dbUser!.uid,
        actorEmail: req.dbUser!.email,
        actorRole: req.dbUser!.roleSlug,
        action: 'CHECK_IN_PARTICIPANT',
        resourceType: 'registration',
        resourceId: reg.id,
        details: { referenceCode: reg.referenceCode },
      });
    }

    res.json({ registration: reg, token: tokenRecord });
  } catch (error) {
    console.error('QR verify error:', error);
    res.status(500).json({ error: 'Verification failed.' });
  }
});

// Programme Management
router.get('/admin/programme', requireAuth, requireAdminPermission('programme'), async (req, res) => {
  try {
    const editionId = req.query.editionId ? Number(req.query.editionId) : undefined;
    const rows = editionId
      ? await db
          .select()
          .from(programmeSessions)
          .where(eq(programmeSessions.editionId, editionId))
          .orderBy(asc(programmeSessions.dayNumber), asc(programmeSessions.sortOrder))
      : await db
          .select()
          .from(programmeSessions)
          .orderBy(asc(programmeSessions.dayNumber), asc(programmeSessions.sortOrder));
    res.json({ sessions: rows });
  } catch (error) {
    console.error('Admin programme error:', error);
    res.status(500).json({ error: 'Failed to load programme sessions.' });
  }
});

const programmeSchema = z.object({
  editionId: z.number().int().positive(),
  dayNumber: z.number().int().min(1).max(10),
  dayLabel: z.string().trim().min(1).max(60),
  sessionDate: z.string().trim().max(60).nullable().optional(),
  startTime: z.string().trim().min(1).max(30),
  endTime: z.string().trim().min(1).max(30),
  title: z.string().trim().min(2).max(200),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(2000).nullable().optional(),
  venueHall: z.string().trim().max(150).default('Main Pavilion'),
  speakerId: z.number().int().positive().nullable().optional(),
  speakerName: z.string().trim().max(160).nullable().optional(),
  sortOrder: z.number().int().default(0),
  isHighlighted: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

router.post('/admin/programme', requireAuth, requireAdminPermission('programme'), async (req: AuthRequest, res) => {
  try {
    const parsed = programmeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid session payload.' });
    const [created] = await db.insert(programmeSessions).values(parsed.data).returning();
    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'CREATE_PROGRAMME_SESSION',
      resourceType: 'programme_session',
      resourceId: created.id,
      details: { title: created.title },
    });
    res.status(201).json({ session: created });
  } catch (error) {
    console.error('Create programme session error:', error);
    res.status(500).json({ error: 'Failed to create programme session.' });
  }
});

router.patch('/admin/programme/:id', requireAuth, requireAdminPermission('programme'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = programmeSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid session payload.' });
    const [updated] = await db
      .update(programmeSessions)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(programmeSessions.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Session not found.' });
    res.json({ session: updated });
  } catch (error) {
    console.error('Update programme session error:', error);
    res.status(500).json({ error: 'Failed to update session.' });
  }
});

router.delete('/admin/programme/:id', requireAuth, requireAdminPermission('programme'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(programmeSessions).where(eq(programmeSessions.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({ error: 'Failed to delete session.' });
  }
});

// Speakers Management
router.get('/admin/speakers', requireAuth, requireAdminPermission('speakers'), async (_req, res) => {
  try {
    const rows = await db.select().from(speakers).orderBy(asc(speakers.sortOrder));
    res.json({ speakers: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load speakers.' });
  }
});

const speakerSchema = z.object({
  editionId: z.number().int().positive(),
  fullName: z.string().trim().min(2).max(160),
  officialTitle: z.string().trim().min(2).max(200),
  organization: z.string().trim().max(200).nullable().optional(),
  biography: z.string().trim().max(3000).nullable().optional(),
  photoUrl: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid URL')
    .nullable()
    .optional(),
  sessionTopic: z.string().trim().max(250).nullable().optional(),
  sortOrder: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

router.post('/admin/speakers', requireAuth, requireAdminPermission('speakers'), async (req: AuthRequest, res) => {
  try {
    const parsed = speakerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid speaker details.' });
    const [created] = await db.insert(speakers).values(parsed.data).returning();
    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'CREATE_SPEAKER',
      resourceType: 'speaker',
      resourceId: created.id,
      details: { fullName: created.fullName },
    });
    res.status(201).json({ speaker: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save speaker.' });
  }
});

router.delete('/admin/speakers/:id', requireAuth, requireAdminPermission('speakers'), async (req, res) => {
  try {
    await db.delete(speakers).where(eq(speakers.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete speaker.' });
  }
});

// Volunteer Management
router.get('/admin/volunteers', requireAuth, requireAdminPermission('volunteers'), async (_req, res) => {
  try {
    const [volRows, deptRows] = await Promise.all([
      db.select().from(volunteers).orderBy(desc(volunteers.createdAt)),
      db.select().from(volunteerDepartments).orderBy(asc(volunteerDepartments.sortOrder)),
    ]);
    res.json({ volunteers: volRows, departments: deptRows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load volunteers.' });
  }
});

router.patch('/admin/volunteers/:id', requireAuth, requireAdminPermission('volunteers'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['pending', 'approved', 'rejected', 'assigned']).optional(),
      assignedDepartmentId: z.number().int().positive().nullable().optional(),
      coordinatorNotes: z.string().max(1000).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid volunteer update.' });
    const [updated] = await db
      .update(volunteers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(volunteers.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Volunteer not found.' });
    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'UPDATE_VOLUNTEER',
      resourceType: 'volunteer',
      resourceId: id,
      details: { status: updated.status },
    });
    res.json({ volunteer: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update volunteer.' });
  }
});

// Accommodations Management
router.get('/admin/accommodations', requireAuth, requireAdminPermission('accommodation'), async (_req, res) => {
  try {
    const rows = await db.select().from(accommodations).orderBy(asc(accommodations.sortOrder));
    res.json({ accommodations: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load accommodations.' });
  }
});

const accommodationSchema = z.object({
  editionId: z.number().int().positive(),
  category: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(160),
  location: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().min(5).max(2000),
  instructions: z.string().trim().max(2000).nullable().optional(),
  contactInfo: z.string().trim().max(250).nullable().optional(),
  transportGuidance: z.string().trim().max(500).nullable().optional(),
  capacityNote: z.string().trim().max(200).nullable().optional(),
  isPublished: z.boolean().default(true),
});

router.post('/admin/accommodations', requireAuth, requireAdminPermission('accommodation'), async (req: AuthRequest, res) => {
  try {
    const parsed = accommodationSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid accommodation entry.' });
    const [created] = await db.insert(accommodations).values(parsed.data).returning();
    res.status(201).json({ accommodation: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create accommodation entry.' });
  }
});

router.delete('/admin/accommodations/:id', requireAuth, requireAdminPermission('accommodation'), async (req, res) => {
  try {
    await db.delete(accommodations).where(eq(accommodations.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete accommodation entry.' });
  }
});

// Venues Management
router.get('/admin/venues', requireAuth, requireAdminPermission('venue'), async (_req, res) => {
  try {
    const rows = await db.select().from(venues).orderBy(desc(venues.isPrimary));
    res.json({ venues: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load venues.' });
  }
});

const venueSchema = z.object({
  editionId: z.number().int().positive(),
  name: z.string().trim().min(2).max(200),
  address: z.string().trim().min(2).max(300),
  city: z.string().trim().default('Kampala'),
  country: z.string().trim().default('Uganda'),
  latitude: z.string().trim().max(40).nullable().optional(),
  longitude: z.string().trim().max(40).nullable().optional(),
  directionsSummary: z.string().trim().max(1000).nullable().optional(),
  transportInfo: z.string().trim().max(1000).nullable().optional(),
  parkingInfo: z.string().trim().max(1000).nullable().optional(),
  facilities: z.array(z.string()).default([]),
  isPrimary: z.boolean().default(true),
  isPublished: z.boolean().default(true),
});

router.post('/admin/venues', requireAuth, requireAdminPermission('venue'), async (req: AuthRequest, res) => {
  try {
    const parsed = venueSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid venue details.' });
    const [created] = await db.insert(venues).values(parsed.data).returning();
    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'CREATE_VENUE',
      resourceType: 'venue',
      resourceId: created.id,
      details: { name: created.name },
    });
    res.status(201).json({ venue: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save venue.' });
  }
});

router.delete('/admin/venues/:id', requireAuth, requireAdminPermission('venue'), async (req, res) => {
  try {
    await db.delete(venues).where(eq(venues.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete venue.' });
  }
});

// Livestreams Management
router.get('/admin/livestreams', requireAuth, requireAdminPermission('livestreams'), async (_req, res) => {
  try {
    const rows = await db.select().from(livestreams).orderBy(desc(livestreams.isPrimary));
    res.json({ livestreams: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load livestreams.' });
  }
});

const livestreamSchema = z.object({
  editionId: z.number().int().positive(),
  channelName: z.string().trim().min(2).max(120),
  title: z.string().trim().min(2).max(200),
  description: z.string().trim().max(1000).nullable().optional(),
  youtubeUrl: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid URL')
    .nullable()
    .optional(),
  status: z.enum(['live', 'upcoming', 'offline', 'recorded']),
  isPrimary: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

router.post('/admin/livestreams', requireAuth, requireAdminPermission('livestreams'), async (req: AuthRequest, res) => {
  try {
    const parsed = livestreamSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid livestream details.' });
    const youtubeVideoId = parsed.data.youtubeUrl ? extractYouTubeVideoId(parsed.data.youtubeUrl) : '';
    const [created] = await db
      .insert(livestreams)
      .values({ ...parsed.data, youtubeVideoId })
      .returning();
    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'CREATE_LIVESTREAM',
      resourceType: 'livestream',
      resourceId: created.id,
      details: { title: created.title, status: created.status },
    });
    res.status(201).json({ livestream: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save livestream.' });
  }
});

router.patch('/admin/livestreams/:id', requireAuth, requireAdminPermission('livestreams'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = livestreamSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid livestream payload.' });
    const youtubeVideoId =
      parsed.data.youtubeUrl !== undefined
        ? extractYouTubeVideoId(parsed.data.youtubeUrl || '')
        : undefined;
    const [updated] = await db
      .update(livestreams)
      .set({
        ...parsed.data,
        ...(youtubeVideoId !== undefined ? { youtubeVideoId } : {}),
        updatedAt: new Date(),
      })
      .where(eq(livestreams.id, id))
      .returning();
    if (!updated) return res.status(404).json({ error: 'Livestream not found.' });
    res.json({ livestream: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update livestream.' });
  }
});

router.delete('/admin/livestreams/:id', requireAuth, requireAdminPermission('livestreams'), async (req, res) => {
  try {
    await db.delete(livestreams).where(eq(livestreams.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete livestream.' });
  }
});

// Gallery & Media Management
router.get('/admin/gallery', requireAuth, requireAdminPermission('gallery'), async (_req, res) => {
  try {
    const [albumRows, assetRows] = await Promise.all([
      db.select().from(galleries).orderBy(desc(galleries.eventYear)),
      db.select().from(mediaAssets).orderBy(desc(mediaAssets.eventYear), asc(mediaAssets.sortOrder)),
    ]);
    res.json({ galleries: albumRows, media: assetRows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load gallery assets.' });
  }
});

const mediaAssetSchema = z.object({
  editionId: z.number().int().positive(),
  title: z.string().trim().min(2).max(160),
  caption: z.string().trim().max(400).nullable().optional(),
  mediaType: z.enum(['photo', 'video']).default('photo'),
  url: z.string().trim().min(3).refine((v) => isSafeHttpUrl(v), 'Invalid URL'),
  category: z.string().trim().min(2).max(60),
  eventYear: z.number().int().min(2000).max(2100).default(2027),
  isPublished: z.boolean().default(true),
});

router.post('/admin/gallery', requireAuth, requireAdminPermission('gallery'), async (req: AuthRequest, res) => {
  try {
    const parsed = mediaAssetSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid media asset details.' });
    const [created] = await db.insert(mediaAssets).values(parsed.data).returning();
    res.status(201).json({ media: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save media asset.' });
  }
});

router.delete('/admin/gallery/:id', requireAuth, requireAdminPermission('gallery'), async (req, res) => {
  try {
    await db.delete(mediaAssets).where(eq(mediaAssets.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete media asset.' });
  }
});

// News & Announcements Management
router.get('/admin/news', requireAuth, requireAdminPermission('news'), async (_req, res) => {
  try {
    const [articles, annRows] = await Promise.all([
      db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt)),
      db.select().from(announcements).orderBy(desc(announcements.priority), desc(announcements.publishedAt)),
    ]);
    res.json({ articles, announcements: annRows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load news and announcements.' });
  }
});

const newsSchema = z.object({
  editionId: z.number().int().positive(),
  title: z.string().trim().min(3).max(220),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(5).max(500),
  content: z.string().trim().min(10).max(10000),
  coverImageUrl: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid URL')
    .nullable()
    .optional(),
  authorName: z.string().trim().max(120).default('Jalsa Salana Uganda Media Desk'),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

router.post('/admin/news', requireAuth, requireAdminPermission('news'), async (req: AuthRequest, res) => {
  try {
    const parsed = newsSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid news article payload.' });
    const slug = `${parsed.data.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
    const [created] = await db
      .insert(newsArticles)
      .values({ ...parsed.data, slug })
      .returning();
    res.status(201).json({ article: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to publish article.' });
  }
});

router.delete('/admin/news/:id', requireAuth, requireAdminPermission('news'), async (req, res) => {
  try {
    await db.delete(newsArticles).where(eq(newsArticles.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete article.' });
  }
});

const announcementSchema = z.object({
  editionId: z.number().int().positive(),
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(5).max(500),
  linkLabel: z.string().trim().max(60).nullable().optional(),
  linkUrl: z
    .string()
    .trim()
    .refine((v) => isSafeHttpUrl(v), 'Invalid URL')
    .nullable()
    .optional(),
  isBanner: z.boolean().default(false),
  priority: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

router.post('/admin/announcements', requireAuth, requireAdminPermission('announcements'), async (req: AuthRequest, res) => {
  try {
    const parsed = announcementSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid announcement payload.' });
    const [created] = await db.insert(announcements).values(parsed.data).returning();
    res.status(201).json({ announcement: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save announcement.' });
  }
});

router.patch('/admin/announcements/:id', requireAuth, requireAdminPermission('announcements'), async (req, res) => {
  try {
    const parsed = announcementSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });
    const [updated] = await db
      .update(announcements)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(announcements.id, Number(req.params.id)))
      .returning();
    res.json({ announcement: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update announcement.' });
  }
});

router.delete('/admin/announcements/:id', requireAuth, requireAdminPermission('announcements'), async (req, res) => {
  try {
    await db.delete(announcements).where(eq(announcements.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete announcement.' });
  }
});

// Languages & Translations Management
router.get('/admin/languages', requireAuth, requireAdminPermission('languages'), async (_req, res) => {
  try {
    const [langRows, transRows] = await Promise.all([
      db.select().from(languages).orderBy(asc(languages.sortOrder)),
      db.select().from(translations).orderBy(asc(translations.languageCode), asc(translations.namespace), asc(translations.key)),
    ]);
    res.json({ languages: langRows, translations: transRows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load multilingual settings.' });
  }
});

router.post('/admin/languages', requireAuth, requireAdminPermission('languages'), async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      code: z.string().trim().min(2).max(10),
      name: z.string().trim().min(2).max(60),
      nativeName: z.string().trim().min(2).max(60),
      direction: z.enum(['ltr', 'rtl']).default('ltr'),
      isEnabled: z.boolean().default(true),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid language configuration.' });
    const [created] = await db.insert(languages).values(parsed.data).returning();
    res.status(201).json({ language: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to add language.' });
  }
});

router.post('/admin/translations', requireAuth, requireAdminPermission('languages'), async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      languageCode: z.string().trim().min(2).max(10),
      namespace: z.string().trim().min(1).max(40),
      key: z.string().trim().min(1).max(80),
      value: z.string().trim().min(1).max(2000),
      isReviewed: z.boolean().default(false),
      isPublished: z.boolean().default(false),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid translation entry.' });
    // Enforce rule: never auto-publish unreviewed translations
    const isPublished = parsed.data.isReviewed ? parsed.data.isPublished : false;
    const [created] = await db
      .insert(translations)
      .values({
        ...parsed.data,
        isPublished,
        updatedByUid: req.dbUser!.uid,
      })
      .onConflictDoUpdate({
        target: [translations.languageCode, translations.namespace, translations.key],
        set: {
          value: parsed.data.value,
          isReviewed: parsed.data.isReviewed,
          isPublished,
          updatedByUid: req.dbUser!.uid,
          updatedAt: new Date(),
        },
      })
      .returning();
    res.status(201).json({ translation: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save translation.' });
  }
});

router.patch('/admin/translations/:id', requireAuth, requireAdminPermission('languages'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      value: z.string().trim().min(1).max(2000).optional(),
      isReviewed: z.boolean().optional(),
      isPublished: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update.' });

    const existing = await db.select().from(translations).where(eq(translations.id, id)).limit(1);
    if (existing.length === 0) return res.status(404).json({ error: 'Translation not found.' });

    const nextReviewed = parsed.data.isReviewed ?? existing[0].isReviewed;
    const nextPublished = nextReviewed ? (parsed.data.isPublished ?? existing[0].isPublished) : false;

    const [updated] = await db
      .update(translations)
      .set({
        value: parsed.data.value ?? existing[0].value,
        isReviewed: nextReviewed,
        isPublished: nextPublished,
        updatedByUid: req.dbUser!.uid,
        updatedAt: new Date(),
      })
      .where(eq(translations.id, id))
      .returning();

    res.json({ translation: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update translation.' });
  }
});

// Contact Enquiries
router.get('/admin/enquiries', requireAuth, requireAdminPermission('enquiries'), async (_req, res) => {
  try {
    const rows = await db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt));
    res.json({ enquiries: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load enquiries.' });
  }
});

router.patch('/admin/enquiries/:id', requireAuth, requireAdminPermission('enquiries'), async (req, res) => {
  try {
    const schema = z.object({
      status: z.enum(['new', 'in_review', 'resolved']).optional(),
      adminReplyNote: z.string().max(1500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid update.' });
    const [updated] = await db
      .update(contactEnquiries)
      .set(parsed.data)
      .where(eq(contactEnquiries.id, Number(req.params.id)))
      .returning();
    res.json({ enquiry: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update enquiry.' });
  }
});

// Website Settings (Branding, Contact Info, CMS About)
router.get('/admin/settings', requireAuth, requireAdminPermission('settings'), async (_req, res) => {
  try {
    const rows = await db.select().from(siteSettings);
    const map: Record<string, Record<string, unknown>> = {};
    for (const r of rows) map[r.key] = r.value;
    res.json({ settings: map });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load settings.' });
  }
});

router.put('/admin/settings/:key', requireAuth, requireAdminPermission('settings'), async (req: AuthRequest, res) => {
  try {
    const key = req.params.key;
    if (!['site_branding', 'contact_info', 'cms_about'].includes(key)) {
      return res.status(400).json({ error: 'Unknown settings key.' });
    }
    const value = req.body?.value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return res.status(400).json({ error: 'Settings value must be a JSON object.' });
    }

    const [updated] = await db
      .insert(siteSettings)
      .values({
        key,
        value: value as Record<string, unknown>,
        updatedByUid: req.dbUser!.uid,
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: value as Record<string, unknown>,
          updatedByUid: req.dbUser!.uid,
          updatedAt: new Date(),
        },
      })
      .returning();

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'UPDATE_SITE_SETTINGS',
      resourceType: 'site_settings',
      resourceId: key,
    });

    res.json({ setting: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save settings.' });
  }
});

// User & Role Management (Super Administrator Only)
router.get('/admin/users', requireAuth, requireAdminPermission('*'), async (_req, res) => {
  try {
    const [userRows, roleRows] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(roles).orderBy(asc(roles.id)),
    ]);
    res.json({ users: userRows, roles: roleRows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

router.post('/admin/users', requireAuth, requireAdminPermission('*'), async (req: AuthRequest, res) => {
  try {
    const schema = z.object({
      email: z.string().trim().email().max(200),
      displayName: z.string().trim().min(2).max(120),
      roleSlug: z.enum([
        'super_admin',
        'website_admin',
        'registration_officer',
        'programme_coordinator',
        'media_officer',
        'volunteer_coordinator',
        'member',
      ]),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid administrator details.' });

    const normalizedEmail = parsed.data.email.toLowerCase();
    const [matchedRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, parsed.data.roleSlug))
      .limit(1);

    const existingByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existingByEmail.length > 0) {
      const [updated] = await db
        .update(users)
        .set({
          roleId: matchedRole?.id ?? null,
          roleSlug: parsed.data.roleSlug,
          displayName: parsed.data.displayName,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingByEmail[0].id))
        .returning();
      return res.json({ user: updated });
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: `pending:${normalizedEmail}`,
        email: normalizedEmail,
        displayName: parsed.data.displayName,
        roleId: matchedRole?.id ?? null,
        roleSlug: parsed.data.roleSlug,
        isActive: true,
      })
      .returning();

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'INVITE_ADMIN_USER',
      resourceType: 'user',
      resourceId: created.id,
      details: { email: normalizedEmail, roleSlug: parsed.data.roleSlug },
    });

    res.status(201).json({ user: created });
  } catch (error) {
    res.status(500).json({ error: 'Failed to assign user role.' });
  }
});

router.patch('/admin/users/:id', requireAuth, requireAdminPermission('*'), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      roleSlug: z
        .enum([
          'super_admin',
          'website_admin',
          'registration_officer',
          'programme_coordinator',
          'media_officer',
          'volunteer_coordinator',
          'member',
        ])
        .optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid user update.' });

    let roleId: number | undefined;
    if (parsed.data.roleSlug) {
      const [matchedRole] = await db
        .select()
        .from(roles)
        .where(eq(roles.slug, parsed.data.roleSlug))
        .limit(1);
      roleId = matchedRole?.id;
    }

    const [updated] = await db
      .update(users)
      .set({
        ...(parsed.data.roleSlug ? { roleSlug: parsed.data.roleSlug, roleId } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();

    if (!updated) return res.status(404).json({ error: 'User not found.' });

    await writeAuditLog({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.roleSlug,
      action: 'UPDATE_USER_ROLE',
      resourceType: 'user',
      resourceId: id,
      details: { email: updated.email, roleSlug: updated.roleSlug, isActive: updated.isActive },
    });

    res.json({ user: updated });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

// Audit Logs (Super Admin)
router.get('/admin/audit-logs', requireAuth, requireAdminPermission('*'), async (_req, res) => {
  try {
    const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    res.json({ logs: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load audit logs.' });
  }
});

export default router;
