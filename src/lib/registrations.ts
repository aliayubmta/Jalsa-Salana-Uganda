import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';

export type RegistrationStatus = 'confirmed' | 'checked_in' | 'cancelled';

export interface RegistrationFamilyMember {
  fullName: string;
  relationship: string;
  ageGroup: string;
}

export interface RegistrationRecord {
  id: string;
  referenceCode: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  country: string;
  cityRegion: string;
  categoryName: string;
  participantScope: 'local' | 'international';
  registrationType: 'individual' | 'family';
  gender: string;
  ageGroup: string;
  familyMembers: RegistrationFamilyMember[];
  accommodationRequired: boolean;
  accommodationPreference: string;
  accessibilityNeeds: string;
  dietaryOrSpecialNotes: string;
  qrToken: string;
  status: RegistrationStatus;
  ownerUid?: string;
}

export interface RegistrationDraftInput {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  cityRegion: string;
  categoryName: string;
  participantScope: 'local' | 'international';
  registrationType: 'individual' | 'family';
  gender: string;
  ageGroup: string;
  familyMembers: RegistrationFamilyMember[];
  accommodationRequired: boolean;
  accommodationPreference: string;
  accessibilityNeeds: string;
  dietaryOrSpecialNotes: string;
}

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  referenceCodeMax: 24,
  fullNameMin: 2,
  fullNameMax: 120,
  emailMin: 5,
  emailMax: 160,
  phoneMin: 6,
  phoneMax: 32,
  countryMin: 2,
  countryMax: 80,
  cityRegionMax: 120,
  categoryNameMax: 80,
  genderMax: 24,
  ageGroupMax: 32,
  maxFamilyMembers: 15,
  accommodationPreferenceMax: 240,
  accessibilityNeedsMax: 300,
  dietaryOrSpecialNotesMax: 300,
} as const;

export const REFERENCE_CODE_PATTERN = /^JSU-2027-[A-Z0-9]{4,10}$/;
export const QR_TOKEN_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeFamilyMembers(members: RegistrationFamilyMember[]): RegistrationFamilyMember[] {
  return members
    .filter((m) => m.fullName.trim().length > 0)
    .slice(0, FIELD_LIMITS.maxFamilyMembers)
    .map((m) => ({
      fullName: m.fullName.trim().slice(0, 120),
      relationship: (m.relationship || 'Family Member').trim().slice(0, 60),
      ageGroup: (m.ageGroup || 'Adult').trim().slice(0, 32),
    }));
}

export function validateRegistrationInput(input: RegistrationDraftInput): string | null {
  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const country = input.country.trim();

  if (fullName.length < FIELD_LIMITS.fullNameMin || fullName.length > FIELD_LIMITS.fullNameMax) {
    return `Full name must be between ${FIELD_LIMITS.fullNameMin} and ${FIELD_LIMITS.fullNameMax} characters.`;
  }
  if (email.length < FIELD_LIMITS.emailMin || email.length > FIELD_LIMITS.emailMax || !email.includes('@')) {
    return 'Please enter a valid email address.';
  }
  if (phone.length < FIELD_LIMITS.phoneMin || phone.length > FIELD_LIMITS.phoneMax) {
    return `Telephone number must be between ${FIELD_LIMITS.phoneMin} and ${FIELD_LIMITS.phoneMax} characters.`;
  }
  if (country.length < FIELD_LIMITS.countryMin || country.length > FIELD_LIMITS.countryMax) {
    return 'Please select or enter a valid country.';
  }
  if (input.registrationType === 'family' && input.familyMembers.length > FIELD_LIMITS.maxFamilyMembers) {
    return `A single family registration supports up to ${FIELD_LIMITS.maxFamilyMembers} accompanying members.`;
  }
  return null;
}

