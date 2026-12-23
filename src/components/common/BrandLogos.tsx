import React from 'react';
import { View, StyleSheet, Text } from 'react-native';
import Svg, {
  Path,
  Rect,
  Circle,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

export type BrandAppKey =
  | 'rapido'
  | 'uber'
  | 'ola'
  | 'irctc'
  | 'metro'
  | 'redbus'
  | 'swiggy'
  | 'zomato'
  | 'toing'
  | 'instamart'
  | 'blinkit'
  | 'zepto'
  | 'flipkart_min'
  | 'amazon_now'
  | 'movies'
  | 'dining_out';

export interface BrandMeta {
  key: BrandAppKey;
  name: string;
  category: 'Travel' | 'Online Food' | 'Quick Groceries' | 'Outings & Dining';
  bgColor: string;
}

export const BRAND_REGISTRY: Record<BrandAppKey, BrandMeta> = {
  rapido: { key: 'rapido', name: 'Rapido', category: 'Travel', bgColor: '#F9D342' },
  uber: { key: 'uber', name: 'Uber', category: 'Travel', bgColor: '#000000' },
  ola: { key: 'ola', name: 'Ola', category: 'Travel', bgColor: '#1A1A1A' },
  irctc: { key: 'irctc', name: 'IRCTC Train', category: 'Travel', bgColor: '#0A2540' },
  metro: { key: 'metro', name: 'Namma Metro', category: 'Travel', bgColor: '#581C87' },
  redbus: { key: 'redbus', name: 'redBus', category: 'Travel', bgColor: '#D84E55' },
  swiggy: { key: 'swiggy', name: 'Swiggy', category: 'Online Food', bgColor: '#FC8019' },
  zomato: { key: 'zomato', name: 'Zomato', category: 'Online Food', bgColor: '#E23744' },
  toing: { key: 'toing', name: 'Toing', category: 'Online Food', bgColor: '#7C3AED' },
  instamart: { key: 'instamart', name: 'Instamart', category: 'Quick Groceries', bgColor: '#FF5200' },
  blinkit: { key: 'blinkit', name: 'Blinkit', category: 'Quick Groceries', bgColor: '#F8CB46' },
  zepto: { key: 'zepto', name: 'Zepto', category: 'Quick Groceries', bgColor: '#5B21B6' },
  flipkart_min: { key: 'flipkart_min', name: 'Flipkart Min', category: 'Quick Groceries', bgColor: '#2874F0' },
  amazon_now: { key: 'amazon_now', name: 'Amazon Now', category: 'Quick Groceries', bgColor: '#232F3E' },
  movies: { key: 'movies', name: 'Movies', category: 'Outings & Dining', bgColor: '#261230' },
  dining_out: { key: 'dining_out', name: 'Dining Out', category: 'Outings & Dining', bgColor: '#331B1E' },
};

interface BrandLogoProps {
  appKey: BrandAppKey;
  size?: number;
  rounded?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  appKey,
  size = 36,
  rounded = true,
}) => {
  const meta = BRAND_REGISTRY[appKey] || BRAND_REGISTRY.swiggy;
  const borderRadius = rounded ? size * 0.28 : 0;

  const renderVector = () => {
    switch (appKey) {
      case 'rapido':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M13 2L3 14h7l-2 8 11-12h-7l3-8z"
              fill="#18181B"
            />
          </Svg>
        );

      case 'uber':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M12 4a8 8 0 100 16 8 8 0 000-16zm-1 4h2v5.5a2.5 2.5 0 01-5 0V8h2v5.5a.5.5 0 001 0V8z"
              fill="#FFFFFF"
            />
          </Svg>
        );

      case 'ola':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="8" fill="#84C225" />
            <Circle cx="12" cy="12" r="4.5" fill="#1A1A1A" />
            <Circle cx="12" cy="12" r="2" fill="#84C225" />
          </Svg>
        );

      case 'irctc':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Rect x="4" y="3" width="16" height="15" rx="3" fill="#D32F2F" />
            <Circle cx="8" cy="14" r="1.5" fill="#FFFFFF" />
            <Circle cx="16" cy="14" r="1.5" fill="#FFFFFF" />
            <Rect x="7" y="6" width="10" height="5" rx="1" fill="#FFFFFF" />
            <Path d="M7 18l-2 3M17 18l2 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </Svg>
        );

      case 'metro':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="9" stroke="#A855F7" strokeWidth="2.5" fill="none" />
            <Path d="M8 8l4 8 4-8" stroke="#34D399" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <Circle cx="12" cy="12" r="1.5" fill="#F3D9A4" />
          </Svg>
        );

      case 'redbus':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Rect x="4" y="5" width="16" height="12" rx="2" fill="#FFFFFF" />
            <Circle cx="8" cy="17" r="2" fill="#FFFFFF" />
            <Circle cx="16" cy="17" r="2" fill="#FFFFFF" />
            <Rect x="6" y="8" width="5" height="4" fill="#D84E55" />
            <Rect x="13" y="8" width="5" height="4" fill="#D84E55" />
          </Svg>
        );

      case 'swiggy':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M12 2C8.5 2 6 4.8 6 8.5c0 4.8 6 12.5 6 12.5s6-7.7 6-12.5C18 4.8 15.5 2 12 2zm0 8.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z"
              fill="#FFFFFF"
            />
            <Path d="M12 7.5v2.5l2 1" stroke="#FC8019" strokeWidth="1.5" strokeLinecap="round" />
          </Svg>
        );

      case 'zomato':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M6 7h12l-8 10h8"
              stroke="#FFFFFF"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        );

      case 'toing':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Circle cx="12" cy="12" r="8" stroke="#F3D9A4" strokeWidth="2" fill="none" />
            <Path d="M12 6v6l4 2" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
          </Svg>
        );

      case 'instamart':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M5 8h14l-1.5 12h-11L5 8z"
              fill="#FFFFFF"
            />
            <Path d="M9 8V6a3 3 0 016 0v2" stroke="#FFFFFF" strokeWidth="2" fill="none" />
            <Circle cx="12" cy="14" r="2.5" fill="#FF5200" />
          </Svg>
        );

      case 'blinkit':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M7 4v16h6a5 5 0 000-10 4 4 0 00-6-6z"
              fill="#0C831F"
            />
            <Circle cx="13" cy="14" r="2" fill="#F8CB46" />
          </Svg>
        );

      case 'zepto':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M7 6h10L7 18h10"
              stroke="#FF3366"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path d="M12 2l2 4-4 2 3 4" stroke="#F3D9A4" strokeWidth="1.5" strokeLinecap="round" />
          </Svg>
        );

      case 'flipkart_min':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M6 4h12l-2 16H8L6 4z"
              fill="#FFE11B"
            />
            <Path
              d="M10 8h4M10 12h3M10 16h2"
              stroke="#2874F0"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </Svg>
        );

      case 'amazon_now':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path
              d="M5 15c4 3 10 3 14 0"
              stroke="#FF9900"
              strokeWidth="2.5"
              strokeLinecap="round"
              fill="none"
            />
            <Path d="M17 14l2 2-3 1" fill="#FF9900" />
            <Circle cx="12" cy="8" r="3" fill="#FFFFFF" />
          </Svg>
        );

      case 'movies':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Rect x="3" y="5" width="18" height="14" rx="2" stroke="#D9B978" strokeWidth="2" fill="none" />
            <Path d="M3 9h18M3 15h18M8 5v4M16 5v4M8 15v4M16 15v4" stroke="#D9B978" strokeWidth="1.5" />
          </Svg>
        );

      case 'dining_out':
        return (
          <Svg width={size * 0.65} height={size * 0.65} viewBox="0 0 24 24">
            <Path d="M7 3v7a2 2 0 002 2v9M7 3a2 2 0 004 0M7 7h4" stroke="#E5A5A5" strokeWidth="1.6" strokeLinecap="round" />
            <Path d="M16 3v18M16 3c2 0 3 1.5 3 4s-1.5 4-3 4" stroke="#E5A5A5" strokeWidth="1.6" strokeLinecap="round" />
          </Svg>
        );

      default:
        return null;
    }
  };

  return (
    <View
      style={[
        styles.logoWrapper,
        {
          width: size,
          height: size,
          backgroundColor: meta.bgColor,
          borderRadius,
        },
      ]}
    >
      {renderVector()}
    </View>
  );
};

const styles = StyleSheet.create({
  logoWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
});
