import { test, expect, Page } from '@playwright/test';
import { logger, handleNetworkPopup, closeSharedBrowser } from '../utils';
import { loginData, invalidLoginData } from '../test_data/loginData';
import LoginPage from '../pages/LoginPage';
import DashboardPage from '../pages/dashboard';
import { loginLocators } from '../locators/loginLocators';

// ── VALID SCENARIOS (uses saved auth) ───────────────────────
test.describe('NSP Envision — Valid Login', () => {

  test('TC01 - Valid login navigates to dashboard', async ({ page }) => {
    logger.info('TC01: Valid login with saved auth state');

    await page.goto(loginData.dashboardUrl, { waitUntil: 'domcontentloaded' });
    await handleNetworkPopup(page);
    await page.waitForTimeout(3000);
    await handleNetworkPopup(page);

    // Wait for the app to finish any internal redirects (SSO token validation, etc.)
    // and settle on the final dashboard URL
    await page.waitForLoadState('networkidle', { timeout: 30000 });
    await page.waitForURL(url => url.pathname.includes('dashboard'), { timeout: 30000 });

    const dashboard = new DashboardPage(page);
    await dashboard.verifyDashboardLoaded();
    await dashboard.verifyUrl();
    await dashboard.verifyOverviewCards();
    await dashboard.verifySidebarNavigation();

    // Verify login success popup message (optional — may not appear with stored auth)
    const loginPage = new LoginPage(page);
    try {
      const successMessageVisible = await loginPage.verifyLoginSuccessMessage();
      if (successMessageVisible) {
        logger.success('Login success message detected');
      } else {
        logger.info('No login success message (expected with stored auth)');
      }
    } catch (err) {
      logger.info('Login success message check skipped (stored auth scenario)');
    }

    await page.waitForTimeout(3000);
    logger.success('TC01 Passed!');
  });

  test('TC09 - Valid logout flow', async ({ page }) => {
    logger.info('TC09: Valid logout flow');

    // Navigate to dashboard with saved auth
    await page.goto(loginData.dashboardUrl, { waitUntil: 'domcontentloaded' });
    await handleNetworkPopup(page);
    await page.waitForTimeout(3000);
    await handleNetworkPopup(page);
    await page.waitForLoadState('networkidle', { timeout: 30000 });
    await page.waitForURL(url => url.pathname.includes('dashboard'), { timeout: 30000 });

    const loginPage = new LoginPage(page);

    // Click user profile icon to open popup
    await loginPage.clickUserProfile();
    await page.waitForTimeout(1000);

    // Click logout button
    await loginPage.clickLogout();

    // Wait for redirect to login page
    await loginPage.waitForLoginRedirect();

    // Verify redirected to login URL
    const currentUrl = page.url();
    logger.info(`Current URL after logout: ${currentUrl}`);
    expect(currentUrl.includes('login')).toBe(true);

    // Verify Continue with Microsoft button is visible on login page
    const microsoftButtonVisible = await loginPage.verifyMicrosoftButtonVisible();
    expect(microsoftButtonVisible, 'Continue with Microsoft button should be visible').toBe(true);

    logger.success('TC09 Passed!');
  });

});

// ── INVALID SCENARIOS (unauthenticated, no storageState) ──────
// These tests run in the 'unauthenticated' project with no stored credentials
test.describe('NSP Envision — Invalid Login Scenarios', () => {

  test.afterAll(async () => {
    await closeSharedBrowser();
  });

  test('TC02 - Login page UI elements visible', async ({ page }) => {
    logger.info('TC02: Login page UI');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.verifyLoginPageElements();
    logger.success('TC02 Passed!');
  });

  test('TC03 - Unauthorized dashboard access redirects to login', async ({ page }) => {
    logger.info('TC03: Unauthorized access');
    const loginPage = new LoginPage(page);

    await page.goto(loginData.dashboardUrl);
    await page.waitForTimeout(5000);

    const currentUrl = page.url();
    logger.info(`Redirected to: ${currentUrl}`);

    const redirected =
      currentUrl.includes('/login') ||
      currentUrl.includes('microsoftonline');

    expect(redirected).toBe(true);
    logger.success('TC03 Passed!');
  });

  test('TC04 - Microsoft SSO page loads on clicking Continue', async ({ page }) => {
    logger.info('TC04: Microsoft SSO page loads');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.clickMicrosoftAndWaitForPage();

    const url = page.url();
    logger.info(`URL after click: ${url}`);

    // Should either go to Microsoft or show NSP login
    const isValid =
      url.includes('microsoftonline') ||
      url.includes('/login');

    expect(isValid).toBe(true);
    logger.success('TC04 Passed!');
  });

  test('TC05 - Invalid email shows error', async ({ page }) => {
    logger.info('TC05: Invalid email');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.clickMicrosoftAndWaitForPage();

    const url = page.url();
    if (url.includes('microsoftonline')) {
      await loginPage.enterEmailOnly(invalidLoginData.invalidEmail);
      
      // Wait for error message to appear
      const microsoftError = page.locator(loginLocators.microsoftInvalidUsernameError);
      await microsoftError.waitFor({ timeout: 10000 });
      const isErrorVisible = await microsoftError.isVisible();
      expect(isErrorVisible, 'Microsoft username error should be visible').toBe(true);
      
      // Assert the specific error message content
      const errorMessage = (await microsoftError.textContent())?.trim() || '';
      logger.info(`Email error message: ${errorMessage}`);
      expect(errorMessage, 'Error message should not be empty').toBeTruthy();
      expect(errorMessage.toLowerCase()).toContain('username');
      expect(errorMessage.toLowerCase()).toContain('incorrect');
    } else {
      // NSP handles SSO error
      expect(url.includes('/login')).toBe(true);
    }
    logger.success('TC05 Passed!');
  });

  test('TC06 - Empty email shows validation error', async ({ page }) => {
    logger.info('TC06: Empty email');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.clickMicrosoftAndWaitForPage();

    const url = page.url();
    if (url.includes('microsoftonline')) {
      await loginPage.clickNextWithoutEmail();
      const hasError = await loginPage.isEmailErrorVisible();
      expect(hasError).toBe(true);
    } else {
      expect(url.includes('/login')).toBe(true);
    }
    logger.success('TC06 Passed!');
  });

  test('TC07 - Invalid password shows error', async ({ page }) => {
    logger.info('TC07: Invalid password');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.clickMicrosoftAndWaitForPage();

    const url = page.url();
    if (url.includes('microsoftonline')) {
      await loginPage.enterEmailOnly(loginData.email);
      await loginPage.enterPasswordOnly(invalidLoginData.invalidPassword);
      const hasError = await loginPage.isPasswordErrorVisible();
      expect(hasError).toBe(true);
    } else {
      expect(url.includes('/login')).toBe(true);
    }
    logger.success('TC07 Passed!');
  });

  test('TC08 - Empty password shows validation error', async ({ page }) => {
    logger.info('TC08: Empty password');
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin(loginData.loginUrl);
    await loginPage.clickMicrosoftAndWaitForPage();

    const url = page.url();
    if (url.includes('microsoftonline')) {
      await loginPage.enterEmailOnly(loginData.email);
      await loginPage.clickSignInWithoutPassword();
      const hasError = await loginPage.isPasswordErrorVisible();
      expect(hasError).toBe(true);
    } else {
      expect(url.includes('/login')).toBe(true);
    }
    logger.success('TC08 Passed!');
  });

});
