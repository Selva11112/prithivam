import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error) {
    console.warn('Prithivam ErrorBoundary caught:', error);
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  handleSignOut = async () => {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut().catch(() => {});
    }
    this.setState({ hasError: false, errorMessage: '' });
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.root}>
        <View style={styles.card}>
          <Text style={styles.kicker}>PRITHIVAM SANCTUARY</Text>
          <Text style={styles.title}>Session Interrupted</Text>
          <Text style={styles.body}>{this.state.errorMessage}</Text>
          <TouchableOpacity onPress={this.handleRetry} style={styles.primaryBtn}>
            <Text style={styles.primaryTxt}>Retry</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={this.handleSignOut} style={styles.secondaryBtn}>
            <Text style={styles.secondaryTxt}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    minHeight: Platform.OS === 'web' ? ('100dvh' as any) : undefined,
    backgroundColor: '#050508',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#12121A',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.35)',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  kicker: {
    fontSize: 10,
    letterSpacing: 1.5,
    color: '#9A98A6',
    fontWeight: '600',
  },
  title: {
    fontSize: 22,
    color: '#F3D9A4',
    fontWeight: '600',
  },
  body: {
    fontSize: 13,
    color: '#F7F5F0',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 8,
  },
  primaryBtn: {
    width: '100%',
    height: 44,
    borderRadius: 22,
    backgroundColor: '#D9B978',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTxt: {
    color: '#050508',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryBtn: {
    width: '100%',
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryTxt: {
    color: '#D9B978',
    fontSize: 13,
    fontWeight: '500',
  },
});
