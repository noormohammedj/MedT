import { View } from 'react-native';
import { COUNTRIES, LANGUAGES, type ContactDetails, type ContactMethod } from '@medt/shared';
import { ChipGroup } from '@/components/ChipGroup';
import { PhoneField } from '@/components/PhoneField';
import { TextField } from '@/components/TextField';
import { spacing } from '@/theme/tokens';

export type ContactDraft = ContactDetails;

interface Props {
  value: ContactDraft;
  onChange: (next: ContactDraft) => void;
  errors: Record<string, string>;
  /** "patient" speaks to the patient; "broker" speaks about the patient. */
  voice: 'patient' | 'broker';
}

const CONTACT_METHODS: { value: ContactMethod; label: string }[] = [
  { value: 'email', label: 'By email' },
  { value: 'phone', label: 'By phone call' },
  { value: 'whatsapp', label: 'By WhatsApp' },
];

/** Contact details with a plain-language reason for each field. */
export function ContactFields({ value, onChange, errors, voice }: Props) {
  const set = <K extends keyof ContactDraft>(key: K, v: ContactDraft[K]) => onChange({ ...value, [key]: v });
  const you = voice === 'patient' ? 'you' : 'the patient';
  const your = voice === 'patient' ? 'your' : "the patient's";
  return (
    <View style={{ gap: spacing.lg }}>
      <TextField
        label="Full name"
        why={`So the hospital can address ${you} correctly. Use the name on ${your} passport.`}
        value={value.fullName}
        onChangeText={(t) => set('fullName', t)}
        autoComplete="name"
        textContentType="name"
        error={errors['contact.fullName']}
      />
      <TextField
        label="Email"
        why={`For written replies and a copy of ${your} inquiry.`}
        value={value.email}
        onChangeText={(t) => set('email', t)}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        error={errors['contact.email']}
      />
      <PhoneField
        why={`For time-sensitive updates. Choose ${your} country code first.`}
        countryCode={value.phone.countryCode}
        number={value.phone.number}
        onChangeCountryCode={(countryCode) => set('phone', { ...value.phone, countryCode })}
        onChangeNumber={(number) => set('phone', { ...value.phone, number })}
        error={errors['contact.phone.number'] ?? errors['contact.phone.countryCode']}
      />
      <ChipGroup
        label="Country of residence"
        helper="Helps with visa letters and currency estimates."
        options={COUNTRIES.map((c) => ({ value: c.name, label: c.name }))}
        value={value.countryOfResidence || undefined}
        onChange={(country) => {
          const match = COUNTRIES.find((c) => c.name === country);
          onChange({
            ...value,
            countryOfResidence: country ?? '',
            timeZone: match && match.defaultTimeZone !== 'UTC' ? match.defaultTimeZone : value.timeZone,
            phone: match && !value.phone.number ? { ...value.phone, countryCode: match.dialCode } : value.phone,
          });
        }}
        error={errors['contact.countryOfResidence']}
        scroll
      />
      <ChipGroup
        label="Preferred language"
        helper="Hospitals will try to reply in this language or arrange an interpreter."
        options={LANGUAGES.map((l) => ({ value: l, label: l }))}
        value={value.preferredLanguage || undefined}
        onChange={(l) => set('preferredLanguage', l ?? '')}
        error={errors['contact.preferredLanguage']}
        scroll
      />
      <ChipGroup
        label="Best way to reach you"
        options={CONTACT_METHODS}
        value={value.preferredContactMethod}
        onChange={(m) => m && set('preferredContactMethod', m)}
      />
      <TextField
        label="Time zone"
        why="So calls are scheduled at sensible local times. Set from your phone; change it if you are travelling."
        value={value.timeZone}
        onChangeText={(t) => set('timeZone', t)}
        autoCapitalize="none"
        error={errors['contact.timeZone']}
      />
    </View>
  );
}
