import crypto from 'node:crypto';
import express from 'express';
import { and, asc, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  accommodations,
  announcements,
  contactEnquiries,
  eventEditions,
  galleries,
  languages,
  livestreams,
  mediaAssets,
  newsArticles,
  programmeSessions,
  qrRegistrationTokens,
  registrationCategories,
  registrations,
  siteSettings,
  speakers,
  translations,
  venues,
  volunteerDepartments,
  volunteers,
} from '../db/schema.ts';
import { ensureDatabaseSeeded } from '../db/seed.ts';
import { checkRateLimit, getClientIpHash } from '../lib/rateLimit.ts';
import { sendRegistrationConfirmationEmail } from '../lib/email.ts';
import { getYouTubeChannelFeed } from '../lib/youtube.ts';

const router = express.Router();

async function resolveEdition(editionSlug?: string) {
  await ensureDatabaseSeeded();
  if (editionSlug) {
    const rows = await db
      .select()
      .from(eventEditions)
      .where(and(eq(eventEditions.slug, editionSlug), eq(eventEditions.isActive, true)))
      .limit(1);
    if (rows.length > 0) return rows[0];
  }
  const current = await db
    .select()
    .from(eventEditions)
    .where(and(eq(eventEditions.isCurrent, true), eq(eventEditions.isActive, true)))
    .limit(1);
  if (current.length > 0) return current[0];
  const fallback = await db.select().from(eventEditions).limit(1);
  return fallback[0];
}

router.get('/bootstrap', async (req, res) => {
  try {
    const editionSlug = typeof req.query.edition === 'string' ? req.query.edition : undefined;
    const langCode = typeof req.query.lang === 'string' ? req.query.lang : 'en';

    const edition = await resolveEdition(editionSlug);
    if (!edition) {
      return res.status(404).json({ error: 'No event edition configured.' });
    }

    const [
      allEditions,
      allAnnouncements,
      allSettings,
      activeLanguages,
      publishedTranslations,
      primaryStreams,
      categories,
      departments,
      featuredNews,
      highlightSessions,
      galleryPreview,
      publishedVenues,
      publishedSpeakers,
    ] = await Promise.all([
      db
        .select()
        .from(eventEditions)
        .where(eq(eventEditions.isActive, true))
        .orderBy(desc(eventEditions.year)),
      db
        .select()
        .from(announcements)
        .where(and(eq(announcements.editionId, edition.id), eq(announcements.isPublished, true)))
        .orderBy(desc(announcements.priority), desc(announcements.publishedAt)),
      db.select().from(siteSettings),
      db
        .select()
        .from(languages)
        .where(eq(languages.isEnabled, true))
        .orderBy(asc(languages.sortOrder)),
      db
        .select()
        .from(translations)
        .where(
          and(
            eq(translations.languageCode, langCode),
            eq(translations.isReviewed, true),
            eq(translations.isPublished, true)
          )
        ),
      db
        .select()
        .from(livestreams)
        .where(and(eq(livestreams.editionId, edition.id), eq(livestreams.isPublished, true)))
        .orderBy(desc(livestreams.isPrimary), asc(livestreams.sortOrder)),
      db
        .select()
        .from(registrationCategories)
        .where(
          and(
            eq(registrationCategories.editionId, edition.id),
            eq(registrationCategories.isActive, true)
          )
        )
        .orderBy(asc(registrationCategories.sortOrder)),
      db
        .select()
        .from(volunteerDepartments)
        .where(eq(volunteerDepartments.isActive, true))
        .orderBy(asc(volunteerDepartments.sortOrder)),
      db
        .select()
        .from(newsArticles)
        .where(and(eq(newsArticles.editionId, edition.id), eq(newsArticles.isPublished, true)))
        .orderBy(desc(newsArticles.isFeatured), desc(newsArticles.publishedAt))
        .limit(4),
      db
        .select()
        .from(programmeSessions)
        .where(
          and(
            eq(programmeSessions.editionId, edition.id),
            eq(programmeSessions.isPublished, true),
            eq(programmeSessions.isHighlighted, true)
          )
        )
        .orderBy(asc(programmeSessions.dayNumber), asc(programmeSessions.sortOrder))
        .limit(6),
      db
        .select()
        .from(mediaAssets)
        .where(and(eq(mediaAssets.editionId, edition.id), eq(mediaAssets.isPublished, true)))
        .orderBy(asc(mediaAssets.sortOrder))
        .limit(6),
      db
        .select()
        .from(venues)
        .where(and(eq(venues.editionId, edition.id), eq(venues.isPublished, true)))
        .orderBy(desc(venues.isPrimary)),
      db
        .select()
        .from(speakers)
        .where(and(eq(speakers.editionId, edition.id), eq(speakers.isPublished, true)))
        .orderBy(asc(speakers.sortOrder))
        .limit(6),
    ]);

    const settingsMap: Record<string, Record<string, unknown>> = {};
    for (const s of allSettings) {
      settingsMap[s.key] = s.value;
    }

    const translationMap: Record<string, string> = {};
    for (const t of publishedTranslations) {
      translationMap[`${t.namespace}.${t.key}`] = t.value;
    }

    const youtubeFeed = await getYouTubeChannelFeed();

    res.json({
      edition,
      editions: allEditions,
      bannerAnnouncement: allAnnouncements.find((a) => a.isBanner) || allAnnouncements[0] || null,
      announcements: allAnnouncements,
      settings: settingsMap,
      languages: activeLanguages,
      translations: translationMap,
      livestreams: primaryStreams,
      youtubeChannel: youtubeFeed.channel,
      recentRecordedVideos: youtubeFeed.recordedVideos.slice(0, 6),
      registrationCategories: categories,
      volunteerDepartments: departments,
      featuredNews,
      highlightSessions,
      galleryPreview,
      venues: publishedVenues,
      speakers: publishedSpeakers,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load event configuration.' });
  }
});

router.get('/programme', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const [sessionsList, speakersList] = await Promise.all([
      db
        .select()
        .from(programmeSessions)
        .where(
          and(
            eq(programmeSessions.editionId, edition.id),
            eq(programmeSessions.isPublished, true)
          )
        )
        .orderBy(asc(programmeSessions.dayNumber), asc(programmeSessions.sortOrder)),
      db
        .select()
        .from(speakers)
        .where(and(eq(speakers.editionId, edition.id), eq(speakers.isPublished, true)))
        .orderBy(asc(speakers.sortOrder)),
    ]);

    res.json({ edition, sessions: sessionsList, speakers: speakersList });
  } catch (error) {
    console.error('Programme error:', error);
    res.status(500).json({ error: 'Failed to load programme.' });
  }
});

