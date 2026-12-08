import type Ionicons from '@expo/vector-icons/Ionicons';
import type { Facility } from '@medt/shared';

type Icon = keyof typeof Ionicons.glyphMap;

export const SPECIALTY_ICONS: Record<string, Icon> = {
  cardiology: 'heart',
  orthopaedics: 'walk',
  oncology: 'ribbon',
  fertility: 'flower',
  ophthalmology: 'eye',
  dental: 'happy',
  health_checkup: 'clipboard',
};

export const FACILITY_ICONS: Record<Facility, Icon> = {
  international_desk: 'globe-outline',
  interpreter_services: 'language-outline',
  airport_pickup: 'car-outline',
  halal_meals: 'restaurant-outline',
  vegetarian_meals: 'leaf-outline',
  family_accommodation: 'bed-outline',
  pharmacy: 'medkit-outline',
  telehealth_followup: 'videocam-outline',
};

/** Short labels for dense cards. */
export const FACILITY_SHORT: Record<Facility, string> = {
  international_desk: 'Intl. desk',
  interpreter_services: 'Interpreter',
  airport_pickup: 'Airport pickup',
  halal_meals: 'Halal meals',
  vegetarian_meals: 'Veg meals',
  family_accommodation: 'Family stay',
  pharmacy: '24h pharmacy',
  telehealth_followup: 'Video follow-up',
};
