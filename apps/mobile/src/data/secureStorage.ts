import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Keychain (iOS) / Keystore-backed (Android) storage for tokens and small
 * preferences. On web there is no secure store, so values live in memory only
 * for the session. Never store inquiry text or health details here.
 */
const memory = new Map<string, string>();
const isWeb = Platform.OS === 'web';

export const secureStorage = {
  async get(key: string): Promise<string | null> {
    if (isWeb) return memory.get(key) ?? null;
    return SecureStore.getItemAsync(key);
  },
  async set(key: string, value: string): Promise<void> {
    if (isWeb) {
      memory.set(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
  },
  async remove(key: string): Promise<void> {
    if (isWeb) {
      memory.delete(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

export const STORAGE_KEYS = {
  token: 'medt.auth.token',
  session: 'medt.auth.session',
  saved: 'medt.saved.hospitals',
  displayCurrency: 'medt.pref.currency',
} as const;
