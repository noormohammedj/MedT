import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  CONSENT_TEXT_VERSION,
  consultationRequestSchema,
  fieldErrors,
  INQUIRY_TEXT_MAX,
  MAX_HOSPITALS_PER_INQUIRY,
  SPECIALTIES,
  TIMEFRAME_LABELS,
  TRIP_HELP_LABELS,
  type ConsultationRequestInput,
  type Hospital,
  type TravelTimeframe,
  type TripHelp,
} from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Checkbox } from '@/components/Checkbox';
import { Chip } from '@/components/Chip';
import { ChipGroup } from '@/components/ChipGroup';
import { Section } from '@/components/Section';
import { Notice } from '@/components/States';
import { TextField } from '@/components/TextField';
import { RepositoryError, messageFor } from '@/data/errors';
import { deviceTimeZone } from '@/lib/format';
import { spacing } from '@/theme/tokens';
import { ContactFields, type ContactDraft } from '../forms/ContactFields';

export interface ConsultationRequestFormProps {
  /** Hospitals the patient can include (pre-selected + saved). */
  candidates: Hospital[];
  initialHospitalIds: string[];
  initialSpecialtyId?: string;
  initialTimeframe?: TravelTimeframe;
  initialTripHelp?: TripHelp[];
  /** From the patient's saved profile, if any. */
  initialContact?: ContactDraft;
  onSubmit: (input: ConsultationRequestInput) => Promise<void>;
  isOffline?: boolean;
}

