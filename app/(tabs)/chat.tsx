import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { safeImpact } from '../../src/utils/haptics';
import { useAppStore } from '../../src/store/useAppStore';
import { MessageBubble } from '../../src/components/chat/MessageBubble';
import { QuickReplyChips } from '../../src/components/chat/QuickReplyChips';
import { SnapStudioModal } from '../../src/components/chat/SnapStudioModal';
import { LuxuryIcon } from '../../src/components/common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../src/theme/tokens';

export default function ChatScreen() {
  const { messages, addMessage, presence, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [inputText, setInputText] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [isSnapStudioOpen, setIsSnapStudioOpen] = useState(false);

  const flatListRef = useRef<FlatList>(null);

  const pinnedCount = messages.filter((m) => m.isPinned).length;

  const filteredMessages = showPinnedOnly
    ? messages.filter((m) => m.isPinned)
    : messages;

  useEffect(() => {
    if (filteredMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages.length, showPinnedOnly]);

  const handleSendText = () => {
    if (!inputText.trim()) return;
    safeImpact();
    addMessage(inputText.trim());
    setInputText('');
  };

  const handleQuickReply = (text: string) => {
    addMessage(text);
  };

  const handleSendSnap = (snapUri: string, caption?: string) => {
    addMessage(caption, snapUri);
  };

  const togglePinnedFilter = () => {
    safeImpact();
    setShowPinnedOnly((prev) => !prev);
  };

  return (
    <SafeAreaView
      style={[
        styles.safeArea,
        { backgroundColor: themeMode === 'dark' ? theme.bgOuter : theme.bgApp },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        {/* Fixed Luxury Header */}
        <View
          style={[
            styles.header,
            {
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(10, 10, 15, 0.95)'
                  : 'rgba(250, 247, 242, 0.95)',
              borderBottomColor: theme.borderGold,
            },
          ]}
        >
          <View style={styles.headerInfo}>
            <Text style={[styles.partnerName, { color: theme.gold }]}>
              {presence.partnerName} · My Love
            </Text>
            <View style={styles.statusRow}>
              <View
                style={[styles.activeDot, { backgroundColor: theme.emerald }]}
              />
              <Text style={[styles.activeStatus, { color: theme.textMuted }]}>
                Active now · {presence.partnerStatus}
              </Text>
            </View>
          </View>

          {/* Pinned Messages Toggle Filter */}
          <TouchableOpacity
            onPress={togglePinnedFilter}
            style={[
              styles.pinnedFilterBtn,
              showPinnedOnly && {
                backgroundColor: 'rgba(217, 185, 120, 0.2)',
                borderColor: theme.gold,
              },
            ]}
          >
            <LuxuryIcon
              name={showPinnedOnly ? 'pin-filled' : 'pin'}
              size={14}
              strokeColor={theme.gold}
            />
            <Text
              style={[
                styles.pinnedCountText,
                { color: showPinnedOnly ? theme.goldBright : theme.textMuted },
              ]}
            >
              {pinnedCount}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Message Stream */}
        <FlatList
          ref={flatListRef}
          data={filteredMessages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <MessageBubble message={item} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                {showPinnedOnly
                  ? 'No pinned messages yet. Tap ★ on any message to pin it.'
                  : 'Whisper your first romantic thought...'}
              </Text>
            </View>
          }
        />

        {/* Quick-Reply Chips */}
        <QuickReplyChips onSelect={handleQuickReply} />

        {/* Composer Row (Positioned above floating dock) */}
        <View
          style={[
            styles.composerContainer,
            {
              backgroundColor:
                themeMode === 'dark'
                  ? 'rgba(15, 15, 22, 0.96)'
                  : 'rgba(255, 255, 255, 0.96)',
              borderColor: theme.borderGold,
            },
          ]}
        >
          {/* Camera Button */}
          <TouchableOpacity
            onPress={() => {
              safeImpact();
              setIsSnapStudioOpen(true);
            }}
            style={[
              styles.cameraBtn,
              { backgroundColor: 'rgba(217, 185, 120, 0.12)' },
            ]}
          >
            <LuxuryIcon name="camera" size={20} strokeColor={theme.gold} />
          </TouchableOpacity>

          {/* Text Input */}
          <TextInput
            value={inputText}
            onChangeText={setInputText}
            placeholder="Type a loving whisper..."
            placeholderTextColor={theme.textMuted}
            style={[styles.textInput, { color: theme.textMain }]}
            onSubmitEditing={handleSendText}
            returnKeyType="send"
          />

          {/* Send Button */}
          <TouchableOpacity
            onPress={handleSendText}
            disabled={!inputText.trim()}
            style={[
              styles.sendBtn,
              {
                backgroundColor: inputText.trim()
                  ? theme.gold
                  : 'rgba(217, 185, 120, 0.25)',
              },
            ]}
          >
            <LuxuryIcon
              name="heart"
              size={18}
              strokeColor={inputText.trim() ? '#050508' : theme.textMuted}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Snap Studio Modal */}
      <SnapStudioModal
        visible={isSnapStudioOpen}
        onClose={() => setIsSnapStudioOpen(false)}
        onSendSnap={handleSendSnap}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    paddingTop:
      Platform.OS === 'web'
        ? ('env(safe-area-inset-top, 0px)' as any)
        : Platform.OS === 'android'
          ? 30
          : 0,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerInfo: {
    flexDirection: 'column',
  },
  partnerName: {
    fontSize: 16,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 0.5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  activeStatus: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
  },
  pinnedFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
  },
  pinnedCountText: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
  listContent: {
    paddingVertical: 12,
    paddingBottom: 20,
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom:
      Platform.OS === 'web'
        ? ('calc(94px + env(safe-area-inset-bottom, 0px))' as any)
        : Platform.OS === 'ios'
          ? 96
          : 84, // sit above floating tab bar
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 24,
    borderWidth: 1,
    gap: 8,
  },
  cameraBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    paddingHorizontal: 6,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
