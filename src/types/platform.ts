export interface EventEdition {
  id: number;
  slug: string;
  year: number;
  title: string;
  subtitle: string;
  tagline: string;
  description: string;
  startDate: string | null;
  endDate: string | null;
  timezone: string;
  datesAnnounced: boolean;
  venueAnnounced: boolean;
  venueSummary: string;
  durationText: string;
  registrationOpen: boolean;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  allowFamilyRegistration: boolean;
  mandatoryFields: string[];
  isActive: boolean;
  isCurrent: boolean;
}

export interface AnnouncementItem {
  id: number;
  editionId: number;
  title: string;
  message: string;
  linkLabel: string | null;
  linkUrl: string | null;
  isBanner: boolean;
  priority: number;
  isPublished: boolean;
  publishedAt: string;
}

export interface LanguageItem {
  id: number;
  code: string;
  name: string;
  nativeName: string;
  direction: 'ltr' | 'rtl';
  isDefault: boolean;
  isEnabled: boolean;
  isApproved: boolean;
}

export interface ProgrammeSession {
  id: number;
  editionId: number;
  dayNumber: number;
  dayLabel: string;
  sessionDate: string | null;
  startTime: string;
  endTime: string;
  title: string;
  category: string;
  description: string | null;
  venueHall: string;
  speakerId: number | null;
  speakerName: string | null;
  isHighlighted: boolean;
  isPublished: boolean;
}

export interface SpeakerProfile {
  id: number;
  editionId: number;
  fullName: string;
  officialTitle: string;
  organization: string | null;
  biography: string | null;
  photoUrl: string | null;
  sessionTopic: string | null;
  isPublished: boolean;
}

export interface AccommodationItem {
  id: number;
  editionId: number;
  category: string;
  title: string;
  location: string | null;
  description: string;
  instructions: string | null;
  contactInfo: string | null;
  transportGuidance: string | null;
  capacityNote: string | null;
  isPublished: boolean;
}

export interface VenueItem {
  id: number;
  editionId: number;
  name: string;
  address: string;
  city: string;
  country: string;
  latitude: string | null;
  longitude: string | null;
  directionsSummary: string | null;
  transportInfo: string | null;
  parkingInfo: string | null;
  facilities: string[];
  isPrimary: boolean;
  isPublished: boolean;
}

export interface LivestreamItem {
  id: number;
  editionId: number;
  channelName: string;
  title: string;
  description: string | null;
  youtubeUrl: string | null;
  youtubeVideoId: string | null;
  status: 'live' | 'upcoming' | 'offline' | 'recorded';
  scheduledAt: string | null;
  isPrimary: boolean;
  isPublished: boolean;
}

export interface MediaAssetItem {
  id: number;
  editionId: number;
  galleryId: number | null;
  title: string;
  caption: string | null;
  mediaType: 'photo' | 'video';
  url: string;
  thumbnailUrl: string | null;
  category: string;
  eventYear: number;
  isPublished: boolean;
}

export interface GalleryAlbum {
  id: number;
  editionId: number;
  slug: string;
  title: string;
  description: string | null;
  eventYear: number;
  coverImageUrl: string | null;
}

export interface NewsArticleItem {
  id: number;
  editionId: number;
  slug: string;
  title: string;
  category: string;
  summary: string;
  content: string;
  coverImageUrl: string | null;
  authorName: string;
  isFeatured: boolean;
  isPublished: boolean;
  publishedAt: string;
}

export interface RegistrationCategory {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  scope: string;
}

export interface VolunteerDepartment {
  id: number;
  slug: string;
  name: string;
  description: string | null;
}

export interface SiteBranding {
  organizationName?: string;
  platformName?: string;
  officialLogoUrl?: string;
  officialFlyerUrl?: string;
  theme?: string;
  footerDescription?: string;
  copyrightText?: string;
  privacyPolicyText?: string;
  termsText?: string;
  programmePdfUrl?: string;
  exhibitions?: string[];
  affiliatedWebsites?: Array<{ name: string; url: string; description: string }>;
}

export interface ContactInfoSettings {
  email?: string;
  phone?: string;
  website?: string;
  location?: string;
  officeHours?: string;
  broadcastPartner?: string;
  socialLinks?: {
    youtube?: string;
    x?: string;
    facebook?: string;
    instagram?: string;
    tiktok?: string;
  };
}

export interface PrescribedPrayer {
  arabic: string;
  english: string;
  luganda: string;
  guidanceEnglish: string;
  guidanceLuganda: string;
}

export interface CmsAboutSettings {
  overview?: string;
  history?: string;
  purpose?: string;
  objectives?: string[];
  lugandaObjectives?: string[];
  quoteSource?: string;
  prescribedPrayers?: PrescribedPrayer[];
  prescribedPrayersSource?: string;
  etiquettes?: string[];
  faqs?: Array<{ question: string; answer: string }>;
}

export interface YouTubeVideoEntry {
  videoId: string;
  title: string;
  publishedAt: string;
  url: string;
  thumbnailUrl: string;
  embedUrl: string;
}

export interface YouTubeChannelSource {
  name: string;
  handleUrl: string;
  liveUrl: string;
  channelId: string;
  uploadsPlaylistId: string;
  liveEmbedUrl: string;
  playlistEmbedUrl: string;
  isLiveNow: boolean;
  liveVideoId: string | null;
}

export interface BootstrapPayload {
  edition: EventEdition;
  editions: EventEdition[];
  bannerAnnouncement: AnnouncementItem | null;
  announcements: AnnouncementItem[];
  settings: {
    site_branding?: SiteBranding;
    contact_info?: ContactInfoSettings;
    cms_about?: CmsAboutSettings;
  };
  languages: LanguageItem[];
  translations: Record<string, string>;
  livestreams: LivestreamItem[];
  youtubeChannel?: YouTubeChannelSource;
  recentRecordedVideos?: YouTubeVideoEntry[];
  registrationCategories: RegistrationCategory[];
  volunteerDepartments: VolunteerDepartment[];
  featuredNews: NewsArticleItem[];
  highlightSessions: ProgrammeSession[];
  galleryPreview: MediaAssetItem[];
  venues: VenueItem[];
  speakers: SpeakerProfile[];
}
