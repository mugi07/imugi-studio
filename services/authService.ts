import { supabase } from './supabaseConfig';
import type { User, Session } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

export type { User };

/**
 * Inscription avec email et mot de passe
 */
export const signUpWithEmail = async (
  email: string,
  password: string,
  displayName: string
): Promise<User | null> => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { display_name: displayName },
    },
  });

  if (error) throw new Error(error.message);
  return data.user;
};

/**
 * Connexion avec email et mot de passe
 */
export const signInWithEmail = async (
  email: string,
  password: string
): Promise<User | null> => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes('Invalid login credentials')) {
      throw new Error('Email ou mot de passe incorrect.');
    }
    throw new Error(error.message);
  }
  return data.user;
};

/**
 * Connexion avec Google (OAuth)
 * Sur Android/iOS, ouvre le navigateur via @capacitor/browser
 */
export const signInWithGoogle = async (): Promise<void> => {
  const redirectTo = Capacitor.isNativePlatform()
    ? 'com.imugiai.studio://auth/callback'
    : `${window.location.origin}/auth/callback`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: Capacitor.isNativePlatform(),
    },
  });

  if (error) throw new Error(error.message);

  // Sur mobile natif, ouvrir l'URL dans le navigateur Capacitor
  if (Capacitor.isNativePlatform() && data?.url) {
    await Browser.open({ url: data.url });
  }
};

/**
 * Deconnexion
 */
export const signOutUser = async (): Promise<void> => {
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
};

/**
 * Recupere l'utilisateur actuellement connecte
 */
export const getCurrentUser = async (): Promise<User | null> => {
  const { data } = await supabase.auth.getUser();
  return data.user;
};

/**
 * Recupere la session courante
 */
export const getSession = async (): Promise<Session | null> => {
  const { data } = await supabase.auth.getSession();
  return data.session;
};

/**
 * Ecoute les changements d'etat d'authentification
 */
export const onAuthStateChange = (
  callback: (user: User | null) => void
): (() => void) => {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
};

/**
 * Reinitialisation mot de passe
 */
export const resetPassword = async (email: string): Promise<void> => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw new Error(error.message);
};
