import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  ActivityIndicator,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import Svg, { Rect, Defs, Mask, ClipPath } from "react-native-svg";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Receipt crop guide: credit-card-like aspect ratio (1.585)
const GUIDE_WIDTH = SCREEN_WIDTH * 0.85;
const GUIDE_HEIGHT = GUIDE_WIDTH / 1.585;
const GUIDE_TOP = (SCREEN_HEIGHT - GUIDE_HEIGHT) / 2;
const GUIDE_LEFT = (SCREEN_WIDTH - GUIDE_WIDTH) / 2;

export default function CameraScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraRef = useRef(null);

  useEffect(() => {
    if (!permission?.granted) {
      requestPermission();
    }
  }, []);

  if (!permission) return <View style={styles.container} />;

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera permission is required to scan receipts.</Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Grant Permission</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function takePicture() {
    if (!cameraRef.current || isProcessing) return;
    setIsProcessing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.9 });

      // Crop to guide area
      const cropX = (GUIDE_LEFT / SCREEN_WIDTH) * photo.width;
      const cropY = (GUIDE_TOP / SCREEN_HEIGHT) * photo.height;
      const cropW = (GUIDE_WIDTH / SCREEN_WIDTH) * photo.width;
      const cropH = (GUIDE_HEIGHT / SCREEN_HEIGHT) * photo.height;

      const cropped = await manipulateAsync(
        photo.uri,
        [{ crop: { originX: cropX, originY: cropY, width: cropW, height: cropH } }],
        { compress: 0.9, format: SaveFormat.JPEG }
      );

      navigation.navigate("Review", { imageUri: cropped.uri });
    } catch (e) {
      Alert.alert("Error", "Failed to capture image: " + e.message);
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing="back">
        {/* Crop guide overlay */}
        <Svg width={SCREEN_WIDTH} height={SCREEN_HEIGHT} style={StyleSheet.absoluteFill}>
          {/* Semi-transparent mask outside guide */}
          <Rect x={0} y={0} width={SCREEN_WIDTH} height={SCREEN_HEIGHT} fill="rgba(0,0,0,0.5)" />
          {/* Clear rectangle for the guide area */}
          <Rect
            x={GUIDE_LEFT}
            y={GUIDE_TOP}
            width={GUIDE_WIDTH}
            height={GUIDE_HEIGHT}
            fill="transparent"
            stroke="#00D4AA"
            strokeWidth={2}
          />
        </Svg>

        {/* Guide corners */}
        <View style={[styles.corner, styles.topLeft, { top: GUIDE_TOP, left: GUIDE_LEFT }]} />
        <View style={[styles.corner, styles.topRight, { top: GUIDE_TOP, left: GUIDE_LEFT + GUIDE_WIDTH - 20 }]} />
        <View style={[styles.corner, styles.bottomLeft, { top: GUIDE_TOP + GUIDE_HEIGHT - 20, left: GUIDE_LEFT }]} />
        <View style={[styles.corner, styles.bottomRight, { top: GUIDE_TOP + GUIDE_HEIGHT - 20, left: GUIDE_LEFT + GUIDE_WIDTH - 20 }]} />

        {/* Instructions */}
        <View style={[styles.instructionBadge, { top: GUIDE_TOP - 50 }]}>
          <Text style={styles.instructionText}>Align receipt within the guide</Text>
        </View>
      </CameraView>

      {/* Shutter button */}
      <View style={styles.controls}>
        {isProcessing ? (
          <ActivityIndicator size="large" color="#00D4AA" />
        ) : (
          <TouchableOpacity style={styles.shutterBtn} onPress={takePicture}>
            <View style={styles.shutterInner} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  camera: { flex: 1 },
  permissionContainer: {
    flex: 1,
    backgroundColor: "#1a1a2e",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  permissionText: { color: "#fff", fontSize: 16, textAlign: "center", marginBottom: 24 },
  btn: {
    backgroundColor: "#00D4AA",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  btnText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  corner: {
    position: "absolute",
    width: 20,
    height: 20,
    borderColor: "#00D4AA",
    borderWidth: 3,
  },
  topLeft: { borderRightWidth: 0, borderBottomWidth: 0 },
  topRight: { borderLeftWidth: 0, borderBottomWidth: 0 },
  bottomLeft: { borderRightWidth: 0, borderTopWidth: 0 },
  bottomRight: { borderLeftWidth: 0, borderTopWidth: 0 },
  instructionBadge: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  instructionText: { color: "#fff", fontSize: 14 },
  controls: {
    height: 120,
    backgroundColor: "#000",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#fff",
  },
});
