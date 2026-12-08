import { router } from 'expo-router';
import { View } from 'react-native';
import { MAX_HOSPITALS_PER_INQUIRY } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { HospitalCard } from '@/components/HospitalCard';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { messageFor } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { useApp } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

export default function SavedScreen() {
  const { repo, savedIds, savedError } = useApp();
  const hospitals = useAsync(() => Promise.all(savedIds.map((id) => repo.getHospital(id).then((r) => r.hospital))), [repo, savedIds.join(',')]);

  return (
    <Screen>
      {savedError ? <Notice tone="danger" title={savedError} /> : null}
      {savedIds.length === 0 ? (
        <EmptyState
          icon="bookmark-outline"
          title="No saved hospitals yet"
          body="Tap the bookmark on any hospital to compare it later. Saved hospitals stay on this phone."
          actionLabel="Explore hospitals"
          onAction={() => router.push('/search')}
        />
      ) : hospitals.status === 'loading' && !hospitals.data ? (
        <LoadingState label="Loading saved hospitals" />
      ) : hospitals.status === 'error' ? (
        <ErrorState {...messageFor(hospitals.error)} onAction={hospitals.reload} />
      ) : (
        <View style={{ gap: spacing.md }}>
          <AppText tone="muted">You can send one inquiry to up to {MAX_HOSPITALS_PER_INQUIRY} hospitals.</AppText>
          <Button
            label={`Ask ${Math.min(savedIds.length, MAX_HOSPITALS_PER_INQUIRY)} saved hospital${savedIds.length === 1 ? '' : 's'}`}
            icon="chatbox-ellipses-outline"
            onPress={() => router.push({ pathname: '/request', params: { hospitalIds: savedIds.slice(0, MAX_HOSPITALS_PER_INQUIRY).join(',') } })}
          />
          {hospitals.data?.map((h) => (
            <HospitalCard key={h.id} hospital={h} onPress={() => router.push({ pathname: '/hospital/[id]', params: { id: h.id } })} />
          ))}
        </View>
      )}
    </Screen>
  );
}
