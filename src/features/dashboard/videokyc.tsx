import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, Platform, ToastAndroid, StatusBar,
  Dimensions,
} from "react-native";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import useAxiosHook from "../../utils/network/AxiosClient";
import { APP_URLS } from "../../utils/network/urls";
import { useSelector } from "react-redux";
import { ALERT_TYPE, Dialog } from "react-native-alert-notification";
import { check, openSettings, PERMISSIONS, request, RESULTS } from "react-native-permissions";
import { Video } from "react-native-compressor";
import RNFS from "react-native-fs";
import ShowLoader from "../../components/ShowLoder";
import { RootState } from "../../reduxUtils/store";
import { useNavigation, useRoute } from "@react-navigation/native";
import { translate } from "../../utils/languageUtils/I18n";

const { width } = Dimensions.get("window");

// ─── COLORS ──────────────────────────────────────────────────────────────────
const PRIMARY  = "#1a73e8";
const SUCCESS  = "#34a853";
const DANGER   = "#ea4335";
const BG       = "#f0f4f8";
const CARD_BG  = "#ffffff";

// ─── PERMISSION HELPERS ──────────────────────────────────────────────────────
const showPermissionAlert = () =>
  Dialog.show({
    type: ALERT_TYPE.WARNING,
    title: "Permission Required",
    textBody: "Please allow camera permission from Settings.",
    button: "Open Settings",
    onPressButton: () => { Dialog.hide(); openSettings().catch(() => {}); },
  });

const checkCameraPermission = async (): Promise<boolean> => {
  if (Platform.OS !== "android") return true;
  const status = await check(PERMISSIONS.ANDROID.CAMERA);
  if (status === RESULTS.GRANTED) return true;
  if (status === RESULTS.BLOCKED) { showPermissionAlert(); return false; }
  const result = await request(PERMISSIONS.ANDROID.CAMERA);
  if (result !== RESULTS.GRANTED) { showPermissionAlert(); return false; }
  return true;
};

