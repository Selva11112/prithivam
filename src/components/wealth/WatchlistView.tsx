import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { useAppStore } from '../../store/useAppStore';
import { useWealthStore } from '../../store/useWealthStore';
import { darkTheme, lightTheme, typography } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface WatchlistViewProps {
  onOpenAddHoldingPrefill: (prefill: { name: string; ticker: string }) => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  onOpenAddHoldingPrefill,
}) => {
  const { themeMode } = useAppStore();
  const { watchlist, quotes, addToWatchlist, removeFromWatchlist } =
    useWealthStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [newTicker, setNewTicker] = useState('');
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    const t = newTicker.trim().toUpperCase();
    if (!t) return;
    await addToWatchlist({
      ticker: t,
      name: newName.trim() || t,
      tag: 'Custom',
    });
    safeNotification();
    setNewTicker('');
    setNewName('');
    setAdding(false);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: theme.textMuted }]}>
          WATCHLIST ({watchlist.length})
        </Text>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            safeImpact();
            setAdding((prev) => !prev);
          }}
          style={[styles.addBtn, { borderColor: theme.gold }]}
        >
          <Text style={[styles.addBtnText, { color: theme.gold }]}>
            {adding ? 'Close' : '+ Add Ticker'}
          </Text>
        </TouchableOpacity>
      </View>

      {adding && (
        <View
          style={[
            styles.addCard,
            {
              borderColor: theme.borderGold,
              backgroundColor: 'rgba(20, 20, 29, 0.85)',
            },
          ]}
        >
          <TextInput
            value={newTicker}
            onChangeText={setNewTicker}
            autoCapitalize="characters"
            placeholder="Ticker (e.g. RELIANCE.NS, AAPL)"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { color: theme.textMain, borderColor: theme.borderGold },
            ]}
          />
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder="Display Name (optional)"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              { color: theme.textMain, borderColor: theme.borderGold },
            ]}
          />
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleAdd}
            style={[styles.saveBtn, { backgroundColor: theme.gold }]}
          >
            <Text style={styles.saveBtnText}>Add to Watchlist</Text>
          </TouchableOpacity>
        </View>
      )}

      <View
        style={[
          styles.listCard,
          {
            borderColor: theme.borderGold,
            backgroundColor:
              themeMode === 'dark'
                ? 'rgba(20, 20, 29, 0.78)'
                : 'rgba(255, 255, 255, 0.92)',
          },
        ]}
      >
        {watchlist.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              Your watchlist is empty. Tap + Add Ticker to track stocks or ETFs.
            </Text>
          </View>
        ) : (
          watchlist.map((item, idx) => {
            const q = quotes[item.ticker];
            const price = q?.price ?? 0;
            const pct = q?.dayChangePct ?? 0;
            const isUp = pct >= 0;
            const isUS = !item.ticker.endsWith('.NS') && !item.ticker.endsWith('.BO') && !item.ticker.startsWith('^') && !/^\d+$/.test(item.ticker);

            return (
              <View
                key={item.ticker}
                style={[
                  styles.row,
                  idx < watchlist.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: 'rgba(217, 185, 120, 0.14)',
                  },
                ]}
              >
                <View style={styles.leftCol}>
                  <Text
                    numberOfLines={1}
                    style={[styles.name, { color: theme.textMain }]}
                  >
                    {item.name}
                  </Text>
                  <Text style={[styles.tickerSub, { color: theme.textMuted }]}>
                    {item.ticker} · {item.tag}
                  </Text>
                </View>

                <View style={styles.priceCol}>
                  <Text
                    style={[
                      styles.price,
                      { color: theme.textMain },
                      typography.tabularNums,
                    ]}
                  >
                    {price > 0
                      ? `${isUS ? '$' : '₹'}${price.toFixed(2)}`
                      : 'Loading…'}
                  </Text>
                  <Text
                    style={[
                      styles.pct,
                      { color: isUp ? '#34D399' : '#FB7185' },
                      typography.tabularNums,
                    ]}
                  >
                    {isUp ? '+' : ''}
                    {pct.toFixed(2)}%
                  </Text>
                </View>

                <View style={styles.actions}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      onOpenAddHoldingPrefill({
                        name: item.name,
                        ticker: item.ticker,
                      })
                    }
                    style={[styles.buyBtn, { borderColor: theme.gold }]}
                  >
                    <Text style={[styles.buyBtnText, { color: theme.gold }]}>
                      + Hold
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => {
                      safeImpact();
                      removeFromWatchlist(item.ticker);
                    }}
                    style={styles.removeBtn}
                  >
                    <Text style={{ color: theme.textMuted, fontSize: 15 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  title: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  addBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  addCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  saveBtn: {
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#0A0A0F',
    fontSize: 13.5,
    fontWeight: '700',
  },
  listCard: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  emptyBox: {
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 8,
  },
  leftCol: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: '600',
  },
  tickerSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  priceCol: {
    alignItems: 'flex-end',
    marginRight: 4,
  },
  price: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  pct: {
    fontSize: 11,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  buyBtn: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  buyBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  removeBtn: {
    padding: 6,
  },
});
