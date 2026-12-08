import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import type { Inquiry } from '@medt/shared';
import { Screen } from '@/components/Screen';
import { ErrorState, LoadingState } from '@/components/States';
import { messageFor } from '@/data';
import { InquiryDetail } from '@/features/inquiry/InquiryDetail';
import { useAsync } from '@/hooks/useAsync';
import { useApp } from '@/state/AppProvider';

export default function BrokerLeadDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { repo } = useApp();
  const state = useAsync(() => repo.getInquiry(id), [repo, id]);
  // Local updates (status changes) replace the loaded copy without a refetch.
  const [updated, setInquiry] = useState<Inquiry>();
  const inquiry = updated ?? state.data;

  if (state.status === 'error') return <Screen><ErrorState {...messageFor(state.error)} onAction={state.reload} /></Screen>;
  if (!inquiry) return <Screen><LoadingState label="Loading lead" /></Screen>;
  return (
    <Screen>
      <InquiryDetail inquiry={inquiry} role="broker" onChange={setInquiry} />
    </Screen>
  );
}