export function ConsultationRequestForm({ candidates, initialHospitalIds, initialSpecialtyId, initialTimeframe, initialTripHelp, initialContact, onSubmit, isOffline }: ConsultationRequestFormProps) {
  const [contact, setContact] = useState<ContactDraft>(initialContact ?? {
    fullName: '',
    email: '',
    phone: { countryCode: '+65', number: '' },
    countryOfResidence: '',
    preferredLanguage: 'English',
    preferredContactMethod: 'email',
    timeZone: deviceTimeZone(),
  });
  const [hospitalIds, setHospitalIds] = useState<string[]>(initialHospitalIds.slice(0, MAX_HOSPITALS_PER_INQUIRY));
  const [coordinatorHelp, setCoordinatorHelp] = useState(initialHospitalIds.length === 0);
  const [specialtyId, setSpecialtyId] = useState<string | undefined>(initialSpecialtyId);
  const [timeframe, setTimeframe] = useState<TravelTimeframe>(initialTimeframe ?? 'flexible');
  const [tripHelp, setTripHelp] = useState<TripHelp[]>(initialTripHelp ?? []);
  const [inquiryText, setInquiryText] = useState('');
  const [consentHospitals, setConsentHospitals] = useState(false);
  const [consentCoordinator, setConsentCoordinator] = useState(false);
  const [ackInquiry, setAckInquiry] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<{ title: string; body: string } | null>(null);

  const selectedNames = useMemo(
    () => candidates.filter((h) => hospitalIds.includes(h.id)).map((h) => h.name),
    [candidates, hospitalIds],
  );

  const toggleHospital = (id: string) =>
    setHospitalIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : ids.length >= MAX_HOSPITALS_PER_INQUIRY ? ids : [...ids, id]));

  const consentGiven = consentHospitals && ackInquiry && (!coordinatorHelp || consentCoordinator);

  const submit = async () => {
    setSubmitError(null);
    const input: ConsultationRequestInput = {
      contact,
      specialtyId: specialtyId ?? '',
      hospitalIds,
      requestCoordinatorAssistance: coordinatorHelp,
      travelTimeframe: timeframe,
      tripHelp,
      inquiryText,
      consent: {
        shareWithSelectedHospitals: consentHospitals as true,
        shareWithCoordinator: consentCoordinator,
        acknowledgesNotAnAppointment: ackInquiry as true,
        consentTextVersion: CONSENT_TEXT_VERSION,
      },
    };
    const result = consultationRequestSchema.safeParse(input);
    if (!result.success) {
      setErrors(fieldErrors(result.error));
      setSubmitError({ title: 'Please check the highlighted details', body: 'Some answers need attention before we can send your inquiry.' });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await onSubmit(input);
    } catch (error) {
      if (error instanceof RepositoryError && error.fields) setErrors(error.fields);
      setSubmitError(messageFor(error));
    } finally {
      setSubmitting(false);
    }
  };

  const hospitalTargetText = selectedNames.length
    ? selectedNames.join(', ')
    : 'the hospitals a coordinator suggests (you will be asked before anything is shared with them)';

  return (
    <View style={{ gap: spacing.xl }} testID="consultation-request-form">
      <Notice
        tone="info"
        title="This is an inquiry, not a booking"
        body="Hospitals reply with questions or a proposed consultation. Nothing is scheduled, and no treatment is planned, until you confirm."
      />

      <Section title="Hospitals" subtitle={`Choose up to ${MAX_HOSPITALS_PER_INQUIRY}. Only these hospitals receive your details.`}>
        <View style={styles.wrap}>
          {candidates.map((h) => (
            <Chip key={h.id} label={h.name} selected={hospitalIds.includes(h.id)} onPress={() => toggleHospital(h.id)} />
          ))}
        </View>
        {candidates.length === 0 ? (
          <AppText variant="small" tone="muted">
            No hospitals selected yet. Save hospitals while browsing, or ask a coordinator to help.
          </AppText>
        ) : null}
        <Checkbox
          checked={coordinatorHelp}
          onChange={setCoordinatorHelp}
          label="Ask a MedT coordinator to help me choose"
          description="A coordinator can suggest hospitals that offer this specialty. They do not give medical advice."
        />
        {errors.hospitalIds ? (
          <AppText variant="small" tone="danger" accessibilityLiveRegion="polite">
            {errors.hospitalIds}
          </AppText>
        ) : null}
      </Section>

      <Section title="About you" subtitle="We only ask for what a hospital needs to reply.">
        <ContactFields value={contact} onChange={setContact} errors={errors} voice="patient" />
      </Section>

      <Section title="Your trip">
        <ChipGroup
          label="Specialty"
          options={SPECIALTIES.map((s) => ({ value: s.id, label: s.name }))}
          value={specialtyId}
          onChange={setSpecialtyId}
          error={errors.specialtyId}
          scroll
        />
        <ChipGroup<TravelTimeframe>
          label="When might you travel?"
          options={(Object.keys(TIMEFRAME_LABELS) as TravelTimeframe[]).map((t) => ({ value: t, label: TIMEFRAME_LABELS[t] }))}
          value={timeframe}
          onChange={(t) => t && setTimeframe(t)}
          scroll
        />
      </Section>

      <Section title="Help with your trip" subtitle="Optional. Hospitals and coordinators reply with options and prices. Nothing is booked.">
        <View style={{ gap: spacing.sm }}>
          {(Object.keys(TRIP_HELP_LABELS) as TripHelp[]).map((t) => (
            <Checkbox
              key={t}
              checked={tripHelp.includes(t)}
              onChange={(on) => setTripHelp((cur) => (on ? [...cur, t] : cur.filter((x) => x !== t)))}
              label={TRIP_HELP_LABELS[t].label}
              description={TRIP_HELP_LABELS[t].description}
            />
          ))}
        </View>
      </Section>

      <Section title="Your question">
        <TextField
          label="What would you like to ask?"
          why="A few sentences in your own words, for example what you would like a consultation about and any questions on cost or travel. Please do not include test results, medical records or detailed history; the hospital will ask through a secure channel if needed."
          value={inquiryText}
          onChangeText={setInquiryText}
          multiline
          maxLength={INQUIRY_TEXT_MAX}
          maxLengthCounter={INQUIRY_TEXT_MAX}
          error={errors.inquiryText}
        />
      </Section>

      <Section title="Your consent" subtitle="We need your permission before sharing anything.">
        <Card style={{ gap: spacing.md }}>
          <Checkbox
            testID="consent-hospitals"
            checked={consentHospitals}
            onChange={setConsentHospitals}
            label="Share my details with the selected hospitals"
            description={`Your name, contact details, language, specialty, travel timeframe, any trip help you ticked and your question will be sent to ${hospitalTargetText}, so they can reply.`}
            error={errors['consent.shareWithSelectedHospitals']}
          />
          <Checkbox
            testID="consent-coordinator"
            checked={consentCoordinator}
            onChange={setConsentCoordinator}
            label={coordinatorHelp ? 'Let MedT coordinators read my inquiry (required for coordinator help)' : 'Let MedT coordinators read my inquiry (optional)'}
            description="Coordinators help with scheduling, travel and follow-up. Without this, they only see your inquiry's status."
            error={errors['consent.shareWithCoordinator']}
          />
          <Checkbox
            testID="consent-not-appointment"
            checked={ackInquiry}
            onChange={setAckInquiry}
            label="I understand this is an inquiry, not an appointment"
            description="MedT does not diagnose or recommend treatment. Any medical decision is between you and a licensed clinician."
            error={errors['consent.acknowledgesNotAnAppointment']}
          />
          <AppText variant="caption" tone="subtle">
            Consent version {CONSENT_TEXT_VERSION}. You can withdraw your inquiry at any time from My journey.
          </AppText>
        </Card>
      </Section>

      {submitError ? <Notice tone="danger" title={submitError.title} body={submitError.body} /> : null}
      {isOffline ? <Notice tone="warning" title="You're offline" body="Your answers are kept on this screen. Send when you're back online." /> : null}

      <Button
        testID="submit-inquiry"
        label="Send inquiry"
        icon="send"
        onPress={submit}
        loading={submitting}
        disabled={!consentGiven || isOffline}
        accessibilityHint={consentGiven ? undefined : 'Tick the consent boxes above to enable sending.'}
        fullWidth
      />
      {!consentGiven ? (
        <AppText variant="small" tone="subtle" style={{ textAlign: 'center' }}>
          Tick the consent boxes above to send.
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
