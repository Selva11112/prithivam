import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Path,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Circle,
  G,
} from 'react-native-svg';

export type LuxuryIconName =
  | 'pulse'
  | 'chat'
  | 'calendar'
  | 'spend'
  | 'wealth'
  | 'camera'
  | 'sparkle'
  | 'heart'
  | 'heart-filled'
  | 'pin'
  | 'pin-filled'
  | 'lock'
  | 'plus'
  | 'close'
  | 'arrow-left'
  | 'chevron-right'
  | 'clock'
  | 'trending'
  | 'image'
  | 'smile'
  | 'rotate'
  | 'trash'
  | 'bell';

interface LuxuryIconProps {
  name: LuxuryIconName;
  size?: number;
  focused?: boolean;
  strokeColor?: string;
  fillColor?: string;
  hasHalo?: boolean;
}

export const LuxuryIcon: React.FC<LuxuryIconProps> = ({
  name,
  size = 24,
  focused = false,
  strokeColor,
  fillColor,
  hasHalo = false,
}) => {
  const gradientId = `luxGrad-${name}-${focused ? 'act' : 'inact'}-${Math.random().toString(36).substr(2, 4)}`;
  const haloId = `haloGrad-${Math.random().toString(36).substr(2, 4)}`;

  const stroke = strokeColor
    ? strokeColor
    : focused
    ? `url(#${gradientId})`
    : 'rgba(247, 245, 240, 0.45)';

  const fill = fillColor
    ? fillColor
    : focused
    ? 'rgba(217, 185, 120, 0.18)'
    : 'none';

  const strokeWidth = 1.6;

  const renderIconPaths = () => {
    switch (name) {
      case 'pulse':
        return (
          <G>
            <Path
              d="M3 12h4.5l3-7.5 4 15 3.5-9.5 2 3.5H21"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            {focused && (
              <Circle
                cx="14.5"
                cy="19.5"
                r="1.5"
                fill="#F3D9A4"
              />
            )}
          </G>
        );

      case 'chat':
        return (
          <G>
            <Path
              d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Path
              d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"
              stroke={stroke}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </G>
        );

      case 'calendar':
        return (
          <G>
            <Path
              d="M19 4H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Path
              d="M16 2v4M8 2v4M3 10h18"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Circle cx="12" cy="15" r="1.5" fill={focused ? '#E5A5A5' : stroke} />
          </G>
        );

      case 'spend':
        return (
          <G>
            {/* Luxury Diamond / Faceted Gem */}
            <Path
              d="M6 3h12l4 6-10 12L2 9l4-6z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Path
              d="M2 9h20M10 21l-4-12 6-6 6 6-4 12"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );

      case 'wealth':
        return (
          <G>
            {/* Luxury Crown Vault / Ascendant Pillars */}
            <Path
              d="M3 21h18M5 21V10l3 2 4-6 4 6 3-2v11M9 21V14M15 21V14"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Circle cx="12" cy="4" r="1.5" fill={focused ? '#F3D9A4' : stroke} />
          </G>
        );

      case 'camera':
        return (
          <G>
            <Path
              d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Circle
              cx="12"
              cy="13"
              r="4"
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
          </G>
        );

      case 'sparkle':
        return (
          <Path
            d="M12 2l2.4 6.8L21 12l-6.6 3.2L12 22l-2.4-6.8L3 12l6.6-3.2L12 2z"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={fill}
          />
        );

      case 'heart':
        return (
          <Path
            d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'heart-filled':
        return (
          <Path
            d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"
            stroke="#FB7185"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#FB7185"
          />
        );

      case 'pin':
        return (
          <Path
            d="M16 3l5 5-2.5 2.5 1 5-4.5-4.5-4 4V20l-1 1-1-1v-4.5l-4.5-4.5 5 1L16 3z"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        );

      case 'pin-filled':
        return (
          <Path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"
            stroke="#F3D9A4"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="#D9B978"
          />
        );

      case 'lock':
        return (
          <G>
            <Path
              d="M7 11V7a5 5 0 0110 0v4"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Path
              d="M5 11h14a2 2 0 012 2v7a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a2 2 0 012-2z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              fill={fill}
            />
            <Circle cx="12" cy="16" r="1.5" fill={stroke} />
          </G>
        );

      case 'plus':
        return (
          <Path
            d="M12 5v14M5 12h14"
            stroke={stroke}
            strokeWidth={strokeWidth * 1.2}
            strokeLinecap="round"
          />
        );

      case 'close':
        return (
          <Path
            d="M18 6L6 18M6 6l12 12"
            stroke={stroke}
            strokeWidth={strokeWidth * 1.2}
            strokeLinecap="round"
          />
        );

      case 'arrow-left':
        return (
          <Path
            d="M19 12H5M12 19l-7-7 7-7"
            stroke={stroke}
            strokeWidth={strokeWidth * 1.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );

      case 'chevron-right':
        return (
          <Path
            d="M9 18l6-6-6-6"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );

      case 'clock':
        return (
          <G>
            <Circle
              cx="12"
              cy="12"
              r="9"
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <Path
              d="M12 7v5l3 3"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          </G>
        );

      case 'trending':
        return (
          <G>
            <Path
              d="M23 6l-9.5 9.5-5-5L1 18"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M17 6h6v6"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );

      case 'image':
        return (
          <G>
            <Path
              d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
            <Circle cx="8.5" cy="8.5" r="1.5" fill={stroke} />
            <Path
              d="M21 15l-5-5L5 21"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );

      case 'smile':
        return (
          <G>
            <Circle cx="12" cy="12" r="9" stroke={stroke} strokeWidth={strokeWidth} />
            <Path
              d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          </G>
        );

      case 'rotate':
        return (
          <Path
            d="M21.5 2v6h-6M21.34 15.57a10 10 0 11-.57-8.38l5.67-5.19"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );

      case 'trash':
        return (
          <G>
            <Path
              d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
        );

      case 'bell':
        return (
          <G>
            <Path
              d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill={fill}
            />
          </G>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      {hasHalo && focused && (
        <View style={[StyleSheet.absoluteFill, styles.haloWrapper]}>
          <Svg width={size * 1.8} height={size * 1.8} viewBox="0 0 40 40">
            <Defs>
              <RadialGradient id={haloId} cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#D9B978" stopOpacity="0.35" />
                <Stop offset="60%" stopColor="#D9B978" stopOpacity="0.12" />
                <Stop offset="100%" stopColor="#D9B978" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Circle cx="20" cy="20" r="18" fill={`url(#${haloId})`} />
          </Svg>
        </View>
      )}

      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        <Defs>
          <LinearGradient
            id={gradientId}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <Stop offset="0%" stopColor="#F3D9A4" />
            <Stop offset="50%" stopColor="#D9B978" />
            <Stop offset="100%" stopColor="#E5A5A5" />
          </LinearGradient>
        </Defs>
        {renderIconPaths()}
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  haloWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    top: -8,
  },
});
