import React, { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { darkTheme } from '../src/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(() => {
      router.replace('/');
    }, 30);
    return () => clearTimeout(t);
  }, []);

  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={darkTheme.gold} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: '#050508',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
