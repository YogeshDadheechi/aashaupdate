import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet, Text, View, FlatList, TouchableOpacity,
  Image, Alert, ToastAndroid, ActivityIndicator, StatusBar,
  Dimensions,
} from 'react-native';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import { APP_URLS } from '../../../utils/network/urls';
import AppBarSecond from '../../drawer/headerAppbar/AppBarSecond';
import { useSelector } from 'react-redux';
import { RootState } from '../../../reduxUtils/store';
import useAxiosHook from '../../../utils/network/AxiosClient';
import { useNavigation } from '../../../utils/navigation/NavigationService';
import { check, PERMISSIONS, RESULTS, openSettings, request } from 'react-native-permissions';
import { ALERT_TYPE, Dialog } from 'react-native-alert-notification';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2;

// ── Icon placeholders (replace with your icon library e.g. react-native-vector-icons) ──
const DocIcon = ({ label }: { label: string }) => (
  <View style={styles.iconBox}>
    <Text style={styles.iconEmoji}>{getDocEmoji(label)}</Text>
  </View>
);

const getDocEmoji = (title: string) => {
  if (title.includes('Aadhar')) return '🪪';
  if (title.includes('Pan')) return '💳';
  if (title.includes('Registration')) return '📋';
  if (title.includes('Shop')) return '🏪';
  if (title.includes('Service')) return '📝';
  if (title.includes('Video')) return '🎥';
  return '📄';
};

