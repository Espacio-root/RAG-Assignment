import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { Settings, Share2, User } from "lucide-react-native";
import { THEME } from "../constants/theme";

export const Header = () => (
  <View style={styles.header}>
    <View style={styles.left}>
      <Text style={styles.title}>Cortex</Text>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>RAG</Text>
      </View>
    </View>
    <View style={styles.right}>
      <TouchableOpacity style={styles.iconBtn}>
        <Share2 size={20} color={THEME.colors.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.iconBtn}>
        <Settings size={20} color={THEME.colors.textSecondary} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.profileBtn}>
        <User size={20} color="#fff" />
      </TouchableOpacity>
    </View>
  </View>
);

const styles = StyleSheet.create({
  header: {
    height: 64,
    backgroundColor: THEME.colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: THEME.colors.border,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: THEME.colors.textPrimary,
    fontFamily: Platform.OS === "ios" ? "System" : "sans-serif",
  },
  badge: {
    backgroundColor: THEME.colors.accentLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    color: THEME.colors.accent,
    fontWeight: "700",
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  profileBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.colors.accent,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
});
