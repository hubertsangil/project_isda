import { validateRuntimeConfig } from '../runtimeConfig';

describe('validateRuntimeConfig', () => {
  it('accepts a valid https Supabase URL and publishable anon key', () => {
    const result = validateRuntimeConfig({
      supabaseUrl: 'https://abcdefg.supabase.co',
      supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.anon',
    });

    expect(result.configured).toBe(true);
    expect(result.issues).toEqual([]);
  });

  it('reports missing values clearly when unconfigured', () => {
    const result = validateRuntimeConfig({
      supabaseUrl: '',
      supabaseAnonKey: '',
    });

    expect(result.configured).toBe(false);
    expect(result.issues).toEqual([
      'SUPABASE_URL is missing.',
      'SUPABASE_ANON_KEY is missing.',
    ]);
  });

  it('rejects placeholder values from .env.example', () => {
    const result = validateRuntimeConfig({
      supabaseUrl: 'https://your-project-ref.supabase.co',
      supabaseAnonKey: 'your-publishable-anon-key',
    });

    expect(result.configured).toBe(false);
    expect(result.issues.length).toBe(2);
  });

  it('rejects service-role or secret keys', () => {
    const result = validateRuntimeConfig({
      supabaseUrl: 'https://abcdefg.supabase.co',
      supabaseAnonKey: 'sb_secret_1234567890',
    });

    expect(result.configured).toBe(false);
    expect(result.issues[0]).toMatch(/service-role/i);
  });
});
