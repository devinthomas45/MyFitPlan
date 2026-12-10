/**
 * Tactile feedback helpers. Haptics are unavailable on web / some devices,
 * so failures are ignored rather than surfaced.
 */
import { Platform, Vibration } from 'react-native';
import * as Haptics from 'expo-haptics';

export function tapFeedback() {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

export function restDoneFeedback() {
  if (Platform.OS === 'web') return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  Vibration.vibrate([0, 300, 150, 300]);
}
