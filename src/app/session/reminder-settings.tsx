import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Bell, Clock, Minus, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';

const QUICK_TIMES = ['06:30', '08:00', '12:15', '16:45', '19:30', '21:30'];

function shiftTimeByMinutes(timeStr: string | null, deltaMinutes: number): string {
  const [hRaw, mRaw] = (timeStr || '07:00').split(':');
  const h = Number(hRaw) || 7;
  const m = Number(mRaw) || 0;
  let total = (h * 60 + m + deltaMinutes) % (24 * 60);
  if (total < 0) total += 24 * 60;
  const nextH = Math.floor(total / 60);
  const nextM = total % 60;
  return `${String(nextH).padStart(2, '0')}:${String(nextM).padStart(2, '0')}`;
}

export default function ReminderSettingsModal() {
  const router = useRouter();
  const { points, togglePointReminder, updatePointReminderTime } = useHabits();
  const [expandedPointId, setExpandedPointId] = useState<string | null>(points[0]?.id ?? null);

  const handleDismissModal = () => {
    if (router.canDismiss()) {
      router.dismiss();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleAdjustTime = (pointId: string, current: string | null, delta: number) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    updatePointReminderTime(pointId, shiftTimeByMinutes(current, delta));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Bell size={18} color={colors.primary} strokeWidth={2} />
          <Text style={styles.headerTitle}>Pengingat Blok Waktu</Text>
        </View>
        <Pressable
          onPress={handleDismissModal}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Tutup pengaturan pengingat"
        >
          <X size={20} color={colors.textPrimary} strokeWidth={2} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.infoBanner}>
          <Text style={styles.description}>
            Pengingat kontekstual hanya berbunyi saat pergantian blok waktu apabila masih terdapat catatan yang belum selesai pada Titik Rutinitas tersebut.
          </Text>
        </View>

        <View style={styles.list}>
          {points.map((pt) => {
            const isExpanded = expandedPointId === pt.id;
            const currentTime = pt.reminder_time || '07:00';
            return (
              <View key={pt.id} style={styles.card}>
                <View style={styles.row}>
                  <Pressable
                    onPress={() => setExpandedPointId(isExpanded ? null : pt.id)}
                    style={styles.rowCopy}
                    accessibilityRole="button"
                    accessibilityLabel={`Atur jam pengingat ${pt.title}`}
                  >
                    <Text style={styles.rowTitle}>{pt.title}</Text>
                    <View style={styles.timeMetaRow}>
                      <Clock size={12} color={pt.reminder_enabled ? colors.accent : colors.textSecondary} strokeWidth={2} />
                      <Text
                        style={[
                          styles.rowTime,
                          tabularNums,
                          pt.reminder_enabled && styles.rowTimeActive,
                        ]}
                      >
                        {currentTime}
                      </Text>
                      <Text style={styles.rowStatus}>
                        • {pt.reminder_enabled ? 'Aktif' : 'Nonaktif'}
                      </Text>
                    </View>
                  </Pressable>

                  <Switch
                    value={pt.reminder_enabled}
                    onValueChange={() => togglePointReminder(pt.id)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.white}
                  />
                </View>

                {isExpanded ? (
                  <View style={styles.editorBox}>
                    <View style={styles.stepperRow}>
                      <Text style={styles.editorLabel}>Sesuaikan Jam</Text>
                      <View style={styles.stepperControls}>
                        <Pressable
                          onPress={() => handleAdjustTime(pt.id, currentTime, -15)}
                          style={styles.stepBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Kurangi 15 menit"
                        >
                          <Minus size={14} color={colors.textPrimary} strokeWidth={2.2} />
                        </Pressable>

                        <Text style={[styles.stepperValue, tabularNums]}>{currentTime}</Text>

                        <Pressable
                          onPress={() => handleAdjustTime(pt.id, currentTime, 15)}
                          style={styles.stepBtn}
                          accessibilityRole="button"
                          accessibilityLabel="Tambah 15 menit"
                        >
                          <Plus size={14} color={colors.textPrimary} strokeWidth={2.2} />
                        </Pressable>
                      </View>
                    </View>

                    <View style={styles.presetGrid}>
                      {QUICK_TIMES.map((preset) => {
                        const isChosen = currentTime === preset;
                        return (
                          <Pressable
                            key={preset}
                            onPress={() => updatePointReminderTime(pt.id, preset)}
                            style={[
                              styles.timePresetChip,
                              isChosen && styles.timePresetActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.timePresetText,
                                tabularNums,
                                isChosen && styles.timePresetTextActive,
                              ]}
                            >
                              {preset}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={handleDismissModal}
          accessibilityRole="button"
          accessibilityLabel="Selesai mengatur pengingat"
          style={({ pressed }) => [
            styles.doneBtn,
            shadows.primaryButton,
            { opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.doneBtnText}>Selesai</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.base,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: spacing.screen,
    gap: spacing.base,
    paddingBottom: 36,
  },
  infoBanner: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    padding: 14,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
  list: {
    gap: 12,
  },
  card: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.bento,
    padding: spacing.base,
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowCopy: {
    flex: 1,
    gap: 4,
  },
  rowTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  timeMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowTime: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  rowTimeActive: {
    color: colors.primary,
  },
  rowStatus: {
    fontFamily: fonts.medium,
    fontSize: 12,
    color: colors.textSecondary,
  },
  editorBox: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editorLabel: {
    fontFamily: fonts.medium,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.textPrimary,
    minWidth: 48,
    textAlign: 'center',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  timePresetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timePresetActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  timePresetText: {
    fontFamily: fonts.semiBold,
    fontSize: 12,
    color: colors.textSecondary,
  },
  timePresetTextActive: {
    color: colors.white,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  doneBtn: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
});
