import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { ErrorState, LoadingState } from '@/components/States';
import { messageFor } from '@/data';
import { BrokerInquiryForm } from '@/features/broker/BrokerInquiryForm';
import { useAsync } from '@/hooks/useAsync';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useApp } from '@/state/AppProvider';

export default function NewBrokerInquiry() {
  const { repo } = useApp();
  const { isOffline } = useNetworkStatus();
  const hospitals = useAsync(() => repo.searchHospitals({}), [repo]);

  if (hospitals.status === 'loading' && !hospitals.data) return <Screen><LoadingState /></Screen>;
  if (hospitals.status === 'error' || !hospitals.data) return <Screen><ErrorState {...messageFor(hospitals.error)} onAction={hospitals.reload} /></Screen>;

  return (
    <Screen>
      <BrokerInquiryForm
        hospitals={hospitals.data}
        isOffline={isOffline}
        onSubmit={async (input) => {
          const inquiry = await repo.createBrokerInquiry(input);
          router.replace({ pathname: '/broker/[id]', params: { id: inquiry.id } });
        }}
      />
    </Screen>
  );
}
