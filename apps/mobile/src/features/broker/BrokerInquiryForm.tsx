import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  brokerInquirySchema,
  CITIES,
  CONSENT_TEXT_VERSION,
  fieldErrors,
  INQUIRY_TEXT_MAX,
  SPECIALTIES,
  TIMEFRAME_LABELS,
  type BrokerConsentMethod,
  type BrokerInquiryInput,
  type Hospital,
  type TravelTimeframe,
} from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { ChipGroup } from '@/components/ChipGroup';
import { Section } from '@/components/Section';
import { Notice } from '@/components/States';
import { TextField } from '@/components/TextField';
import { messageFor, RepositoryError } from '@/data/errors';
import { deviceTimeZone } from '@/lib/format';
import { spacing } from '@/theme/tokens';
import { ContactFields, type ContactDraft } from '../forms/ContactFields';

const METHODS: { value: BrokerConsentMethod; label: string }[] = [
  { value: 'written_form', label: 'Signed form' },
  { value: 'electronic_signature', label: 'E-signature' },
  { value: 'recorded_verbal', label: 'Recorded verbal' },
];

function localNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parse "YYYY-MM-DD HH:mm" in the device's local time; returns ISO or '' if invalid. */
export function parseLocalDateTime(value: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return '';
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

export interface BrokerInquiryFormProps {
  hospitals: Hospital[];
  onSubmit: (input: BrokerInquiryInput) => Promise<void>;
  isOffline?: boolean;
}

export function BrokerInquiryForm({ hospitals, onSubmit, isOffline }: BrokerInquiryFormProps) {
  const [contact, setContact] = useState<ContactDraft>({
    fullName: '',
    email: '',
    phone: { countryCode: '+62', number: '' },
    countryOfResidence: '',
    preferredLanguage: '',
    preferredContactMethod: 'whatsapp',
    timeZone: deviceTimeZone(),
  });
  const [specialtyId, setSpecialtyId] = useState<string>();
  const [cityId, setCityId] = useState<string>();
  const [hospitalId, setHospitalId] = useState<string>();
  const [coordinatorHelp, setCoordinatorHelp] = useState(false);
  const [timeframe, setTimeframe] = useState<TravelTimeframe>('1_to_3_months');
  const [inquiryText, setInquiryText] = useState('');
  const [consentObtained, setConsentObtained] = useState(false);
  const [method, setMethod] = useState<BrokerConsentMethod>();
  const [obtainedAt, setObtainedAt] = useState(localNow());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null);
  const [submitError, setSubmitError] = useState<{ title: string; body: string } | null>(null);

  const matching = hospitals.filter((h) => (!specialtyId || h.specialtyIds.includes(specialtyId)) && (!cityId || h.cityId === cityId));

  const send = async (saveAsDraft: boolean) => {
    setSubmitError(null);
    const input: BrokerInquiryInput = {
      contact,
      specialtyId: specialtyId ?? '',
      destinationCityId: cityId,
      hospitalIds: hospitalId ? [hospitalId] : [],
      requestCoordinatorAssistance: coordinatorHelp,
      travelTimeframe: timeframe,
      inquiryText,
      saveAsDraft,
      consent: {
        patientConsentObtained: consentObtained as true,
        method: method ?? ('' as BrokerConsentMethod),
        obtainedAt: parseLocalDateTime(obtainedAt),
        consentTextVersion: CONSENT_TEXT_VERSION,
      },
    };
    const parsed = brokerInquirySchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setSubmitError({ title: 'Please check the highlighted details', body: 'Some answers need attention.' });
      return;
    }
    setErrors({});
    setBusy(saveAsDraft ? 'draft' : 'submit');
    try {
      await onSubmit(input);
    } catch (e) {
      if (e instanceof RepositoryError && e.fields) setErrors(e.fields);
      setSubmitError(messageFor(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={{ gap: spacing.xl }} testID="broker-inquiry-form">
      <Section title="Patient consent" subtitle="Record consent before entering anything you will share. Drafts also require it.">
        <Card style={{ gap: spacing.md }}>
          <Checkbox
            testID="broker-consent"
            checked={consentObtained}
            onChange={setConsentObtained}
            label="The patient has consented to sharing these details"
            description="With MedT coordinators and the hospital the patient selected, for the purpose of this inquiry only. Keep the consent record; MedT may ask to see it."
            error={errors['consent.patientConsentObtained']}
          />
          <ChipGroup label="How was consent given?" options={METHODS} value={method} onChange={setMethod} error={errors['consent.method'] ? 'Choose how consent was given.' : undefined} />
          <TextField
            label="When was consent given?"
            why="Your local time, as YYYY-MM-DD HH:mm."
            value={obtainedAt}
            onChangeText={setObtainedAt}
            autoCapitalize="none"
            error={errors['consent.obtainedAt']}
          />
        </Card>
      </Section>

      <Section title="Patient contact details" subtitle="Only what the hospital needs to reply.">
        <ContactFields value={contact} onChange={setContact} errors={errors} voice="broker" />
      </Section>

      <Section title="Inquiry">
        <ChipGroup label="Specialty" options={SPECIALTIES.map((s) => ({ value: s.id, label: s.name }))} value={specialtyId} onChange={setSpecialtyId} error={errors.specialtyId} scroll />
        <ChipGroup label="Destination preference" options={CITIES.map((c) => ({ value: c.id, label: c.name }))} value={cityId} onChange={setCityId} allowClear scroll />
        <ChipGroup
          label="Hospital selected by the patient"
          helper="Brokers submit to the hospital the patient chose. MedT does not steer patients to a hospital."
          options={matching.map((h) => ({ value: h.id, label: h.name }))}
          value={hospitalId}
          onChange={setHospitalId}
          allowClear
          error={errors.hospitalIds}
        />
        <Checkbox
          checked={coordinatorHelp}
          onChange={setCoordinatorHelp}
          label="Request coordinator assistance"
          description="Use when the patient has not chosen a hospital, or needs help with travel and logistics."
        />
        <ChipGroup<TravelTimeframe>
          label="Travel timeframe"
          options={(Object.keys(TIMEFRAME_LABELS) as TravelTimeframe[]).map((t) => ({ value: t, label: TIMEFRAME_LABELS[t] }))}
          value={timeframe}
          onChange={(t) => t && setTimeframe(t)}
          scroll
        />
        <TextField
          label="Brief inquiry"
          why="What the patient would like to ask, in plain words. Do not include medical records or detailed history."
          value={inquiryText}
          onChangeText={setInquiryText}
          multiline
          maxLength={INQUIRY_TEXT_MAX}
          maxLengthCounter={INQUIRY_TEXT_MAX}
          error={errors.inquiryText}
        />
      </Section>

      {submitError ? <Notice tone="danger" title={submitError.title} body={submitError.body} /> : null}
      {isOffline ? <Notice tone="warning" title="You're offline" body="Nothing will be sent until you're back online." /> : null}

      <View style={styles.actions}>
        <Button label="Save draft" variant="secondary" onPress={() => send(true)} loading={busy === 'draft'} disabled={!!busy || isOffline} style={{ flex: 1 }} />
        <Button testID="broker-submit" label="Submit" icon="send" onPress={() => send(false)} loading={busy === 'submit'} disabled={!!busy || isOffline || !consentObtained} style={{ flex: 1 }} />
      </View>
      <AppText variant="small" tone="subtle">Consent version {CONSENT_TEXT_VERSION}.</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: spacing.sm },
});
