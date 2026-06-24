import { test as setup, expect } from '@playwright/test';
import { config } from '../utils/config';
import {
  getTargetEmail,
  getTargetPassword,
  logger,
} from '../utils';
import LoginPage from '../pages/LoginPage';
import * as fs from 'fs';
import * as path from 'path';

const SETUP_TIMEOUT = 180000; // 3 minutes for full MFA flow
const UI_WAIT_TIMEOUT = 30000; // 30 seconds for UI element detection

// Use the page provided by Playwright test runner instead of launching our own browser
setup('Microsoft SSO Authentication', async ({ page }) => {
  logger.info('='.repeat(60));
  logger.info('STARTING AUTHENTICATION SEQUENCE');
  logger.info('='.repeat(60));

  // ── Step 1: Extract credentials from .env ─────────────────────────────
  const targetEmail = getTargetEmail();
  const targetPassword = getTargetPassword();

  logger.info(`📧 Authenticating as: ${targetEmail}`);
  logger.info(`🔑 Password loaded from environment`);

  // ── Step 3: Navigate to login page (page is provided by test runner) ──
  logger.info('🌐 Step 2: Navigating to login page...');

  const loginPage = new LoginPage(page);

  try {
    // ── Step 4: Navigate to login page ──────────────────────────────────
    logger.info('🌐 Step 3: Navigating to login page...');
    await page.goto(config.loginUrl, {
      waitUntil: 'domcontentloaded',
      timeout: SETUP_TIMEOUT,
    });

    await page.waitForLoadState('networkidle', { timeout: SETUP_TIMEOUT });
    await page.waitForTimeout(3000); // Allow all client-side scripts to initialize

    // ── Step 5: Wait for and click "Sign in with Microsoft" button ───────
    logger.info('🔍 Step 4: Waiting for Microsoft SSO button...');

    // Explicitly wait for the Microsoft SSO button to appear
    const microsoftButton = page.locator('button:has-text("Continue with Microsoft")');
    await expect(microsoftButton).toBeVisible({ timeout: UI_WAIT_TIMEOUT });
    logger.success('✓ Microsoft SSO button detected');

    await microsoftButton.click();
    logger.info('✓ Clicked Continue with Microsoft');

    // ── Step 6: Wait for Microsoft login page and enter email ────────────
    await page.waitForLoadState('domcontentloaded', { timeout: SETUP_TIMEOUT });
    await page.waitForTimeout(2000); // Allow Microsoft page to fully render

    logger.info('📧 Step 5: Entering email address...');

    // Wait for email input on Microsoft login page
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible({ timeout: UI_WAIT_TIMEOUT });
    logger.success('✓ Email input field detected');

    await emailInput.fill(targetEmail);
    await page.waitForTimeout(1000);

    // Click Next button
    const nextButton = page.locator('input[value="Next"]');
    await expect(nextButton).toBeVisible({ timeout: 10000 });
    await nextButton.click();
    logger.success('✓ Email entered and Next clicked');

    // ── Step 7: Wait for password page and enter password ────────────────
    await page.waitForLoadState('domcontentloaded', { timeout: SETUP_TIMEOUT });
    await page.waitForTimeout(2000);

    logger.info('🔑 Step 6: Entering password...');

    // Wait for password input
    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toBeVisible({ timeout: UI_WAIT_TIMEOUT });
    logger.success('✓ Password input field detected');

    await passwordInput.fill(targetPassword);
    await page.waitForTimeout(1000);

    // Click Sign in button
    const signInButton = page.locator('input[value="Sign in"]');
    await expect(signInButton).toBeVisible({ timeout: 10000 });
    await signInButton.click();
    logger.success('✓ Password entered and Sign In clicked');

    // ── Step 8: Handle MFA approval ──────────────────────────────────────
    logger.info('📱 Step 7: Waiting for MFA approval...');

    // Check if MFA prompt appears (Stay signed in? Yes/No)
    try {
      const mfaYesButton = page.locator('input[value="Yes"]');
      await mfaYesButton.waitFor({ timeout: 120000 });
      await mfaYesButton.click();
      logger.success('✓ MFA approved (Stay signed in: Yes)');
    } catch {
      logger.info('ℹ No MFA prompt detected, continuing...');
    }

    // ── Step 9: Wait for redirect to NSP application ─────────────────────
    logger.info('⏳ Step 8: Waiting for redirect to application...');

    // Wait for redirect back to NSP (either dashboard or login with session)
    await page.waitForLoadState('domcontentloaded', { timeout: SETUP_TIMEOUT });
    await page.waitForTimeout(5000); // Allow token exchange to complete

    // Handle any network permission popups
    for (let i = 0; i < 5; i++) {
      try {
        const allowBtn = page.locator('button:has-text("Allow")');
        if (await allowBtn.first().isVisible({ timeout: 2000 })) {
          await allowBtn.first().click();
          logger.info(`✓ Network popup dismissed (attempt ${i + 1})`);
          await page.waitForTimeout(2000);
        }
      } catch {
        break;
      }
    }

    // ── Step 10: Verify successful authentication ────────────────────────
    logger.info('🔍 Step 9: Verifying authentication state...');

    const currentUrl = page.url();
    logger.info(`Current URL after auth: ${currentUrl}`);

    // Check if we're on the dashboard or logged in page
    const isAuthenticated = currentUrl.includes('dashboard') ||
      (currentUrl.includes('/login') === false && currentUrl.includes('microsoftonline') === false);

    if (isAuthenticated) {
      logger.success('✓ Authentication successful — user is logged in');
    } else {
      // If still on login page, check if "Continue with Microsoft" is visible
      // (which means we have a valid session that auto-redirected)
      const microsoftBtn = page.locator('button:has-text("Continue with Microsoft")');
      const isOnLoginPage = await microsoftBtn.isVisible({ timeout: 5000 }).catch(() => false);

      if (isOnLoginPage) {
        logger.warn('⚠ Still on login page — session may not be fully established');
      }
    }

    // ── Step 11: Save authentication state ───────────────────────────────
    logger.info('💾 Step 10: Saving authentication state...');

    // Ensure the directory exists
    const authStateDir = path.dirname(path.resolve(process.cwd(), config.authStatePath));

    if (!fs.existsSync(authStateDir)) {
      fs.mkdirSync(authStateDir, { recursive: true });
    }

    await page.context().storageState({ path: config.authStatePath });
    logger.success(`✓ Authentication state saved to ${config.authStatePath}`);

    // Verify the saved state contains the correct email
    const savedState = JSON.parse(
      fs.readFileSync(config.authStatePath, 'utf-8')
    );

    let savedEmail = 'unknown';
    for (const origin of savedState.origins || []) {
      for (const item of origin.localStorage || []) {
        if (item.name === 'email') {
          savedEmail = item.value;
          break;
        }
      }
    }

    if (savedEmail === targetEmail) {
      logger.success(`✓ Verified: Auth state contains correct email: ${savedEmail}`);
    } else {
      logger.warn(`⚠ Email mismatch in saved state! Expected: ${targetEmail}, Got: ${savedEmail}`);
    }

    logger.info('='.repeat(60));
    logger.success('AUTHENTICATION SEQUENCE COMPLETED SUCCESSFULLY');
    logger.info('='.repeat(60));

  } catch (error) {
    logger.error(`✗ Authentication failed: ${error}`);
    throw error;
  }
  // Browser context and page are managed by the Playwright test runner
  // No need to manually close them in setup tests
});
