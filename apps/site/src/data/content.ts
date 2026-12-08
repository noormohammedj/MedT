import type { LucideIcon } from 'lucide-react';
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  ClipboardCheck,
  Filter,
  Globe2,
  HandCoins,
  Heart,
  HeartHandshake,
  Languages,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Lock,
  MessageSquareText,
  Mic,
  Plane,
  Route,
  Search,
  ShieldCheck,

  Star,
  Stethoscope,
  UserRound,
  Users,
  Waves,
} from 'lucide-react';

/** Screens captured from the MedT pilot app (web build). File names live in public/screens. */
export const screen = (name: string) => `${import.meta.env.BASE_URL}screens/${name}.webp`;

export interface Feature {
  id: string;
  icon: LucideIcon;
  name: string;
  tagline: string;
  body: string;
  points: string[];
  screens: { src: string; caption: string }[];
  safety?: string;
  audience: 'patient' | 'team';
}

export const FEATURES: Feature[] = [
  {
    id: 'search',
    icon: Search,
    name: 'Search',
    tagline: 'Care, city and dates in one card',
    body: 'Start with the care you need, a destination in India and when you might travel, or browse by specialty and popular cities.',
    points: ['Seven specialties, from heart care to health check-ups', 'Six destination cities', 'Flexible or approximate travel dates'],
    screens: [
      { src: screen('01-home'), caption: 'Home: search card, specialties and destinations' },
      { src: screen('02-results'), caption: 'Results with ratings, support and indicative prices' },
    ],
    audience: 'patient',
  },
  {
    id: 'filters',
    icon: Filter,
    name: 'Smart filters',
    tagline: 'Only what matters to you',
    body: 'Narrow results by city, verified listings only, facilities like an international desk or halal meals, languages and an indicative budget.',
    points: ['Facilities: interpreter, airport pickup, family stay nearby', 'Languages the hospital supports', 'Budget compared against published starting prices'],
    screens: [{ src: screen('03-filters'), caption: 'Filters for verification, facilities, languages and budget' }],
    safety: 'Verification is about a listing’s documents, never a judgement of clinical quality.',
    audience: 'patient',
  },
  {
    id: 'profile',
    icon: BadgeCheck,
    name: 'Hospital profiles',
    tagline: 'See what was checked, and when',
    body: 'Each profile shows its verification label and date, hospital-provided overview, doctors, facilities, accreditations and services, each labelled by source.',
    points: ['“Verified by MedT” labels with a last-checked date', 'Hospital-provided content clearly marked', 'Indicative prices with what is and isn’t included'],
    screens: [
      { src: screen('04-hospital'), caption: 'Profile header with verification label' },
      { src: screen('06b-doctors'), caption: 'Doctors, facilities and languages' },
    ],
    audience: 'patient',
  },
  {
    id: 'trip',
    icon: Plane,
    name: 'Plan your trip',
    tagline: 'Care, stay and travel together',
    body: 'One card brings together care, a stay near the hospital, airport pickup and a medical visa letter, with planning estimates for each.',
    points: ['Stay estimates per night near the hospital', 'Airport pickup from the nearest airport', 'Visa invitation letter issued by the hospital'],
    screens: [{ src: screen('05-trip-plan'), caption: 'Plan your trip: care, stay, pickup and visa letter' }],
    safety: 'Estimates are ranges, not quotes. Nothing is booked or paid in the app.',
    audience: 'patient',
  },
  {
    id: 'reviews',
    icon: Star,
    name: 'Patient reviews',
    tagline: 'Reviews with context',
    body: 'Reviews show whether the visit was matched to a MedT inquiry, so patients can judge how much weight to give each one. Anyone can report a review.',
    points: ['“Visit matched to a MedT inquiry” badges', 'Average rating with review count', 'Report button on every review'],
    screens: [{ src: screen('06-reviews'), caption: 'Reviews with visit-match labels' }],
    safety: 'Reviews are personal experiences, not medical advice.',
    audience: 'patient',
  },
  {
    id: 'saved',
    icon: Heart,
    name: 'Save hospitals',
    tagline: 'Shortlist, then ask together',
    body: 'Tap the heart on any hospital to save it, then send one inquiry to the hospitals you saved.',
    points: ['Save from results or profiles', 'Ask up to three saved hospitals at once'],
    screens: [{ src: screen('14-saved'), caption: 'Saved hospitals with one-tap inquiry' }],
    audience: 'patient',
  },
  {
    id: 'inquiry',
    icon: MessageSquareText,
    name: 'Consultation inquiry',
    tagline: 'Free to ask, with explicit consent',
    body: 'One inquiry reaches up to three hospitals. Patients pick the trip help they want, write a question in their own words and give consent before anything is shared.',
    points: ['Trip help: stay, airport pickup, visa letter, interpreter', 'Separate consent for hospitals and coordinators', 'No medical records asked for in the pilot'],
    screens: [
      { src: screen('09-trip-help'), caption: 'Choose the trip help you want' },
      { src: screen('10-consent'), caption: 'Consent before anything is shared' },
      { src: screen('11-confirmation'), caption: 'Confirmation with reference and next steps' },
    ],
    safety: 'An inquiry is not an appointment. Medical decisions stay with licensed clinicians.',
    audience: 'patient',
  },
  {
    id: 'journey',
    icon: Route,
    name: 'My journey',
    tagline: 'Every step, in one place',
    body: 'Track each inquiry from submitted to consultation proposed. Every change shows who made it and when, and patients can withdraw at any time.',
    points: ['Clear status and next step', 'Full activity history', 'Coordinator contact and withdraw button'],
    screens: [
      { src: screen('12-journey-detail'), caption: 'Inquiry status and next step' },
      { src: screen('13-journey-list'), caption: 'All inquiries at a glance' },
    ],
    audience: 'patient',
  },
  {
    id: 'account',
    icon: UserRound,
    name: 'Sign-in and profile',
    tagline: 'Your details, on any device',
    body: 'Sign in to keep contact details and inquiries together, choose a display currency and see in plain words how your data is handled.',
    points: ['Saved profile pre-fills inquiries', 'Display currency: SGD, MYR, IDR, USD or INR', 'Plain-language privacy notes'],
    screens: [
      { src: screen('17-sign-in'), caption: 'Sign in or create an account' },
      { src: screen('15-account'), caption: 'Account, currency and privacy' },
    ],
    safety: 'Pilot sign-in uses an email only. Real accounts will add verification.',
    audience: 'patient',
  },
  {
    id: 'admin',
    icon: LayoutDashboard,
    name: 'MedT listings admin',
    tagline: 'Approve, suspend or remove listings',
    body: 'The MedT listings team reviews new hospitals before patients see them, watches ratings, reports and reply times, and can suspend or remove a listing.',
    points: ['Review queue for new hospitals', 'Performance signals that prompt a closer look', 'Every decision needs a reason and is recorded'],
    screens: [
      { src: screen('18-admin-queue'), caption: 'Listings queue by status' },
      { src: screen('19-admin-hospital'), caption: 'Performance signals and recent reviews' },
      { src: screen('20-admin-suspend'), caption: 'Suspend with a reason' },
    ],
    audience: 'team',
  },
];

