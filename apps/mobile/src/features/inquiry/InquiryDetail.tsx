import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  CLOSED_REASON_LABELS,
  closedReasonsFor,
  nextStatusesFor,
  STATUS_DESCRIPTIONS,
  STATUS_LABELS,
  TIMEFRAME_LABELS,
  TRIP_HELP_LABELS,
  type ClosedReason,
  type Inquiry,
  type Role,
} from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipGroup } from '@/components/ChipGroup';
import { Section } from '@/components/Section';
import { StatusPill } from '@/components/StatusPill';
import { Notice } from '@/components/States';
import { Timeline } from '@/components/Timeline';
import { messageFor } from '@/data';
import { useHospitalNames } from '@/hooks/useHospitalNames';
import { formatDateTime, specialtyName } from '@/lib/format';
import { useApp } from '@/state/AppProvider';
import { colors, spacing } from '@/theme/tokens';

const CONTACT_LABEL = { email: 'email', phone: 'phone calls', whatsapp: 'WhatsApp' } as const;

const NEXT_STEPS: Partial<Record<Inquiry['status'], string>> = {
  draft: 'Review the details and submit when the patient is ready.',
  submitted: 'Nothing to do yet. A coordinator is checking the inquiry.',
  awaiting_hospital_response: 'Nothing to do yet. We will notify you when the hospital replies.',
  more_info_requested: 'Contact your coordinator to provide the requested information, then resubmit.',
  consultation_proposed: 'Review the proposed consultation with your coordinator. You are under no obligation to accept.',
  patient_decision_pending: 'Take your time to decide. Ask your coordinator any questions about logistics or costs.',
};