router.get('/accommodation', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const items = await db
      .select()
      .from(accommodations)
      .where(and(eq(accommodations.editionId, edition.id), eq(accommodations.isPublished, true)))
      .orderBy(asc(accommodations.sortOrder));
    res.json({ edition, accommodations: items });
  } catch (error) {
    console.error('Accommodation error:', error);
    res.status(500).json({ error: 'Failed to load accommodation information.' });
  }
});

router.get('/venues', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const items = await db
      .select()
      .from(venues)
      .where(and(eq(venues.editionId, edition.id), eq(venues.isPublished, true)))
      .orderBy(desc(venues.isPrimary));
    res.json({ edition, venues: items });
  } catch (error) {
    console.error('Venues error:', error);
    res.status(500).json({ error: 'Failed to load venue information.' });
  }
});

router.get('/livestreams', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const [items, youtubeFeed] = await Promise.all([
      db
        .select()
        .from(livestreams)
        .where(and(eq(livestreams.editionId, edition.id), eq(livestreams.isPublished, true)))
        .orderBy(desc(livestreams.isPrimary), asc(livestreams.sortOrder)),
      getYouTubeChannelFeed(),
    ]);
    res.json({
      edition,
      livestreams: items,
      youtubeChannel: youtubeFeed.channel,
      recordedVideos: youtubeFeed.recordedVideos,
    });
  } catch (error) {
    console.error('Livestreams error:', error);
    res.status(500).json({ error: 'Failed to load livestreams.' });
  }
});

router.get('/gallery', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const [albumList, assetList] = await Promise.all([
      db
        .select()
        .from(galleries)
        .where(and(eq(galleries.editionId, edition.id), eq(galleries.isPublished, true)))
        .orderBy(desc(galleries.eventYear)),
      db
        .select()
        .from(mediaAssets)
        .where(and(eq(mediaAssets.editionId, edition.id), eq(mediaAssets.isPublished, true)))
        .orderBy(desc(mediaAssets.eventYear), asc(mediaAssets.sortOrder)),
    ]);
    res.json({ edition, galleries: albumList, media: assetList });
  } catch (error) {
    console.error('Gallery error:', error);
    res.status(500).json({ error: 'Failed to load gallery.' });
  }
});

router.get('/news', async (req, res) => {
  try {
    const edition = await resolveEdition(
      typeof req.query.edition === 'string' ? req.query.edition : undefined
    );
    if (!edition) return res.status(404).json({ error: 'Edition not found.' });

    const [articles, announcementsList] = await Promise.all([
      db
        .select()
        .from(newsArticles)
        .where(and(eq(newsArticles.editionId, edition.id), eq(newsArticles.isPublished, true)))
        .orderBy(desc(newsArticles.isFeatured), desc(newsArticles.publishedAt)),
      db
        .select()
        .from(announcements)
        .where(and(eq(announcements.editionId, edition.id), eq(announcements.isPublished, true)))
        .orderBy(desc(announcements.priority), desc(announcements.publishedAt)),
    ]);
    res.json({ edition, articles, announcements: announcementsList });
  } catch (error) {
    console.error('News error:', error);
    res.status(500).json({ error: 'Failed to load news.' });
  }
});

