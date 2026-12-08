import type { City, CityTripEstimate, Facility, Specialty, TravelTimeframe, TripHelp } from './domain';

export const SPECIALTIES: Specialty[] = [
  { id: 'cardiology', name: 'Heart care', description: 'Heart and blood vessel consultations, tests and procedures.' },
  { id: 'orthopaedics', name: 'Bones and joints', description: 'Joint, spine and sports injury consultations.' },
  { id: 'oncology', name: 'Cancer care', description: 'Second opinions and treatment planning with oncology teams.' },
  { id: 'fertility', name: 'Fertility', description: 'Fertility assessments and assisted reproduction consultations.' },
  { id: 'ophthalmology', name: 'Eye care', description: 'Cataract, retina and vision consultations.' },
  { id: 'dental', name: 'Dental care', description: 'Implants, restorative and cosmetic dental consultations.' },
  { id: 'health_checkup', name: 'Health check-ups', description: 'Preventive screening packages.' },
];

export const CITIES: City[] = [
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', timeZone: 'Asia/Kolkata' },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', timeZone: 'Asia/Kolkata' },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', timeZone: 'Asia/Kolkata' },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', timeZone: 'Asia/Kolkata' },
  { id: 'new_delhi', name: 'New Delhi', state: 'Delhi', timeZone: 'Asia/Kolkata' },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', timeZone: 'Asia/Kolkata' },
];

export const FACILITY_LABELS: Record<Facility, string> = {
  international_desk: 'International patient desk',
  interpreter_services: 'Interpreter services',
  airport_pickup: 'Airport pickup',
  halal_meals: 'Halal meals',
  vegetarian_meals: 'Vegetarian meals',
  family_accommodation: 'Family accommodation nearby',
  pharmacy: '24-hour pharmacy',
  telehealth_followup: 'Video follow-up after return',
};

export const TIMEFRAME_LABELS: Record<TravelTimeframe, string> = {
  within_1_month: 'Within a month',
  '1_to_3_months': 'In 1 to 3 months',
  '3_to_6_months': 'In 3 to 6 months',
  flexible: "I'm flexible",
};

export const TRIP_HELP_LABELS: Record<TripHelp, { label: string; description: string }> = {
  stay_near_hospital: { label: 'Stay near the hospital', description: 'Hotel or serviced apartment options for you and a companion.' },
  airport_pickup: { label: 'Airport pickup', description: 'A car from the airport to your stay or the hospital.' },
  visa_letter: { label: 'Medical visa letter', description: 'Hospitals can issue an invitation letter once a consultation is proposed.' },
  interpreter: { label: 'Interpreter', description: 'Language support during consultations.' },
};

/** DEMO planning estimates. Illustrative only; not quotes. */
export const CITY_TRIP_ESTIMATES: CityTripEstimate[] = [
  { cityId: 'chennai', stayPerNightInr: { min: 2500, max: 6000 }, airportPickupInr: { min: 800, max: 1500 }, nearestAirport: 'Chennai (MAA)' },
  { cityId: 'bengaluru', stayPerNightInr: { min: 3000, max: 7000 }, airportPickupInr: { min: 1200, max: 2200 }, nearestAirport: 'Bengaluru (BLR)' },
  { cityId: 'hyderabad', stayPerNightInr: { min: 2500, max: 6000 }, airportPickupInr: { min: 1000, max: 1800 }, nearestAirport: 'Hyderabad (HYD)' },
  { cityId: 'kochi', stayPerNightInr: { min: 2000, max: 5000 }, airportPickupInr: { min: 900, max: 1600 }, nearestAirport: 'Kochi (COK)' },
  { cityId: 'new_delhi', stayPerNightInr: { min: 3000, max: 8000 }, airportPickupInr: { min: 900, max: 1800 }, nearestAirport: 'New Delhi (DEL)' },
  { cityId: 'mumbai', stayPerNightInr: { min: 3500, max: 9000 }, airportPickupInr: { min: 1000, max: 2000 }, nearestAirport: 'Mumbai (BOM)' },
];

export function tripEstimateFor(cityId: string): CityTripEstimate | undefined {
  return CITY_TRIP_ESTIMATES.find((e) => e.cityId === cityId);
}

export const LANGUAGES = ['English', 'Bahasa Indonesia', 'Bahasa Melayu', 'Mandarin', 'Tamil', 'Hindi', 'Arabic'];

export interface CountryOption {
  name: string;
  isoCode: string;
  dialCode: string;
  currency: SupportedCurrency;
  defaultTimeZone: string;
}

export type SupportedCurrency = 'INR' | 'SGD' | 'MYR' | 'IDR' | 'USD';

export const COUNTRIES: CountryOption[] = [
  { name: 'Singapore', isoCode: 'SG', dialCode: '+65', currency: 'SGD', defaultTimeZone: 'Asia/Singapore' },
  { name: 'Malaysia', isoCode: 'MY', dialCode: '+60', currency: 'MYR', defaultTimeZone: 'Asia/Kuala_Lumpur' },
  { name: 'Indonesia', isoCode: 'ID', dialCode: '+62', currency: 'IDR', defaultTimeZone: 'Asia/Jakarta' },
  { name: 'Brunei', isoCode: 'BN', dialCode: '+673', currency: 'USD', defaultTimeZone: 'Asia/Brunei' },
  { name: 'Sri Lanka', isoCode: 'LK', dialCode: '+94', currency: 'USD', defaultTimeZone: 'Asia/Colombo' },
  { name: 'United Arab Emirates', isoCode: 'AE', dialCode: '+971', currency: 'USD', defaultTimeZone: 'Asia/Dubai' },
  { name: 'India', isoCode: 'IN', dialCode: '+91', currency: 'INR', defaultTimeZone: 'Asia/Kolkata' },
  { name: 'Other', isoCode: 'XX', dialCode: '+1', currency: 'USD', defaultTimeZone: 'UTC' },
];