// ─── COMPONENT ───────────────────────────────────────────────────────────────
const VideoKYC = () => {
  const route      = useRoute();
  const navigation = useNavigation();

  const { CNTNT } = route.params as { CNTNT: { Eng: string; hindi: string } };

  const { userId, IsDealer } = useSelector((s: RootState) => s.userInfo);
  const { get } = useAxiosHook();

  // ─── STATE ───────────────────────────────────────────────────────────────
  const [activeTab,   setActiveTab]   = useState<"eng" | "hi">("eng");
  const [videoBase64, setVideoBase64] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [loader,      setLoader]      = useState(true);
  const [name,        setName]        = useState("");
  const [eng,         setEng]         = useState(IsDealer ? CNTNT.Eng   : "");
  const [hindi,       setHindi]       = useState(IsDealer ? CNTNT.hindi : "");

  // guard: prevent double-launch
  const isPickerOpen = useRef(false);

  // ─── EFFECTS ─────────────────────────────────────────────────────────────
  useEffect(() => {
    checkCameraPermission();
    if (!IsDealer) fetchContent();
    else setLoader(false);
  }, []);

  // ─── FETCH CONTENT ───────────────────────────────────────────────────────
  const fetchContent = async () => {
    try {
      setLoader(true);
      const res = await get({ url: APP_URLS.videokycContent });
      setName(res.remname ?? "");
      setEng(CNTNT.Eng     || res.english);
      setHindi(CNTNT.hindi || res.hindi);
    } catch (e) {
      console.log("Fetch error", e);
    } finally {
      setLoader(false);
    }
  };

  // ─── SHARED: compress + base64 ───────────────────────────────────────────
  const processVideo = useCallback(async (uri: string) => {
    try {
      setLoader(true);

      const compressed = await Video.compress(uri, { compressionMethod: "manual" });
      const base64     = await RNFS.readFile(compressed.replace("file://", ""), "base64");

      setVideoBase64(base64);
      ToastAndroid.show("✅ Video Ready! Tap Upload.", ToastAndroid.LONG);
    } catch (e) {
      console.error("[processVideo error]", e);
      ToastAndroid.show("❌ Compression Failed. Try again.", ToastAndroid.LONG);
    } finally {
      setLoader(false);
      isPickerOpen.current = false;
    }
  }, []);

  // ─── CAMERA ──────────────────────────────────────────────────────────────
  const openCamera = useCallback(async () => {
    const granted = await checkCameraPermission();
    if (!granted) return;

    if (isPickerOpen.current) return;
    isPickerOpen.current = true;
    setIsRecording(true);

    launchCamera(
      { mediaType: "video", videoQuality: "high", durationLimit: 60 },
      async (response) => {
        setIsRecording(false);
        if (response.didCancel || response.errorCode) {
          isPickerOpen.current = false;
          return;
        }
        const uri = response.assets?.[0]?.uri;
        if (!uri) { isPickerOpen.current = false; return; }
        await processVideo(uri);
      }
    );
  }, [processVideo]);

  // ─── GALLERY ─────────────────────────────────────────────────────────────
  const openGallery = useCallback(() => {
    if (isPickerOpen.current) return;
    isPickerOpen.current = true;

    launchImageLibrary(
      { mediaType: "video", selectionLimit: 1, videoQuality: "low", durationLimit: 120 },
      async (response) => {
        if (response.didCancel || response.errorCode) {
          isPickerOpen.current = false;
          return;
        }
        const uri = response.assets?.[0]?.uri;
        if (!uri) { isPickerOpen.current = false; return; }
        await processVideo(uri);
      }
    );
  }, [processVideo]);

  // ─── CHOOSE SOURCE ALERT ─────────────────────────────────────────────────
  const handleSelectVideo = useCallback(() => {
    Alert.alert(
      "🎥 Video KYC",
      videoBase64
        ? "Video already recorded. Record again?"
        : "Choose video source",
      [
        { text: "Cancel", style: "cancel" },
        { text: "📷 Camera",  onPress: openCamera  },
        { text: "🖼️ Gallery", onPress: openGallery },
      ]
    );
  }, [videoBase64, openCamera, openGallery]);

  // ─── UPLOAD ──────────────────────────────────────────────────────────────
const uploadKYCVideo = async () => {
  if (!videoBase64) {
    ToastAndroid.show("Please record or select a video first.", ToastAndroid.SHORT);
    return;
  }

  setIsUploading(true);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 sec timeout (video bada hota hai)

    const res = await fetch(
      `http://worldpayone.com/api/user/UploadKYCVIDEO`,
      {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({ 
          userids: userId, 
          role: "Retailer", 
          kycvideo: videoBase64 
        }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    // Response text pehle lo, phir parse karo
    const rawText = await res.text();
    console.log("Raw Response:", rawText);  // Debug ke liye

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      Alert.alert("Error", `Server response invalid: ${rawText.slice(0, 100)}`);
      return;
    }

    if (data.status === "Success") {
      Alert.alert(
        "✅ Success",
        "Video KYC Uploaded Successfully",
        [{
          text: "OK",
          onPress: () => IsDealer
            ? navigation.goBack()
            : navigation.navigate("LoginScreen" as never),
        }]
      );
    } else {
      Alert.alert("Upload Failed", data.msg ?? "Something went wrong.");
    }

  } catch (e: any) {
    console.log("Upload Error:", e);  // Debug ke liye

    if (e?.name === "AbortError") {
      Alert.alert("Timeout", "Upload timed out. Video bohot bada ho sakta hai, dobara try karo.");
    } else {
      Alert.alert("Error", `Upload failed: ${e?.message ?? "Check your connection."}`);
    }
  } finally {
    setIsUploading(false);
  }
};

  // ─── RENDER ──────────────────────────────────────────────────────────────
  return (
    <View style={styles.root}>
      <StatusBar backgroundColor={PRIMARY} barStyle="light-content" />

      {/* ── Top header bar ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎥 Video KYC</Text>
        {name ? <Text style={styles.headerSub}>Hi, {name}</Text> : null}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Language toggle ── */}
        <View style={styles.tabRow}>
          {(["eng", "hi"] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {tab === "eng" ? "🇬🇧 English" : "🇮🇳 हिन्दी"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Script content ── */}
        <View style={styles.scriptCard}>
          <Text style={styles.scriptLabel}>📄 Read this aloud while recording</Text>
          <ScrollView style={styles.scriptScroll} nestedScrollEnabled>
            <Text style={styles.scriptText}>
              {activeTab === "eng" ? eng : translate(hindi)}
            </Text>
          </ScrollView>
        </View>

        {/* ── Video status card ── */}
        <View style={[styles.statusCard, videoBase64 ? styles.statusDone : styles.statusPending]}>
          <Text style={styles.statusEmoji}>{videoBase64 ? "✅" : "⏳"}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>
              {videoBase64 ? "Video Recorded" : "No Video Yet"}
            </Text>
            <Text style={styles.statusSub}>
              {videoBase64
                ? "Your video is ready to upload."
                : "Record or pick from gallery to continue."}
            </Text>
          </View>
        </View>

        {/* ── Action buttons ── */}
        <View style={styles.btnRow}>
          {/* Camera */}
          <TouchableOpacity
            style={[styles.actionBtn, styles.cameraBtn]}
            onPress={openCamera}
            activeOpacity={0.85}
            disabled={isRecording}
          >
            {isRecording
              ? <ActivityIndicator color="#fff" />
              : <>
                  <Text style={styles.actionIcon}>📷</Text>
                  <Text style={styles.actionLabel}>Camera</Text>
                </>
            }
          </TouchableOpacity>

          {/* Gallery */}
          <TouchableOpacity
            style={[styles.actionBtn, styles.galleryBtn]}
            onPress={openGallery}
            activeOpacity={0.85}
            disabled={isRecording}
          >
            <Text style={styles.actionIcon}>🖼️</Text>
            <Text style={styles.actionLabel}>Gallery</Text>
          </TouchableOpacity>
        </View>

        {/* ── Upload button ── */}
        <TouchableOpacity
          style={[styles.uploadBtn, !videoBase64 && styles.uploadBtnDisabled]}
          disabled={!videoBase64 || isUploading}
          onPress={uploadKYCVideo}
          activeOpacity={0.85}
        >
          {isUploading
            ? <ActivityIndicator color="#fff" size="small" />
            : <>
                <Text style={styles.uploadIcon}>⬆️</Text>
                <Text style={styles.uploadLabel}>Upload Video KYC</Text>
              </>
          }
        </TouchableOpacity>

        {/* ── Tips ── */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 Tips for a good video</Text>
          <Text style={styles.tipItem}>• Sit in a well-lit area</Text>
          <Text style={styles.tipItem}>• Hold the phone steady</Text>
          <Text style={styles.tipItem}>• Speak clearly while reading the script</Text>
          <Text style={styles.tipItem}>• Max duration: 60 sec (camera) / 2 min (gallery)</Text>
        </View>
      </ScrollView>

      {loader && <ShowLoader />}
    </View>
  );
};

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:   { flex: 1, backgroundColor: BG },
  scroll: { padding: 16, paddingBottom: 40 },

  // Header
  header: {
    backgroundColor: PRIMARY, paddingTop: 52, paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "700" },
  headerSub:   { color: "rgba(255,255,255,0.8)", fontSize: 14, marginTop: 4 },

  // Language tabs
  tabRow: {
    flexDirection: "row", backgroundColor: CARD_BG,
    borderRadius: 14, padding: 4, marginBottom: 16,
    elevation: 2, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4,
  },
  tabBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center",
  },
  tabBtnActive: { backgroundColor: PRIMARY },
  tabText:       { fontSize: 14, fontWeight: "600", color: "#555" },
  tabTextActive: { color: "#fff" },

  // Script
  scriptCard: {
    backgroundColor: CARD_BG, borderRadius: 16, padding: 16,
    marginBottom: 16, elevation: 2,
    shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4,
  },
  scriptLabel:  { fontSize: 12, fontWeight: "700", color: PRIMARY, marginBottom: 10 },
  scriptScroll: { maxHeight: 160 },
  scriptText:   { fontSize: 15, color: "#333", lineHeight: 24 },

  // Status
  statusCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    borderRadius: 14, padding: 14, marginBottom: 16,
    elevation: 1, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 3,
  },
  statusPending: { backgroundColor: "#fff8e1", borderWidth: 1, borderColor: "#ffe082" },
  statusDone:    { backgroundColor: "#e8f5e9", borderWidth: 1, borderColor: "#a5d6a7" },
  statusEmoji:   { fontSize: 28 },
  statusTitle:   { fontSize: 14, fontWeight: "700", color: "#333" },
  statusSub:     { fontSize: 12, color: "#777", marginTop: 2 },

  // Action row
  btnRow: { flexDirection: "row", gap: 12, marginBottom: 16 },

  actionBtn: {
    flex: 1, borderRadius: 16, paddingVertical: 20,
    alignItems: "center", justifyContent: "center",
    elevation: 3, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 6,
  },
  cameraBtn:  { backgroundColor: DANGER },
  galleryBtn: { backgroundColor: "#8e44ad" },

  actionIcon:  { fontSize: 28, marginBottom: 6 },
  actionLabel: { color: "#fff", fontWeight: "700", fontSize: 14 },

  // Upload
  uploadBtn: {
    flexDirection: "row", backgroundColor: SUCCESS,
    borderRadius: 16, paddingVertical: 18, alignItems: "center",
    justifyContent: "center", gap: 10, marginBottom: 20,
    elevation: 4, shadowColor: SUCCESS, shadowOpacity: 0.35, shadowRadius: 8,
  },
  uploadBtnDisabled: { backgroundColor: "#b2dfdb", elevation: 0, shadowOpacity: 0 },
  uploadIcon:  { fontSize: 20 },
  uploadLabel: { color: "#fff", fontSize: 16, fontWeight: "700" },

  // Tips
  tipsCard: {
    backgroundColor: CARD_BG, borderRadius: 16, padding: 16,
    elevation: 1, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 3,
  },
  tipsTitle: { fontSize: 13, fontWeight: "700", color: PRIMARY, marginBottom: 10 },
  tipItem:   { fontSize: 13, color: "#555", marginBottom: 6, lineHeight: 20 },
});

export default VideoKYC;