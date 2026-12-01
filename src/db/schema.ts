import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. Roles & Permissions
export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  permissions: jsonb('permissions').$type<string[]>().notNull().default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Users (linked to Firebase Auth UID)
export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull(),
    displayName: text('display_name'),
    roleId: integer('role_id').references(() => roles.id),
    roleSlug: text('role_slug').notNull().default('member'),
    isActive: boolean('is_active').notNull().default(true),
    lastLoginAt: timestamp('last_login_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('users_email_idx').on(table.email)]
);

// 3. Event Editions (2027 and future annual editions)
export const eventEditions = pgTable('event_editions', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(), // e.g., "2027"
  year: integer('year').notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle').notNull(),
  tagline: text('tagline').notNull(),
  description: text('description').notNull(),
  startDate: timestamp('start_date'), // Null until officially announced
  endDate: timestamp('end_date'), // Null until officially announced
  timezone: text('timezone').notNull().default('Africa/Kampala'),
  datesAnnounced: boolean('dates_announced').notNull().default(false),
  venueAnnounced: boolean('venue_announced').notNull().default(false),
  venueSummary: text('venue_summary').notNull().default('Venue details to be announced'),
  durationText: text('duration_text').notNull().default('To be announced'),
  registrationOpen: boolean('registration_open').notNull().default(true),
  registrationOpensAt: timestamp('registration_opens_at'),
  registrationClosesAt: timestamp('registration_closes_at'),
  allowFamilyRegistration: boolean('allow_family_registration').notNull().default(true),
  mandatoryFields: jsonb('mandatory_fields')
    .$type<string[]>()
    .notNull()
    .default(['fullName', 'email', 'phone', 'country']),
  isActive: boolean('is_active').notNull().default(true),
  isCurrent: boolean('is_current').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Registration Categories
export const registrationCategories = pgTable('registration_categories', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  scope: text('scope').notNull().default('all'), // 'local' | 'international' | 'all'
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

// 5. Registrations
export interface FamilyMemberInput {
  fullName: string;
  relationship: string;
  ageGroup?: string;
  gender?: string;
}

export const registrations = pgTable(
  'registrations',
  {
    id: serial('id').primaryKey(),
    editionId: integer('edition_id')
      .references(() => eventEditions.id, { onDelete: 'cascade' })
      .notNull(),
    categoryId: integer('category_id').references(() => registrationCategories.id),
    referenceCode: text('reference_code').notNull().unique(),
    registrationType: text('registration_type').notNull().default('individual'), // 'individual' | 'family'
    participantScope: text('participant_scope').notNull().default('local'), // 'local' | 'international'
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    country: text('country').notNull().default('Uganda'),
    cityRegion: text('city_region'),
    gender: text('gender'),
    ageGroup: text('age_group'),
    familyMembers: jsonb('family_members').$type<FamilyMemberInput[]>().notNull().default([]),
    accommodationRequired: boolean('accommodation_required').notNull().default(false),
    accommodationPreference: text('accommodation_preference'),
    accessibilityNeeds: text('accessibility_needs'),
    dietaryOrSpecialNotes: text('dietary_or_special_notes'),
    consentPrivacy: boolean('consent_privacy').notNull().default(false),
    consentTerms: boolean('consent_terms').notNull().default(false),
    status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'waitlisted' | 'cancelled' | 'checked_in'
    checkedInAt: timestamp('checked_in_at'),
    checkedInByUid: text('checked_in_by_uid'),
    adminNotes: text('admin_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('registrations_edition_idx').on(table.editionId),
    index('registrations_status_idx').on(table.status),
    index('registrations_email_idx').on(table.email),
  ]
);

// 6. QR Registration Tokens
export const qrRegistrationTokens = pgTable('qr_registration_tokens', {
  id: serial('id').primaryKey(),
  registrationId: integer('registration_id')
    .references(() => registrations.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  token: text('token').notNull().unique(),
  referenceCode: text('reference_code').notNull(),
  isRevoked: boolean('is_revoked').notNull().default(false),
  scanCount: integer('scan_count').notNull().default(0),
  lastScannedAt: timestamp('last_scanned_at'),
  lastScannedByUid: text('last_scanned_by_uid'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Speakers & Distinguished Guests
export const speakers = pgTable('speakers', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  fullName: text('full_name').notNull(),
  officialTitle: text('official_title').notNull(),
  organization: text('organization'),
  biography: text('biography'),
  photoUrl: text('photo_url'),
  sessionTopic: text('session_topic'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 8. Programme Sessions
export const programmeSessions = pgTable(
  'programme_sessions',
  {
    id: serial('id').primaryKey(),
    editionId: integer('edition_id')
      .references(() => eventEditions.id, { onDelete: 'cascade' })
      .notNull(),
    dayNumber: integer('day_number').notNull().default(1),
    dayLabel: text('day_label').notNull().default('Day 1'),
    sessionDate: text('session_date'), // e.g., "To be announced" or ISO date
    startTime: text('start_time').notNull(),
    endTime: text('end_time').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull().default('General Session'),
    description: text('description'),
    venueHall: text('venue_hall').notNull().default('Main Pavilion (TBA)'),
    speakerId: integer('speaker_id').references(() => speakers.id, { onDelete: 'set null' }),
    speakerName: text('speaker_name'),
    sortOrder: integer('sort_order').notNull().default(0),
    isHighlighted: boolean('is_highlighted').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('programme_edition_day_idx').on(table.editionId, table.dayNumber)]
);

// 9. Volunteer Departments
export const volunteerDepartments = pgTable('volunteer_departments', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  leadContact: text('lead_contact'),
  isActive: boolean('is_active').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 10. Volunteers
export const volunteers = pgTable(
  'volunteers',
  {
    id: serial('id').primaryKey(),
    editionId: integer('edition_id')
      .references(() => eventEditions.id, { onDelete: 'cascade' })
      .notNull(),
    departmentId: integer('department_id').references(() => volunteerDepartments.id),
    assignedDepartmentId: integer('assigned_department_id').references(
      () => volunteerDepartments.id
    ),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    country: text('country').notNull().default('Uganda'),
    cityRegion: text('city_region'),
    availability: text('availability').notNull(),
    experience: text('experience'),
    skills: text('skills'),
    additionalInfo: text('additional_info'),
    status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected' | 'assigned'
    coordinatorNotes: text('coordinator_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('volunteers_edition_idx').on(table.editionId)]
);

// 11. Accommodations
export const accommodations = pgTable('accommodations', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  category: text('category').notNull(),
  title: text('title').notNull(),
  location: text('location'),
  description: text('description').notNull(),
  instructions: text('instructions'),
  contactInfo: text('contact_info'),
  transportGuidance: text('transport_guidance'),
  capacityNote: text('capacity_note'),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 12. Venues
export const venues = pgTable('venues', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull().default('Kampala'),
  country: text('country').notNull().default('Uganda'),
  latitude: text('latitude'),
  longitude: text('longitude'),
  directionsSummary: text('directions_summary'),
  transportInfo: text('transport_info'),
  parkingInfo: text('parking_info'),
  facilities: jsonb('facilities').$type<string[]>().notNull().default([]),
  isPrimary: boolean('is_primary').notNull().default(true),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 13. Announcements
export const announcements = pgTable('announcements', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  linkLabel: text('link_label'),
  linkUrl: text('link_url'),
  isBanner: boolean('is_banner').notNull().default(false),
  priority: integer('priority').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 14. News Articles
export const newsArticles = pgTable('news_articles', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull().default('Announcement'),
  summary: text('summary').notNull(),
  content: text('content').notNull(),
  coverImageUrl: text('cover_image_url'),
  authorName: text('author_name').notNull().default('Jalsa Salana Uganda Media Desk'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 15. Galleries
export const galleries = pgTable('galleries', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description'),
  eventYear: integer('event_year').notNull().default(2027),
  coverImageUrl: text('cover_image_url'),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 16. Media Assets
export const mediaAssets = pgTable('media_assets', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  galleryId: integer('gallery_id').references(() => galleries.id, { onDelete: 'set null' }),
  title: text('title').notNull(),
  caption: text('caption'),
  mediaType: text('media_type').notNull().default('photo'), // 'photo' | 'video'
  url: text('url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  category: text('category').notNull().default('Gathering'),
  eventYear: integer('event_year').notNull().default(2027),
  sortOrder: integer('sort_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 17. Livestreams
export const livestreams = pgTable('livestreams', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id')
    .references(() => eventEditions.id, { onDelete: 'cascade' })
    .notNull(),
  channelName: text('channel_name').notNull().default('Main Pavilion Feed'),
  title: text('title').notNull(),
  description: text('description'),
  youtubeUrl: text('youtube_url'),
  youtubeVideoId: text('youtube_video_id'),
  status: text('status').notNull().default('offline'), // 'live' | 'upcoming' | 'offline' | 'recorded'
  scheduledAt: timestamp('scheduled_at'),
  isPrimary: boolean('is_primary').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 18. Languages
export const languages = pgTable('languages', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // 'en', 'lg', 'sw', 'ar'
  name: text('name').notNull(),
  nativeName: text('native_name').notNull(),
  direction: text('direction').notNull().default('ltr'), // 'ltr' | 'rtl'
  isDefault: boolean('is_default').notNull().default(false),
  isEnabled: boolean('is_enabled').notNull().default(true),
  isApproved: boolean('is_approved').notNull().default(false),
  sortOrder: integer('sort_order').notNull().default(0),
});

// 19. Translations
export const translations = pgTable(
  'translations',
  {
    id: serial('id').primaryKey(),
    languageCode: text('language_code')
      .references(() => languages.code, { onDelete: 'cascade' })
      .notNull(),
    namespace: text('namespace').notNull().default('common'),
    key: text('key').notNull(),
    value: text('value').notNull(),
    isReviewed: boolean('is_reviewed').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(false),
    updatedByUid: text('updated_by_uid'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('translations_lang_ns_key_idx').on(table.languageCode, table.namespace, table.key),
  ]
);

// 20. Contact Enquiries
export const contactEnquiries = pgTable('contact_enquiries', {
  id: serial('id').primaryKey(),
  editionId: integer('edition_id').references(() => eventEditions.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'in_review' | 'resolved'
  adminReplyNote: text('admin_reply_note'),
  ipHash: text('ip_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 21. Site Settings (Branding, Contact Info, CMS About)
export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull().default({}),
  updatedByUid: text('updated_by_uid'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 22. Audit Logs
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    actorUid: text('actor_uid').notNull(),
    actorEmail: text('actor_email').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id'),
    details: jsonb('details').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_logs_created_idx').on(table.createdAt)]
);

// Relations
export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
}));

export const registrationsRelations = relations(registrations, ({ one }) => ({
  edition: one(eventEditions, {
    fields: [registrations.editionId],
    references: [eventEditions.id],
  }),
  category: one(registrationCategories, {
    fields: [registrations.categoryId],
    references: [registrationCategories.id],
  }),
  qrToken: one(qrRegistrationTokens, {
    fields: [registrations.id],
    references: [qrRegistrationTokens.registrationId],
  }),
}));

export const programmeSessionsRelations = relations(programmeSessions, ({ one }) => ({
  edition: one(eventEditions, {
    fields: [programmeSessions.editionId],
    references: [eventEditions.id],
  }),
  speaker: one(speakers, {
    fields: [programmeSessions.speakerId],
    references: [speakers.id],
  }),
}));
