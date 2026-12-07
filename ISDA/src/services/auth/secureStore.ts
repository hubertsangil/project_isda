/**
 * Secure key-value storage on top of react-native-keychain.
 *
 * Every key gets its own keychain service, so two keys can never overwrite
 * each other. Keys are sanitised into a fixed namespace so a key containing
 * ':' or '/' cannot reach another namespace. Write and delete failures throw:
 * a session that silently failed to save would make the app look signed in
 * until the next launch (DATA_POLICY §1.2).
 */

import * as Keychain from 'react-native-keychain';

const NAMESPACE = 'linaw';

export class SecureStoreError extends Error {
  constructor(
    operation: 'read' | 'write' | 'delete',
    key: string,
    cause?: unknown,
  ) {
    // Never include the value: it may be a token.
    super(`Secure storage ${operation} failed for "${key}".`);
    this.name = 'SecureStoreError';
    if (cause instanceof Error) {
      // Keep only the native message, which never contains the stored value.
      this.message += ` ${cause.message}`;
    }
  }
}

/** Maps any key to a keychain service name in our namespace. Exported for tests. */
export function serviceFor(key: string): string {
  return `${NAMESPACE}.${key.replace(/[^A-Za-z0-9_-]/g, '_')}`;
}

export const secureStore = {
  async getItem(key: string): Promise<string | null> {
    try {
      const credentials = await Keychain.getGenericPassword({
        service: serviceFor(key),
      });
      return credentials ? credentials.password : null;
    } catch (error) {
      throw new SecureStoreError('read', key, error);
    }
  },

  async setItem(key: string, value: string): Promise<void> {
    let result: Awaited<ReturnType<typeof Keychain.setGenericPassword>>;
    try {
      result = await Keychain.setGenericPassword(key, value, {
        service: serviceFor(key),
        accessible: Keychain.ACCESSIBLE.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
      });
    } catch (error) {
      throw new SecureStoreError('write', key, error);
    }
    if (result === false) throw new SecureStoreError('write', key);
  },

  async removeItem(key: string): Promise<void> {
    try {
      await Keychain.resetGenericPassword({ service: serviceFor(key) });
    } catch (error) {
      throw new SecureStoreError('delete', key, error);
    }
  },
};

export type SecureStore = typeof secureStore;
