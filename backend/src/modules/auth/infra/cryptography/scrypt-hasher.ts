import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { HashComparer } from '@src/modules/auth/domain/auth/application/cryptography/hash-comparer.js';

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keyLength: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

/**
 * Password hashing with Node's built-in scrypt: no native dependency to
 * install. Stored format: `salt:hash`, both hex encoded.
 */
export class ScryptHasher extends HashComparer {
  async hash(plain: string): Promise<string> {
    const salt = randomBytes(16);
    const hash = await scryptAsync(plain, salt, KEY_LENGTH);
    return `${salt.toString('hex')}:${hash.toString('hex')}`;
  }

  async compare(plain: string, stored: string): Promise<boolean> {
    const [saltHex, hashHex] = stored.split(':');
    if (!saltHex || !hashHex) return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = await scryptAsync(
      plain,
      Buffer.from(saltHex, 'hex'),
      expected.length,
    );
    return timingSafeEqual(expected, actual);
  }
}
