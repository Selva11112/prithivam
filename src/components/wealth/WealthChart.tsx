import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { safeImpact } from '../../utils/haptics';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { useAppStore } from '../../store/useAppStore';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type TimeFrame = '1D' | '1W' | '1M' | '6M' | '1Y' | 'ALL';

interface ChartDataPoint {
  timeframe: TimeFrame;
  curve: string;
  fill: string;
  growth: string;
  points: { cx: number; cy: number }[];
}

const TIMEFRAME_DATA: Record<TimeFrame, ChartDataPoint> = {
  '1D': {
    timeframe: '1D',
    growth: '+1.42% Today',
    curve: 'M 10 70 Q 70 85, 130 55 T 220 40 T 310 18',
    fill: 'M 10 70 Q 70 85, 130 55 T 220 40 T 310 18 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 70 }, { cx: 130, cy: 55 }, { cx: 220, cy: 40 }, { cx: 310, cy: 18 }],
  },
  '1W': {
    timeframe: '1W',
    growth: '+3.18% Past Week',
    curve: 'M 10 80 Q 80 40, 150 65 T 230 35 T 310 15',
    fill: 'M 10 80 Q 80 40, 150 65 T 230 35 T 310 15 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 80 }, { cx: 150, cy: 65 }, { cx: 230, cy: 35 }, { cx: 310, cy: 15 }],
  },
  '1M': {
    timeframe: '1M',
    growth: '+6.85% Past Month',
    curve: 'M 10 88 Q 90 75, 160 50 T 240 28 T 310 10',
    fill: 'M 10 88 Q 90 75, 160 50 T 240 28 T 310 10 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 88 }, { cx: 160, cy: 50 }, { cx: 240, cy: 28 }, { cx: 310, cy: 10 }],
  },
  '6M': {
    timeframe: '6M',
    growth: '+14.20% Past 6 Mo',
    curve: 'M 10 92 Q 100 60, 170 68 T 250 25 T 310 8',
    fill: 'M 10 92 Q 100 60, 170 68 T 250 25 T 310 8 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 92 }, { cx: 170, cy: 68 }, { cx: 250, cy: 25 }, { cx: 310, cy: 8 }],
  },
  '1Y': {
    timeframe: '1Y',
    growth: '+22.60% Past Year',
    curve: 'M 10 94 Q 90 85, 160 48 T 245 22 T 310 6',
    fill: 'M 10 94 Q 90 85, 160 48 T 245 22 T 310 6 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 94 }, { cx: 160, cy: 48 }, { cx: 245, cy: 22 }, { cx: 310, cy: 6 }],
  },
  ALL: {
    timeframe: 'ALL',
    growth: '+48.35% All Time',
    curve: 'M 10 96 Q 80 88, 150 42 T 240 18 T 310 4',
    fill: 'M 10 96 Q 80 88, 150 42 T 240 18 T 310 4 L 310 100 L 10 100 Z',
    points: [{ cx: 10, cy: 96 }, { cx: 150, cy: 42 }, { cx: 240, cy: 18 }, { cx: 310, cy: 4 }],
  },
};

export const WealthChart: React.FC = () => {
  const { themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [activeTf, setActiveTf] = useState<TimeFrame>('1M');

  const currentData = TIMEFRAME_DATA[activeTf];
  const chartWidth = Math.min(SCREEN_WIDTH - 64, 320);

  const handleSelectTimeframe = (tf: TimeFrame) => {
    safeImpact();
    setActiveTf(tf);
  };

  return (
    <View style={styles.container}>
      {/* Timeframe Bar */}
      <View style={styles.tfBar}>
        {(['1D', '1W', '1M', '6M', '1Y', 'ALL'] as TimeFrame[]).map((tf) => {
          const isSel = activeTf === tf;
          return (
            <TouchableOpacity
              key={tf}
              onPress={() => handleSelectTimeframe(tf)}
              style={[
                styles.tfPill,
                isSel && {
                  backgroundColor: theme.gold,
                  borderColor: theme.gold,
                },
              ]}
            >
              <Text
                style={[
                  styles.tfText,
                  {
                    color: isSel ? '#050508' : theme.textMuted,
                    fontFamily: isSel ? 'Inter_600SemiBold' : 'Inter_400Regular',
                  },
                ]}
              >
                {tf}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Growth Metric */}
      <View style={styles.growthRow}>
        <View style={[styles.glowDot, { backgroundColor: theme.emerald }]} />
        <Text style={[styles.growthText, { color: theme.emerald }]}>
          {currentData.growth}
        </Text>
      </View>

      {/* SVG Area Chart */}
      <View style={styles.chartCanvas}>
        <Svg width={chartWidth} height={100} viewBox="0 0 320 100">
          <Defs>
            <LinearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#D9B978" stopOpacity="0.45" />
              <Stop offset="70%" stopColor="#D9B978" stopOpacity="0.08" />
              <Stop offset="100%" stopColor="#D9B978" stopOpacity="0" />
            </LinearGradient>
          </Defs>

          {/* Area Fill */}
          <Path d={currentData.fill} fill="url(#chartGrad)" />

          {/* Main Curve */}
          <Path
            d={currentData.curve}
            stroke="#D9B978"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />

          {/* Active Data Points */}
          {currentData.points.map((pt, i) => (
            <Circle
              key={i}
              cx={pt.cx}
              cy={pt.cy}
              r={i === currentData.points.length - 1 ? 4 : 2.5}
              fill={i === currentData.points.length - 1 ? '#F3D9A4' : '#D9B978'}
              stroke="#0A0A0F"
              strokeWidth={1.5}
            />
          ))}
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
    alignItems: 'center',
  },
  tfBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  tfPill: {
    paddingVertical: 5,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  tfText: {
    fontSize: 11,
  },
  growthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  glowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  growthText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    fontVariant: ['tabular-nums'],
  },
  chartCanvas: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
