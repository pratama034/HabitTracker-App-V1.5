import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { CheckSquare, Footprints, Timer, X } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadows, spacing, tabularNums } from '../../constants/theme';
import { useHabits } from '../../store/HabitContext';
import { LogType } from '../../types/habit';

const DAYS = [
  { code: 1, label: 'Sen' },
  { code: 2, label: 'Sel' },
  { code: 3, label: 'Rab' },
  { code: 4, label: 'Kam' },
  { code: 5, label: 'Jum' },
  { code: 6, label: 'Sab' },
  { code: 0, label: 'Min' },
];

export default function AddLogModal() {
  const router = useRouter();
  const { points, addHabitLog } = useHabits();

  const initialPoint = points[0];
  const [content, setContent] = useState('');
  const [selectedPointId, setSelectedPointId] = useState(initialPoint?.id ?? '');
  const [timeSlot, setTimeSlot] = useState(initialPoint?.reminder_time || '07:00');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!selectedPointId && points.length > 0) {
      setSelectedPointId(points[0].id);
      if (points[0].reminder_time) {
        setTimeSlot(points[0].reminder_time);
      }
    }
  }, [points, selectedPointId]);
  const [logType, setLogType] = useState<LogType>('check');

  // Target & Step states per tracking mode
  const [isQuantitative, setIsQuantitative] = useState(false);
  const [checkTarget, setCheckTarget] = useState('2000');
  const [stepIncrement, setStepIncrement] = useState('250');
  const [unitLabel, setUnitLabel] = useState('ml');

  const [timerTarget, setTimerTarget] = useState('25');
  const [cardioTarget, setCardioTarget] = useState('5.0');

  const [repeatEnabled, setRepeatEnabled] = useState(false);
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 3, 5]);
  const [isPriority, setIsPriority] = useState(false);
  const [reflectionNote, setReflectionNote] = useState('');

  const handleSelectPoint = (pointId: string) => {
    setSelectedPointId(pointId);
    const pt = points.find((item) => item.id === pointId);
    if (pt?.reminder_time) {
      setTimeSlot(pt.reminder_time);
    }
  };

  const toggleDay = (code: number) => {
    setSelectedDays((prev) =>
      prev.includes(code) ? prev.filter((d) => d !== code) : [...prev, code]
    );
  };

  const handleDismissModal = () => {
    if (router.canDismiss()) {
      router.dismiss();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSave = async () => {
    if (!content.trim() || isSaving) return;

    setIsSaving(true);
    const parsedTarget =
      logType === 'timer'
        ? Math.max(5, Number(timerTarget) || 25)
        : logType === 'cardio'
          ? Math.max(0.5, Number(cardioTarget) || 5)
          : isQuantitative
            ? Math.max(1, Number(checkTarget) || 100)
            : 1;

    const parsedStep =
      logType === 'check' && isQuantitative
        ? Math.max(1, Number(stepIncrement) || 10)
        : null;

    const resolvedUnit =
      logType === 'timer'
        ? 'mnt'
        : logType === 'cardio'
          ? 'km'
          : isQuantitative
            ? unitLabel.trim() || 'unit'
            : null;

    const saved = await addHabitLog({
      point_id: selectedPointId,
      content: content.trim(),
      time_slot: timeSlot.trim() || '09:00',
      log_type: logType,
      target_value: parsedTarget,
      step_increment: parsedStep,
      unit_label: resolvedUnit,
      is_priority: isPriority,
      recurrence_days: repeatEnabled ? selectedDays : [],
      reflection_note: reflectionNote.trim() || null,
    });

    setIsSaving(false);
    if (!saved) return;

    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    handleDismissModal();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Modal Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Catat Rutinitas</Text>
            <Text style={styles.headerSub}>Tambah cepat kurang dari 5 detik</Text>
          </View>
          <Pressable
            onPress={handleDismissModal}
            style={styles.closeBtn}
            accessibilityRole="button"
            accessibilityLabel="Tutup lembar tambah catatan"
          >
            <X size={20} color={colors.textPrimary} strokeWidth={2} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* 1. Judul Catatan */}
          <View style={styles.field}>
            <Text style={styles.label}>Judul Catatan</Text>
            <TextInput
              value={content}
              onChangeText={setContent}
              placeholder="Contoh: Review Basis Data atau Minum Air"
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
              autoFocus
            />
          </View>

          {/* 2. Titik Rutinitas */}
          <View style={styles.field}>
            <Text style={styles.label}>Titik Rutinitas</Text>
            <View style={styles.chipWrap}>
              {points.map((pt) => {
                const active = selectedPointId === pt.id;
                return (
                  <Pressable
                    key={pt.id}
                    onPress={() => handleSelectPoint(pt.id)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {pt.title}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 3. Jam / Blok Waktu */}
          <View style={styles.field}>
            <Text style={styles.label}>Jam Blok Waktu</Text>
            <TextInput
              value={timeSlot}
              onChangeText={setTimeSlot}
              placeholder="07:00 atau 13:00–13:50"
              placeholderTextColor={colors.textSecondary}
              style={[styles.input, tabularNums]}
            />
          </View>

          {/* 4. Mode Pelacakan */}
          <View style={styles.field}>
            <Text style={styles.label}>Mode Pelacakan</Text>
            <View style={styles.modeRow}>
              {(
                [
                  { id: 'check', label: 'Checklist', Icon: CheckSquare },
                  { id: 'timer', label: 'Fokus', Icon: Timer },
                  { id: 'cardio', label: 'Kardio', Icon: Footprints },
                ] as const
              ).map((mode) => {
                const active = logType === mode.id;
                const Icon = mode.Icon;
                return (
                  <Pressable
                    key={mode.id}
                    onPress={() => setLogType(mode.id)}
                    style={[styles.modeBtn, active && styles.modeBtnActive]}
                  >
                    <Icon
                      size={15}
                      color={active ? colors.white : colors.textSecondary}
                      strokeWidth={1.9}
                    />
                    <Text style={[styles.modeText, active && styles.modeTextActive]}>
                      {mode.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 5. Target & Langkah Cepat sesuai Mode */}
          {logType === 'check' ? (
            <View style={styles.optionBox}>
              <View style={styles.switchRow}>
                <View style={styles.switchCopy}>
                  <Text style={styles.optionTitle}>Target Bertahap (Quick-Increment)</Text>
                  <Text style={styles.optionSub}>
                    Aktifkan tombol tambah cepat di Beranda (misal +250ml).
                  </Text>
                </View>
                <Switch
                  value={isQuantitative}
                  onValueChange={setIsQuantitative}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.white}
                />
              </View>

              {isQuantitative ? (
                <View style={styles.quantGrid}>
                  <View style={styles.quantField}>
                    <Text style={styles.miniLabel}>Target</Text>
                    <TextInput
                      value={checkTarget}
                      onChangeText={setCheckTarget}
                      keyboardType="numeric"
                      style={[styles.miniInput, tabularNums]}
                    />
                  </View>
                  <View style={styles.quantField}>
                    <Text style={styles.miniLabel}>Langkah (+)</Text>
                    <TextInput
                      value={stepIncrement}
                      onChangeText={setStepIncrement}
                      keyboardType="numeric"
                      style={[styles.miniInput, tabularNums]}
                    />
                  </View>
                  <View style={styles.quantField}>
                    <Text style={styles.miniLabel}>Satuan</Text>
                    <TextInput
                      value={unitLabel}
                      onChangeText={setUnitLabel}
                      style={styles.miniInput}
                    />
                  </View>
                </View>
              ) : null}
            </View>
          ) : logType === 'timer' ? (
            <View style={styles.optionBox}>
              <Text style={styles.optionTitle}>Target Durasi Fokus (menit)</Text>
              <View style={styles.presetRow}>
                {['25', '45', '50'].map((val) => {
                  const active = timerTarget === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => setTimerTarget(val)}
                      style={[styles.presetChip, active && styles.presetChipActive]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          tabularNums,
                          active && styles.presetTextActive,
                        ]}
                      >
                        {val} mnt
                      </Text>
                    </Pressable>
                  );
                })}
                <TextInput
                  value={timerTarget}
                  onChangeText={setTimerTarget}
                  keyboardType="numeric"
                  style={[styles.miniInputInline, tabularNums]}
                  placeholder="mnt"
                />
              </View>
            </View>
          ) : (
            <View style={styles.optionBox}>
              <Text style={styles.optionTitle}>Target Jarak Kardio (km)</Text>
              <View style={styles.presetRow}>
                {['3.0', '5.0', '8.0'].map((val) => {
                  const active = cardioTarget === val;
                  return (
                    <Pressable
                      key={val}
                      onPress={() => setCardioTarget(val)}
                      style={[styles.presetChip, active && styles.presetChipActive]}
                    >
                      <Text
                        style={[
                          styles.presetText,
                          tabularNums,
                          active && styles.presetTextActive,
                        ]}
                      >
                        {val} km
                      </Text>
                    </Pressable>
                  );
                })}
                <TextInput
                  value={cardioTarget}
                  onChangeText={setCardioTarget}
                  keyboardType="decimal-pad"
                  style={[styles.miniInputInline, tabularNums]}
                  placeholder="km"
                />
              </View>
            </View>
          )}

          {/* 6. Template Rutinitas Berulang (RoutineTemplate) */}
          <View style={styles.optionBox}>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.optionTitle}>Ulangi pada Hari Tertentu</Text>
                <Text style={styles.optionSub}>
                  Simpan pola ke RoutineTemplate agar muncul otomatis tiap pekan.
                </Text>
              </View>
              <Switch
                value={repeatEnabled}
                onValueChange={setRepeatEnabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.white}
              />
            </View>

            {repeatEnabled ? (
              <View style={styles.daysRow}>
                {DAYS.map((day) => {
                  const selected = selectedDays.includes(day.code);
                  return (
                    <Pressable
                      key={day.code}
                      onPress={() => toggleDay(day.code)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: selected }}
                      style={[styles.dayPill, selected && styles.dayPillSelected]}
                    >
                      <Text style={[styles.dayText, selected && styles.dayTextSelected]}>
                        {day.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* 7. Prioritas Hari Ini */}
          <View style={styles.optionBox}>
            <View style={styles.switchRow}>
              <View style={styles.switchCopy}>
                <Text style={styles.optionTitle}>Prioritas Hari Ini</Text>
                <Text style={styles.optionSub}>
                  Tampilkan pada blok Deep Ink Navy utama di grid Beranda.
                </Text>
              </View>
              <Switch
                value={isPriority}
                onValueChange={setIsPriority}
                trackColor={{ false: colors.border, true: colors.accent }}
                thumbColor={colors.white}
              />
            </View>
          </View>

          {/* 8. Catatan Refleksi Opsional */}
          <View style={styles.field}>
            <Text style={styles.label}>Catatan Singkat / Refleksi (Opsional)</Text>
            <TextInput
              value={reflectionNote}
              onChangeText={setReflectionNote}
              placeholder="Satu baris konteks atau target khusus hari ini..."
              placeholderTextColor={colors.textSecondary}
              style={styles.input}
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={handleSave}
            disabled={!content.trim() || isSaving}
            style={({ pressed }) => [
              styles.saveBtn,
              shadows.primaryButton,
              (!content.trim() || isSaving) && styles.saveBtnDisabled,
              pressed && styles.pressed,
            ]}
          >
            {isSaving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.saveBtnText}>
                {repeatEnabled ? 'Simpan Catatan & Template' : 'Simpan Catatan'}
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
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
  headerTitle: {
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  headerSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 1,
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
  scrollContent: {
    padding: spacing.screen,
    gap: 18,
    paddingBottom: 32,
  },
  field: {
    gap: 8,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: spacing.base,
    fontFamily: fonts.regular,
    fontSize: 14.5,
    color: colors.textPrimary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  chipActive: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: colors.white,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    height: 46,
    borderRadius: radius.input,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modeBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  modeText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  modeTextActive: {
    color: colors.white,
  },
  optionBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.bento,
    padding: spacing.base,
    gap: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchCopy: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  optionSub: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  quantGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  quantField: {
    flex: 1,
    gap: 4,
  },
  miniLabel: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  miniInput: {
    height: 42,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  presetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 13,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: {
    backgroundColor: colors.primary,
  },
  presetText: {
    fontFamily: fonts.semiBold,
    fontSize: 12.5,
    color: colors.textSecondary,
  },
  presetTextActive: {
    color: colors.white,
  },
  miniInputInline: {
    flex: 1,
    height: 40,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.textPrimary,
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  dayPill: {
    flex: 1,
    height: 38,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayPillSelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontFamily: fonts.semiBold,
    fontSize: 11.5,
    color: colors.textSecondary,
  },
  dayTextSelected: {
    color: colors.white,
  },
  footer: {
    paddingHorizontal: spacing.screen,
    paddingVertical: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  saveBtn: {
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.45,
  },
  saveBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  pressed: {
    opacity: 0.9,
  },
});
