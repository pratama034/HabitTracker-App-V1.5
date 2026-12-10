import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '../../constants/theme';

export default function SessionLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        presentation: 'modal',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen
        name="add-log"
        options={{ title: 'Catat Rutinitas', presentation: 'modal' }}
      />
      <Stack.Screen
        name="focus-timer"
        options={{ title: 'Fokus Belajar', presentation: 'modal' }}
      />
      <Stack.Screen
        name="cardio-tracker"
        options={{ title: 'Pelacak Kardio', presentation: 'modal' }}
      />
      <Stack.Screen
        name="reminder-settings"
        options={{ title: 'Pengingat Blok Waktu', presentation: 'modal' }}
      />
      <Stack.Screen
        name="share-card"
        options={{ title: 'Kartu Poster Lari', presentation: 'modal' }}
      />
    </Stack>
  );
}