export interface ValueCard {
  icon: LucideIcon;
  title: string;
  body: string;
}

export const PATIENT_VALUE: ValueCard[] = [
  { icon: ShieldCheck, title: 'Know what was checked', body: 'Verification labels say what MedT checked and when, so you’re not guessing from glossy photos.' },
  { icon: HandCoins, title: 'Prices before you ask', body: 'Indicative ranges with what’s included and what isn’t, converted into your currency as an estimate.' },
  { icon: Plane, title: 'The whole trip in one place', body: 'Care, a stay nearby, airport pickup and visa letter help, planned together instead of across five tabs.' },
  { icon: Lock, title: 'You control your data', body: 'Nothing is shared without your consent, and only with the hospitals you choose. Withdraw any time.' },
  { icon: Languages, title: 'Your language, your time zone', body: 'Pick a preferred language and contact method. Calls are scheduled at sensible local times.' },
  { icon: HeartHandshake, title: 'No pressure, ever', body: 'Asking is free and an inquiry is not a booking. You decide if and when to go ahead.' },
];

export const HOSPITAL_VALUE: ValueCard[] = [
  { icon: Globe2, title: 'Reach international patients', body: 'Be found by patients comparing care in India, by specialty, city, language and facilities.' },
  { icon: ClipboardCheck, title: 'Better-prepared inquiries', body: 'Inquiries arrive with specialty, travel window, language, preferred contact and the trip help the patient wants.' },
  { icon: BadgeCheck, title: 'Earn a verified label', body: 'Pass MedT’s document checks to show a dated “Verified by MedT” label on your listing.' },
  { icon: Star, title: 'Reviews that carry weight', body: 'Reviews matched to real MedT inquiries help genuine patient experiences stand out.' },
  { icon: Users, title: 'A coordinator on the patient’s side', body: 'MedT coordinators help with scheduling and logistics, so your international desk can focus on care questions.' },
  { icon: LineChart, title: 'Clear, fair standards', body: 'Signals like reply times and reports are visible to you, and every listing decision has a recorded reason.' },
];

