import { and, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  announcements,
  eventEditions,
  galleries,
  languages,
  livestreams,
  mediaAssets,
  newsArticles,
  programmeSessions,
  registrationCategories,
  roles,
  siteSettings,
  speakers,
  translations,
  users,
  venues,
  volunteerDepartments,
} from './schema.ts';
import { ROLE_DEFINITIONS } from '../lib/permissions.ts';

const OFFICIAL_LOGO_URL = '/assets/aistudio/WhatsApp_Image_2026-11-30_at_23.17.54_13faca7a.jpeg';
const OFFICIAL_FLYER_URL = '/assets/aistudio/WhatsApp_Image_2026-11-23_at_00.21.02_45523b6d.jpeg';
const OFFICIAL_PROGRAMME_PDF = '/assets/aistudio/FINAL_JALSA_SALANA_2027_PROGRAMME_b3e6cd6e.pdf';

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed() {
  // 1. Seed Roles
  for (const def of Object.values(ROLE_DEFINITIONS)) {
    await db
      .insert(roles)
      .values({
        slug: def.slug,
        name: def.name,
        description: def.description,
        permissions: [...def.permissions],
      })
      .onConflictDoNothing({ target: roles.slug });
  }

  // 1b. Ensure official super_admin bootstrap user (info@jalsasalana.org) exists
  const superAdminEmail = 'info@jalsasalana.org';
  const stalePendingUid = 'pending:info@jalsasalana.ug';
  const existingStalePending = await db
    .select()
    .from(users)
    .where(eq(users.uid, stalePendingUid))
    .limit(1);

  if (existingStalePending.length > 0) {
    await db
      .update(users)
      .set({
        uid: `pending:${superAdminEmail}`,
        email: superAdminEmail,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existingStalePending[0].id));
  }

  const existingOwner = await db
    .select()
    .from(users)
    .where(eq(users.email, superAdminEmail))
    .limit(1);

  if (existingOwner.length === 0) {
    const [superAdminRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.slug, 'super_admin'))
      .limit(1);

    await db
      .insert(users)
      .values({
        uid: `pending:${superAdminEmail}`,
        email: superAdminEmail,
        displayName: 'Jalsa Salana Uganda Admin',
        roleId: superAdminRole?.id ?? null,
        roleSlug: 'super_admin',
        isActive: true,
      })
      .onConflictDoNothing({ target: users.uid });
  }

  // 2. Seed or retrieve 2027 Event Edition
  const existingEditions = await db
    .select()
    .from(eventEditions)
    .where(eq(eventEditions.slug, '2027'))
    .limit(1);

  let editionId: number;
  if (existingEditions.length === 0) {
    const [inserted] = await db
      .insert(eventEditions)
      .values({
        slug: '2027',
        year: 2027,
        title: '37th Jalsa Salana Uganda 2027',
        subtitle: 'Theme: Justice is the Key to Global Peace',
        tagline:
          'An annual spiritual gathering dedicated to strengthening faith, fostering brotherhood, increasing religious knowledge and inspiring service to humanity.',
        description:
          'The 37th Annual Convention of the Ahmadiyya Muslim Community in Uganda, held on 8th, 9th & 10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District.',
        startDate: new Date('2027-01-08T11:30:00+03:00'),
        endDate: new Date('2027-01-10T14:30:00+03:00'),
        timezone: 'Africa/Kampala',
        datesAnnounced: true,
        venueAnnounced: true,
        venueSummary: 'Rabwah Farm, Kyantamba, Kiboga District',
        durationText: '3 Days (8th – 10th January 2027)',
        registrationOpen: true,
        allowFamilyRegistration: true,
        mandatoryFields: ['fullName', 'email', 'phone', 'country'],
        isActive: true,
        isCurrent: true,
      })
      .returning();
    editionId = inserted.id;
  } else {
    editionId = existingEditions[0].id;
  }

  // 3. Seed Registration Categories
  const existingCategories = await db
    .select()
    .from(registrationCategories)
    .where(eq(registrationCategories.editionId, editionId))
    .limit(1);

  if (existingCategories.length === 0) {
    await db.insert(registrationCategories).values([
      {
        editionId,
        slug: 'uganda-member',
        name: 'Local Participant (Uganda)',
        description: 'Participants residing across regions and Jamaats in Uganda.',
        scope: 'local',
        sortOrder: 1,
      },
      {
        editionId,
        slug: 'international-delegate',
        name: 'International Delegate',
        description: 'Guests and delegates travelling from outside Uganda.',
        scope: 'international',
        sortOrder: 2,
      },
      {
        editionId,
        slug: 'family-delegation',
        name: 'Family Registration',
        description: 'Registered households attending together.',
        scope: 'all',
        sortOrder: 3,
      },
      {
        editionId,
        slug: 'dignitary-guest',
        name: 'Invited Guest & Dignitary',
        description: 'Civic, community, and interfaith invited guests.',
        scope: 'all',
        sortOrder: 4,
      },
    ]);
  }

  // 4. Seed Volunteer Departments
  const defaultDepartments = [
    { slug: 'reception', name: 'Reception', description: 'Welcoming guests, badge verification, and arrival desk orientation.', sortOrder: 1 },
    { slug: 'hospitality', name: 'Hospitality', description: 'Langar (community meals), tea service, and guest care.', sortOrder: 2 },
    { slug: 'transport', name: 'Transport', description: 'Shuttle coordination, transfers, and parking marshalling.', sortOrder: 3 },
    { slug: 'security-coordination', name: 'Security Coordination', description: 'Perimeter stewarding, pass checks, and crowd flow management.', sortOrder: 4 },
    { slug: 'medical-services', name: 'Medical Services', description: 'First aid posts, wellness support, and emergency liaison.', sortOrder: 5 },
    { slug: 'media', name: 'Media', description: 'HILL TV (Sami Wa Basri Uganda Dept) livestream coordination, Makhzane Tasweer photography, and audio recording.', sortOrder: 6 },
    { slug: 'cleaning-sanitation', name: 'Cleaning and Sanitation', description: 'Pavilion hygiene, ablution areas, and environmental care.', sortOrder: 7 },
    { slug: 'administration', name: 'Administration', description: 'Secretariat coordination, registration helpdesk, and logistics.', sortOrder: 8 },
  ];

  for (const dept of defaultDepartments) {
    await db
      .insert(volunteerDepartments)
      .values(dept)
      .onConflictDoNothing({ target: volunteerDepartments.slug });
  }

  // 5. Seed Languages
  const defaultLangs = [
    { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', isDefault: true, isEnabled: true, isApproved: true, sortOrder: 1 },
    { code: 'lg', name: 'Luganda', nativeName: 'Oluganda', direction: 'ltr', isDefault: false, isEnabled: true, isApproved: true, sortOrder: 2 },
    { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', direction: 'ltr', isDefault: false, isEnabled: true, isApproved: true, sortOrder: 3 },
    { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl', isDefault: false, isEnabled: true, isApproved: true, sortOrder: 4 },
  ];

  for (const lang of defaultLangs) {
    await db.insert(languages).values(lang).onConflictDoNothing({ target: languages.code });
  }

  // 6. Seed Default Translations
  const existingTrans = await db.select().from(translations).limit(1);
  if (existingTrans.length === 0) {
    await db.insert(translations).values([
      { languageCode: 'en', namespace: 'nav', key: 'home', value: 'Home', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'about', value: 'About Jalsa', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'programme', value: 'Programme', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'registration', value: 'Registration', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'accommodation', value: 'Accommodation', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'gallery', value: 'Gallery', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'livestream', value: 'Live Streaming', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'news', value: 'News', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'nav', key: 'contact', value: 'Contact', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'cta', key: 'registerNow', value: 'Register Now', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'cta', key: 'exploreJalsa', value: 'Explore Jalsa', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'cta', key: 'watchLive', value: 'Watch Live', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'hero', key: 'heading', value: '37th Jalsa Salana Uganda 2027', isReviewed: true, isPublished: true },
      { languageCode: 'en', namespace: 'hero', key: 'subheading', value: 'A Gathering of Faith, Unity & Spiritual Enlightenment.', isReviewed: true, isPublished: true },

      { languageCode: 'lg', namespace: 'nav', key: 'home', value: 'Awaka', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'about', value: 'Ebikwata ku Jalsa', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'programme', value: 'Enteekateeka', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'registration', value: 'Okwewandiisa', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'accommodation', value: 'Okusula', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'gallery', value: 'Ebifaananyi', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'livestream', value: 'Obulereere', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'news', value: 'Amawulire', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'nav', key: 'contact', value: 'Tuukirira', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'cta', key: 'registerNow', value: 'Wewandiise Kati', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'cta', key: 'exploreJalsa', value: 'Manya Ebikwata ku Jalsa', isReviewed: true, isPublished: true },
      { languageCode: 'lg', namespace: 'cta', key: 'watchLive', value: 'Laba Butereevu', isReviewed: true, isPublished: true },

      { languageCode: 'sw', namespace: 'nav', key: 'home', value: 'Nyumbani', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'about', value: 'Kuhusu Jalsa', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'programme', value: 'Ratiba', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'registration', value: 'Usajili', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'accommodation', value: 'Malazi', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'gallery', value: 'Matunzio', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'livestream', value: 'Matangazo', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'news', value: 'Habari', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'nav', key: 'contact', value: 'Wasiliana', isReviewed: true, isPublished: true },
      { languageCode: 'sw', namespace: 'cta', key: 'registerNow', value: 'Jisajili Sasa', isReviewed: true, isPublished: true },

      { languageCode: 'ar', namespace: 'nav', key: 'home', value: 'الرئيسية', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'about', value: 'عن الجلسة', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'programme', value: 'البرنامج', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'registration', value: 'التسجيل', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'accommodation', value: 'الإقامة', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'gallery', value: 'المعرض', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'livestream', value: 'البث المباشر', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'news', value: 'الأخبار', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'nav', key: 'contact', value: 'اتصل بنا', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'cta', key: 'registerNow', value: 'سجل الآن', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'cta', key: 'exploreJalsa', value: 'استكشف الجلسة', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'cta', key: 'watchLive', value: 'شاهد البث المباشر', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'hero', key: 'heading', value: 'الجلسة السنوية السابعة والثلاثون أوغندا ٢٠٢٧', isReviewed: true, isPublished: true },
      { languageCode: 'ar', namespace: 'hero', key: 'subheading', value: 'ملتقى الإيمان والوحدة والاستنارة الروحية', isReviewed: true, isPublished: true },
    ]);
  }

  // 7. Import Official 37th Jalsa Salana Uganda 2027 PDF & Flyer Data (One-time idempotent sync)
  const importFlag = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_2027_pdf_imported'))
    .limit(1);

  if (importFlag.length === 0) {
    // Update 2027 Edition with Official Dates, Venue, and Theme
    await db
      .update(eventEditions)
      .set({
        title: '37th Jalsa Salana Uganda 2027',
        subtitle: 'Theme: Justice is the Key to Global Peace',
        description:
          'The 37th Annual Convention of the Ahmadiyya Muslim Community in Uganda, held on 8th, 9th & 10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District.',
        startDate: new Date('2027-01-08T11:30:00+03:00'),
        endDate: new Date('2027-01-10T14:30:00+03:00'),
        timezone: 'Africa/Kampala',
        datesAnnounced: true,
        venueAnnounced: true,
        venueSummary: 'Rabwah Farm, Kyantamba, Kiboga District',
        durationText: '3 Days (8th – 10th January 2027)',
        updatedAt: new Date(),
      })
      .where(eq(eventEditions.id, editionId));

    // Official Venue (Rabwah Farm Kyantamba, Kiboga District)
    const existingVenues = await db.select().from(venues).where(eq(venues.editionId, editionId)).limit(1);
    if (existingVenues.length === 0) {
      await db.insert(venues).values({
        editionId,
        name: 'Rabwah Farm, Kyantamba',
        address: 'Rabwah Farm, Kyantamba, Kiboga District',
        city: 'Kiboga District',
        country: 'Uganda',
        latitude: null,
        longitude: null,
        directionsSummary:
          'Located at Rabwah Farm, Kyantamba in Kiboga District along the Kampala–Hoima corridor. Follow official Jalsa signage upon entering Kiboga District.',
        transportInfo:
          'Regional Jamaat transport coordination and delegate reception desks are managed through +256 776 131529.',
        parkingInfo: 'Dedicated on-site marshalled parking for delegates, buses, and invited guests.',
        facilities: [
          'Main Jalsa Gah Pavilion',
          'Ladies Jalsa Gah Pavilion',
          'HILL TV (Sami Wa Basri Uganda Dept) Broadcast Desk',
          'Makhzane Tasweer Exhibition',
          'Waqf-e-Nau Exhibition',
          'Humanity First Pavilion',
          'Book Exhibition & Tabligh Tent',
          'Langar (Hospitality Dining)',
          'Medical First Aid Post',
        ],
        isPrimary: true,
        isPublished: true,
      });
    }

    // Official Approved Speakers from Programme PDF
    const existingSpeakers = await db.select().from(speakers).where(eq(speakers.editionId, editionId)).limit(1);
    if (existingSpeakers.length === 0) {
      await db.insert(speakers).values([
        {
          editionId,
          fullName: 'Respected Ameer and Missionary in Charge',
          officialTitle: 'Ameer & Missionary in Charge, Ahmadiyya Muslim Community Uganda',
          organization: 'Ahmadiyya Muslim Community Uganda',
          sessionTopic:
            'Opening Address, Darsul Qur’an (Marriage & Financial Sacrifice), Saturday Address & Closing Address',
          sortOrder: 1,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sh. Haruuna Yiga',
          officialTitle: 'Speaker · Second Session (Saturday)',
          sessionTopic:
            'The Establishment of Global Peace is not Possible without the Establishment of Justice',
          sortOrder: 2,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sheikh Zakki Ahmad Tamuzadde',
          officialTitle: 'Speaker · Second Session (Saturday)',
          sessionTopic: 'The Search for God requires Humanity, Trust and Gratitude',
          sortOrder: 3,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sheikh Yusuf Ali Kaire',
          officialTitle: 'Speaker · Third Session (Saturday)',
          sessionTopic: 'The life of the Holy Prophet with regards to Love for Humanity',
          sortOrder: 4,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sh. Ijaz Ahmad Nayyar',
          officialTitle: 'Speaker · Fourth & Final Session (Sunday)',
          sessionTopic: 'The Need for the Imaam of the Age',
          sortOrder: 5,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sheikh Ahmad Kaire Batte',
          officialTitle: 'Speaker · Fourth & Final Session (Sunday)',
          sessionTopic:
            "Bai'at - requires Love and Obedience to Khilafat, Understanding and Remaining Firm on the Ten Conditions",
          sortOrder: 6,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Mrs. Joweria Ngiya',
          officialTitle: 'Speaker · Ladies Jalsa Gah (Saturday)',
          sessionTopic: 'The Responsibility of Mothers in Nurturing an Upright Generation',
          sortOrder: 7,
          isPublished: true,
        },
        {
          editionId,
          fullName: 'Sadr Lajnah',
          officialTitle: 'President, Lajna Imaillah Uganda · Ladies Jalsa Gah',
          sessionTopic: 'Academic Awards Presentation (Ladies Jalsa Gah)',
          sortOrder: 8,
          isPublished: true,
        },
      ]);
    }

    // Complete Official Programme Sessions from PDF Page 1
    const existingSessions = await db
      .select()
      .from(programmeSessions)
      .where(eq(programmeSessions.editionId, editionId))
      .limit(1);

    if (existingSessions.length === 0) {
      await db.insert(programmeSessions).values([
        // FRIDAY 8TH JANUARY 2027
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '11:30am', endTime: '12:30pm', title: 'Lunch and Preparation for Jumah Prayer', category: 'Hospitality & Prayer', venueHall: 'Main Pavilion / Langar', sortOrder: 1, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '12:30pm', endTime: '12:40pm', title: 'Adhan', category: 'Prayer', venueHall: 'Main Pavilion', speakerName: 'Bro. Hamza Ocen', sortOrder: 2, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '1:00pm', endTime: '2:00pm', title: 'Jumah and Asr Prayers', category: 'Prayer', venueHall: 'Main Pavilion', sortOrder: 3, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '2:15pm', endTime: '2:35pm', title: 'Hoisting of Liwa-e-Ahmadiyyat / Uganda Flag', category: 'First Session', venueHall: 'Flag Grounds', sortOrder: 4, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '2:35pm', endTime: '2:55pm', title: 'Recitation from the Holy Qur’an (Chapter 3:160–165) with Luganda & English Translation', category: 'First Session', venueHall: 'Main Pavilion', speakerName: 'Hafiz Tahir Nkuutu · Translation: Sh. Ssewagudde Twahir', sortOrder: 5, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '2:55pm', endTime: '3:10pm', title: 'Urdu Poem of the Promised Messiah (a.s) and Luganda Translation (Logo suno ke zinda)', category: 'First Session', venueHall: 'Main Pavilion', speakerName: 'Bro. Muhammad Kaire Jr', sortOrder: 6, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '3:10pm', endTime: '4:00pm', title: 'Opening Address and Message of Hazrat Khalifatul Masih (atba)', category: 'First Session', venueHall: 'Main Pavilion', speakerName: 'Respected Ameer and Missionary in Charge', sortOrder: 7, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '4:00pm', endTime: '5:00pm', title: "Hazrat Khalifatul Masih V's Friday Khutbah Live", category: 'First Session', venueHall: 'Main Pavilion', sortOrder: 8, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '5:00pm', endTime: '6:00pm', title: 'Break', category: 'Break', venueHall: 'Jalsa Grounds', sortOrder: 9, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '6:00pm', endTime: '7:30pm', title: 'Dinner', category: 'Hospitality', venueHall: 'Langar Dining Hall', sortOrder: 10, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 1, dayLabel: 'Day 1 · Friday', sessionDate: '8th January 2027', startTime: '7:40pm', endTime: '8:15pm', title: 'Adhan & Maghrib and Isha Prayers', category: 'Prayer', venueHall: 'Main Pavilion', speakerName: 'Adhan: Bro. Hamza Ocen · Led by Ameer', sortOrder: 11, isHighlighted: false, isPublished: true },

        // SATURDAY 9TH JANUARY 2027
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '4:45am', endTime: '6:00am', title: 'Tahajjud Prayer, Fajr Adhan & Fajr Prayer', category: 'Morning Worship', venueHall: 'Main Pavilion', speakerName: 'Sh. Sudais Habibullah & Br. Kanyere Abdul Aziz', sortOrder: 12, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '6:00am', endTime: '7:00am', title: "Darsul Qur'an – The Institution of Marriage in Islam", category: 'Morning Worship', venueHall: 'Main Pavilion', speakerName: 'Ameer and Missionary in Charge', sortOrder: 13, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '7:00am', endTime: '9:00am', title: 'Breakfast', category: 'Hospitality', venueHall: 'Langar Dining Hall', sortOrder: 14, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '9:30am', endTime: '9:50am', title: 'Recitation of the Holy Quran (Chapter 3:30–33) with Luganda & English Translation', category: 'Second Session', venueHall: 'Main Pavilion', speakerName: 'Br. Hamza Ocen · Translation: Sh. Nakhokho Rashid Matselele', sortOrder: 15, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '9:50am', endTime: '10:00am', title: 'Qasidah of the Promised Messiah (a.s)', category: 'Second Session', venueHall: 'Main Pavilion', speakerName: 'Sh. Tahajjud Matege', sortOrder: 16, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '10:00am', endTime: '11:00am', title: 'The Establishment of Global Peace is not Possible without the Establishment of Justice', category: 'Second Session', venueHall: 'Main Pavilion', speakerName: 'Sh. Haruuna Yiga', sortOrder: 17, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '11:00am', endTime: '12:00pm', title: 'The Search for God requires Humanity, Trust and Gratitude', category: 'Second Session', venueHall: 'Main Pavilion', speakerName: 'Sheikh Zakki Ahmad Tamuzadde', sortOrder: 18, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '12:00pm', endTime: '1:45pm', title: 'Break, Azan, Zuhr & Asr Prayers and Lunch', category: 'Prayer & Hospitality', venueHall: 'Main Pavilion / Langar', speakerName: 'Azan: Br. Kanyere Abdul Aziz', sortOrder: 19, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '3:45pm', endTime: '4:00pm', title: 'Recitation from the Holy Quran (Chapter 30:42–46) with Luganda & English Translation', category: 'Third Session', venueHall: 'Main Pavilion', speakerName: 'Br. Muwanga Noorudin · Translation: Sh. Badru Kazingirizi', sortOrder: 20, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '4:00pm', endTime: '4:10pm', title: 'Qasidah of the Promised Messiah (a.s) with Luganda & English Translation', category: 'Third Session', venueHall: 'Main Pavilion', speakerName: 'Br. Ssali Ghulam & Ssali Nizaam-ddiin', sortOrder: 21, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '4:15pm', endTime: '5:15pm', title: 'The life of the Holy Prophet with regards to Love for Humanity', category: 'Third Session', venueHall: 'Main Pavilion', speakerName: 'Sheikh Yusuf Ali Kaire', sortOrder: 22, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '5:15pm', endTime: '5:50pm', title: 'Short Speeches by Distinguished Guests', category: 'Third Session', venueHall: 'Main Pavilion', sortOrder: 23, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '5:50pm', endTime: '6:50pm', title: 'Address by the Respected Ameer and Missionary in Charge', category: 'Third Session', venueHall: 'Main Pavilion', speakerName: 'Respected Ameer and Missionary in Charge', sortOrder: 24, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '6:50pm', endTime: '8:00pm', title: 'Adhan, Maghrib & Isha Prayers and Dinner', category: 'Prayer & Hospitality', venueHall: 'Main Pavilion / Langar', speakerName: 'Bro. Kanyere Abdul Aziz', sortOrder: 25, isHighlighted: false, isPublished: true },

        // LADIES JALSA GAH PROGRAMME (SATURDAY 9TH JANUARY 2027)
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '9:30am', endTime: '9:50am', title: 'Recitation from the Holy Qur’an (Chapter 33:33–37) with Luganda & English Translation', category: 'Ladies Jalsa Gah', venueHall: 'Ladies Jalsa Gah', speakerName: "Sis. Namugonya Nazi'at", sortOrder: 26, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '9:50am', endTime: '10:00am', title: 'Qasīda (Arabic Poem) of the Promised Messiah (a.s)', category: 'Ladies Jalsa Gah', venueHall: 'Ladies Jalsa Gah', speakerName: 'Pakistani Sisters', sortOrder: 27, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '10:00am', endTime: '10:45am', title: 'The Responsibility of Mothers in Nurturing an Upright Generation', category: 'Ladies Jalsa Gah', venueHall: 'Ladies Jalsa Gah', speakerName: 'Mrs. Joweria Ngiya', sortOrder: 28, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 2, dayLabel: 'Day 2 · Saturday', sessionDate: '9th January 2027', startTime: '10:50am', endTime: '11:50am', title: 'Academic Awards (Ladies Jalsa Gah)', category: 'Ladies Jalsa Gah', venueHall: 'Ladies Jalsa Gah', speakerName: 'Sadr Lajnah', sortOrder: 29, isHighlighted: false, isPublished: true },

        // SUNDAY 10TH JANUARY 2027
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '4:45am', endTime: '6:00am', title: 'Tahajjud Prayer, Fajr Adhan & Fajr Prayer', category: 'Morning Worship', venueHall: 'Main Pavilion', speakerName: 'Br. Kanyere Abdul Aziz & Sh. Sudais Habibullah', sortOrder: 30, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '6:00am', endTime: '7:00am', title: "Darsul Qur'an – The Importance of Financial Sacrifice in Islam", category: 'Morning Worship', venueHall: 'Main Pavilion', speakerName: 'Amir and Missionary in Charge', sortOrder: 31, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '7:00am', endTime: '9:00am', title: 'Breakfast', category: 'Hospitality', venueHall: 'Langar Dining Hall', sortOrder: 32, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '9:00am', endTime: '9:10am', title: 'Recitation from the Holy Quran (Chapter 24:52–58) with Luganda & English Translation', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Hafiz Khalid Sabba · Translation: Sh. Bashir Nambaale', sortOrder: 33, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '9:10am', endTime: '9:20am', title: 'Urdu Poem of the Promised Messiah (a.s) with Translation', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Muhammad Kaire Junior', sortOrder: 34, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '9:20am', endTime: '10:20am', title: 'The Need for the Imaam of the Age', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Sh. Ijaz Ahmad Nayyar', sortOrder: 35, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '10:20am', endTime: '11:20am', title: "Bai'at - requires Love and Obedience to Khilafat, Understanding and Remaining Firm on the Ten Conditions", category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Sheikh Ahmad Kaire Batte', sortOrder: 36, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '11:20am', endTime: '12:00pm', title: 'Academic Awards', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Amir and Missionary in Charge', sortOrder: 37, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '12:00pm', endTime: '12:30pm', title: 'Short Speeches by Distinguished Guests', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', sortOrder: 38, isHighlighted: false, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '12:30pm', endTime: '1:30pm', title: 'Closing Address and Silent Prayer', category: 'Fourth & Final Session', venueHall: 'Main Pavilion', speakerName: 'Amir and Missionary in Charge', sortOrder: 39, isHighlighted: true, isPublished: true },
        { editionId, dayNumber: 3, dayLabel: 'Day 3 · Sunday', sessionDate: '10th January 2027', startTime: '1:30pm', endTime: '2:15pm', title: 'Farewell, Adhan, Zuhr & Asr Prayers, Lunch & Departure', category: 'Closing & Hospitality', venueHall: 'Main Pavilion / Langar', speakerName: 'Adhan: Sh. Sudais Habibullah', sortOrder: 40, isHighlighted: false, isPublished: true },
      ]);
    }

    // Update Announcements with Official 8-10 Jan 2027 Banner
    await db.delete(announcements).where(eq(announcements.editionId, editionId));
    await db.insert(announcements).values([
      {
        editionId,
        title: '37th Jalsa Salana Uganda 2027',
        message:
          '8th, 9th & 10th January 2027 · Rabwah Farm, Kyantamba, Kiboga District · Theme: Justice is the Key to Global Peace.',
        linkLabel: 'View Programme',
        linkUrl: '/programme',
        isBanner: true,
        priority: 20,
        isPublished: true,
      },
      {
        editionId,
        title: 'Watch Live on HILL TV',
        message:
          'Live broadcasts and coverage will run exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department. Download the official 2027 programme booklet online.',
        linkLabel: 'Live Portal',
        linkUrl: '/live',
        isBanner: false,
        priority: 10,
        isPublished: true,
      },
    ]);

    // Update Livestreams with exclusive HILL TV notice
    await db.delete(livestreams).where(eq(livestreams.editionId, editionId));
    await db.insert(livestreams).values([
      {
        editionId,
        channelName: 'HILL TV (Sami Wa Basri Uganda Dept)',
        title: '37th Jalsa Salana Uganda 2027 — Live on HILL TV',
        description:
          'Official live coverage exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department, from Rabwah Farm, Kyantamba, Kiboga District (8th–10th January 2027).',
        youtubeUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688/live',
        youtubeVideoId: '',
        status: 'upcoming',
        scheduledAt: new Date('2027-01-08T14:15:00+03:00'),
        isPrimary: true,
        isPublished: true,
        sortOrder: 1,
      },
    ]);

    // Update Gallery with Official Flyer + Curated Visuals
    const existingGalleries = await db.select().from(galleries).where(eq(galleries.editionId, editionId)).limit(1);
    let galleryId: number;
    if (existingGalleries.length === 0) {
      const [g] = await db
        .insert(galleries)
        .values({
          editionId,
          slug: 'jalsa-salana-uganda-2027',
          title: '37th Jalsa Salana Uganda 2027',
          description: 'Official flyer, architectural views, hospitality, and congregational scenes.',
          eventYear: 2027,
          coverImageUrl: OFFICIAL_FLYER_URL,
          isPublished: true,
        })
        .returning();
      galleryId = g.id;
    } else {
      galleryId = existingGalleries[0].id;
    }

    const existingFlyerAsset = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.url, OFFICIAL_FLYER_URL))
      .limit(1);

    if (existingFlyerAsset.length === 0) {
      await db.insert(mediaAssets).values({
        editionId,
        galleryId,
        title: 'Official 37th Jalsa Salana Uganda 2027 Flyer',
        caption:
          '8th, 9th & 10th January 2027 · Rabwah Farm, Kyantamba, Kiboga District · Watch Live on Hill TV.',
        mediaType: 'photo',
        url: OFFICIAL_FLYER_URL,
        category: 'Official Media',
        eventYear: 2027,
        sortOrder: 0,
        isPublished: true,
      });
    }

    // Add Official Flyer & Programme Announcement News Article
    const existingFlyerNews = await db
      .select()
      .from(newsArticles)
      .where(eq(newsArticles.slug, '37th-jalsa-salana-uganda-2027-programme-and-exhibitions'))
      .limit(1);

    if (existingFlyerNews.length === 0) {
      await db.insert(newsArticles).values({
        editionId,
        slug: '37th-jalsa-salana-uganda-2027-programme-and-exhibitions',
        title: '37th Jalsa Salana Uganda 2027 Programme & Official Exhibitions Announced',
        category: 'Official Programme',
        summary:
          'Dates confirmed for 8th–10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District under the theme "Justice is the Key to Global Peace".',
        content:
          'The 37th Jalsa Salana Uganda will take place on Friday 8th, Saturday 9th, and Sunday 10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District, under the theme "Justice is the Key to Global Peace".\n\nDelegates can explore dedicated on-site exhibitions including Makhzane Tasweer, Waqf-e-Nau, MTA (Muslim Television Ahmadiyya), Humanity First, the Book Exhibition, and the Tabligh Tent. Live broadcasts will be aired exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.\n\nThe complete three-day timetable—including the Ladies Jalsa Gah programme and prayers prescribed by Hazrat Khalifatul Masih V (atba)—is now published on the Programme page and available for PDF download.',
        coverImageUrl: OFFICIAL_FLYER_URL,
        authorName: 'Jalsa Salana Uganda Organising Desk',
        isFeatured: true,
        isPublished: true,
      });
    }

    // Upsert Site Branding, Contact Info, and CMS About with Official PDF/Flyer Info
    const updatedSettings: Array<{ key: string; value: Record<string, unknown> }> = [
      {
        key: 'site_branding',
        value: {
          organizationName: 'Ahmadiyya Muslim Community Uganda',
          platformName: 'Jalsa Salana Uganda',
          officialLogoUrl: OFFICIAL_LOGO_URL,
          officialFlyerUrl: OFFICIAL_FLYER_URL,
          theme: 'Justice is the Key to Global Peace',
          footerDescription:
            'The official digital home of the 37th Jalsa Salana Uganda (8th–10th January 2027) at Rabwah Farm, Kyantamba, Kiboga District.',
          copyrightText: 'Ahmadiyya Muslim Community Uganda. All rights reserved.',
          privacyPolicyText:
            'Participant and volunteer records submitted through this platform are used solely for Jalsa Salana Uganda event coordination, safety, hospitality, and official communication.',
          termsText:
            'Attendance and registration are subject to official guidelines issued by the Jalsa Salana Uganda Organising Committee.',
          programmePdfUrl: OFFICIAL_PROGRAMME_PDF,
          exhibitions: [
            'Makhzane Tasweer',
            'Waqf-e-Nau',
            'MTA (Muslim Television Ahmadiyya)',
            'Humanity First',
            'Book Exhibition',
            'Tabligh Tent',
          ],
          affiliatedWebsites: [
            {
              name: 'Al Islam',
              url: 'https://www.alislam.org',
              description: 'The Official Website of the Ahmadiyya Muslim Community.',
            },
            {
              name: 'Khalifatul Masih',
              url: 'https://www.khalifatulmasih.org',
              description:
                'Official website of His Holiness Mirza Masroor Ahmad (aba), Fifth Khalifa of the Ahmadiyya Muslim Community.',
            },
            {
              name: 'Humanity First',
              url: 'https://www.humanityfirst.org',
              description:
                'International relief and aid agency serving those in need across 52 countries.',
            },
            {
              name: 'Muslim Television Ahmadiyya (MTA)',
              url: 'https://www.mta.tv',
              description:
                'Official 24-hour global Islamic broadcast channel of the Ahmadiyya Muslim Community.',
            },
          ],
        },
      },
      {
        key: 'contact_info',
        value: {
          email: 'info@jalsasalana.org',
          phone: '+256 776 131529',
          website: 'https://jalsasalana.org',
          location: 'Rabwah Farm, Kyantamba, Kiboga District, Uganda',
          officeHours: '8th – 10th January 2027 (Jalsa Secretariat Desk)',
          broadcastPartner: 'HILL TV (Official Online Channel of Sami Wa Basri Uganda Dept)',
          socialLinks: {
            youtube: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
            x: 'https://x.com/JalsaUganda',
            facebook: '',
            instagram: 'https://instagram.com/JalsaUganda',
            tiktok: 'https://tiktok.com/@JalsaUganda',
          },
        },
      },
      {
        key: 'cms_about',
        value: {
          overview:
            'The 37th Jalsa Salana Uganda (8th–10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District) gathers believers and distinguished guests under the theme: "Justice is the Key to Global Peace".',
          history:
            'The Jalsa Salana was instituted in December 1891 in Qadian, India, by Hazrat Mirza Ghulam Ahmad (as), the Promised Messiah and Founder of the Ahmadiyya Muslim Community. In Uganda, the annual gathering marks its 37th edition in January 2027.',
          purpose:
            'In light of the writings of the Promised Messiah (as) (Majmuo-e-Ishtiharat, vol. 1, pg 341), participants gather to deepen spiritual certainty, gain religious knowledge, strengthen brotherhood, welcome new entrants to the Jama’at, and offer heartfelt supplications.',
          quoteSource: 'Majmuo-e-Ishtiharat, vol. 1, pg 341',
          objectives: [
            'To listen to such truths and spiritual insight as are necessary for the promotion of faith and certainty and spiritual understanding.',
            'So that all of you may have the opportunity to directly gain religious benefits and their knowledge may increase and their spiritual insight may develop.',
            'For the acquisition of knowledge, mutual consultation to spread Islam and to have the opportunity of meeting and getting to know brothers.',
            'So that new entrants to the Jama’at shall, by being present on the fixed dates, get to know their brethren who had joined earlier, leading to a progressive strengthening of mutual love and affection.',
            'So that special prayers and attention for the participants are made, endeavouring to supplicate at the threshold of the Most Merciful that He may draw them towards Him, accept them and bring about a pious change in them.',
          ],
          lugandaObjectives: [
            "Okuwuliriza amazima n'okutegeera okw'omwoyo ng'ebyo ebyetaagisa okutumbula okukkiriza n'obukakafu n'okutegeera okw'omwoyo.",
            "Mwenna mulyoke mufune omukisa okufuna obutereevu emiganyulo gy'eddiini n'okumanya kwammwe okweyongera n'okutegeera kwammwe okw'eby'omwoyo kusobole okukulaakulana.",
            "Ku lw'okufuna okumanya, okwebuuzaganya, okubunyisa Obusiraamu n'okufuna omukisa gw'okusisinkana n'okumanya ab'oluganda.",
            "Abapya abaakayingira Jama'at olwo, nga baliwo ku nnaku eziteekeddwawo, basobole okumanya baganda baabwe abaali baayingira edda, okunyweza omukwano ogw'okwagalana.",
            "Olwo okusaba okw'enjawulo n'okufaayo eri abeetabyemu kukolebwa, okweyala n'okuwanjaga ku wankaaki w'Omusaasizi ennyo asobole okubazza gy'Ali n'okuleeta enkyukakyuka ey'obulongoofu mu bo.",
          ],
          prescribedPrayersSource: 'Prayers prescribed by Huzoor-e-Anwar (Friday Sermon, 23 August 2024)',
          prescribedPrayers: [
            {
              arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَآلِ مُحَمَّدٍ',
              english:
                'Holy is Allah and worthy of all praise, Holy is Allah, the Great. O Allah, send down Your blessings upon Muhammad and upon the progeny of Muhammad.',
              luganda:
                "Omutuukirivu Ye Allah n'amatendo ge, Omutuukirivu Ye Allah, Omugulumivu. Ayi Allah, ssa emikisa ku Muhammad n'abantu ba Muhammad.",
              guidanceEnglish:
                'Every Ahmadi adult to recite at least 200 times a day; youth (15–25 years) 100 times a day; children 33 times a day.',
              guidanceLuganda:
                'Buli Musiraamu omw’Ahmadiyya waakiri emirundi 200 buli lunaku; abavubuka (15–25) emirundi 100; abaana emirundi 33 buli lunaku.',
            },
            {
              arabic: 'أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ',
              english: 'I seek forgiveness from Allah, my Lord, for all my sins and turn to Him.',
              luganda:
                "Nsaba Allah ansonyiwe ebibi byange byonna era nzirukira gy'Ali n'obwesimbu bwonna.",
              guidanceEnglish: 'All Ahmadis should recite this prayer 100 times a day.',
              guidanceLuganda: 'Abasiraamu ab’Ahmadiyya bateekwa okusoma Dduwa eno emirundi 100 olunaku.',
            },
            {
              arabic: 'رَبِّ كُلُّ شَيْءٍ خَادِمُكَ رَبِّ فَاحْفَظْنِي وَانْصُرْنِي وَارْحَمْنِي',
              english:
                'O my Lord everything serves You. So O my Lord, protect me and help me and have mercy on me.',
              luganda:
                'Ayi Mukama wange! Buli kimu kiweereza ggwe, Ayi Mukama wange! Kale nkuuma, onnyambe era onsaasire.',
              guidanceEnglish: 'All Ahmadis should recite this prayer 100 times a day.',
              guidanceLuganda: 'Abasiraamu Ab’Ahmadiyya bateekwa okusoma Dduwa eno emirundi 100 olunaku.',
            },
          ],
          etiquettes: [
            'Arrive with sincerity of intention and keep prayers, Tahajjud, and remembrance of Allah foremost.',
            'Observe punctual attendance at all sessions and maintain silence during recitations and addresses.',
            'Show courtesy, patience, and kindness to fellow guests, volunteers, and neighbours.',
            'Carry your official QR registration pass at all times for smooth check-in.',
          ],
          faqs: [
            {
              question: 'When and where is the 37th Jalsa Salana Uganda 2027 taking place?',
              answer:
                'The 37th Jalsa Salana Uganda will be held on Friday 8th, Saturday 9th, and Sunday 10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District.',
            },
            {
              question: 'What is the theme of Jalsa Salana Uganda 2027?',
              answer: 'The official theme is: "Justice is the Key to Global Peace".',
            },
            {
              question: 'Where can I watch the gathering live?',
              answer:
                'Watch live exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department (https://www.youtube.com/@samiwabasriugandatrueislam688), as well as on the Live Streaming page of this website.',
            },
            {
              question: 'How do I contact the Jalsa Salana Uganda secretariat?',
              answer:
                'Telephone: +256 776 131529 · Email: info@jalsasalana.org · Social: @JalsaUganda.',
            },
          ],
        },
      },
      {
        key: 'official_2027_pdf_imported',
        value: { importedAt: new Date().toISOString(), source: 'FINAL_JALSA_SALANA_2027_PROGRAMME_b3e6cd6e.pdf' },
      },
    ];

    for (const item of updatedSettings) {
      await db
        .insert(siteSettings)
        .values(item)
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: item.value, updatedAt: new Date() },
        });
    }
  }

  // One-time idempotent sync for Official Hill TV / Sami Wa Basri UG YouTube channel source
  const youtubeSyncDone = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_youtube_hilltv_synced'))
    .limit(1);

  if (youtubeSyncDone.length === 0) {
    const activeEditionRows = await db
      .select()
      .from(eventEditions)
      .where(eq(eventEditions.slug, '2027'))
      .limit(1);

    if (activeEditionRows.length > 0) {
      const editionId = activeEditionRows[0].id;
      const OFFICIAL_YT_URL = 'https://www.youtube.com/@samiwabasriugandatrueislam688';
      const OFFICIAL_YT_LIVE = 'https://www.youtube.com/@samiwabasriugandatrueislam688/live';

      await db.delete(livestreams).where(eq(livestreams.editionId, editionId));
      await db.insert(livestreams).values([
        {
          editionId,
          channelName: 'Hill TV (Sami Wa Basri UG)',
          title: '37th Jalsa Salana Uganda 2027 — Live on Hill TV',
          description:
            'Official live stream and Jalsa Salana broadcasts from Hill TV (Powered By: Sami Wa Basri UG) at Rabwah Farm, Kyantamba, Kiboga District.',
          youtubeUrl: OFFICIAL_YT_LIVE,
          youtubeVideoId: '',
          status: 'upcoming',
          scheduledAt: new Date('2027-01-08T14:15:00+03:00'),
          isPrimary: true,
          isPublished: true,
          sortOrder: 1,
        },
        {
          editionId,
          channelName: 'Hill TV (Sami Wa Basri UG)',
          title: 'Recorded Jalsa Salana Uganda Programmes & Addresses',
          description:
            'Official archive of recorded Jalsa Salana Uganda broadcasts, regional Jalsa coverage, and addresses on Hill TV YouTube.',
          youtubeUrl: OFFICIAL_YT_URL,
          youtubeVideoId: '',
          status: 'recorded',
          scheduledAt: null,
          isPrimary: false,
          isPublished: true,
          sortOrder: 2,
        },
      ]);
    }

    const existingContact = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'contact_info'))
      .limit(1);

    if (existingContact.length > 0) {
      const val = (existingContact[0].value || {}) as Record<string, unknown>;
      const social = ((val.socialLinks as Record<string, unknown>) || {}) as Record<string, unknown>;
      await db
        .update(siteSettings)
        .set({
          value: {
            ...val,
            broadcastPartner: 'HILL TV (Official Online Channel of Sami Wa Basri Uganda Dept)',
            socialLinks: {
              ...social,
              youtube: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
            },
          },
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.key, 'contact_info'));
    }

    await db
      .insert(siteSettings)
      .values({
        key: 'official_youtube_hilltv_synced',
        value: {
          syncedAt: new Date().toISOString(),
          channelUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
          channelId: 'UCj7Lj5MsFVUwqFBli6kAxVw',
        },
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: {
            syncedAt: new Date().toISOString(),
            channelUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
            channelId: 'UCj7Lj5MsFVUwqFBli6kAxVw',
          },
          updatedAt: new Date(),
        },
      });
  }

  // One-time idempotent sync removing MTA live stream mentions in favour of exclusive HILL TV
  const hillTvExclusiveDone = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_hilltv_exclusive_synced'))
    .limit(1);

  if (hillTvExclusiveDone.length === 0) {
    const activeEditionRows = await db
      .select()
      .from(eventEditions)
      .where(eq(eventEditions.slug, '2027'))
      .limit(1);

    if (activeEditionRows.length > 0) {
      const editionId = activeEditionRows[0].id;

      await db.delete(announcements).where(eq(announcements.editionId, editionId));
      await db.insert(announcements).values([
        {
          editionId,
          title: '37th Jalsa Salana Uganda 2027',
          message:
            '8th, 9th & 10th January 2027 · Rabwah Farm, Kyantamba, Kiboga District · Theme: Justice is the Key to Global Peace.',
          linkLabel: 'View Programme',
          linkUrl: '/programme',
          isBanner: true,
          priority: 20,
          isPublished: true,
        },
        {
          editionId,
          title: 'Watch Live on HILL TV',
          message:
            'Live broadcasts and coverage will run exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department. Download the official 2027 programme booklet online.',
          linkLabel: 'Live Portal',
          linkUrl: '/live',
          isBanner: false,
          priority: 10,
          isPublished: true,
        },
      ]);

      await db.delete(livestreams).where(eq(livestreams.editionId, editionId));
      await db.insert(livestreams).values([
        {
          editionId,
          channelName: 'HILL TV (Sami Wa Basri Uganda Dept)',
          title: '37th Jalsa Salana Uganda 2027 — Live on HILL TV',
          description:
            'Official live stream and Jalsa Salana broadcasts exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.',
          youtubeUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688/live',
          youtubeVideoId: '',
          status: 'upcoming',
          scheduledAt: new Date('2027-01-08T14:15:00+03:00'),
          isPrimary: true,
          isPublished: true,
          sortOrder: 1,
        },
        {
          editionId,
          channelName: 'HILL TV (Sami Wa Basri Uganda Dept)',
          title: 'Recorded Jalsa Salana Uganda Programmes & Addresses',
          description:
            'Official archive of recorded Jalsa Salana Uganda broadcasts and addresses exclusively on HILL TV (Sami Wa Basri Uganda Dept).',
          youtubeUrl: 'https://www.youtube.com/@samiwabasriugandatrueislam688',
          youtubeVideoId: '',
          status: 'recorded',
          scheduledAt: null,
          isPrimary: false,
          isPublished: true,
          sortOrder: 2,
        },
      ]);

      await db
        .update(programmeSessions)
        .set({ venueHall: 'Main Pavilion' })
        .where(
          and(
            eq(programmeSessions.editionId, editionId),
            eq(programmeSessions.venueHall, 'Main Pavilion (MTA Live)')
          )
        );

      const existingVenues = await db.select().from(venues).where(eq(venues.editionId, editionId));
      for (const v of existingVenues) {
        if (Array.isArray(v.facilities) && v.facilities.includes('MTA & Hill TV Broadcast Desk')) {
          await db
            .update(venues)
            .set({
              facilities: v.facilities.map((f) =>
                f === 'MTA & Hill TV Broadcast Desk'
                  ? 'HILL TV (Sami Wa Basri Uganda Dept) Broadcast Desk'
                  : f
              ),
            })
            .where(eq(venues.id, v.id));
        }
      }
    }

    await db
      .update(volunteerDepartments)
      .set({
        description:
          'HILL TV (Sami Wa Basri Uganda Dept) livestream coordination, Makhzane Tasweer photography, and audio recording.',
      })
      .where(eq(volunteerDepartments.slug, 'media'));

    await db
      .update(newsArticles)
      .set({
        content:
          'The 37th Jalsa Salana Uganda will take place on Friday 8th, Saturday 9th, and Sunday 10th January 2027 at Rabwah Farm, Kyantamba, Kiboga District, under the theme "Justice is the Key to Global Peace".\n\nDelegates can explore dedicated on-site exhibitions including Makhzane Tasweer, Waqf-e-Nau, MTA (Muslim Television Ahmadiyya), Humanity First, the Book Exhibition, and the Tabligh Tent. Live broadcasts will be aired exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.\n\nThe complete three-day timetable—including the Ladies Jalsa Gah programme and prayers prescribed by Hazrat Khalifatul Masih V (atba)—is now published on the Programme page and available for PDF download.',
      })
      .where(eq(newsArticles.slug, '37th-jalsa-salana-uganda-2027-programme-and-exhibitions'));

    const existingContact = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'contact_info'))
      .limit(1);

    if (existingContact.length > 0) {
      const val = (existingContact[0].value || {}) as Record<string, unknown>;
      await db
        .update(siteSettings)
        .set({
          value: {
            ...val,
            broadcastPartner: 'HILL TV (Official Online Channel of Sami Wa Basri Uganda Dept)',
          },
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.key, 'contact_info'));
    }

    const existingAbout = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'cms_about'))
      .limit(1);

    if (existingAbout.length > 0) {
      const val = (existingAbout[0].value || {}) as Record<string, unknown>;
      const faqs = Array.isArray(val.faqs)
        ? (val.faqs as Array<{ question: string; answer: string }>).map((faq) =>
            faq.question.toLowerCase().includes('watch')
              ? {
                  ...faq,
                  answer:
                    'Watch live exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department (https://www.youtube.com/@samiwabasriugandatrueislam688), as well as on the Live Streaming page of this website.',
                }
              : faq
          )
        : val.faqs;

      await db
        .update(siteSettings)
        .set({
          value: {
            ...val,
            faqs,
          },
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.key, 'cms_about'));
    }

    await db
      .insert(siteSettings)
      .values({
        key: 'official_hilltv_exclusive_synced',
        value: {
          syncedAt: new Date().toISOString(),
          channel: 'HILL TV (Sami Wa Basri Uganda Dept)',
        },
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: {
            syncedAt: new Date().toISOString(),
            channel: 'HILL TV (Sami Wa Basri Uganda Dept)',
          },
          updatedAt: new Date(),
        },
      });
  }

  // One-time idempotent sync for Moments of Faith & Hospitality authentic photos
  const gallerySyncDone = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_moments_gallery_synced'))
    .limit(1);

  if (gallerySyncDone.length === 0) {
    const activeEditionRows = await db
      .select()
      .from(eventEditions)
      .where(eq(eventEditions.slug, '2027'))
      .limit(1);

    if (activeEditionRows.length > 0) {
      const editionId = activeEditionRows[0].id;
      const existingGalleries = await db
        .select()
        .from(galleries)
        .where(eq(galleries.editionId, editionId))
        .limit(1);

      let galleryId: number | null = existingGalleries[0]?.id ?? null;
      if (!galleryId) {
        const [g] = await db
          .insert(galleries)
          .values({
            editionId,
            slug: 'jalsa-salana-uganda-2027',
            title: '37th Jalsa Salana Uganda 2027',
            description: 'Official flyer, pavilion sessions, service, and congregational scenes.',
            eventYear: 2027,
            coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.03__1__3e9c193a.jpeg',
            isPublished: true,
          })
          .returning();
        galleryId = g.id;
      }

      await db.delete(mediaAssets).where(eq(mediaAssets.editionId, editionId));
      await db.insert(mediaAssets).values([
        {
          editionId,
          galleryId,
          title: 'Humanity First Service Pavilion',
          caption: 'Volunteers welcoming delegates and presenting Humanitarian & Disaster Relief work.',
          mediaType: 'photo',
          url: '/assets/aistudio/WhatsApp_Image_2026-12-02_at_01.25.00_72658a93.jpeg',
          category: 'Hospitality & Service',
          eventYear: 2027,
          sortOrder: 1,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Academic Excellence Awards',
          caption: 'Awarding certificates of academic distinction on the main Jalsa Salana stage.',
          mediaType: 'photo',
          url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.03__1__3e9c193a.jpeg',
          category: 'Awards & Sessions',
          eventYear: 2027,
          sortOrder: 2,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Missionaries & Distinguished Guests',
          caption: 'Missionaries and invited guests listening attentively during convention addresses.',
          mediaType: 'photo',
          url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.01_15a4fff8.jpeg',
          category: 'Fellowship',
          eventYear: 2027,
          sortOrder: 3,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Unity Under "Love for All, Hatred for None"',
          caption: 'Civic leaders, clergy, and community members seated together in spiritual reflection.',
          mediaType: 'photo',
          url: '/assets/aistudio/whats_is_this_spiritual_gathering_be3b0600.jpeg',
          category: 'Spiritual Gathering',
          eventYear: 2027,
          sortOrder: 4,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Official 37th Jalsa Salana Uganda 2027 Flyer',
          caption: '8th, 9th & 10th January 2027 · Rabwah Farm, Kyantamba, Kiboga District.',
          mediaType: 'photo',
          url: OFFICIAL_FLYER_URL,
          category: 'Official Media',
          eventYear: 2027,
          sortOrder: 5,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Official Exhibition Pavilion',
          caption: 'On-site departmental and Humanity First exhibition pavilion at the convention grounds.',
          mediaType: 'photo',
          url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.24.54_09511ad0.jpeg',
          category: 'Exhibitions',
          eventYear: 2027,
          sortOrder: 6,
          isPublished: true,
        },
        {
          editionId,
          galleryId,
          title: 'Main Jalsa Gah Congregation',
          caption: 'Brothers and delegates gathered beneath the main pavilion tent.',
          mediaType: 'photo',
          url: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.00_b7155b27.jpeg',
          category: 'Congregation',
          eventYear: 2027,
          sortOrder: 7,
          isPublished: true,
        },
      ]);
    }

    await db
      .insert(siteSettings)
      .values({
        key: 'official_moments_gallery_synced',
        value: { syncedAt: new Date().toISOString() },
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: { syncedAt: new Date().toISOString() },
          updatedAt: new Date(),
        },
      });
  }

  // One-time idempotent sync for News & Official Announcements cover images
  const newsSyncDone = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_news_images_synced'))
    .limit(1);

  if (newsSyncDone.length === 0) {
    const activeEditionRows = await db
      .select()
      .from(eventEditions)
      .where(eq(eventEditions.slug, '2027'))
      .limit(1);

    if (activeEditionRows.length > 0) {
      const editionId = activeEditionRows[0].id;

      await db
        .update(newsArticles)
        .set({
          coverImageUrl: '/assets/aistudio/jalsa_salana_Uganda_415b97c3.png',
          isFeatured: true,
        })
        .where(eq(newsArticles.slug, '37th-jalsa-salana-uganda-2027-programme-and-exhibitions'));

      await db
        .update(newsArticles)
        .set({
          coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-01_at_02.25.02_bb67ed85.jpeg',
          isFeatured: true,
        })
        .where(eq(newsArticles.slug, 'official-digital-platform-jalsa-salana-uganda-2027'));

      await db
        .update(newsArticles)
        .set({
          coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-02_at_01.25.29__1__1f3e383b.jpeg',
          isFeatured: true,
        })
        .where(eq(newsArticles.slug, 'volunteer-service-coordination-2027'));

      const existingBroadcastNews = await db
        .select()
        .from(newsArticles)
        .where(eq(newsArticles.slug, 'hill-tv-official-broadcast-jalsa-salana-uganda-2027'))
        .limit(1);

      if (existingBroadcastNews.length === 0) {
        await db.insert(newsArticles).values({
          editionId,
          slug: 'hill-tv-official-broadcast-jalsa-salana-uganda-2027',
          title: 'Live Coverage Exclusively on HILL TV (Sami Wa Basri Uganda Dept)',
          category: 'Broadcast & Media',
          summary:
            'Follow every session and recorded address from Rabwah Farm exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.',
          content:
            'All live broadcasts and recorded programmes of the 37th Jalsa Salana Uganda (8th–10th January 2027) at Rabwah Farm, Kyantamba, Kiboga District will be aired exclusively on HILL TV, the official online channel of the Sami Wa Basri Uganda Department.\n\nOur dedicated media and camera teams will bring speeches, Holy Qur’an recitations, poetry, and special highlights directly to viewers across Uganda and around the world via the Live Streaming portal and HILL TV YouTube channel.',
          coverImageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-02_at_01.25.29__2__9e315e00.jpeg',
          authorName: 'Sami Wa Basri Uganda Department',
          isFeatured: true,
          isPublished: true,
        });
      }
    }

    await db
      .insert(siteSettings)
      .values({
        key: 'official_news_images_synced',
        value: { syncedAt: new Date().toISOString() },
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: { syncedAt: new Date().toISOString() },
          updatedAt: new Date(),
        },
      });
  }

  // One-time idempotent sync updating jalsasalana.ug -> jalsasalana.org in contact_info and FAQs
  const domainSyncDone = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.key, 'official_org_domain_synced'))
    .limit(1);

  if (domainSyncDone.length === 0) {
    const existingContact = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'contact_info'))
      .limit(1);

    if (existingContact.length > 0) {
      const val = (existingContact[0].value || {}) as Record<string, unknown>;
      await db
        .update(siteSettings)
        .set({
          value: {
            ...val,
            email: 'info@jalsasalana.org',
            website: 'https://jalsasalana.org',
          },
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.key, 'contact_info'));
    }

    const existingAbout = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.key, 'cms_about'))
      .limit(1);

    if (existingAbout.length > 0) {
      const val = (existingAbout[0].value || {}) as Record<string, unknown>;
      const faqs = Array.isArray(val.faqs)
        ? (val.faqs as Array<{ question: string; answer: string }>).map((faq) => ({
            ...faq,
            answer: faq.answer
              .replaceAll('info@jalsasalana.ug', 'info@jalsasalana.org')
              .replaceAll('jalsasalana.ug', 'jalsasalana.org'),
          }))
        : val.faqs;

      await db
        .update(siteSettings)
        .set({
          value: {
            ...val,
            faqs,
          },
          updatedAt: new Date(),
        })
        .where(eq(siteSettings.key, 'cms_about'));
    }

    await db
      .insert(siteSettings)
      .values({
        key: 'official_org_domain_synced',
        value: { syncedAt: new Date().toISOString(), domain: 'jalsasalana.org' },
      })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: {
          value: { syncedAt: new Date().toISOString(), domain: 'jalsasalana.org' },
          updatedAt: new Date(),
        },
      });
  }
}
