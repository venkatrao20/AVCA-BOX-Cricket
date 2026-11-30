import Constants from 'expo-constants';
import { Platform } from 'react-native';

const API_PORT = 5000;

/**
 * Resolves the API base URL:
 * 1. EXPO_PUBLIC_API_URL from mobile/.env (use this for a deployed backend)
 * 2. Otherwise the LAN IP of the computer running `expo start` (works in Expo Go on a real phone)
 * 3. Android emulator fallback: 10.0.2.2 points to the host machine
 */
const resolveApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');

  const hostUri = Constants.expoConfig?.hostUri; // e.g. "192.168.1.10:8081"
  const host = hostUri?.split(':')[0];
  if (host) return `http://${host}:${API_PORT}/api`;

  return Platform.OS === 'android' ? `http://10.0.2.2:${API_PORT}/api` : `http://localhost:${API_PORT}/api`;
};

export const API_URL = resolveApiUrl();
