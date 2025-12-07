import { scrypt, randomBytes } from 'crypto';
import { promisify } from 'util';
import bcrypt from 'bcrypt';

const scryptAsync = promisify(scrypt);
const LEGACY_DELIMITER = '.';

export async function createLegacyHash(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const key = (await scryptAsync(password, salt, 32)) as Buffer;
  return `${key.toString('hex')}${LEGACY_DELIMITER}${salt}`;
}

export async function verifyLegacyHash(password: string, storedHash?: string | null): Promise<boolean> {
  if (!storedHash) {
    return false;
  }

  const [storedKey, salt] = storedHash.split(LEGACY_DELIMITER);
  if (!storedKey || !salt) {
    return false;
  }

  const keyBuffer = (await scryptAsync(password, salt, 32)) as Buffer;
  return keyBuffer.toString('hex') === storedKey;
}

export async function verifyPassword(password: string, storedHash?: string | null): Promise<boolean> {
  if (!storedHash) {
    return false;
  }

  try {
    if (await verifyLegacyHash(password, storedHash)) {
      return true;
    }
  } catch (error) {
    console.error('Legacy password verification failed:', error);
  }

  try {
    return await bcrypt.compare(password, storedHash);
  } catch (error) {
    console.error('Bcrypt password verification failed:', error);
    return false;
  }
}
