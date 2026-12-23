import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Modal,
  Dimensions,
} from 'react-native';
import { safeImpact } from '../../utils/haptics';
import { ChatMessage } from '../../types';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { darkTheme, lightTheme } from '../../theme/tokens';
import { useAppStore } from '../../store/useAppStore';

interface MessageBubbleProps {
  message: ChatMessage;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const { toggleHeartMessage, togglePinMessage, themeMode } = useAppStore();
  const theme = themeMode === 'dark' ? darkTheme : lightTheme;

  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const isMe = message.sender === 'me';

  const handleHeart = () => {
    safeImpact();
    toggleHeartMessage(message.id);
  };

  const handlePin = () => {
    safeImpact();
    togglePinMessage(message.id);
  };

  return (
    <View
      style={[
        styles.rowWrapper,
        isMe ? styles.rowMe : styles.rowPartner,
      ]}
    >
      <View
        style={[
          styles.bubbleContainer,
          isMe ? styles.bubbleMe : styles.bubblePartner,
          {
            borderColor: message.isPinned
              ? theme.gold
              : theme.borderGold,
          },
        ]}
      >
        {/* Pinned Tag */}
        {message.isPinned && (
          <View style={styles.pinnedBadge}>
            <LuxuryIcon name="pin-filled" size={10} />
            <Text style={[styles.pinnedText, { color: theme.goldBright }]}>
              PINNED
            </Text>
          </View>
        )}

        {/* Snap Image (if present) */}
        {message.snapUri ? (
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setIsZoomOpen(true)}
            style={styles.snapWrapper}
          >
            <Image
              source={{ uri: message.snapUri }}
              style={styles.snapImage}
              resizeMode="cover"
            />
            <View style={styles.expandPill}>
              <Text style={styles.expandText}>Tap to zoom</Text>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* Message Text */}
        {message.text ? (
          <Text
            style={[
              styles.messageText,
              {
                color: isMe
                  ? '#050508'
                  : theme.textMain,
              },
            ]}
          >
            {message.text}
          </Text>
        ) : null}

        {/* Footer: Timestamp & Action Buttons */}
        <View style={styles.footerRow}>
          <Text
            style={[
              styles.timestamp,
              {
                color: isMe ? 'rgba(5, 5, 8, 0.6)' : theme.textMuted,
              },
            ]}
          >
            {message.timestamp}
          </Text>

          <View style={styles.actions}>
            {/* Pin Toggle */}
            <TouchableOpacity onPress={handlePin} style={styles.actionBtn}>
              <Text style={styles.actionGlyph}>
                {message.isPinned ? '★' : '☆'}
              </Text>
            </TouchableOpacity>

            {/* Heart Reaction Toggle */}
            <TouchableOpacity onPress={handleHeart} style={styles.actionBtn}>
              <Text
                style={[
                  styles.actionGlyph,
                  message.isHearted && { color: theme.coral },
                ]}
              >
                {message.isHearted ? '♥' : '♡'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Full Screen Image Zoom Modal */}
      {message.snapUri && (
        <Modal
          visible={isZoomOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsZoomOpen(false)}
        >
          <View style={styles.zoomModal}>
            <TouchableOpacity
              style={styles.closeZoomBtn}
              onPress={() => setIsZoomOpen(false)}
            >
              <LuxuryIcon name="close" size={20} strokeColor="#FFFFFF" />
            </TouchableOpacity>

            <Image
              source={{ uri: message.snapUri }}
              style={styles.zoomedImage}
              resizeMode="contain"
            />

            {message.text ? (
              <View style={styles.zoomedCaption}>
                <Text style={styles.zoomedCaptionText}>{message.text}</Text>
              </View>
            ) : null}
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  rowWrapper: {
    marginVertical: 5,
    paddingHorizontal: 16,
    flexDirection: 'row',
  },
  rowMe: {
    justifyContent: 'flex-end',
  },
  rowPartner: {
    justifyContent: 'flex-start',
  },
  bubbleContainer: {
    maxWidth: '82%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 12,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  bubbleMe: {
    backgroundColor: '#D9B978', // Gold background for sender
    borderBottomRightRadius: 4,
  },
  bubblePartner: {
    backgroundColor: 'rgba(22, 22, 32, 0.92)',
    borderBottomLeftRadius: 4,
  },
  pinnedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 6,
  },
  pinnedText: {
    fontSize: 9,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
  },
  snapWrapper: {
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 8,
    width: 220,
    height: 260,
    backgroundColor: '#000',
  },
  snapImage: {
    width: '100%',
    height: '100%',
  },
  expandPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  expandText: {
    color: '#FFF',
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
  },
  messageText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    gap: 12,
  },
  timestamp: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    padding: 2,
  },
  actionGlyph: {
    fontSize: 14,
    color: 'rgba(247, 245, 240, 0.7)',
  },
  zoomModal: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeZoomBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  zoomedImage: {
    width: SCREEN_WIDTH * 0.9,
    height: SCREEN_HEIGHT * 0.7,
  },
  zoomedCaption: {
    position: 'absolute',
    bottom: 50,
    backgroundColor: 'rgba(20, 20, 29, 0.85)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.3)',
  },
  zoomedCaptionText: {
    color: '#FFF',
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
});
