import { Page, chromium, BrowserContext } from '@playwright/test';
import { logger } from './logger';

export async function handleNetworkPopup(page: Page): Promise<void> {
  logger.info('🔍 Checking for network popup...');
  for (let i = 0; i < 8; i++) {
    try {
      const allow = page.locator('button:has-text("Allow"), button[aria-label*="Allow"]');
      if (await allow.first().isVisible({ timeout: 1000 })) {
        logger.info(`✓ Network popup found (attempt ${i + 1}/8) — clicking Allow`);
        await allow.first().click();
        await page.waitForTimeout(2000);
        logger.success('✓ Network popup dismissed');
        return;
      }
    } catch {
      // not visible
    }
    await page.waitForTimeout(500);
  }
  logger.info('ℹ No network popup detected');
}

export async function waitForDashboard(page: Page): Promise<void> {
  await page.waitForURL('**/dashboard', { timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 30000 });
  logger.success('Dashboard loaded successfully');
}

export async function isOnLoginPage(page: Page): Promise<boolean> {
  return page.url().includes('/login');
}

// Singleton browser instance shared across all tests to prevent duplication
let _sharedBrowser: import('@playwright/test').Browser | null = null;

export async function getSharedBrowser() {
  if (!_sharedBrowser) {
    _sharedBrowser = await chromium.launch({
      headless: false,
      args: [
        '--start-maximized',
        '--disable-features=PrivateNetworkAccessSendPreflights',
        '--disable-web-security',
        '--no-sandbox',
      ],
    });
    logger.info('Shared browser instance launched');
  }
  return _sharedBrowser;
}

export async function closeSharedBrowser() {
  if (_sharedBrowser) {
    await _sharedBrowser.close();
    _sharedBrowser = null;
    logger.info('Shared browser instance closed');
  }
}

export async function createFreshContext(): Promise<{
  context: BrowserContext;
  page: Page;
  browser: import('@playwright/test').Browser;
}> {
  const browser = await getSharedBrowser();

  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();

  logger.info('Fresh browser context created');
  return { context, page, browser };
}

// Navigates to login page and handles Allow popup before returning
export async function navigateToLoginAndHandlePopup(
  page: Page,
  loginUrl: string
): Promise<void> {
  await page.goto(loginUrl);

  // Handle Allow popup immediately
  for (let i = 0; i < 8; i++) {
    try {
      const allow = page.locator('button:has-text("Allow")');
      if (await allow.isVisible({ timeout: 1500 })) {
        await allow.click();
        logger.info('Allow popup clicked on login page');
        await page.waitForTimeout(2000);
        break;
      }
    } catch {
      // keep trying
    }
    await page.waitForTimeout(500);
  }

  // Wait for login page to fully load
  await page.waitForLoadState('networkidle', { timeout: 20000 });
  logger.info('Login page fully loaded');
}