export function InquiryDetail({ inquiry, role, onChange }: { inquiry: Inquiry; role: Role; onChange: (next: Inquiry) => void }) {
  const { repo } = useApp();
  const hospitals = useHospitalNames(inquiry.hospitalIds);
  const tz = inquiry.contact.timeZone || 'UTC';
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ title: string; body: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const [reason, setReason] = useState<ClosedReason>();

  const allowed = nextStatusesFor(role, inquiry.status);
  const canSubmit = allowed.includes('submitted');
  const canClose = allowed.includes('closed');

  const run = async (key: string, fn: () => Promise<Inquiry>) => {
    setBusy(key);
    setError(null);
    try {
      onChange(await fn());
      setClosing(false);
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  };

  const appt = inquiry.confirmedAppointment;

  return (
    <View style={{ gap: spacing.xl }}>
      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" tone="subtle">REFERENCE {inquiry.reference}</AppText>
        <AppText variant="title">{specialtyName(inquiry.specialtyId)}</AppText>
        <StatusPill status={inquiry.status} closedReason={inquiry.closedReason} />
        <AppText tone="muted">{STATUS_DESCRIPTIONS[inquiry.status]}</AppText>
      </View>

      {NEXT_STEPS[inquiry.status] ? (
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }}>
          <AppText variant="smallStrong" tone="primary">NEXT STEP</AppText>
          <AppText>{NEXT_STEPS[inquiry.status]}</AppText>
        </Card>
      ) : null}

      <Section title="Appointment">
        {appt ? (
          <Card>
            <View style={styles.row}>
              <Ionicons name="calendar" size={18} color={colors.success} importantForAccessibility="no" />
              <AppText variant="bodyStrong" style={{ flex: 1 }}>
                Confirmed {appt.kind === 'video_consultation' ? 'video consultation' : 'in-person consultation'}
              </AppText>
            </View>
            <AppText>{formatDateTime(appt.startsAt, appt.timeZone)} (hospital time)</AppText>
            <AppText tone="muted">{formatDateTime(appt.startsAt, tz)} (your time)</AppText>
            <AppText variant="small" tone="subtle">
              Confirmed by the {appt.confirmedBy === 'hospital' ? 'hospital' : 'MedT coordinator'}.
            </AppText>
          </Card>
        ) : (
          <AppText tone="muted">No appointment has been confirmed. Proposed times are not bookings.</AppText>
        )}
      </Section>

      {inquiry.confirmedTravel.length ? (
        <Section title="Confirmed travel arrangements">
          {inquiry.confirmedTravel.map((t, i) => (
            <Card key={i}>
              <AppText>{t.summary}</AppText>
            </Card>
          ))}
        </Section>
      ) : null}

      <Section title="Details">
        <Card>
          <Detail label="Hospitals" value={inquiry.hospitalIds.length ? hospitals : 'None selected'} />
          <Detail label="Coordinator help" value={inquiry.requestCoordinatorAssistance ? 'Requested' : 'Not requested'} />
          <Detail label="Travel" value={TIMEFRAME_LABELS[inquiry.travelTimeframe]} />
          <Detail label="Trip help asked for" value={inquiry.tripHelp?.length ? inquiry.tripHelp.map((t) => TRIP_HELP_LABELS[t].label).join(', ') : 'None'} />
          <Detail label="Language" value={inquiry.contact.preferredLanguage} />
          <Detail label="Contact" value={`${inquiry.contact.fullName} · prefers ${CONTACT_LABEL[inquiry.contact.preferredContactMethod]}`} />
          <Detail label="Question" value={inquiry.inquiryText} />
          <Detail
            label="Consent"
            value={
              inquiry.brokerConsent
                ? `Recorded by broker (${inquiry.brokerConsent.method.replace(/_/g, ' ')}) on ${formatDateTime(inquiry.brokerConsent.obtainedAt, tz)}`
                : inquiry.patientConsent
                  ? `Given on ${formatDateTime(inquiry.patientConsent.consentedAt, tz)} · coordinators ${inquiry.patientConsent.shareWithCoordinator ? 'may' : 'may not'} read the inquiry`
                  : 'Not recorded'
            }
          />
        </Card>
      </Section>

      {inquiry.coordinatorContact ? (
        <Section title="Your coordinator">
          <Card>
            <AppText variant="bodyStrong">{inquiry.coordinatorContact.name}</AppText>
            <AppText>{inquiry.coordinatorContact.email}</AppText>
            <AppText>{inquiry.coordinatorContact.phone}</AppText>
            <AppText variant="small" tone="subtle">{inquiry.coordinatorContact.hours}</AppText>
          </Card>
        </Section>
      ) : null}

      {error ? <Notice tone="danger" title={error.title} body={error.body} /> : null}

      <View style={{ gap: spacing.sm }}>
        {canSubmit ? (
          <Button
            label={inquiry.status === 'draft' ? 'Submit inquiry' : 'Resubmit'}
            loading={busy === 'submit'}
            onPress={() => run('submit', () => repo.changeInquiryStatus(inquiry.id, { toStatus: 'submitted' }))}
          />
        ) : null}
        {inquiry.status === 'closed' && inquiry.closedReason === 'visit_completed' && role === 'patient' ? (
          <Button label="Share feedback about your visit" icon="star-outline" onPress={() => router.push({ pathname: '/review/[inquiryId]', params: { inquiryId: inquiry.id } })} />
        ) : null}
        {canClose && !closing ? <Button label="Withdraw inquiry" variant="danger" onPress={() => setClosing(true)} /> : null}
        {closing ? (
          <Card>
            <ChipGroup
              label="Why are you closing this inquiry?"
              options={closedReasonsFor(role).map((r) => ({ value: r, label: CLOSED_REASON_LABELS[r] }))}
              value={reason}
              onChange={setReason}
            />
            <View style={styles.row}>
              <Button label="Keep open" variant="ghost" onPress={() => setClosing(false)} />
              <Button
                label="Close inquiry"
                variant="danger"
                disabled={!reason}
                loading={busy === 'close'}
                onPress={() => reason && run('close', () => repo.changeInquiryStatus(inquiry.id, { toStatus: 'closed', closedReason: reason }))}
              />
            </View>
          </Card>
        ) : null}
      </View>

      {repo.mode === 'demo' && repo.simulateHospitalProgress && inquiry.status !== 'closed' && inquiry.status !== 'draft' ? (
        <Card style={{ borderStyle: 'dashed', borderColor: colors.accent, borderWidth: 1 }}>
          <AppText variant="smallStrong" tone="accent">DEMO CONTROL</AppText>
          <AppText variant="small" tone="muted">
            Simulates the next coordinator or hospital action so you can see how this screen changes. Not part of the real product.
          </AppText>
          <Button
            label="Simulate next hospital step"
            variant="secondary"
            loading={busy === 'sim'}
            onPress={() => run('sim', () => repo.simulateHospitalProgress!(inquiry.id))}
          />
        </Card>
      ) : null}

      <Section title="Activity" subtitle={`Every change, who made it and when (shown in ${tz}).`}>
        <Timeline events={inquiry.timeline} timeZone={tz} />
      </Section>

      <AppText variant="small" tone="subtle">
        Status meanings: {Object.values(STATUS_LABELS).join(' · ')}.
      </AppText>
    </View>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ gap: 2, paddingVertical: spacing.xs }}>
      <AppText variant="caption" tone="subtle">{label.toUpperCase()}</AppText>
      <AppText>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
});
