/**
 * Validated runtime configuration for Project ISDA (Linaw).
 *
 * Bare React Native does not inject EXPO_PUBLIC_* variables automatically.
 * Values may be provided via build-time/runtime env (SUPABASE_URL, SUPABASE_ANON_KEY)
 * or injected onto globalThis.__LINAW_CONFIG__ by a native/build config loader.
 *
 * Security: Never bundle or log a Supabase service_role key.
 */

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

  return {
    supabaseUrl: (globalConfig?.supabaseUrl ?? env.SUPABASE_URL ?? '').trim(),
    supabaseAnonKey: (globalConfig?.supabaseAnonKey ?? env.SUPABASE_ANON_KEY ?? '').trim(),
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
