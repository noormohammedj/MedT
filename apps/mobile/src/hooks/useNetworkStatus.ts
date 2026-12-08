import { useNetInfo } from '@react-native-community/netinfo';
import { useDemoControls } from '@/state/DemoControls';

/** Offline when the OS says so, or when the demo "simulate offline" switch is on. */
export function useNetworkStatus() {
  const net = useNetInfo();
  const { simulateOffline } = useDemoControls();
  const isOffline = simulateOffline || net.isConnected === false;
  return { isOffline };
}
