import { Link, useRouter } from 'expo-router';
import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
import { externalStyles } from '../../constants/styles';
import { colors, fonts, radius, shadows, spacing } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, enterDemoMode } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    if (isLoading) return;
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password.trim()) {
      setErrorMsg('Data masuk belum sesuai. Coba periksa email dan kata sandimu.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);
    const { error } = await signIn(trimmedEmail, password);
    setIsLoading(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    router.replace('/(tabs)');
  };

  const handleEnterDemoMode = () => {
    enterDemoMode();
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={externalStyles.screenContainer}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar: BrandLogo + App Icon (<Image>) */}
          <View style={styles.headerBrand}>
            <BrandLogo size={44} showWordmark />
            <View style={styles.appIconFrame}>
              <Image
                source={require('../../../assets/images/icon.png')}
                style={styles.appIconImage}
                resizeMode="cover"
                accessibilityLabel="Ikon aplikasi HabitTracker"
              />
            </View>
          </View>

          {/* Editorial Title */}
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Masuk</Text>
            <Text style={styles.subtitle}>
              Masuk untuk melanjutkan rutinitasmu.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email Kampus atau Pribadi</Text>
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
                  externalStyles.authInput,
                  {
                    borderColor:
                      focusedField === 'email' ? colors.primary : colors.border,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Kata Sandi</Text>
              <View
                style={[
                  styles.passwordWrap,
                  {
                    borderColor:
                      focusedField === 'password' ? colors.primary : colors.border,
                  },
                ]}
              >
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Masukkan kata sandi"
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  editable={!isLoading}
                  onSubmitEditing={handleLogin}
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

            <Pressable
              onPress={handleLogin}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Masuk ke HabitTracker"
              style={({ pressed }) => [
                externalStyles.primaryPillButton,
                shadows.primaryButton,
                {
                  marginTop: spacing.sm,
                  opacity: isLoading ? 0.72 : pressed ? 0.92 : 1,
                },
              ]}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Masuk</Text>
              )}
            </Pressable>

            {/* Tombol halus Mode Demo Lokal untuk praktikum / kondisi offline lab */}
            <Pressable
              onPress={handleEnterDemoMode}
              disabled={isLoading}
              accessibilityRole="button"
              accessibilityLabel="Masuk Mode Demo Lokal tanpa internet"
              style={({ pressed }) => [
                styles.demoButton,
                { opacity: pressed ? 0.82 : 1 },
              ]}
            >
              <Text style={styles.demoButtonText}>Masuk Mode Demo Lokal</Text>
            </Pressable>
          </View>

          {/* Footer link */}
          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Belum punya akun? </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable hitSlop={8}>
                <Text style={styles.footerLink}>Daftar sekarang</Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.section,
    paddingTop: spacing.base,
    paddingBottom: spacing.large,
    justifyContent: 'space-between',
  },
  headerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.large,
  },
  appIconFrame: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primary,
  },
  appIconImage: {
    width: 44,
    height: 44,
    borderRadius: 12,
  },
  titleBlock: {
    marginBottom: spacing.large,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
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
    gap: 8,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  passwordWrap: {
    height: 52,
    borderWidth: 1,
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
  primaryButtonText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.white,
    letterSpacing: 0.1,
  },
  demoButton: {
    height: 48,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoButtonText: {
    fontFamily: fonts.semiBold,
    fontSize: 13.5,
    color: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.large,
    paddingTop: spacing.base,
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
