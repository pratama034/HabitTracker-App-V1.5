import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl.startsWith('https://') && supabaseAnonKey.length > 10
);

if (!isSupabaseConfigured) {
  console.warn(
    '[Supabase] EXPO_PUBLIC_SUPABASE_URL atau EXPO_PUBLIC_SUPABASE_ANON_KEY belum diatur di file .env.'
  );
}

const CHUNK_SIZE = 1800;

/**
 * Adapter penyimpanan token JWT terenkripsi:
 * - Android & iOS: expo-secure-store (dengan chunking aman agar token > 2KB tidak terpotong di Android)
 * - Web: fallback aman ke window.localStorage
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
      return null;
    }

    try {
      const direct = await SecureStore.getItemAsync(key);
      if (direct !== null) return direct;

      const chunkCountRaw = await SecureStore.getItemAsync(`${key}__chunks`);
      if (!chunkCountRaw) return null;

      const chunkCount = Number(chunkCountRaw);
      if (!Number.isFinite(chunkCount) || chunkCount <= 0) return null;

      const parts: string[] = [];
      for (let i = 0; i < chunkCount; i++) {
        const part = await SecureStore.getItemAsync(`${key}__chunk_${i}`);
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join('');
    } catch {
      return null;
    }
  },

  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
      return;
    }

    try {
      // Bersihkan chunk lama terlebih dahulu
      const oldCountRaw = await SecureStore.getItemAsync(`${key}__chunks`);
      if (oldCountRaw) {
        const oldCount = Number(oldCountRaw);
        for (let i = 0; i < oldCount; i++) {
          await SecureStore.deleteItemAsync(`${key}__chunk_${i}`);
        }
        await SecureStore.deleteItemAsync(`${key}__chunks`);
      }

      if (value.length <= CHUNK_SIZE) {
        await SecureStore.setItemAsync(key, value);
        return;
      }

      // Hapus key tunggal jika sebelumnya ada, lalu simpan dalam chunk aman
      await SecureStore.deleteItemAsync(key);
      const totalChunks = Math.ceil(value.length / CHUNK_SIZE);
      for (let i = 0; i < totalChunks; i++) {
        const chunk = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
        await SecureStore.setItemAsync(`${key}__chunk_${i}`, chunk);
      }
      await SecureStore.setItemAsync(`${key}__chunks`, String(totalChunks));
    } catch {
      // Jangan lempar error mentah agar alur auth tidak crash
    }
  },

  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
      return;
    }

    try {
      await SecureStore.deleteItemAsync(key);
      const countRaw = await SecureStore.getItemAsync(`${key}__chunks`);
      if (countRaw) {
        const count = Number(countRaw);
        for (let i = 0; i < count; i++) {
          await SecureStore.deleteItemAsync(`${key}__chunk_${i}`);
        }
        await SecureStore.deleteItemAsync(`${key}__chunks`);
      }
    } catch {
      // Abaikan error saat penghapusan item tidak ditemukan
    }
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Sinkronisasi auto-refresh token saat aplikasi aktif/background di perangkat mobile
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
