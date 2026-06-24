import { Page } from '@playwright/test';
import { logger } from '../utils';

export default class BasePage {
  public page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateTo(url: string): Promise<void> {
    logger.info(`Navigating to: ${url}`);
    await this.page.goto(url);
  }

  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    logger.info('Page fully loaded');
  }

  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }
}