const DealerDocsRetailer = ({ route }: any) => {
  const { colorConfig } = useSelector((state: RootState) => state.userInfo);
  const { item } = route.params;
  const navigation = useNavigation();

  const [isLoading, setIsLoading] = useState(false);
  // ── Guard: prevents double-launch if picker already open ──
  const isPickerOpen = useRef(false);
  const [documentPaths, setDocumentPaths] = useState([
    { id: '5',  title: 'Aadhar Card Front',      key: 'aadharcardPath',                  path: item.aadharcardPath,                base64: null },
    { id: '4',  title: 'Aadhar Card Back',        key: 'aadharcardBacksidePath',           path: item.aadharcardBacksidePath,        base64: null },
    { id: '7',  title: 'Registration Certificate',key: 'chkRegistractioncertificatepath', path: item.chkRegistractioncertificatepath, base64: null },
    { id: '8',  title: 'Shop Selfie',             key: 'chkShopwithSalfie',               path: item.ShopwithSalfie,                base64: null },
    { id: '11', title: 'Pan Card',                key: 'chkpanpath',                      path: item.pancardPath,                   base64: null },
    { id: '14', title: 'Service Agreement',       key: 'serviceagreementpath',            path: item.serviceagreementpath,          base64: null },
    { id: '15', title: 'Video KYC',               key: 'videokycpath',                    path: item.videokycpath,                  base64: null },
  ]);

  useEffect(() => {
    console.log('item loaded:', item);
  }, []);

  // ─────────────────────────────────────────────
  // Upload helper
  // ─────────────────────────────────────────────
  const handleItemClick = useCallback((type: string, base64Img: string) => {
    const baseData = { txtretailerid: item.UserID, currentrole: 'Retailer' };
    switch (type) {
      case 'Aadhar Card':         return { ...baseData, AadharcardFront: base64Img, AadharcardBack: base64Img };
      case 'Pan Card':            return { ...baseData, PancardFront: base64Img };
      case 'Registration Certificate': return { ...baseData, Registrationcertificatepath: base64Img };
      case 'Shop Selfie':         return { ...baseData, ShopeWithSelfie: base64Img };
      case 'Service Agreement':   return { ...baseData, Serviceaggreementpath: base64Img };
      case 'Video KYC':           return { ...baseData, VideoKYCpath: base64Img };
      case 'Profile image':       return { ...baseData, ProfileImagess: base64Img };
      default:                    return null;
    }
  }, [item.UserID]);

  const uploadDoCx = useCallback(async (type: string, base64Image: string) => {
    try {
      setIsLoading(true);
      const payload = handleItemClick(type, base64Image);
      const endpoint = type === 'Profile image'
        ? 'api/user/UploadUserImages'
        : 'api/user/UploadDocumentsImages';
      const url = `https://${APP_URLS.baseWebUrl}${endpoint}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let responseData: any;
      try { responseData = JSON.parse(responseText); } catch { responseData = responseText; }

      if (response.ok) {
        const msg = typeof responseData === 'string' ? responseData : 'Upload successful';
        ToastAndroid.show(msg, ToastAndroid.SHORT);
      } else {
        throw new Error(typeof responseData === 'string' ? responseData : `Status ${response.status}`);
      }
    } catch (error: any) {
      Alert.alert('Upload Error', `Failed to upload ${type}: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [handleItemClick]);

  // ─────────────────────────────────────────────
  // Video KYC upload — gallery se video aane par
  // ─────────────────────────────────────────────
  const uploadKYCVideo = useCallback(async (videoBase64: string) => {
    if (!videoBase64) {
      ToastAndroid.show('Video data not found, please try again.', ToastAndroid.SHORT);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(
        `http://${APP_URLS.baseWebUrl}/api/user/UploadKYCVIDEO`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userids: item.UserID,
            role: 'Retailer',
            kycvideo: videoBase64,
          }),
        }
      );

      const data = await res.json();

      if (data.status === 'Success') {
        // ✅ card ko "done" mark karo
        setDocumentPaths(prev =>
          prev.map(doc =>
            doc.title === 'Video KYC'
              ? { ...doc, base64: `data:video/mp4;base64,${videoBase64.slice(0, 20)}` } // preview ke liye dummy
              : doc
          )
        );
        Alert.alert(
          '✅ Success',
          'Video KYC Uploaded Successfully',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert('Upload Failed', data.msg ?? 'Something went wrong.');
      }
    } catch (e: any) {
      Alert.alert('Error', `Video upload failed: ${e.message}`);
    } finally {
      setIsLoading(false);
    }
  }, [item.UserID, navigation]);

  // ─────────────────────────────────────────────
  // Common image response handler
  // ─────────────────────────────────────────────
  const handleImageResponse = useCallback((response: any, side: string) => {
    // ✅ Always release the picker lock first
    isPickerOpen.current = false;

    // ✅ User pressed back / cancelled — silently exit, do NOT crash
    if (!response || response.didCancel) return;

    // ✅ Picker error — show message but don't crash
    if (response.errorCode) {
      console.warn('[ImagePicker Error]', response.errorCode, response.errorMessage);
      Alert.alert('Error', response.errorMessage ?? 'Something went wrong.');
      return;
    }

    try {
      const asset = response.assets?.[0];
      const base64Data = asset?.base64;

      if (!base64Data) {
        Alert.alert('Error', 'Could not read file data. Please try again.');
        return;
      }

      // ── Video KYC → dedicated upload API ──
      if (side === 'Video KYC') {
        uploadKYCVideo(base64Data);
        return;
      }

      // ── All other documents → normal upload ──
      setDocumentPaths(prev =>
        prev.map(doc =>
          doc.title === side
            ? { ...doc, base64: `data:image/jpeg;base64,${base64Data}` }
            : doc
        )
      );
      uploadDoCx(side, base64Data);
    } catch (err: any) {
      console.error('[handleImageResponse crash]', err);
    }
  }, [uploadDoCx, uploadKYCVideo]);

  // ─────────────────────────────────────────────
  // Camera permission + launch
  // ─────────────────────────────────────────────
  const launchCameraWithPermission = useCallback(async (side: string, opts: any) => {
    try {
      const status = await check(PERMISSIONS.ANDROID.CAMERA);

      if (status === RESULTS.BLOCKED) {
        Dialog.show({
          type: ALERT_TYPE.WARNING,
          title: 'Camera Permission Required',
          textBody: 'Please allow camera access from Settings to continue.',
          button: 'Open Settings',
          onPressButton: () => { Dialog.hide(); openSettings().catch(() => {}); },
        });
        isPickerOpen.current = false;
        return;
      }

      if (status !== RESULTS.GRANTED) {
        const result = await request(PERMISSIONS.ANDROID.CAMERA);
        if (result !== RESULTS.GRANTED) {
          isPickerOpen.current = false;
          return;
        }
      }

      launchCamera(opts, (res) => handleImageResponse(res, side));
    } catch (err: any) {
      isPickerOpen.current = false;
      console.error('[launchCameraWithPermission error]', err);
    }
  }, [handleImageResponse]);

  // ─────────────────────────────────────────────
  // Safe gallery launcher — prevents double-open
  // ─────────────────────────────────────────────
  const safelaunchImageLibrary = useCallback((opts: any, side: string) => {
    if (isPickerOpen.current) return;   // already open, ignore tap
    isPickerOpen.current = true;
    try {
      launchImageLibrary(opts, (res) => handleImageResponse(res, side));
    } catch (err: any) {
      isPickerOpen.current = false;
      console.error('[safelaunchImageLibrary error]', err);
    }
  }, [handleImageResponse]);

  // ─────────────────────────────────────────────
  // Main image-select handler
  // ─────────────────────────────────────────────
  const handleImageSelect = useCallback((side: string) => {
    // Aadhar → dedicated screen
    if (side === 'Aadhar Card Back' || side === 'Aadhar Card Front') {
      navigation.navigate('AadharCardUpload', { id: item.UserID });
      return;
    }

    const photoOptions = { selectionLimit: 1, mediaType: 'photo' as const, includeBase64: true };
    const cameraOptions = { ...photoOptions, cameraType: 'back' as const, saveToPhotos: false };

    // ── Video KYC ──
    if (side === 'Video KYC') {
      const CNTNT = {
        hindi: `मैं ${item.Name} फर्म का नाम ${item.firmName}...`,
        Eng: `I, ${item.Name}, representing the firm ${item.firmName}...`,
      };
 navigation.navigate('VideoKYC', { CNTNT });
      // Alert.alert(
      //   '🎥 Video KYC',
      //   'How would you like to upload your Video KYC?',
      //   [
      //     { text: 'Cancel', style: 'cancel' },
      //     {
      //       text: '📷 Camera',
      //       onPress: () => navigation.navigate('VideoKYC', { CNTNT }),
      //     },
      //     {
      //       text: '🖼️ Gallery',
      //       onPress: () =>
      //         safelaunchImageLibrary(
      //           {
      //             selectionLimit: 1,
      //             mediaType: 'video' as const,
      //             includeBase64: true,
      //             videoQuality: 'low',      // ✅ size kam karo
      //             durationLimit: 60,       // ✅ max 2 min
      //           },
      //           side
      //         ),
      //     },
      //   ]
      // );
      return;
    }

    // ── All other docs ──
    Alert.alert(
      `📄 ${side}`,
      'Choose image source',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '📷 Camera',
          onPress: () => {
            if (isPickerOpen.current) return;
            isPickerOpen.current = true;
            launchCameraWithPermission(side, cameraOptions);
          },
        },
        {
          text: '🖼️ Gallery',
          onPress: () => safelaunchImageLibrary(photoOptions, side),
        },
      ]
    );
  }, [item, navigation, safelaunchImageLibrary, launchCameraWithPermission]);

  // ─────────────────────────────────────────────
  // Render card
  // ─────────────────────────────────────────────
  const renderItem = useCallback(({ item: doc }: any) => {
    const hasImage = doc.base64 || doc.path;
    const imageUri = doc.base64
      ? doc.base64
      : `http://${APP_URLS.baseWebUrl}${doc.path}`;

    const isVideoKYC = doc.title === 'Video KYC';

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.card, hasImage && styles.cardUploaded]}
        onPress={() => handleImageSelect(doc.title)}
      >
        {/* Status badge */}
        <View style={[styles.badge, hasImage ? styles.badgeDone : styles.badgePending]}>
          <Text style={styles.badgeText}>{hasImage ? '✓ Done' : 'Pending'}</Text>
        </View>

        {hasImage && !isVideoKYC ? (
          <Image source={{ uri: imageUri }} style={styles.docImage} resizeMode="cover" />
        ) : (
          <DocIcon label={doc.title} />
        )}

        <Text style={styles.cardTitle} numberOfLines={2}>{doc.title}</Text>

        <View style={[styles.uploadBtn, hasImage && styles.uploadBtnDone]}>
          <Text style={[styles.uploadBtnText, hasImage && styles.uploadBtnTextDone]}>
            {hasImage ? '🔄 Re-upload' : '⬆ Upload'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }, [handleImageSelect]);

  // ─────────────────────────────────────────────
  // Header stats
  // ─────────────────────────────────────────────
  const uploadedCount = documentPaths.filter(d => d.base64 || d.path).length;
  const totalCount = documentPaths.length;
  const progressPct = Math.round((uploadedCount / totalCount) * 100);

  return (
    <View style={styles.root}>
      <StatusBar backgroundColor="#1a73e8" barStyle="light-content" />

      <View style={styles.container}>
        <AppBarSecond title="Upload Retailer Docs" />

        {/* ── Firm header ── */}
        <View style={styles.firmHeader}>
          <View style={styles.firmAvatar}>
            <Text style={styles.firmAvatarText}>
              {item.firmName?.[0]?.toUpperCase() ?? 'F'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.firmName}>{item.firmName?.toUpperCase()}</Text>
            <Text style={styles.firmSub}>Retailer ID: {item.UserID}</Text>
          </View>
        </View>

        {/* ── Progress bar ── */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Documents Uploaded</Text>
            <Text style={styles.progressCount}>{uploadedCount}/{totalCount}</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progressPct}%` as any }]} />
          </View>
          <Text style={styles.progressPct}>{progressPct}% complete</Text>
        </View>

        {/* ── Document grid ── */}
        <FlatList
          data={documentPaths}
          renderItem={renderItem}
          keyExtractor={(d) => d.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      </View>

      {/* ── Full-screen loader overlay ── */}
      {isLoading && (
        <View style={styles.loaderOverlay}>
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color="#1a73e8" />
            <Text style={styles.loaderText}>Uploading...</Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default DealerDocsRetailer;

// ─────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1a73e8' },

  container: { flex: 1, backgroundColor: '#f0f4f8' },

  // ── Firm header ──
  firmHeader: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16, marginTop: 14, marginBottom: 4,
    borderRadius: 16, padding: 14,
    elevation: 3, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 6,
  },
  firmAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: '#1a73e8',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  firmAvatarText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  firmName:  { fontSize: 15, fontWeight: '700', color: '#1a1a2e' },
  firmSub:   { fontSize: 12, color: '#888', marginTop: 2 },

  // ── Progress ──
  progressCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16, marginBottom: 12,
    borderRadius: 16, padding: 14,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4,
  },
  progressHeader:  { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel:   { fontSize: 13, color: '#555', fontWeight: '600' },
  progressCount:   { fontSize: 13, color: '#1a73e8', fontWeight: '700' },
  progressBarBg:   { height: 8, backgroundColor: '#e8edf5', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: 8, backgroundColor: '#1a73e8', borderRadius: 4 },
  progressPct:     { fontSize: 11, color: '#aaa', marginTop: 6, textAlign: 'right' },

  // ── Grid ──
  list: { paddingHorizontal: 12, paddingBottom: 24 },
  row:  { justifyContent: 'space-between', marginBottom: 4 },

  // ── Card ──
  card: {
    width: CARD_WIDTH,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginVertical: 6,
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1.5,
    borderColor: '#e8edf5',
    position: 'relative',
    overflow: 'hidden',
  },
  cardUploaded: {
    borderColor: '#34a853',
  },

  // ── Status badge ──
  badge: {
    position: 'absolute', top: 10, right: 10,
    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3,
  },
  badgePending: { backgroundColor: '#fff3e0' },
  badgeDone:    { backgroundColor: '#e8f5e9' },
  badgeText:    { fontSize: 10, fontWeight: '700', color: '#555' },

  // ── Icon box ──
  iconBox: {
    width: 72, height: 72,
    borderRadius: 18,
    backgroundColor: '#f0f4ff',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 10, marginTop: 8,
  },
  iconEmoji: { fontSize: 32 },

  // ── Doc image ──
  docImage: {
    width: CARD_WIDTH - 28, height: 100,
    borderRadius: 12, marginBottom: 10, marginTop: 4,
  },

  cardTitle: {
    fontSize: 12, fontWeight: '700',
    color: '#2d2d2d', textAlign: 'center',
    marginBottom: 12, minHeight: 32,
  },

  // ── Upload button ──
  uploadBtn: {
    width: '100%',
    backgroundColor: '#f0f4ff',
    borderRadius: 10, paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1, borderColor: '#1a73e8',
  },
  uploadBtnDone: {
    backgroundColor: '#f0fff4',
    borderColor: '#34a853',
  },
  uploadBtnText:     { fontSize: 12, fontWeight: '700', color: '#1a73e8' },
  uploadBtnTextDone: { color: '#34a853' },

  // ── Loader overlay ──
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', alignItems: 'center',
  },
  loaderBox: {
    backgroundColor: '#fff',
    borderRadius: 20, padding: 30,
    alignItems: 'center', minWidth: 140,
    elevation: 10,
  },
  loaderText: { marginTop: 12, fontSize: 14, color: '#333', fontWeight: '600' },
});