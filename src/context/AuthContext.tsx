import { Session, User } from '@supabase/supabase-js';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';

interface AuthActionResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isDemoMode: boolean;
  isLoading: boolean;
  isAuthLoading: boolean;
  enterDemoMode: () => void;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (
    fullName: string,
    email: string,
    password: string,
    majorSemester?: string
  ) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapAuthErrorMessage(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Data masuk belum sesuai. Coba periksa email dan kata sandimu.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email belum terverifikasi. Periksa kotak masuk emailmu terlebih dahulu.';
  }
  if (lower.includes('user already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk menggunakan akun tersebut.';
  }
  if (lower.includes('password should be at least')) {
    return 'Kata sandi minimal terdiri dari 6 karakter.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Koneksi internet terganggu. Periksa jaringan lalu coba lagi.';
  }
  return rawMessage || 'Terjadi kendala autentikasi. Silakan coba lagi.';
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          setSession(data.session ?? null);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setSession(null);
          setIsLoading(false);
        }
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const enterDemoMode = useCallback(() => {
    setIsDemoMode(true);
    setIsLoading(false);
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { error: mapAuthErrorMessage(error.message) };
      }

      setIsDemoMode(false);
      return { error: null };
    } catch {
      return { error: 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.' };
    }
  }, []);

  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      majorSemester?: string
    ): Promise<AuthActionResult> => {
      try {
        const cleanName = fullName.trim();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: cleanName,
            },
          },
        });

        if (error) {
          return { error: mapAuthErrorMessage(error.message) };
        }

        // Jika sesi langsung aktif dan user mengisi jurusan/semester, perbarui profil
        if (data.session?.user && majorSemester?.trim()) {
          await supabase
            .from('profiles')
            .update({ major_semester: majorSemester.trim() })
            .eq('id', data.session.user.id);
        }

        return {
          error: null,
          needsEmailConfirmation: !data.session,
        };
      } catch {
        return { error: 'Tidak dapat terhubung ke server. Periksa koneksi internetmu.' };
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setIsDemoMode(false);
    try {
      await supabase.auth.signOut();
    } finally {
      setSession(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      isDemoMode,
      isLoading,
      isAuthLoading: isLoading,
      enterDemoMode,
      signIn,
      signUp,
      signOut,
    }),
    [session, isDemoMode, isLoading, enterDemoMode, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
