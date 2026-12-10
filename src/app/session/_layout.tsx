import { Stack } from 'expo-router';
import React from 'react';
import { colors } from '../../constants/theme';

export default function SessionLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="add-log" />
      <Stack.Screen name="reminder-settings" />
      <Stack.Screen name="focus-timer" />
      <Stack.Screen name="cardio-tracker" />
      <Stack.Screen name="share-card" />
    </Stack>
  );
}
