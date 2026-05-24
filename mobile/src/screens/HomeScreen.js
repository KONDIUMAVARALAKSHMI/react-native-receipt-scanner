import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { getExpenses, getMonthlySummary } from "../utils/api";

export default function HomeScreen({ navigation }) {
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7);

  async function loadData() {
    try {
      const [expList, sum] = await Promise.all([
        getExpenses(),
        getMonthlySummary(currentMonth),
      ]);
      setExpenses(expList.reverse());
      setSummary(sum);
    } catch (e) {
      // Backend may not be running in demo mode
      console.warn("API not reachable:", e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  function onRefresh() {
    setRefreshing(true);
    loadData();
  }

  function CategoryBadge({ category }) {
    const colors = {
      Groceries: "#10B981",
      Food: "#F59E0B",
      Coffee: "#8B5CF6",
      Gas: "#EF4444",
      Travel: "#3B82F6",
      Healthcare: "#06B6D4",
      Entertainment: "#EC4899",
      Utilities: "#6B7280",
      Uncategorized: "#374151",
    };
    const color = colors[category] || "#374151";
    return (
      <View style={[styles.badge, { backgroundColor: color + "33", borderColor: color }]}>
        <Text style={[styles.badgeText, { color }]}>{category}</Text>
      </View>
    );
  }

  function ExpenseItem({ item }) {
    return (
      <View style={styles.expenseCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.expenseMerchant}>{item.merchant}</Text>
          <Text style={styles.expenseDate}>{item.purchase_date}</Text>
          <CategoryBadge category={item.category} />
        </View>
        <Text style={styles.expenseAmount}>${Number(item.total).toFixed(2)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Summary card */}
      {summary && (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryMonth}>{currentMonth}</Text>
          <Text style={styles.summaryTotal}>${Number(summary.total_expenses).toFixed(2)}</Text>
          <Text style={styles.summaryLabel}>Total this month</Text>
          {Object.entries(summary.category_summary || {}).map(([cat, amt]) => (
            <View key={cat} style={styles.summaryRow}>
              <Text style={styles.summaryCategory}>{cat}</Text>
              <Text style={styles.summaryAmount}>${Number(amt).toFixed(2)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Expense list */}
      {loading ? (
        <ActivityIndicator size="large" color="#00D4AA" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={expenses}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ExpenseItem item={item} />}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00D4AA" />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No expenses yet.</Text>
              <Text style={styles.emptySubtext}>Scan a receipt to get started!</Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => navigation.navigate("Camera")}>
        <Text style={styles.fabText}>📷</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f1a" },
  summaryCard: {
    margin: 16,
    backgroundColor: "#1a1a2e",
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: "#2D2D44",
  },
  summaryMonth: { color: "#9CA3AF", fontSize: 13, marginBottom: 4 },
  summaryTotal: { color: "#00D4AA", fontSize: 36, fontWeight: "800" },
  summaryLabel: { color: "#6B7280", fontSize: 13, marginBottom: 12 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 4 },
  summaryCategory: { color: "#9CA3AF", fontSize: 14 },
  summaryAmount: { color: "#fff", fontSize: 14, fontWeight: "600" },
  expenseCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1E1E2E",
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    padding: 16,
  },
  expenseMerchant: { color: "#fff", fontSize: 16, fontWeight: "600" },
  expenseDate: { color: "#6B7280", fontSize: 12, marginTop: 2, marginBottom: 6 },
  expenseAmount: { color: "#00D4AA", fontSize: 18, fontWeight: "700" },
  badge: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: { fontSize: 12, fontWeight: "600" },
  emptyState: { alignItems: "center", marginTop: 60 },
  emptyText: { color: "#9CA3AF", fontSize: 18, fontWeight: "600" },
  emptySubtext: { color: "#6B7280", fontSize: 14, marginTop: 8 },
  fab: {
    position: "absolute",
    bottom: 32,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#00D4AA",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#00D4AA",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  fabText: { fontSize: 26 },
});
