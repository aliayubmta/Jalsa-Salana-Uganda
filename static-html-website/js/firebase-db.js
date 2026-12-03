import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.3.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'https://www.gstatic.com/firebasejs/11.3.0/firebase-auth.js';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'https://www.gstatic.com/firebasejs/11.3.0/firebase-firestore.js';

export const PRIMARY_ORGANIZER_EMAIL = 'aliayub.mta@gmail.com';

const firebaseConfig = {
  projectId: 'coral-girder-6bpf3',
  appId: '1:201622322792:web:d88d3c8859d962f6e685dd',
  apiKey: 'AIzaSyAiZ4w-eNggaa_Dz_jO1wCAF7VC1Xy2ByQ',
  authDomain: 'coral-girder-6bpf3.firebaseapp.com',
  firestoreDatabaseId: 'ai-studio-jalsasalanaugand-e3461e14-67e7-44a7-8e32-ded04b776b6f',
  storageBucket: 'coral-girder-6bpf3.firebasestorage.app',
  messagingSenderId: '201622322792',
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const FIELD_LIMITS = {
  fullName: 120,
  email: 160,
  phone: 40,
  country: 80,
  cityRegion: 120,
  gender: 30,
  ageGroup: 40,
  categoryName: 100,
  accommodationPreference: 200,
  accessibilityNeeds: 300,
  dietaryOrSpecialNotes: 500,
  familyMemberName: 100,
  familyMemberRelation: 60,
  familyMemberAge: 20,
  familyMembersMax: 15,
};

function randomToken(len) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function submitRegistration(payload) {
  const fullName = payload.fullName.trim();
  const email = payload.email.trim().toLowerCase();
  const phone = payload.phone.trim();
  const country = payload.country.trim();
  const familyMembers =
    payload.registrationType === 'family'
      ? (payload.familyMembers || [])
          .filter((m) => m.name && m.name.trim().length > 0)
          .slice(0, FIELD_LIMITS.familyMembersMax)
          .map((m) => ({
            name: m.name.trim().slice(0, FIELD_LIMITS.familyMemberName),
            relation: (m.relation || '').trim().slice(0, FIELD_LIMITS.familyMemberRelation),
            ageGroup: (m.ageGroup || '').trim().slice(0, FIELD_LIMITS.familyMemberAge),
          }))
      : [];

  const totalAttendees = 1 + familyMembers.length;
  const referenceCode = `JSU-2027-${randomToken(6)}`;
  const qrToken = `QR-${randomToken(12)}`;

  const docData = {
    referenceCode,
    qrToken,
    editionYear: 2027,
    registrationType: payload.registrationType === 'family' ? 'family' : 'individual',
    participantScope: payload.participantScope === 'international' ? 'international' : 'local',
    categoryName: (payload.categoryName || '').trim().slice(0, FIELD_LIMITS.categoryName),
    fullName: fullName.slice(0, FIELD_LIMITS.fullName),
    email: email.slice(0, FIELD_LIMITS.email),
    phone: phone.slice(0, FIELD_LIMITS.phone),
    country: country.slice(0, FIELD_LIMITS.country),
    cityRegion: (payload.cityRegion || '').trim().slice(0, FIELD_LIMITS.cityRegion),
    gender: (payload.gender || '').trim().slice(0, FIELD_LIMITS.gender),
    ageGroup: (payload.ageGroup || '').trim().slice(0, FIELD_LIMITS.ageGroup),
    familyMembers,
    totalAttendees,
    accommodationRequired: Boolean(payload.accommodationRequired),
    accommodationPreference: payload.accommodationRequired
      ? (payload.accommodationPreference || '').trim().slice(0, FIELD_LIMITS.accommodationPreference)
      : '',
    accessibilityNeeds: (payload.accessibilityNeeds || '').trim().slice(0, FIELD_LIMITS.accessibilityNeeds),
    dietaryOrSpecialNotes: (payload.dietaryOrSpecialNotes || '').trim().slice(0, FIELD_LIMITS.dietaryOrSpecialNotes),
    status: 'confirmed',
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'registrations', referenceCode), docData);

  return {
    id: referenceCode,
    ...docData,
    createdAtIso: new Date().toISOString(),
  };
}

export function subscribeOrganizerAuth(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      callback({ user: null, isOrganizer: false });
      return;
    }
    const emailMatches =
      user.email?.toLowerCase() === PRIMARY_ORGANIZER_EMAIL && user.emailVerified;
    if (emailMatches) {
      callback({ user, isOrganizer: true });
      return;
    }
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      callback({ user, isOrganizer: adminSnap.exists() });
    } catch {
      callback({ user, isOrganizer: false });
    }
  });
}

export async function signInOrganizer() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await signInWithPopup(auth, provider);
}

export async function signOutOrganizer() {
  await signOut(auth);
}

export function subscribeRegistrationsList(onData, onError) {
  const q = query(collection(db, 'registrations'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAtIso =
          data.createdAt && typeof data.createdAt.toDate === 'function'
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString();
        return { id: d.id, ...data, createdAtIso };
      });
      onData(rows);
    },
    onError
  );
}

export async function setRegistrationStatus(id, status) {
  await updateDoc(doc(db, 'registrations', id), { status });
}

export async function removeRegistration(id) {
  await deleteDoc(doc(db, 'registrations', id));
}

export function buildCsv(rows) {
  const headers = [
    'Reference Code',
    'Full Name',
    'Email',
    'Phone / WhatsApp',
    'Scope',
    'Type',
    'Category',
    'Country',
    'City / Region',
    'Gender',
    'Age Group',
    'Total Attendees',
    'Accommodation Required',
    'Status',
    'Submitted At',
  ];
  const esc = (v) => {
    const raw = String(v ?? '');
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const lines = rows.map((r) =>
    [
      r.referenceCode,
      r.fullName,
      r.email,
      r.phone,
      r.participantScope,
      r.registrationType,
      r.categoryName,
      r.country,
      r.cityRegion,
      r.gender,
      r.ageGroup,
      r.totalAttendees,
      r.accommodationRequired ? 'Yes' : 'No',
      r.status,
      r.createdAtIso,
    ]
      .map(esc)
      .join(',')
  );
  return [headers.map(esc).join(','), ...lines].join('\r\n');
}