/** Steps on a hospital's path to being listed (copy for the lifecycle explorer). */
export const LISTING_STATUS_COPY = {
  pending_review: 'The hospital has applied. The listings team checks documents and details. Patients can’t see it yet.',
  listed: 'Visible to patients in search, with its verification label and reviews.',
  suspended: 'Hidden from search while an issue is looked at. Patients with open inquiries get a note and a coordinator follows up. Can be reinstated.',
  removed: 'Taken off MedT. This is final; the hospital would need to apply again.',
  rejected: 'Not approved yet. The hospital can fix what was missing and be approved later.',
} as const;

export interface RoadmapItem {
  icon: LucideIcon;
  phase: 'Now' | 'Next' | 'Later';
  title: string;
  body: string;
  bullets: string[];
}

export const ROADMAP: RoadmapItem[] = [
  {
    icon: ListChecks,
    phase: 'Now',
    title: 'Pilot app',
    body: 'Everything in the walkthrough: search, profiles, trip planning, inquiries with consent, My journey and the listings admin.',
    bullets: ['Fictional demo data', 'Email-only pilot sign-in', 'Inquiries, not bookings'],
  },
  {
    icon: ShieldCheck,
    phase: 'Next',
    title: 'Real hospitals, real checks',
    body: 'Onboard partner hospitals with document verification, a hospital console to reply to inquiries and secure messaging.',
    bullets: ['Hospital reply console', 'Secure document sharing', 'Two-factor sign-in for staff'],
  },
  {
    icon: Mic,
    phase: 'Later',
    title: 'AI voice assistant',
    body: 'A voice assistant that helps patients with travel and scheduling in their own language: what’s next, when, where to stay and who to call.',
    bullets: ['Speaks the patient’s language', 'Reminders for times and documents', 'Hands health questions to clinicians'],
  },
  {
    icon: Waves,
    phase: 'Later',
    title: 'Wellness retreats',
    body: 'Verified stays for rest and recovery, near hospitals or in destinations patients choose, planned in the same trip.',
    bullets: ['Recovery-friendly stays', 'Companion and family options', 'Same verification labels'],
  },
  {
    icon: Stethoscope,
    phase: 'Later',
    title: 'Medical therapies',
    body: 'Therapy programmes such as physiotherapy, rehabilitation and traditional therapies, offered by verified providers.',
    bullets: ['Provider verification', 'Clear programme pricing', 'Clinician-led plans only'],
  },
];

export const HOW_IT_WORKS = [
  { icon: Search, title: 'Compare hospitals', body: 'Prices, verification, languages and reviews side by side.' },
  { icon: MessageSquareText, title: 'Ask for free', body: 'One inquiry for care, stay and airport pickup.' },
  { icon: CalendarClock, title: 'Plan with a coordinator', body: 'Hospitals reply with consultation options. Visa letters come from the hospital.' },
  { icon: Bell, title: 'Travel with support', body: 'Your journey, times and contacts in My journey.' },
];

export const FAQ = [
  {
    q: 'Is MedT a hospital or a doctor?',
    a: 'No. MedT helps patients compare hospitals, ask questions and plan travel. It does not diagnose, recommend treatment or promise outcomes. Medical decisions are between the patient and a licensed clinician.',
  },
  {
    q: 'Are the hospitals and prices on this site real?',
    a: 'Not yet. The app is a pilot, and every hospital, doctor, price and review shown is fictional demo data, labelled as such in the app and on this page.',
  },
  {
    q: 'Does sending an inquiry book anything?',
    a: 'No. An inquiry asks hospitals for consultation options. Nothing is scheduled, booked or paid until the patient and hospital confirm, outside the pilot app.',
  },
  {
    q: 'Who can see my details?',
    a: 'Only the hospitals you choose, and only after you agree. You can separately let MedT coordinators read your inquiry to help with logistics. You can withdraw at any time.',
  },
  {
    q: 'What does “Verified by MedT” mean?',
    a: 'That the listings team checked the listing’s documents, with a date. It is not a ranking or a judgement of clinical quality.',
  },
  {
    q: 'How do hospitals get listed?',
    a: 'Hospitals apply, the listings team reviews them, and only approved listings are visible to patients. Listings can be suspended or removed, always with a recorded reason.',
  },
];

export const HERO_SCREENS = ['01-home', '02-results', '04-hospital', '05-trip-plan', '11-confirmation', '12-journey-detail'].map(screen);