const registrationInputSchema = z.object({
  editionSlug: z.string().optional(),
  categoryId: z.number().int().positive().nullable().optional(),
  registrationType: z.enum(['individual', 'family']).default('individual'),
  participantScope: z.enum(['local', 'international']).default('local'),
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(5).max(50),
  country: z.string().trim().min(2).max(100),
  cityRegion: z.string().trim().max(120).optional().default(''),
  gender: z.string().trim().max(30).optional().default(''),
  ageGroup: z.string().trim().max(40).optional().default(''),
  familyMembers: z
    .array(
      z.object({
        fullName: z.string().trim().min(1).max(120),
        relationship: z.string().trim().min(1).max(60),
        ageGroup: z.string().trim().max(40).optional(),
        gender: z.string().trim().max(30).optional(),
      })
    )
    .max(20)
    .optional()
    .default([]),
  accommodationRequired: z.boolean().default(false),
  accommodationPreference: z.string().trim().max(200).optional().default(''),
  accessibilityNeeds: z.string().trim().max(500).optional().default(''),
  dietaryOrSpecialNotes: z.string().trim().max(500).optional().default(''),
  consentPrivacy: z.literal(true),
  consentTerms: z.literal(true),
  websiteUrl: z.string().max(200).optional().default(''), // Honeypot
});