function generateReferenceSuffix(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function generateQrToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export async function submitRegistrationToFirestore(
  input: RegistrationDraftInput
): Promise<RegistrationRecord> {
  const validationError = validateRegistrationInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const refCode = `JSU-2027-${generateReferenceSuffix()}`;
  const docId = `reg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const qrToken = generateQrToken();
  const cleanedFamily =
    input.registrationType === 'family' ? sanitizeFamilyMembers(input.familyMembers) : [];

  const ownerUid = auth.currentUser?.uid || '';
  const payload = {
    referenceCode: refCode.slice(0, FIELD_LIMITS.referenceCodeMax),
    fullName: input.fullName.trim().slice(0, FIELD_LIMITS.fullNameMax),
    email: input.email.trim().slice(0, FIELD_LIMITS.emailMax),
    phone: input.phone.trim().slice(0, FIELD_LIMITS.phoneMax),
    country: input.country.trim().slice(0, FIELD_LIMITS.countryMax),
    cityRegion: input.cityRegion.trim().slice(0, FIELD_LIMITS.cityRegionMax),
    categoryName: (input.categoryName || 'General Delegate').trim().slice(0, FIELD_LIMITS.categoryNameMax),
    participantScope: input.participantScope,
    registrationType: input.registrationType,
    gender: input.gender.trim().slice(0, FIELD_LIMITS.genderMax),
    ageGroup: input.ageGroup.trim().slice(0, FIELD_LIMITS.ageGroupMax),
    familyMembers: cleanedFamily,
    accommodationRequired: Boolean(input.accommodationRequired),
    accommodationPreference: input.accommodationPreference
      .trim()
      .slice(0, FIELD_LIMITS.accommodationPreferenceMax),
    accessibilityNeeds: input.accessibilityNeeds.trim().slice(0, FIELD_LIMITS.accessibilityNeedsMax),
    dietaryOrSpecialNotes: input.dietaryOrSpecialNotes
      .trim()
      .slice(0, FIELD_LIMITS.dietaryOrSpecialNotesMax),
    qrToken: qrToken.slice(0, 80),
    status: 'confirmed' as RegistrationStatus,
    ownerUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const docPath = `registrations/${docId}`;
  try {
    await setDoc(doc(db, 'registrations', docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    id: docId,
    referenceCode: payload.referenceCode,
    submittedAt: new Date().toISOString(),
    fullName: payload.fullName,
    email: payload.email,
    phone: payload.phone,
    country: payload.country,
    cityRegion: payload.cityRegion,
    categoryName: payload.categoryName,
    participantScope: payload.participantScope,
    registrationType: payload.registrationType,
    gender: payload.gender,
    ageGroup: payload.ageGroup,
    familyMembers: payload.familyMembers,
    accommodationRequired: payload.accommodationRequired,
    accommodationPreference: payload.accommodationPreference,
    accessibilityNeeds: payload.accessibilityNeeds,
    dietaryOrSpecialNotes: payload.dietaryOrSpecialNotes,
    qrToken: payload.qrToken,
    status: payload.status,
    ownerUid: payload.ownerUid,
  };
}

export function subscribeToRegistrations(
  onData: (records: RegistrationRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const collectionPath = 'registrations';
  const q = query(collection(db, collectionPath), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const records: RegistrationRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const created = d.createdAt instanceof Timestamp ? d.createdAt.toDate().toISOString() : new Date().toISOString();
        return {
          id: docSnap.id,
          referenceCode: String(d.referenceCode || ''),
          submittedAt: created,
          fullName: String(d.fullName || ''),
          email: String(d.email || ''),
          phone: String(d.phone || ''),
          country: String(d.country || ''),
          cityRegion: String(d.cityRegion || ''),
          categoryName: String(d.categoryName || 'General Delegate'),
          participantScope: d.participantScope === 'international' ? 'international' : 'local',
          registrationType: d.registrationType === 'family' ? 'family' : 'individual',
          gender: String(d.gender || ''),
          ageGroup: String(d.ageGroup || ''),
          familyMembers: Array.isArray(d.familyMembers) ? d.familyMembers : [],
          accommodationRequired: Boolean(d.accommodationRequired),
          accommodationPreference: String(d.accommodationPreference || ''),
          accessibilityNeeds: String(d.accessibilityNeeds || ''),
          dietaryOrSpecialNotes: String(d.dietaryOrSpecialNotes || ''),
          qrToken: String(d.qrToken || ''),
          status:
            d.status === 'checked_in' || d.status === 'cancelled' ? d.status : 'confirmed',
          ownerUid: typeof d.ownerUid === 'string' ? d.ownerUid : '',
        };
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, collectionPath);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error('Unable to load registrations.'));
      }
    }
  );
}

export async function updateRegistrationStatus(
  registrationId: string,
  status: RegistrationStatus
): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegistrationRecord(registrationId: string): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await deleteDoc(doc(db, 'registrations', registrationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export const CSV_HEADERS = [
  'Timestamp',
  'Reference Code',
  'Status',
  'Full Name',
  'Email',
  'Phone',
  'Country',
  'City / Jamaat',
  'Category',
  'Participant Scope',
  'Registration Type',
  'Gender',
  'Age Group',
  'Family Count',
  'Family Members',
  'Accommodation Needed',
  'Accommodation Preference',
  'Accessibility Needs',
  'Dietary / Special Notes',
] as const;

export function buildRegistrationsCsv(records: RegistrationRecord[]): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = records.map((r) => {
    const familySummary = r.familyMembers
      .map((m) => `${m.fullName} (${m.relationship || 'Family'}, ${m.ageGroup || 'Adult'})`)
      .join('; ');
    return [
      r.submittedAt,
      r.referenceCode,
      r.status,
      r.fullName,
      r.email,
      r.phone,
      r.country,
      r.cityRegion,
      r.categoryName,
      r.participantScope,
      r.registrationType,
      r.gender || 'Unspecified',
      r.ageGroup || 'Unspecified',
      String(r.familyMembers.length),
      familySummary,
      r.accommodationRequired ? 'Yes' : 'No',
      r.accommodationPreference,
      r.accessibilityNeeds,
      r.dietaryOrSpecialNotes,
    ]
      .map((cell) => escape(cell || ''))
      .join(',');
  });
  return [CSV_HEADERS.map((h) => escape(h)).join(','), ...rows].join('\n');
}
