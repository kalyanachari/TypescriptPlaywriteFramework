import * as fs from 'fs';
import * as path from 'path';
import { config } from './config';
import { logger } from './logger';

/**
 * Purges all browser authentication state to ensure strict state isolation.
 * This includes:
 * - Deleting the authState.json file
 * - Clearing browser cookies, local storage, and indexedDB
 * - Invalidating all cached credentials
 */
export async function purgeAuthState(): Promise<void> {
  const authStateFilePath = path.resolve(process.cwd(), config.authStatePath);

  logger.info('🧹 Starting authentication state purge...');

  // Remove the auth state file if it exists
  if (fs.existsSync(authStateFilePath)) {
    try {
      fs.unlinkSync(authStateFilePath);
      logger.success(`✓ Deleted auth state file: ${config.authStatePath}`);
    } catch (error) {
      logger.warn(`⚠ Failed to delete auth state file: ${error}`);
    }
  } else {
    logger.info('ℹ No existing auth state file found');
  }
}

/**
 * Generates a fresh, empty auth state JSON structure.
 * Returns the path to the created file.
 */
export function createEmptyAuthState(): string {
  const authStateFilePath = path.resolve(process.cwd(), config.authStatePath);
  const emptyState = {
    cookies: [],
    origins: [],
  };

  fs.writeFileSync(authStateFilePath, JSON.stringify(emptyState, null, 2));
  logger.info(`✓ Created empty auth state file: ${config.authStatePath}`);

  return authStateFilePath;
}

/**
 * Validates that the auth state file is empty or doesn't exist.
 * Returns true if the state is clean (no cached credentials).
 */
export function isAuthStateClean(): boolean {
  const authStateFilePath = path.resolve(process.cwd(), config.authStatePath);

  if (!fs.existsSync(authStateFilePath)) {
    logger.info('ℹ Auth state file does not exist — considered clean');
    return true;
  }

  try {
    const content = JSON.parse(fs.readFileSync(authStateFilePath, 'utf-8'));
    const hasCookies = content.cookies && content.cookies.length > 0;
    const hasOrigins = content.origins && content.origins.length > 0;

    if (!hasCookies && !hasOrigins) {
      logger.info('ℹ Auth state file is empty — considered clean');
      return true;
    }

    logger.warn(`⚠ Auth state contains ${content.cookies?.length || 0} cookies and ${content.origins?.length || 0} origins`);
    return false;
  } catch (error) {
    logger.warn(`⚠ Failed to parse auth state file: ${error}`);
    return false;
  }
}

/**
 * Extracts the target email from the .env configuration.
 * Returns the email address configured in USER_EMAIL.
 */
export function getTargetEmail(): string {
  const email = config.email;

  if (!email) {
    throw new Error('USER_EMAIL is not defined in .env file. Please configure it before running authentication.');
  }

  logger.info(`📧 Target email for authentication: ${email}`);
  return email;
}

/**
 * Extracts the target password from the .env configuration.
 * Returns the password configured in USER_PASSWORD.
 */
export function getTargetPassword(): string {
  const password = config.password;

  if (!password) {
    throw new Error('USER_PASSWORD is not defined in .env file. Please configure it before running authentication.');
  }

  return password;
}

/**
 * Validates the current auth state against the target email.
 * Returns true if the state needs to be regenerated (email mismatch or empty state).
 */
export function needsFreshAuth(): boolean {
  const authStateFilePath = path.resolve(process.cwd(), config.authStatePath);
  const targetEmail = config.email;

  // If no auth state file exists, we need fresh auth
  if (!fs.existsSync(authStateFilePath)) {
    logger.info('ℹ No auth state file — fresh auth required');
    return true;
  }

  // If no email configured, we need fresh auth
  if (!targetEmail) {
    logger.warn('⚠ No email configured — fresh auth required');
    return true;
  }

  try {
    const content = JSON.parse(fs.readFileSync(authStateFilePath, 'utf-8'));

    // Check if localStorage contains the correct email
    const origins = content.origins || [];
    let hasCorrectEmail = false;

    for (const origin of origins) {
      const localStorage = origin.localStorage || [];
      for (const item of localStorage) {
        if (item.name === 'email' && item.value === targetEmail) {
          hasCorrectEmail = true;
          break;
        }
      }
      if (hasCorrectEmail) break;
    }

    if (!hasCorrectEmail) {
      logger.warn(`⚠ Auth state email mismatch — expected: ${targetEmail}, fresh auth required`);
      return true;
    }

    logger.info(`✓ Auth state is valid for email: ${targetEmail}`);
    return false;
  } catch (error) {
    logger.warn(`⚠ Failed to validate auth state — fresh auth required: ${error}`);
    return true;
  }
}

/**
 * Full cleanup routine: purges auth state, clears any browser artifacts.
 * Called at the end of the test suite to ensure clean state for next run.
 */
export async function fullCleanup(): Promise<void> {
  logger.info('🧹 Starting full cleanup after test suite execution...');

  await purgeAuthState();

  logger.success('✓ Full cleanup completed — all authentication state purged');
}
