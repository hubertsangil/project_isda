/**
 * AuthService - F-01: Auth & Offline Session
 * Supabase Auth with offline session caching using react-native-keychain
 */

import {
  signUp as supabaseSignUp,
  signIn as supabaseSignIn,
  signOut as supabaseSignOut,
  getCurrentUser,
  getSession,
  onAuthStateChange,
} from './supabase';
import * as SecureStore from 'react-native-keychain';
import type { User } from '@supabase/supabase-js';

const AUTH_TOKEN_KEY = 'auth_tokens';
const OFFLINE_SESSION_KEY = 'offline_session';

export interface AuthResult {
  user: User | null;
  error: Error | null;
}

export interface OfflineSession {
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix timestamp
}

class AuthService {
  private authStateListeners: ((user: User | null) => void)[] = [];
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    // Listen for auth state changes
    onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      this.notifyListeners(user);

      // Cache session for offline use
      if (session) {
        this.cacheSession(session);
      } else {
        this.clearCachedSession();
      }
    });

    // Try to restore offline session
    await this.restoreOfflineSession();
    this.initialized = true;
  }

  private notifyListeners(user: User | null): void {
    this.authStateListeners.forEach(listener => listener(user));
  }

  onAuthStateChange(listener: (user: User | null) => void): () => void {
    this.authStateListeners.push(listener);
    return () => {
      this.authStateListeners = this.authStateListeners.filter(l => l !== listener);
    };
  }

  private async cacheSession(session: any): Promise<void> {
    const offlineSession: OfflineSession = {
      userId: session.user.id,
      email: session.user.email || '',
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
      expiresAt: session.expires_at ? session.expires_at * 1000 : Date.now() + 3600000,
    };

    try {
      await SecureStore.setGenericPassword(OFFLINE_SESSION_KEY, JSON.stringify(offlineSession), {
        service: 'isda-auth',
      });
    } catch (error) {
      console.warn('Failed to cache session:', error);
    }
  }

  private async restoreOfflineSession(): Promise<User | null> {
    try {
      const credentials = await SecureStore.getGenericPassword({
        service: 'isda-auth',
        account: OFFLINE_SESSION_KEY,
      });

      if (credentials) {
        const session: OfflineSession = JSON.parse(credentials.password);

        // Check if session is still valid (not expired)
        if (session.expiresAt > Date.now()) {
          // Set the session in Supabase client
          const { data, error } = await supabase.auth.setSession({
            access_token: session.accessToken,
            refresh_token: session.refreshToken,
          });

          if (!error && data.session) {
            return data.session.user;
          }
        }
      }
    } catch (error) {
      console.warn('Failed to restore offline session:', error);
    }
    return null;
  }

  private async clearCachedSession(): Promise<void> {
    try {
      await SecureStore.resetGenericPassword({
        service: 'isda-auth',
        account: OFFLINE_SESSION_KEY,
      });
    } catch (error) {
      console.warn('Failed to clear cached session:', error);
    }
  }

  async signUp(email: string, password: string): Promise<AuthResult> {
    // Validate email format
    if (!this.isValidEmail(email)) {
      return { user: null, error: new Error('Invalid email format') };
    }

    // Validate password strength
    if (!this.isValidPassword(password)) {
      return { user: null, error: new Error('Password must be at least 8 characters with uppercase, lowercase, number, and special character') };
    }

    const { data, error } = await supabaseSignUp(email, password);
    return { user: data?.user ?? null, error };
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    if (!this.isValidEmail(email)) {
      return { user: null, error: new Error('Invalid email format') };
    }

    const { data, error } = await supabaseSignIn(email, password);
    return { user: data?.user ?? null, error };
  }

  async signOut(): Promise<{ error: Error | null }> {
    const { error } = await supabaseSignOut();
    await this.clearCachedSession();
    return { error };
  }

  async getCurrentUser(): Promise<User | null> {
    return getCurrentUser();
  }

  async getSession() {
    return getSession();
  }

  isAuthenticated(): boolean {
    // This is a synchronous check - for async check use getCurrentUser()
    return false; // Will be updated by auth state listener
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  private isValidPassword(password: string): boolean {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  }
}

// Export singleton instance
export const authService = new AuthService();

// Import supabase for the setSession call
import { supabase } from './supabase';