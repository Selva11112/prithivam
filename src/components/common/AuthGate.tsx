import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
} from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import {
  supabase,
  isSupabaseConfigured,
  getPartnerRoleForEmail,
} from '../../lib/supabase';
import { useAccountStore } from '../../store/useAccountStore';
import { useAppStore } from '../../store/useAppStore';
import { useDietStore } from '../../store/useDietStore';
import { darkTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface AuthGateProps {
  children: React.ReactNode;
}

function syncPartnerContextForEmail(email: string) {
  const role = getPartnerRoleForEmail(email);
  useAppStore.getState().setCurrentUser(email);
  useDietStore.getState().setActivePartner(role);
  useAccountStore.getState().updateAccountPrefs({
    displayName: role === 'Girlfriend' ? 'Prithu' : 'Selva',
    partnerNickname: role === 'Girlfriend' ? 'Selva' : 'Prithu',
    accentPalette: role === 'Girlfriend' ? 'rose' : 'champagne',
  });
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const { rememberMe, updateAccountPrefs } = useAccountStore();

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [isForgotMode, setIsForgotMode] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [authSuccess, setAuthSuccess] = useState<string>('');
  const [authSubmitting, setAuthSubmitting] = useState<boolean>(false);
  const [offlineOverride, setOfflineOverride] = useState<boolean>(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) {
      setIsAuthenticated(true);
      setIsLoading(false);
      return;
    }

    let isMounted = true;

    const checkSession = async () => {
      try {
        const sessionResult = await Promise.race([
          supabase.auth.getSession(),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Session check timeout')), 3000)
          ),
        ]);
        const {
          data: { session },
        } = sessionResult;
        if (isMounted) {
          if (session?.user?.email) {
            syncPartnerContextForEmail(session.user.email);
            setIsAuthenticated(true);
          }
          setIsLoading(false);
        }
      } catch {
        if (isMounted) setIsLoading(false);
      }
    };

    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user?.email) {
          syncPartnerContextForEmail(session.user.email);
          setIsAuthenticated(true);
          setAuthError('');
        } else {
          setIsAuthenticated(false);
        }
      }
    );

    return () => {
      isMounted = false;
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const handleSignIn = async () => {
    safeImpact();
    setAuthError('');
    setAuthSuccess('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !password) {
      setAuthError('Please enter both your email and password.');
      safeNotification();
      return;
    }

    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const msg = error.message || 'Invalid credentials.';
        setAuthError(
          msg.toLowerCase().includes('querying schema')
            ? 'Unable to verify credentials right now. Please try again.'
            : msg
        );
        safeNotification();
      } else {
        safeNotification();
        syncPartnerContextForEmail(trimmedEmail);
        useAppStore.getState().initializeStore();
        setIsAuthenticated(true);
      }
    } catch {
      setAuthError('Unable to reach Prithivam servers. Check your connection.');
      safeNotification();
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    safeImpact();
    setAuthError('');
    setAuthSuccess('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setAuthError('Enter your partner email above to receive a reset link.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail);
      if (error) {
        setAuthError(error.message || 'Could not send reset email.');
      } else {
        safeNotification();
        setAuthSuccess(`Password reset instructions sent to ${trimmedEmail}.`);
      }
    } catch {
      setAuthError('Network error while sending reset email.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (isAuthenticated || offlineOverride) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <View style={styles.spinnerBox}>
          <ActivityIndicator size="large" color={darkTheme.gold} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      {/* Ambient Radial Champagne Glow */}
      <View style={styles.ambientGlow} pointerEvents="none">
        <Svg width="100%" height="340" viewBox="0 0 400 340">
          <Defs>
            <RadialGradient id="champagneGlow" cx="50%" cy="35%" r="55%">
              <Stop offset="0%" stopColor="#D9B978" stopOpacity="0.24" />
              <Stop offset="55%" stopColor="#E5A5A5" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#050508" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="200" cy="120" r="190" fill="url(#champagneGlow)" />
        </Svg>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Interlocking Rings Monogram & Wordmark */}
        <View style={styles.brandHeader}>
          <Svg width={68} height={44} viewBox="0 0 68 44">
            <Circle
              cx={26}
              cy={22}
              r={15}
              stroke="#D9B978"
              strokeWidth={1.6}
              fill="rgba(217, 185, 120, 0.06)"
            />
            <Circle
              cx={42}
              cy={22}
              r={15}
              stroke="#E5A5A5"
              strokeWidth={1.6}
              fill="rgba(229, 165, 165, 0.05)"
            />
          </Svg>
          <Text style={styles.wordmark}>Prithivam</Text>
          <View style={styles.subtitlePill}>
            <Text style={styles.subtitleText}>
              PRITHIVISHREE &amp; SELVAMANNAN · PRIVATE SANCTUARY
            </Text>
          </View>
        </View>

        {/* Frosted Glass Login Card */}
        <View style={styles.card}>
          {!isForgotMode ? (
            <>
              <Text style={styles.label}>PARTNER EMAIL</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                ]}
                placeholder="you@gmail.com"
                placeholderTextColor={darkTheme.textMuted}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!authSubmitting}
              />

              <Text style={styles.label}>PASSWORD</Text>
              <View
                style={[
                  styles.passwordWrap,
                  focusedField === 'password' && styles.inputFocused,
                ]}
              >
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter your passphrase"
                  placeholderTextColor={darkTheme.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  secureTextEntry={!showPassword}
                  editable={!authSubmitting}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword((v) => !v)}
                  style={styles.eyeBtn}
                >
                  <Text style={styles.eyeText}>{showPassword ? 'Hide' : 'Show'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.rememberRow}>
                <Text style={styles.rememberLabel}>Remember Me</Text>
                <Switch
                  value={rememberMe}
                  onValueChange={(v) => updateAccountPrefs({ rememberMe: v })}
                  trackColor={{ false: '#262634', true: 'rgba(217, 185, 120, 0.45)' }}
                  thumbColor={rememberMe ? darkTheme.gold : '#9A98A6'}
                />
              </View>

              {authError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{authError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.primaryBtn, authSubmitting && styles.btnDisabled]}
                onPress={handleSignIn}
                disabled={authSubmitting}
                activeOpacity={0.85}
              >
                {authSubmitting ? (
                  <ActivityIndicator size="small" color="#050508" />
                ) : (
                  <Text style={styles.primaryBtnText}>Enter Prithivam</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  setIsForgotMode(true);
                  setAuthError('');
                  setAuthSuccess('');
                }}
                style={styles.linkBtn}
              >
                <Text style={styles.linkText}>Forgot password?</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.forgotTitle}>Reset Sanctuary Passphrase</Text>
              <Text style={styles.label}>PARTNER EMAIL</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                ]}
                placeholder="you@gmail.com"
                placeholderTextColor={darkTheme.textMuted}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!authSubmitting}
              />

              {authError ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{authError}</Text>
                </View>
              ) : null}

              {authSuccess ? (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>{authSuccess}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.primaryBtn, authSubmitting && styles.btnDisabled]}
                onPress={handleResetPassword}
                disabled={authSubmitting}
                activeOpacity={0.85}
              >
                {authSubmitting ? (
                  <ActivityIndicator size="small" color="#050508" />
                ) : (
                  <Text style={styles.primaryBtnText}>Send Reset Link</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  safeImpact();
                  setIsForgotMode(false);
                  setAuthError('');
                  setAuthSuccess('');
                }}
                style={styles.linkBtn}
              >
                <Text style={styles.linkText}>← Back to Sign In</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            onPress={() => {
              safeImpact();
              setOfflineOverride(true);
            }}
            style={styles.offlineBtn}
          >
            <Text style={styles.offlineText}>Use Local Mock Data (Offline Mode)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    width: '100%',
    minHeight: Platform.OS === 'web' ? ('100dvh' as any) : undefined,
    backgroundColor: '#050508',
    justifyContent: 'center',
    alignItems: 'center',
  },
  spinnerBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  root: {
    flex: 1,
    width: '100%',
    minHeight: Platform.OS === 'web' ? ('100dvh' as any) : undefined,
    backgroundColor: '#050508',
  },
  ambientGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop:
      Platform.OS === 'web'
        ? ('calc(28px + env(safe-area-inset-top, 0px))' as any)
        : 32,
    paddingBottom:
      Platform.OS === 'web'
        ? ('calc(48px + env(safe-area-inset-bottom, 0px))' as any)
        : 48,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  wordmark: {
    fontSize: 38,
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: '#F3D9A4',
    letterSpacing: 2,
    marginTop: 8,
  },
  subtitlePill: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.28)',
    backgroundColor: 'rgba(20, 20, 29, 0.7)',
  },
  subtitleText: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    color: '#D9B978',
    letterSpacing: 1.8,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'rgba(20, 20, 29, 0.88)',
    borderRadius: 24,
    padding: 22,
    paddingBottom: 28,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
  },
  forgotTitle: {
    fontSize: 18,
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: '#F3D9A4',
    marginBottom: 6,
  },
  label: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: '#9A98A6',
    letterSpacing: 1.2,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(10, 10, 15, 0.75)',
    paddingHorizontal: 14,
    color: '#F7F5F0',
    fontSize: 16,
  },
  inputFocused: {
    borderColor: '#D9B978',
  },
  passwordWrap: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(10, 10, 15, 0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: '#F7F5F0',
    fontSize: 16,
  },
  eyeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  eyeText: {
    color: '#D9B978',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  rememberRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  rememberLabel: {
    color: '#9A98A6',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  errorBox: {
    marginTop: 14,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(251, 113, 133, 0.35)',
    backgroundColor: 'rgba(251, 113, 133, 0.12)',
  },
  errorText: {
    color: '#FB7185',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  successBox: {
    marginTop: 14,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.35)',
    backgroundColor: 'rgba(52, 211, 153, 0.12)',
  },
  successText: {
    color: '#34D399',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  primaryBtn: {
    marginTop: 18,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#D9B978',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  primaryBtnText: {
    color: '#050508',
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.4,
  },
  linkBtn: {
    marginTop: 14,
    alignItems: 'center',
    paddingVertical: 4,
  },
  linkText: {
    color: '#D9B978',
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
  },
  offlineBtn: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 6,
  },
  offlineText: {
    color: '#9A98A6',
    fontSize: 11,
    textDecorationLine: 'underline',
  },
});
