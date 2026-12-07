/**
 * Validated runtime configuration for Project ISDA (Linaw).
 *
 * SUPABASE_URL and SUPABASE_ANON_KEY come from ISDA/.env, inlined at build time by
 * react-native-dotenv (babel.config.js). A native/build loader may instead set
 * globalThis.__LINAW_CONFIG__, which takes precedence.
 *
 * Security: Never bundle or log a Supabase service_role key.
 */

import {
  SUPABASE_ANON_KEY as DOTENV_SUPABASE_ANON_KEY,
  SUPABASE_URL as DOTENV_SUPABASE_URL,
} from '@env';

export interface RuntimeConfigValues {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
}

export type RuntimeConfigState =
  | {
      configured: true;
      supabaseUrl: string;
      supabaseAnonKey: string;
      issues: [];
    }
  | {
      configured: false;
      supabaseUrl: null;
      supabaseAnonKey: null;
      issues: string[];
    };

const PLACEHOLDER_MARKERS = ['your-project-ref', 'your-publishable-anon-key', 'example.supabase.co'];

function readRawConfig(): RuntimeConfigValues {
  const g = globalThis as {
    __LINAW_CONFIG__?: RuntimeConfigValues;
    process?: { env?: Record<string, string | undefined> };
  };
  const globalConfig = g.__LINAW_CONFIG__;
  const env = g.process?.env ?? {};

  // Order: native/build injection, then .env inlined at build time, then process env.
  return {
    supabaseUrl: (globalConfig?.supabaseUrl ?? DOTENV_SUPABASE_URL ?? env.SUPABASE_URL ?? '').trim(),
    supabaseAnonKey: (
      globalConfig?.supabaseAnonKey ??
      DOTENV_SUPABASE_ANON_KEY ??
      env.SUPABASE_ANON_KEY ??
      ''
    ).trim(),
  };
}

function isPlaceholder(value: string): boolean {
  const lower = value.toLowerCase();
  return PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}

function looksLikeServiceRoleKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (lower.includes('service_role') || lower.includes('sb_secret_')) {
    return true;
  }
  return false;
}

export function validateRuntimeConfig(values: RuntimeConfigValues = readRawConfig()): RuntimeConfigState {
  const issues: string[] = [];
  const url = (values.supabaseUrl ?? '').trim();
  const anonKey = (values.supabaseAnonKey ?? '').trim();

  if (!url) {
    issues.push('SUPABASE_URL is missing.');
  } else if (isPlaceholder(url)) {
    issues.push('SUPABASE_URL still uses a placeholder value.');
  } else if (!/^https:\/\/[^\s/$.?#].[^\s]*$/i.test(url)) {
    issues.push('SUPABASE_URL must be a valid https:// URL.');
  }

  if (!anonKey) {
    issues.push('SUPABASE_ANON_KEY is missing.');
  } else if (isPlaceholder(anonKey)) {
    issues.push('SUPABASE_ANON_KEY still uses a placeholder value.');
  } else if (looksLikeServiceRoleKey(anonKey)) {
    issues.push('SUPABASE_ANON_KEY appears to be a service-role/secret key and is rejected.');
  }

  if (issues.length > 0) {
    return {
      configured: false,
      supabaseUrl: null,
      supabaseAnonKey: null,
      issues,
    };
  }

  return {
    configured: true,
    supabaseUrl: url,
    supabaseAnonKey: anonKey,
    issues: [],
  };
}

export const runtimeConfig: RuntimeConfigState = validateRuntimeConfig();
