import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const safeImpact = (
  style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light
) => {
  if (Platform.OS !== 'web') {
    try {
      Haptics.impactAsync(style);
    } catch {
      // Ignore on unsupported platforms
    }
  }
};

export const safeNotification = (
  type: Haptics.NotificationFeedbackType = Haptics.NotificationFeedbackType.Success
) => {
  if (Platform.OS !== 'web') {
    try {
      Haptics.notificationAsync(type);
    } catch {
      // Ignore on unsupported platforms
    }
  }
};

export const safeSelection = () => {
  if (Platform.OS !== 'web') {
    try {
      Haptics.selectionAsync();
    } catch {
      // Ignore on unsupported platforms
    }
  }
};
