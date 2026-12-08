import { router, useLocalSearchParams } from 'expo-router';
import { tripHelpSchema, type TripHelp } from '@medt/shared';
import { DemoBanner } from '@/components/DemoBanner';
import { Screen } from '@/components/Screen';
import { ErrorState, LoadingState } from '@/components/States';
import { messageFor } from '@/data';
import { ConsultationRequestForm } from '@/features/request/ConsultationRequestForm';
import { useAsync } from '@/hooks/useAsync';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useApp } from '@/state/AppProvider';

export default function RequestScreen() {
  const params = useLocalSearchParams<{ hospitalIds?: string; tripHelp?: string }>();
  const initialTripHelp = (params.tripHelp ?? '').split(',').filter((t): t is TripHelp => tripHelpSchema.safeParse(t).success);
  const initialIds = params.hospitalIds ? params.hospitalIds.split(',').filter(Boolean) : [];
  const { repo, savedIds, search, ensurePatientSession, session } = useApp();
  const { isOffline } = useNetworkStatus();

  // Candidates: hospitals passed in, plus saved ones the patient may add.
  const candidateIds = [...new Set([...initialIds, ...savedIds])];
  const candidates = useAsync(
    async () => (await Promise.all(candidateIds.map((id) => repo.getHospital(id).then((r) => r.hospital)))),
    [repo, candidateIds.join(',')],
  );
  // Signed-in patients get their saved profile filled in (they can still edit it here).
  const profile = useAsync(
    () => (session?.role === 'patient' ? repo.getMyProfile().catch(() => null) : Promise.resolve(null)),
    [repo, session?.userId],
  );

  if ((candidates.status === 'loading' && !candidates.data) || (profile.status === 'loading' && profile.data === undefined)) {
    return (
      <Screen>
        <LoadingState label="Preparing your inquiry" />
      </Screen>
    );
  }
  if (candidates.status === 'error' || !candidates.data) {
    return (
      <Screen>
        <ErrorState {...messageFor(candidates.error)} onAction={candidates.reload} />
      </Screen>
    );
  }

  const firstSpecialty = search.specialtyId ?? candidates.data.find((h) => initialIds.includes(h.id))?.specialtyIds[0];

  return (
    <Screen>
      {repo.mode === 'demo' ? <DemoBanner compact /> : null}
      <ConsultationRequestForm
        candidates={candidates.data}
        initialHospitalIds={initialIds}
        initialSpecialtyId={firstSpecialty}
        initialTimeframe={search.timeframe}
        initialTripHelp={initialTripHelp}
        initialContact={profile.data ?? undefined}
        isOffline={isOffline}
        onSubmit={async (input) => {
          await ensurePatientSession();
          const inquiry = await repo.submitConsultationRequest(input);
          router.replace({ pathname: '/request/confirmation', params: { id: inquiry.id } });
        }}
      />
    </Screen>
  );
}
