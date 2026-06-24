import { Page, expect } from '@playwright/test';
import { dashboardLocators } from '../locators/dashboardLocators';
import { logger } from '../utils';
import BasePage from './BasePage';

export default class DashboardPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async verifyDashboardLoaded(): Promise<void> {
    logger.info('Verifying dashboard loaded');
    await expect(
      this.page.locator(dashboardLocators.welcomeText)
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.locator(dashboardLocators.totalCustomers)
    ).toBeVisible({ timeout: 15000 });
    logger.success('Dashboard verified successfully');
  }

  async verifyUrl(): Promise<void> {
    await expect(this.page).toHaveURL(/dashboard/);
    logger.success(`URL verified: ${this.page.url()}`);
  }

  async verifyOverviewCards(): Promise<void> {
    logger.info('Verifying overview cards');
    await expect(
      this.page.locator(dashboardLocators.totalCustomers)
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.locator(dashboardLocators.totalEdgeDevices)
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.locator(dashboardLocators.onlineDevices)
    ).toBeVisible({ timeout: 15000 });
    logger.success('All overview cards verified');
  }

  async verifySidebarNavigation(): Promise<void> {
    logger.info('Verifying sidebar navigation');
    await expect(
      this.page.locator(dashboardLocators.customerNav).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.locator(dashboardLocators.edgeDevicesNav).first()
    ).toBeVisible({ timeout: 15000 });
    await expect(
      this.page.locator(dashboardLocators.userManagementNav).first()
    ).toBeVisible({ timeout: 15000 });
    logger.success('Sidebar navigation verified');
  }
}