router.post('/registrations', async (req, res) => {
  try {
    const ipHash = getClientIpHash(req);
    if (!checkRateLimit(`reg:${ipHash}`, 15, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many submissions. Please wait a few minutes.' });
    }

    const parsed = registrationInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please check your registration details and required fields.',
        issues: parsed.error.issues,
      });
    }

    const data = parsed.data;
    if (data.websiteUrl.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }

    const edition = await resolveEdition(data.editionSlug);
    if (!edition) {
      return res.status(404).json({ error: 'Active event edition not found.' });
    }

    const now = new Date();
    if (!edition.registrationOpen) {
      return res.status(400).json({ error: 'Registration is currently closed for this edition.' });
    }
    if (edition.registrationOpensAt && now < new Date(edition.registrationOpensAt)) {
      return res.status(400).json({ error: 'Registration window has not opened yet.' });
    }
    if (edition.registrationClosesAt && now > new Date(edition.registrationClosesAt)) {
      return res.status(400).json({ error: 'Registration window has closed.' });
    }
    if (data.registrationType === 'family' && !edition.allowFamilyRegistration) {
      return res.status(400).json({ error: 'Family registration is disabled for this edition.' });
    }

    const referenceCode = `JSU-${edition.year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const qrToken = crypto.randomBytes(24).toString('hex');

    const created = await db.transaction(async (tx) => {
      const [reg] = await tx
        .insert(registrations)
        .values({
          editionId: edition.id,
          categoryId: data.categoryId ?? null,
          referenceCode,
          registrationType: data.registrationType,
          participantScope: data.participantScope,
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          phone: data.phone,
          country: data.country,
          cityRegion: data.cityRegion || null,
          gender: data.gender || null,
          ageGroup: data.ageGroup || null,
          familyMembers: data.registrationType === 'family' ? data.familyMembers : [],
          accommodationRequired: data.accommodationRequired,
          accommodationPreference: data.accommodationPreference || null,
          accessibilityNeeds: data.accessibilityNeeds || null,
          dietaryOrSpecialNotes: data.dietaryOrSpecialNotes || null,
          consentPrivacy: true,
          consentTerms: true,
          status: 'pending',
        })
        .returning();

      await tx.insert(qrRegistrationTokens).values({
        registrationId: reg.id,
        token: qrToken,
        referenceCode,
      });

      return reg;
    });

    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const passUrl = `${baseUrl}/registration?pass=${qrToken}`;

    const emailResult = await sendRegistrationConfirmationEmail({
      to: created.email,
      fullName: created.fullName,
      referenceCode: created.referenceCode,
      editionTitle: edition.title,
      registrationType: created.registrationType,
      participantScope: created.participantScope,
      passUrl,
    });

    res.status(201).json({
      registration: {
        referenceCode: created.referenceCode,
        fullName: created.fullName,
        registrationType: created.registrationType,
        participantScope: created.participantScope,
        country: created.country,
        status: created.status,
        familyCount: Array.isArray(created.familyMembers) ? created.familyMembers.length : 0,
        createdAt: created.createdAt,
      },
      qrToken,
      passUrl,
      emailSent: emailResult.sent,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Unable to submit registration right now.' });
  }
});

router.get('/registrations/pass/:token', async (req, res) => {
  try {
    const token = req.params.token;
    if (!token || token.length < 16) {
      return res.status(400).json({ error: 'Invalid pass token.' });
    }

    const tokenRows = await db
      .select()
      .from(qrRegistrationTokens)
      .where(eq(qrRegistrationTokens.token, token))
      .limit(1);

    if (tokenRows.length === 0 || tokenRows[0].isRevoked) {
      return res.status(404).json({ error: 'Registration pass not found or revoked.' });
    }

    const regRows = await db
      .select()
      .from(registrations)
      .where(eq(registrations.id, tokenRows[0].registrationId))
      .limit(1);

    if (regRows.length === 0) {
      return res.status(404).json({ error: 'Registration record not found.' });
    }

    const reg = regRows[0];
    const [edition] = await db
      .select()
      .from(eventEditions)
      .where(eq(eventEditions.id, reg.editionId))
      .limit(1);

    res.json({
      pass: {
        referenceCode: reg.referenceCode,
        fullName: reg.fullName,
        registrationType: reg.registrationType,
        participantScope: reg.participantScope,
        country: reg.country,
        status: reg.status,
        familyCount: Array.isArray(reg.familyMembers) ? reg.familyMembers.length : 0,
        qrToken: token,
        editionTitle: edition?.title || 'Jalsa Salana Uganda 2027',
        venueSummary: edition?.venueSummary || 'Venue details to be announced',
        datesAnnounced: edition?.datesAnnounced || false,
        startDate: edition?.startDate || null,
      },
    });
  } catch (error) {
    console.error('Pass lookup error:', error);
    res.status(500).json({ error: 'Unable to verify registration pass.' });
  }
});

const volunteerInputSchema = z.object({
  editionSlug: z.string().optional(),
  departmentId: z.number().int().positive(),
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().min(5).max(50),
  country: z.string().trim().min(2).max(100),
  cityRegion: z.string().trim().max(120).optional().default(''),
  availability: z.string().trim().min(2).max(200),
  experience: z.string().trim().max(1000).optional().default(''),
  skills: z.string().trim().max(500).optional().default(''),
  additionalInfo: z.string().trim().max(1000).optional().default(''),
  websiteUrl: z.string().max(200).optional().default(''),
});

router.post('/volunteers', async (req, res) => {
  try {
    const ipHash = getClientIpHash(req);
    if (!checkRateLimit(`vol:${ipHash}`, 10, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many submissions. Please wait a few minutes.' });
    }

    const parsed = volunteerInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Please complete all required volunteer application fields.',
        issues: parsed.error.issues,
      });
    }

    if (parsed.data.websiteUrl.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }

    const edition = await resolveEdition(parsed.data.editionSlug);
    if (!edition) return res.status(404).json({ error: 'Event edition not found.' });

    const [created] = await db
      .insert(volunteers)
      .values({
        editionId: edition.id,
        departmentId: parsed.data.departmentId,
        fullName: parsed.data.fullName,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        country: parsed.data.country,
        cityRegion: parsed.data.cityRegion || null,
        availability: parsed.data.availability,
        experience: parsed.data.experience || null,
        skills: parsed.data.skills || null,
        additionalInfo: parsed.data.additionalInfo || null,
        status: 'pending',
      })
      .returning();

    res.status(201).json({
      volunteer: {
        id: created.id,
        fullName: created.fullName,
        status: created.status,
      },
    });
  } catch (error) {
    console.error('Volunteer submit error:', error);
    res.status(500).json({ error: 'Unable to submit volunteer application.' });
  }
});

const contactInputSchema = z.object({
  editionSlug: z.string().optional(),
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(50).optional().default(''),
  subject: z.string().trim().min(3).max(200),
  message: z.string().trim().min(10).max(3000),
  websiteUrl: z.string().max(200).optional().default(''),
});

router.post('/contact', async (req, res) => {
  try {
    const ipHash = getClientIpHash(req);
    if (!checkRateLimit(`contact:${ipHash}`, 8, 15 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many enquiries sent. Please try again shortly.' });
    }

    const parsed = contactInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please complete all required fields accurately.' });
    }

    if (parsed.data.websiteUrl.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }

    const edition = await resolveEdition(parsed.data.editionSlug);

    await db.insert(contactEnquiries).values({
      editionId: edition?.id ?? null,
      fullName: parsed.data.fullName,
      email: parsed.data.email.toLowerCase(),
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: 'new',
      ipHash,
    });

    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Contact enquiry error:', error);
    res.status(500).json({ error: 'Unable to send your enquiry right now.' });
  }
});

export default router;
