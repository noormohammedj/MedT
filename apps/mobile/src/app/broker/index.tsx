import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { INQUIRY_STATUSES, STATUS_LABELS, type InquiryStatus } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipGroup } from '@/components/ChipGroup';
import { InquiryCard } from '@/components/InquiryCard';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { useApp } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

export default function BrokerLeads() {
  const { repo, session, sessionReady, signOut } = useApp();
  const isBroker = session?.role === 'broker';
  const leads = useAsync(async () => (isBroker ? repo.listBrokerInquiries() : []), [repo, isBroker, session?.userId]);
  const terms = useAsync(async () => (isBroker ? repo.getReferralTerms() : null), [repo, isBroker]);
  const [filter, setFilter] = useState<InquiryStatus>();
  const { reload } = leads;
  useFocusEffect(useCallback(() => reload(), [reload]));

  if (!sessionReady) return <Screen><LoadingState /></Screen>;
  // UX guard only. The API enforces broker role and lead ownership on every request.
  if (!isBroker) return <Redirect href="/broker/sign-in" />;

  const shown = (leads.data ?? []).filter((l) => !filter || l.status === filter);

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <AppText variant="small" tone="muted" style={{ flex: 1 }}>
          Signed in as {session.displayName}. You see only leads you created.
        </AppText>
        <Button label="Sign out" variant="ghost" onPress={async () => { await signOut(); router.replace('/broker/sign-in'); }} />
      </View>
      <Button label="New patient inquiry" icon="add" onPress={() => router.push('/broker/new')} />

      <ChipGroup
        label="Filter by status"
        options={INQUIRY_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
        value={filter}
        onChange={setFilter}
        allowClear
        scroll
      />

      {leads.status === 'loading' && !leads.data ? <LoadingState label="Loading leads" /> : null}
      {leads.status === 'error' ? <ErrorState {...messageFor(leads.error)} onAction={leads.reload} /> : null}
      {leads.data && shown.length === 0 ? (
        <EmptyState
          icon="briefcase-outline"
          title={filter ? 'No leads with this status' : 'No leads yet'}
          body={filter ? 'Clear the filter to see all your leads.' : 'Create an inquiry once your patient has given consent.'}
        />
      ) : null}
      {shown.map((l) => (
        <InquiryCard key={l.id} item={l} showInitials onPress={() => router.push({ pathname: '/broker/[id]', params: { id: l.id } })} />
      ))}

      <Card>
        <AppText variant="bodyStrong">Referral arrangement</AppText>
        {terms.status === 'error' ? (
          <AppText tone="danger">Couldn't load your partner terms.</AppText>
        ) : terms.data ? (
          <>
            <AppText variant="small" tone="muted">{terms.data.summary}</AppText>
            {terms.data.termsDocumentRef ? <AppText variant="small">Terms reference: {terms.data.termsDocumentRef}</AppText> : null}
          </>
        ) : (
          <AppText variant="small" tone="subtle">Loading…</AppText>
        )}
      </Card>
    </Screen>
  );
}
