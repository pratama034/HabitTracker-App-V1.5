import * as Haptics from 'expo-haptics';
import { Tabs, useRouter } from 'expo-router';
import { CalendarDays, Home, LucideIcon, Plus, Timer, User } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, shadows } from '../../constants/theme';

type CustomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

const TAB_CONFIG: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: 'Beranda', Icon: Home },
  history: { label: 'Riwayat', Icon: CalendarDays },
  focus: { label: 'Fokus', Icon: Timer },
  profile: { label: 'Profil', Icon: User },
};

function CustomBottomTabBar({ state, emitter, navigateToTab }: CustomTabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const leftRoutes = state.routes.slice(0, 2);
  const rightRoutes = state.routes.slice(2, 4);

  const handleFabPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    router.push('/session/add-log');
  };

  const renderTab = (route: (typeof state.routes)[number], index: number) => {
    const isFocused = state.index === index;
    const cfg = TAB_CONFIG[route.name] ?? { label: route.name, Icon: Home };
    const Icon = cfg.Icon;

    const onPress = () => {
      const event = emitter.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigateToTab(route.key);
      }
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={`Tab ${cfg.label}`}
        style={styles.tabButton}
      >
        <Icon
          size={21}
          color={isFocused ? colors.primary : colors.textSecondary}
          strokeWidth={isFocused ? 2.1 : 1.75}
        />
        <Text style={[styles.tabLabel, isFocused && styles.tabLabelActive]}>
          {cfg.label}
        </Text>
        <View style={[styles.activeDot, isFocused && styles.activeDotVisible]} />
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.tabBarContainer,
        { paddingBottom: Math.max(insets.bottom, 10) },
      ]}
    >
      <View style={styles.tabGroup}>
        {leftRoutes.map((route, idx) => renderTab(route, idx))}
      </View>

      {/* Center Floating Action Button (+) — Warm Amber (#D97706) */}
      <View style={styles.fabSlot}>
        <Pressable
          onPress={handleFabPress}
          accessibilityRole="button"
          accessibilityLabel="Tambah catatan kebiasaan baru"
          style={({ pressed }) => [
            styles.fab,
            shadows.fab,
            pressed && styles.fabPressed,
          ]}
        >
          <Plus size={26} color={colors.white} strokeWidth={2.4} />
        </Pressable>
      </View>

      <View style={styles.tabGroup}>
        {rightRoutes.map((route, idx) => renderTab(route, idx + 2))}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomBottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
      <Tabs.Screen name="history" options={{ title: 'Riwayat' }} />
      <Tabs.Screen name="focus" options={{ title: 'Fokus' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    paddingHorizontal: 10,
  },
  tabGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabButton: {
    minWidth: 56,
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    color: colors.textSecondary,
  },
  tabLabelActive: {
    fontFamily: fonts.bold,
    color: colors.primary,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: 'transparent',
    marginTop: 1,
  },
  activeDotVisible: {
    backgroundColor: colors.primary,
  },
  fabSlot: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -30,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.background,
  },
  fabPressed: {
    transform: [{ scale: 0.94 }],
  },
});
