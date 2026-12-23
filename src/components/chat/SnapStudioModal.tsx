import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LuxuryIcon } from '../common/LuxuryIcon';
import { darkTheme } from '../../theme/tokens';
import { safeImpact, safeNotification } from '../../utils/haptics';

interface SnapStudioModalProps {
  visible: boolean;
  onClose: () => void;
  onSendSnap: (snapUri: string, caption?: string) => void;
}

type FilterPreset = 'Normal' | 'Gold' | 'Rose' | 'Noir';

interface EmojiCategory {
  title: string;
  items: string[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    title: 'Love',
    items: ['❤️', '💖', '✨', '🌹', '🥂', '💌', '💍'],
  },
  {
    title: 'Faces',
    items: ['🥰', '😍', '😘', '😇', '🥺', '🤩', '😋'],
  },
  {
    title: 'Fun',
    items: ['🎉', '🍾', '🍓', '🏖️', '✈️', '💃', '🎂'],
  },
  {
    title: 'Gestures',
    items: ['🫶', '🤝', '💋', '✌️', '🤞', '🫰', '🔥'],
  },
];

export const SnapStudioModal: React.FC<SnapStudioModalProps> = ({
  visible,
  onClose,
  onSendSnap,
}) => {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterPreset>('Normal');
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [caption, setCaption] = useState<string>('');
  const [stampedEmojis, setStampedEmojis] = useState<string[]>([]);
  const [activeEmojiCategory, setActiveEmojiCategory] = useState<string>('Love');
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const libraryInputRef = useRef<HTMLInputElement | null>(null);

  const handleWebFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (imageUri && imageUri.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(imageUri);
        } catch {}
      }
      const objectUrl = URL.createObjectURL(file);
      setImageUri(objectUrl);
    }
    event.target.value = '';
  };

  // 1. Launch Native Camera
  const handleLaunchCamera = async () => {
    safeImpact();
    if (Platform.OS === 'web') {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Camera Permission',
          'Prithivam needs access to the camera to take luxury snaps.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Camera error:', err);
    }
  };

  // 2. Launch Photo Library / Files
  const handleLaunchLibrary = async () => {
    safeImpact();
    if (Platform.OS === 'web') {
      libraryInputRef.current?.click();
      return;
    }
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Photo Library Permission',
          'Prithivam needs access to photos to select couple moments.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 5],
        quality: 0.9,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setImageUri(result.assets[0].uri);
      }
    } catch (err) {
      console.warn('Library error:', err);
    }
  };

  // Rotate 90 degrees
  const handleRotate = () => {
    safeImpact();
    setRotationAngle((prev) => (prev + 90) % 360);
  };

  // Cycle Zoom (1.0x, 1.1x, 1.2x, 1.3x, 1.4x)
  const handleZoom = () => {
    safeImpact();
    setZoomScale((prev) => {
      const next = parseFloat((prev + 0.1).toFixed(1));
      return next > 1.4 ? 1.0 : next;
    });
  };

  // Add Emoji Stamp
  const handleAddEmoji = (emoji: string) => {
    safeImpact();
    setStampedEmojis((prev) => [...prev, emoji]);
  };

  const handleClearEmojis = () => {
    safeImpact();
    setStampedEmojis([]);
  };

  // Send Snap safely across iOS Expo Go, Android and Web
  const handleSend = async () => {
    if (!imageUri) return;
    safeNotification();
    setIsCapturing(true);

    try {
      onSendSnap(imageUri, caption.trim() || undefined);
      handleClose();
    } catch (err) {
      console.warn('Error sending snap:', err);
      onSendSnap(imageUri, caption.trim() || undefined);
      handleClose();
    } finally {
      setIsCapturing(false);
    }
  };

  const handleClose = () => {
    if (Platform.OS === 'web' && imageUri && imageUri.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(imageUri);
      } catch {}
    }
    setImageUri(null);
    setActiveFilter('Normal');
    setRotationAngle(0);
    setZoomScale(1.0);
    setCaption('');
    setStampedEmojis([]);
    onClose();
  };

  // Filter Overlay Styles
  const getFilterOverlay = () => {
    switch (activeFilter) {
      case 'Gold':
        return { backgroundColor: 'rgba(217, 185, 120, 0.22)' };
      case 'Rose':
        return { backgroundColor: 'rgba(229, 165, 165, 0.25)' };
      case 'Noir':
        return { backgroundColor: 'rgba(5, 5, 8, 0.45)' };
      default:
        return {};
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {Platform.OS === 'web' && (
          <>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={handleWebFileChange}
            />
            <input
              ref={libraryInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleWebFileChange}
            />
          </>
        )}
        {/* Top Action Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={handleClose} style={styles.circleBtn}>
            <LuxuryIcon name="close" size={18} strokeColor="#F7F5F0" />
          </TouchableOpacity>
          <Text style={styles.studioTitle}>SNAP STUDIO</Text>
          {imageUri ? (
            <TouchableOpacity
              onPress={handleSend}
              disabled={isCapturing}
              style={styles.sendHeaderBtn}
            >
              {isCapturing ? (
                <ActivityIndicator size="small" color="#050508" />
              ) : (
                <Text style={styles.sendHeaderText}>Send Snap</Text>
              )}
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {/* Main Canvas Area */}
        {!imageUri ? (
          <View style={styles.pickerChooser}>
            <View style={styles.chooserIcon}>
              <LuxuryIcon name="camera" size={48} focused />
            </View>
            <Text style={styles.chooserTitle}>Capture a Romantic Snap</Text>
            <Text style={styles.chooserDesc}>
              Snap a live camera moment or pick an aesthetic couple photo from your gallery.
            </Text>

            <View style={styles.chooserActions}>
              <TouchableOpacity
                onPress={handleLaunchCamera}
                style={[styles.chooserBtn, styles.primaryChooserBtn]}
              >
                <LuxuryIcon name="camera" size={20} strokeColor="#050508" />
                <Text style={styles.primaryBtnText}>Open Native Camera</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleLaunchLibrary}
                style={[styles.chooserBtn, styles.secondaryChooserBtn]}
              >
                <LuxuryIcon name="image" size={20} strokeColor="#D9B978" />
                <Text style={styles.secondaryBtnText}>Select from Gallery</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.editorContent}
          >
            {/* ViewShot Capture Target */}
            <View style={styles.canvasContainer}>
              <View
                collapsable={false}
                style={styles.canvasWrapper}
              >
                <Image
                  source={{ uri: imageUri }}
                  style={[
                    styles.capturedImage,
                    {
                      transform: [
                        { rotate: `${rotationAngle}deg` },
                        { scale: zoomScale },
                      ],
                    },
                  ]}
                  resizeMode="cover"
                />

                {/* Filter Tint Overlay */}
                <View style={[StyleSheet.absoluteFill, getFilterOverlay()]} />

                {/* Stamped Emojis Layer */}
                {stampedEmojis.length > 0 && (
                  <View style={styles.emojisOverlay}>
                    {stampedEmojis.map((emoji, idx) => (
                      <Text key={idx} style={styles.stampedEmojiText}>
                        {emoji}
                      </Text>
                    ))}
                  </View>
                )}

                {/* Caption Overlay */}
                {caption ? (
                  <View style={styles.captionOverlay}>
                    <Text style={styles.captionText}>{caption}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Quick Controls: Rotate & Zoom */}
            <View style={styles.toolsRow}>
              <TouchableOpacity
                onPress={handleRotate}
                style={styles.toolPill}
              >
                <LuxuryIcon name="rotate" size={16} strokeColor="#D9B978" />
                <Text style={styles.toolLabel}>Rotate ({rotationAngle}°)</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleZoom} style={styles.toolPill}>
                <Text style={styles.zoomText}>🔍 {zoomScale.toFixed(1)}x</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleClearEmojis}
                style={styles.toolPill}
              >
                <LuxuryIcon name="trash" size={14} strokeColor="#FB7185" />
                <Text style={[styles.toolLabel, { color: '#FB7185' }]}>
                  Clear Emojis
                </Text>
              </TouchableOpacity>
            </View>

            {/* Caption Input */}
            <View style={styles.captionInputWrapper}>
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Write a sweet caption..."
                placeholderTextColor="rgba(247, 245, 240, 0.4)"
                style={styles.captionInput}
              />
            </View>

            {/* Filter Presets */}
            <Text style={styles.sectionHeader}>LUXURY FILTERS</Text>
            <View style={styles.filtersRow}>
              {(['Normal', 'Gold', 'Rose', 'Noir'] as FilterPreset[]).map(
                (filter) => {
                  const isSel = activeFilter === filter;
                  return (
                    <TouchableOpacity
                      key={filter}
                      onPress={() => {
                        safeImpact();
                        setActiveFilter(filter);
                      }}
                      style={[
                        styles.filterButton,
                        isSel && styles.filterButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterButtonText,
                          isSel && styles.filterButtonTextActive,
                        ]}
                      >
                        {filter}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </View>

            {/* Categorized Emoji Picker */}
            <View style={styles.emojiSectionHeader}>
              <Text style={styles.sectionHeader}>STAMP EMOJIS</Text>
              <View style={styles.emojiCatTabs}>
                {EMOJI_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.title}
                    onPress={() => setActiveEmojiCategory(cat.title)}
                    style={[
                      styles.catTab,
                      activeEmojiCategory === cat.title && styles.catTabActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.catTabText,
                        activeEmojiCategory === cat.title &&
                          styles.catTabTextActive,
                      ]}
                    >
                      {cat.title}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Current Emoji Row */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.emojiRow}
            >
              {EMOJI_CATEGORIES.find(
                (c) => c.title === activeEmojiCategory
              )?.items.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  onPress={() => handleAddEmoji(emoji)}
                  style={styles.emojiButton}
                >
                  <Text style={styles.emojiText}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: darkTheme.bgOuter,
    paddingTop:
      Platform.OS === 'web'
        ? ('calc(16px + env(safe-area-inset-top, 0px))' as any)
        : Platform.OS === 'ios'
          ? 50
          : 20,
    paddingBottom:
      Platform.OS === 'web'
        ? ('env(safe-area-inset-bottom, 0px)' as any)
        : 0,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(217, 185, 120, 0.15)',
  },
  studioTitle: {
    fontSize: 16,
    fontFamily: 'CormorantGaramond_600SemiBold',
    letterSpacing: 2,
    color: darkTheme.gold,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
    backgroundColor: 'rgba(20, 20, 29, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendHeaderBtn: {
    backgroundColor: darkTheme.gold,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 18,
  },
  sendHeaderText: {
    color: '#050508',
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  pickerChooser: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  chooserIcon: {
    marginBottom: 20,
  },
  chooserTitle: {
    fontSize: 22,
    fontFamily: 'CormorantGaramond_600SemiBold',
    color: darkTheme.textMain,
    textAlign: 'center',
    marginBottom: 8,
  },
  chooserDesc: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: darkTheme.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 28,
  },
  chooserActions: {
    width: '100%',
    gap: 12,
  },
  chooserBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: 26,
    gap: 10,
  },
  primaryChooserBtn: {
    backgroundColor: darkTheme.gold,
  },
  primaryBtnText: {
    color: '#050508',
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  secondaryChooserBtn: {
    borderWidth: 1,
    borderColor: darkTheme.gold,
    backgroundColor: 'rgba(20, 20, 29, 0.6)',
  },
  secondaryBtnText: {
    color: darkTheme.goldBright,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
  },
  editorContent: {
    paddingBottom: 40,
  },
  canvasContainer: {
    padding: 16,
    alignItems: 'center',
  },
  canvasWrapper: {
    width: 290,
    height: 360,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1.5,
    borderColor: darkTheme.gold,
    backgroundColor: '#000',
  },
  capturedImage: {
    width: '100%',
    height: '100%',
  },
  emojisOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 8,
    alignContent: 'flex-start',
  },
  stampedEmojiText: {
    fontSize: 32,
  },
  captionOverlay: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    backgroundColor: 'rgba(5, 5, 8, 0.75)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.3)',
  },
  captionText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    textAlign: 'center',
  },
  toolsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  toolPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
    backgroundColor: 'rgba(20, 20, 29, 0.7)',
  },
  toolLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: darkTheme.textMain,
  },
  zoomText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: darkTheme.goldBright,
  },
  captionInputWrapper: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  captionInput: {
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.25)',
    backgroundColor: 'rgba(20, 20, 29, 0.65)',
    paddingHorizontal: 14,
    color: darkTheme.textMain,
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
  },
  sectionHeader: {
    fontSize: 10,
    fontFamily: 'Inter_600SemiBold',
    color: darkTheme.textMuted,
    letterSpacing: 1.5,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  filtersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterButton: {
    flex: 1,
    marginHorizontal: 3,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.65)',
    alignItems: 'center',
  },
  filterButtonActive: {
    borderColor: darkTheme.gold,
    backgroundColor: 'rgba(217, 185, 120, 0.18)',
  },
  filterButtonText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: darkTheme.textMuted,
  },
  filterButtonTextActive: {
    color: darkTheme.goldBright,
    fontFamily: 'Inter_600SemiBold',
  },
  emojiSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 20,
  },
  emojiCatTabs: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 6,
  },
  catTab: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  catTabActive: {
    backgroundColor: 'rgba(217, 185, 120, 0.2)',
  },
  catTabText: {
    fontSize: 10,
    fontFamily: 'Inter_400Regular',
    color: darkTheme.textMuted,
  },
  catTabTextActive: {
    color: darkTheme.goldBright,
    fontFamily: 'Inter_600SemiBold',
  },
  emojiRow: {
    paddingHorizontal: 20,
    gap: 8,
  },
  emojiButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(217, 185, 120, 0.2)',
    backgroundColor: 'rgba(20, 20, 29, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: {
    fontSize: 22,
  },
});
