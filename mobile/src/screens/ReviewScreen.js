import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import TextRecognition from "@react-native-ml-kit/text-recognition";
import { parseReceipt, processOCRBlocks } from "../utils/receiptParser";
import { createExpense } from "../utils/api";

export default function ReviewScreen({ route, navigation }) {
  const { imageUri } = route.params;

  const [isLoading, setIsLoading] = useState(true);
  const [parsedData, setParsedData] = useState(null);
  const [form, setForm] = useState({
    merchant: "",
    date: "",
    total: "",
    tax: "",
    lineItems: [],
  });
  const [confidence, setConfidence] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    runOCR();
  }, []);

  async function runOCR() {
    try {
      setIsLoading(true);
      // On-device OCR – no network call
      const result = await TextRecognition.recognize(imageUri);
      const rawText = processOCRBlocks(result.blocks);
      const parsed = parseReceipt(rawText);

      setParsedData(parsed);
      setForm({
        merchant: parsed.merchant || "",
        date: parsed.date || "",
        total: parsed.total !== null ? String(parsed.total) : "",
        tax: parsed.tax !== null ? String(parsed.tax) : "",
        lineItems: parsed.lineItems.map((item) => ({
          description: item.description,
          price: String(item.price),
        })),
      });
      setConfidence(parsed.confidence);
    } catch (error) {
      Alert.alert("OCR Error", error.message);
    } finally {
      setIsLoading(false);
    }
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function updateLineItem(index, key, value) {
    setForm((prev) => {
      const items = [...prev.lineItems];
      items[index] = { ...items[index], [key]: value };
      return { ...prev, lineItems: items };
    });
  }

  function addLineItem() {
    setForm((prev) => ({
      ...prev,
      lineItems: [...prev.lineItems, { description: "", price: "" }],
    }));
  }

  function removeLineItem(index) {
    setForm((prev) => ({
      ...prev,
      lineItems: prev.lineItems.filter((_, i) => i !== index),
    }));
  }

  async function handleSave() {
    if (!form.merchant || !form.date || !form.total) {
      Alert.alert("Validation Error", "Merchant, date, and total are required.");
      return;
    }
    setIsSaving(true);
    try {
      await createExpense(form);
      Alert.alert("Success", "Expense saved!", [
        { text: "OK", onPress: () => navigation.navigate("Home") },
      ]);
    } catch (error) {
      Alert.alert("Save Error", error.message);
    } finally {
      setIsSaving(false);
    }
  }

  // Returns the data-testid based on field name and confidence level
  function testId(field) {
    const conf = confidence[field];
    if (conf === "low") return `${field}-input-low-confidence`;
    return `${field}-input`;
  }

  // Returns border color based on confidence
  function confidenceBorder(field) {
    const conf = confidence[field];
    if (conf === "low") return "#F59E0B";   // amber
    if (conf === "medium") return "#60A5FA"; // blue
    return "#10B981";                        // green
  }

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#00D4AA" />
        <Text style={styles.loadingText}>Scanning receipt on-device…</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Receipt thumbnail */}
        <Image source={{ uri: imageUri }} style={styles.thumbnail} resizeMode="contain" />

        <Text style={styles.sectionTitle}>Review & Correct</Text>
        <Text style={styles.hint}>
          🟡 Amber border = low confidence. Please verify these fields.
        </Text>

        {/* Merchant */}
        <Text style={styles.label}>Merchant</Text>
        <TextInput
          testID="merchant-input"
          accessibilityLabel="merchant-input"
          style={[styles.input, { borderColor: confidenceBorder("merchant") }]}
          value={form.merchant}
          onChangeText={(v) => updateField("merchant", v)}
          placeholder="Merchant name"
          placeholderTextColor="#666"
        />

        {/* Date */}
        <Text style={styles.label}>Date</Text>
        <TextInput
          testID={testId("date")}
          accessibilityLabel={testId("date")}
          style={[styles.input, { borderColor: confidenceBorder("date") }]}
          value={form.date}
          onChangeText={(v) => updateField("date", v)}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#666"
        />

        {/* Total */}
        <Text style={styles.label}>Total</Text>
        <TextInput
          testID={confidence.total === "low" ? "total-input-low-confidence" : "total-input"}
          accessibilityLabel={confidence.total === "low" ? "total-input-low-confidence" : "total-input"}
          style={[styles.input, { borderColor: confidenceBorder("total") }]}
          value={form.total}
          onChangeText={(v) => updateField("total", v)}
          placeholder="0.00"
          placeholderTextColor="#666"
          keyboardType="numeric"
        />

        {/* Tax */}
        <Text style={styles.label}>Tax</Text>
        <TextInput
          testID={confidence.tax === "low" ? "tax-input-low-confidence" : "tax-input"}
          accessibilityLabel={confidence.tax === "low" ? "tax-input-low-confidence" : "tax-input"}
          style={[styles.input, { borderColor: confidenceBorder("tax") }]}
          value={form.tax}
          onChangeText={(v) => updateField("tax", v)}
          placeholder="0.00"
          placeholderTextColor="#666"
          keyboardType="numeric"
        />

        {/* Line Items */}
        <Text style={styles.sectionTitle}>Line Items</Text>
        {form.lineItems.map((item, index) => (
          <View key={index} testID={`line-item-${index}`} style={styles.lineItemRow}>
            <TextInput
              style={[styles.input, styles.lineItemDesc]}
              value={item.description}
              onChangeText={(v) => updateLineItem(index, "description", v)}
              placeholder="Item description"
              placeholderTextColor="#666"
            />
            <TextInput
              style={[styles.input, styles.lineItemPrice]}
              value={item.price}
              onChangeText={(v) => updateLineItem(index, "price", v)}
              placeholder="0.00"
              placeholderTextColor="#666"
              keyboardType="numeric"
            />
            <TouchableOpacity onPress={() => removeLineItem(index)} style={styles.removeBtn}>
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        ))}

        <TouchableOpacity style={styles.addItemBtn} onPress={addLineItem}>
          <Text style={styles.addItemText}>+ Add Item</Text>
        </TouchableOpacity>

        {/* Save / Rescan buttons */}
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={isSaving}>
          {isSaving ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.saveBtnText}>Save Expense</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.rescanBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.rescanBtnText}>Re-scan</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  content: { padding: 20, paddingBottom: 40 },
  loadingContainer: { flex: 1, backgroundColor: "#0f0f1a", alignItems: "center", justifyContent: "center" },
  loadingText: { color: "#fff", marginTop: 16, fontSize: 16 },
  thumbnail: { width: "100%", height: 180, borderRadius: 8, marginBottom: 20 },
  sectionTitle: { color: "#fff", fontSize: 18, fontWeight: "700", marginBottom: 8, marginTop: 16 },
  hint: { color: "#9CA3AF", fontSize: 13, marginBottom: 16 },
  label: { color: "#9CA3AF", fontSize: 13, marginBottom: 4, marginTop: 12 },
  input: {
    backgroundColor: "#1E1E2E",
    color: "#fff",
    borderWidth: 2,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
  },
  lineItemRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  lineItemDesc: { flex: 2 },
  lineItemPrice: { flex: 1 },
  removeBtn: { padding: 8 },
  removeBtnText: { color: "#EF4444", fontSize: 18 },
  addItemBtn: {
    borderWidth: 1,
    borderColor: "#374151",
    borderStyle: "dashed",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
    marginTop: 12,
  },
  addItemText: { color: "#9CA3AF", fontSize: 15 },
  saveBtn: {
    backgroundColor: "#00D4AA",
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 28,
  },
  saveBtnText: { color: "#fff", fontWeight: "700", fontSize: 17 },
  rescanBtn: {
    borderWidth: 1,
    borderColor: "#374151",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  rescanBtnText: { color: "#9CA3AF", fontSize: 15 },
});
