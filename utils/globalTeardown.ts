import { type FullConfig } from '@playwright/test';
import { purgeAuthState } from './authCleanup';
import { logger } from './logger';

/**
 * Global teardown hook for Playwright test suite.
 * This file is referenced by playwright.config.ts globalTeardown setting.
 * It executes AFTER all tests complete, ensuring clean state for next run.
 */
export default async function globalTeardown(_config: FullConfig): Promise<void> {
  logger.info('='.repeat(60));
  logger.info('GLOBAL TEARDOWN — Purging authentication state');
  logger.info('='.repeat(60));

  try {
    await purgeAuthState();
    logger.success('✓ Global teardown completed — auth state purged');
  } catch (error) {
    logger.warn(`⚠ Global teardown encountered an issue: ${error}`);
  }

  logger.info('='.repeat(60));
}
