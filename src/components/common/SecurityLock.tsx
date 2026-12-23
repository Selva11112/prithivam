import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Platform,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAppStore } from '../../store/useAppStore';
import { LuxuryIcon } from './LuxuryIcon';
import { darkTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

export const SecurityLock: React.FC = () => {
  const { isAppLocked, verifyPin, setAppLocked } = useAppStore();
  const [pinInput, setPinInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const attemptBiometric = async () => {
    if (Platform.OS === 'web') return;

    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      if (!hasHardware) return;

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!isEnrolled) return;

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Prithivam Vault',
        fallbackLabel: 'Use Passcode',
        cancelLabel: 'Cancel',
      });

      if (result && result.success) {
        safeNotification();
        setAppLocked(false);
        setPinInput('');
        setErrorMsg('');
      }
    } catch (err) {
      // Biometrics unavailable or cancelled in Expo Go - graceful fallback to PIN
      console.log('Biometric unavailable, using PIN fallback:', err);
    }
  };

  const handleKeyPress = (num: string) => {
    safeImpact();
    if (pinInput.length < 4) {
      const updated = pinInput + num;
      setPinInput(updated);
      setErrorMsg('');

      if (updated.length === 4) {
        const isValid = verifyPin(updated);
        if (isValid) {
          safeNotification();
          setPinInput('');
          setErrorMsg('');
        } else {
          safeNotification();
          setErrorMsg('Incorrect PIN. Default is 1234');
          setTimeout(() => setPinInput(''), 600);
        }
      }
    }
  };

  const handleDelete = () => {
    safeImpact();
    setPinInput((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  if (!isAppLocked) return null;

  return (
    <Modal visible={isAppLocked} animationType="fade" transparent={false}>
      <View style={styles.container}>
        <View style={styles.headerArea}>
          <View style={styles.iconRing}>
            <LuxuryIcon name="lock" size={32} focused />
          </View>
          <Text style={styles.brandTitle}>PRITHIVAM</Text>
          <Text style={styles.subtitle}>Private Couples Vault</Text>
          <Text style={styles.prompt}>Enter your 4-digit PIN</Text>
        </View>

        {/* Pin Dots */}
        <View style={styles.dotsRow}>
          {[0, 1, 2, 3].map((index) => {
            const isFilled = index < pinInput.length;
            return (
              <View
                key={index}
                style={[
                  styles.dot,
                  isFilled ? styles.dotFilled : styles.dotEmpty,
                ]}
              />
            );
          })}
        </View>

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        {/* Keypad */}
        <View style={styles.keypad}>
          {[['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['bio', '0', 'del']].map(
            (row, rIdx) => (
              <View key={rIdx} style={styles.keypadRow}>
                {row.map((item) => {
                  if (item === 'bio') {
                    if (Platform.OS === 'web') {
                      return <View key={item} style={styles.keyButtonPlaceholder} />;
                    }
                    return (
                      <TouchableOpacity
                        key={item}
                        style={styles.keyButton}
                        onPress={attemptBiometric}
                      >
                        <LuxuryIcon name="sparkle" size={24} strokeColor="#D9B978" />
                      </TouchableOpacity>
                    );
                  }
                  if (item === 'del') {
                    return (
                      <TouchableOpacity
                        key={item}
                        style={styles.keyButton}
                        onPress={handleDelete}
                      >
                        <Text style={styles.delKeyText}>⌫</Text>
                      </TouchableOpacity>
                    );
                  }
                  return (
                    <TouchableOpacity
                      key={item}
                      style={styles.keyButton}
                      onPress={() => handleKeyPress(item)}
                    >
                      <Text style={styles.numberKeyText}>{item}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkTheme.bgOuter,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop:
      Platform.OS === 'web'
        ? ('calc(48px + env(safe-area-inset-top, 0px))' as any)
        : 70,
    paddingBottom:
      Platform.OS === 'web'
        ? ('calc(32px + env(safe-area-inset-bottom, 0px))' as any)
        : 70,
    paddingHorizontal: 24,
  },
  headerArea: {
    alignItems: 'center',
  },
  iconRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    borderColor: 'rgba(217, 185, 120, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(217, 185, 120, 0.08)',
    marginBottom: 16,
  },
  brandTitle: {
    fontSize: 24,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 4,
    color: darkTheme.gold,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: darkTheme.textMuted,
    letterSpacing: 1,
    marginBottom: 16,
  },
  prompt: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: darkTheme.textMain,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 16,
    marginVertical: 10,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  dotEmpty: {
    borderColor: 'rgba(217, 185, 120, 0.3)',
    backgroundColor: 'transparent',
  },
  dotFilled: {
    borderColor: darkTheme.gold,
    backgroundColor: darkTheme.gold,
    shadowColor: darkTheme.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  errorText: {
    color: darkTheme.coral,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  keypad: {
    width: '100%',
    maxWidth: 320,
    gap: 16,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  keyButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.15)',
    backgroundColor: 'rgba(20, 20, 29, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyButtonPlaceholder: {
    width: 72,
    height: 72,
  },
  numberKeyText: {
    fontSize: 26,
    color: darkTheme.textMain,
    fontFamily: 'Inter_500Medium',
  },
  delKeyText: {
    fontSize: 20,
    color: darkTheme.textMuted,
  },
});
