import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { InquiryCard } from '@/components/InquiryCard';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { useApp } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

export default function JourneyScreen() {
  const { repo, session, sessionReady } = useApp();
  const isPatient = session?.role === 'patient';
  const list = useAsync(async () => (isPatient ? repo.listMyInquiries() : []), [repo, isPatient]);
  const { reload } = list;
  useFocusEffect(useCallback(() => reload(), [reload]));

  if (!sessionReady || (list.status === 'loading' && !list.data)) return <Screen><LoadingState label="Loading your journey" /></Screen>;
  if (list.status === 'error') return <Screen><ErrorState {...messageFor(list.error)} onAction={list.reload} /></Screen>;

  if (!list.data || list.data.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="map-outline"
          title="No inquiries yet"
          body="When you send an inquiry to a hospital, you can follow its progress, messages and next steps here."
          actionLabel="Find a hospital"
          onAction={() => router.push('/search')}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={{ gap: spacing.md }}>
        {list.data.map((item) => (
          <InquiryCard key={item.id} item={item} onPress={() => router.push({ pathname: '/journey/[id]', params: { id: item.id } })} />
        ))}
      </View>
    </Screen>
  );
}
