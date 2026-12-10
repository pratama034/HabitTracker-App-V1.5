import { useRouter } from 'expo-router';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../../components/BrandLogo';
import { colors, fonts, radius, shadows, spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [majorSemester, setMajorSemester] = useState('Informatika • Semester 5');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    if (isLoading) return;
    const trimmedEmail = email.trim();
    if (!fullName.trim() || !trimmedEmail || password.trim().length < 6) {
      setErrorMsg('Lengkapi nama lengkap, email valid, dan kata sandi minimal 6 karakter.');
      return;
    }

    setErrorMsg(null);
    setInfoMsg(null);
    setIsLoading(true);

    const { error, needsEmailConfirmation } = await signUp(
      fullName.trim(),
      trimmedEmail,
      password,
      majorSemester.trim()
    );

    setIsLoading(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    if (needsEmailConfirmation) {
      setInfoMsg(
        'Akun berhasil dibuat. Periksa emailmu untuk verifikasi akun, lalu masuk menggunakan email dan kata sandi tersebut.'
      );
      return;
    }

    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topRow}>
            <BrandLogo size={42} showWordmark />
            <Pressable
              onPress={() => router.back()}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke halaman Masuk"
            >
              <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.9} />
            </Pressable>
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Daftar</Text>
            <Text style={styles.subtitle}>
              Mulai bangun kebiasaan yang ingin kamu jaga.
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nama Lengkap</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                placeholder="Pratama Rizqi"
                placeholderTextColor={colors.textSecondary}
                editable={!isLoading}
                style={[
                  styles.input,
                  focusedField === 'name' && styles.inputFocused,
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Jurusan &amp; Semester</Text>
              <TextInput
                value={majorSemester}
                onChangeText={setMajorSemester}
                onFocus={() => setFocusedField('major')}
                onBlur={() => setFocusedField(null)}
                placeholder="Informatika • Semester 5"
                placeholderTextColor={colors.textSecondary}
                editable={!isLoading}
                style={[
                  styles.input,
                  focusedField === 'major' && styles.inputFocused,
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                placeholder="nama@student.ac.id"
                placeholderTextColor={colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                style={[
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Kata Sandi</Text>
              <View
                style={[
                  styles.passwordWrap,
                  focusedField === 'password' && styles.inputFocused,
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Minimal 6 karakter"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                  onSubmitEditing={handleRegister}
                  style={styles.passwordInput}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeButton}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                  }
                >
                  {showPassword ? (
                    <EyeOff size={20} color={colors.textSecondary} strokeWidth={1.85} />
                  ) : (
                    <Eye size={20} color={colors.textSecondary} strokeWidth={1.85} />
                  )}
                </Pressable>
              </View>
            </View>

            {errorMsg ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {infoMsg ? (
              <View style={styles.infoBox}>
                <Text style={styles.infoText}>{infoMsg}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleRegister}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Daftar akun baru"
              style={({ pressed }) => [
                styles.primaryButton,
                shadows.primaryButton,
                isLoading && styles.buttonDisabled,
                pressed && styles.primaryButtonPressed,
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Daftar</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Sudah punya akun? </Text>
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <Text style={styles.footerLink}>Masuk</Text>
            </Pressable>
          </View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.section,
    paddingTop: spacing.base,
    paddingBottom: spacing.large,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.section,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    marginBottom: spacing.section,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.7,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
  },
  form: {
    gap: 16,
  },
  fieldGroup: {
    gap: 7,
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
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.background,
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  passwordWrap: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    paddingLeft: spacing.base,
    paddingRight: spacing.sm,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.textPrimary,
  },
  eyeButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.input,
    backgroundColor: colors.dangerTint,
  },
  errorText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: colors.danger,
  },
  infoBox: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.input,
    backgroundColor: colors.accentTint,
  },
  infoText: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  primaryButton: {
    height: 54,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  buttonDisabled: {
    opacity: 0.72,
  },
  primaryButtonPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  primaryButtonText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.section,
    paddingTop: spacing.sm,
  },
  footerText: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.textSecondary,
  },
  footerLink: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    color: colors.primary,
  },
});
