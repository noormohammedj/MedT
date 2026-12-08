import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Screen } from '@/components/Screen';
import { EmptyState } from '@/components/States';
import { useApp } from '@/state/AppProvider';

/**
 * Hides admin screens from anyone who is not signed in as the listings team.
 * This is a convenience only: the server checks the admin role on every call.
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const { session, sessionReady } = useApp();
  if (!sessionReady) return null;
  if (session?.role !== 'admin') {
    return (
      <Screen>
        <EmptyState
          icon="lock-closed-outline"
          title="For the MedT team only"
          body="Sign in with a MedT listings team account to review hospital listings."
          actionLabel="Go to sign-in"
          onAction={() => router.replace('/sign-in')}
        />
      </Screen>
    );
  }
  return <>{children}</>;
}
