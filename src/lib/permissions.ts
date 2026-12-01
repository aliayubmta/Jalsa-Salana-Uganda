export const ROLE_DEFINITIONS = {
  super_admin: {
    slug: 'super_admin',
    name: 'Super Administrator',
    description: 'Full platform control across editions, users, security, and all event modules.',
    permissions: ['*'],
  },
  website_admin: {
    slug: 'website_admin',
    name: 'Website Administrator',
    description: 'Website content, event settings, accommodation, venue, announcements, and translations.',
    permissions: [
      'overview',
      'editions',
      'accommodation',
      'venue',
      'announcements',
      'news',
      'languages',
      'enquiries',
      'settings',
    ],
  },
  registration_officer: {
    slug: 'registration_officer',
    name: 'Registration Officer',
    description: 'Participant records, registration approvals, QR check-in verification, and reports.',
    permissions: ['overview', 'registrations', 'checkin', 'reports'],
  },
  programme_coordinator: {
    slug: 'programme_coordinator',
    name: 'Programme Coordinator',
    description: 'Programme timetable sessions and distinguished speaker profiles.',
    permissions: ['overview', 'programme', 'speakers'],
  },
  media_officer: {
    slug: 'media_officer',
    name: 'Media Officer',
    description: 'Livestream feeds, photo/video galleries, news articles, and announcements.',
    permissions: ['overview', 'livestreams', 'gallery', 'news', 'announcements'],
  },
  volunteer_coordinator: {
    slug: 'volunteer_coordinator',
    name: 'Volunteer Coordinator',
    description: 'Volunteer applications, department assignments, and duty coordination.',
    permissions: ['overview', 'volunteers'],
  },
  member: {
    slug: 'member',
    name: 'Community Member',
    description: 'Standard authenticated user without administrative dashboard access.',
    permissions: [],
  },
} as const;

export type RoleSlug = keyof typeof ROLE_DEFINITIONS;

export function hasPermission(roleSlug: string, requiredPermission: string): boolean {
  const def = ROLE_DEFINITIONS[roleSlug as RoleSlug];
  if (!def) return false;
  const perms = def.permissions as readonly string[];
  return perms.includes('*') || perms.includes(requiredPermission);
}

export function isAdminRole(roleSlug: string): boolean {
  return roleSlug !== 'member' && roleSlug in ROLE_DEFINITIONS;
}
