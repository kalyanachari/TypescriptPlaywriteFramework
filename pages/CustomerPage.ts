import { Page, expect } from '@playwright/test';
import { logger } from '../utils';
import BasePage from './BasePage';

export default class CustomerPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async waitForPageFullyLoaded(): Promise<void> {
    try {
      await this.page.waitForSelector(
        'text=LOADING', { state: 'hidden', timeout: 30000 }
      );
    } catch { /* no spinner */ }
    await this.page.waitForLoadState('networkidle', { timeout: 30000 });
    await this.page.waitForTimeout(1500);
  }

  // ── Navigation ──────────────────────────────────────────

  async navigateToCustomer(): Promise<void> {
    logger.info('Navigating to Customer page');
    await this.page.getByRole('button', { name: 'Customer' }).first().click();
    await this.page.waitForURL('**/customer', { timeout: 15000 });
    await this.waitForPageFullyLoaded();
    logger.success('Navigated to Customer page');
  }

  async verifyCustomerPageLoaded(): Promise<void> {
    await expect(
      this.page.locator('text=Customer Management').first()
    ).toBeVisible({ timeout: 15000 });
    logger.success('Customer page verified');
  }

  async verifyCustomerStats(): Promise<void> {
    logger.info('Verifying customer stats');
    // Use nth to avoid strict mode
    await expect(
      this.page.locator('.customer-kpi-label').nth(0)
    ).toBeVisible({ timeout: 10000 });
    await expect(
      this.page.locator('.customer-kpi-label').nth(1)
    ).toBeVisible({ timeout: 10000 });
    await expect(
      this.page.locator('.customer-kpi-label').nth(2)
    ).toBeVisible({ timeout: 10000 });
    logger.success('Customer stats verified');
  }

  // ── Add Customer Modal ──────────────────────────────────

  async clickAddCustomer(): Promise<void> {
    logger.info('Clicking Add Customer button');
    await this.waitForPageFullyLoaded();

    // Find exactly "+ Add Customer" button — not "+ Add Module"
    const addCustomerBtn = this.page.locator(
      'button:has-text("Add Customer")'
    ).filter({ hasText: 'Add Customer' }).last();

    await addCustomerBtn.waitFor({ timeout: 20000 });
    await addCustomerBtn.click();

    // Wait for Add Customer modal specifically — it has company name input
    await this.page.waitForSelector(
      'input[placeholder="Enter company name"]', { timeout: 15000 }
    );
    await this.page.waitForTimeout(500);
    logger.success('Add Customer modal opened');
  }

  async closeModal(): Promise<void> {
    await this.page.locator('button:has-text("Cancel")').last().click();
    await this.page.waitForTimeout(1000);
  }

  // ── Basic Info ──────────────────────────────────────────

  async fillCompanyName(name: string): Promise<void> {
    logger.info(`Filling company name: ${name}`);
    const input = this.page.locator('input[placeholder="Enter company name"]');
    await input.waitFor({ timeout: 10000 });
    await input.fill(name);
  }

  async selectServiceType(type: 'PaaS' | 'On-Premises'): Promise<void> {
    logger.info(`Selecting service type: ${type}`);
    await this.page.locator(`label:has-text("${type}")`).first().click();
    await this.page.waitForTimeout(300);
  }

  async selectIndustryType(industry: string): Promise<void> {
    logger.info(`Selecting industry: ${industry}`);
    const combobox = this.page.locator('button[role="combobox"]').first();
    await combobox.waitFor({ timeout: 10000 });
    await combobox.click();
    await this.page.waitForTimeout(800);
    const option = this.page.locator(
      `div[role="option"]`
    ).filter({ hasText: industry }).first();
    await option.waitFor({ timeout: 10000 });
    await option.click({ force: true });
    await this.page.waitForTimeout(500);
  }

  // ── Tabs ────────────────────────────────────────────────

  async clickContactInfoTab(): Promise<void> {
    logger.info('Clicking Contact Info tab');
    // Use locator inside dialog to avoid strict mode
    await this.page.locator(
      'div[role="dialog"] >> text=Contact Info'
    ).first().click();
    await this.page.waitForTimeout(500);
  }

  async clickModuleSelectionTab(): Promise<void> {
    logger.info('Clicking Module Selection tab');
    await this.page.locator(
      'div[role="dialog"] >> text=Module Selection'
    ).first().click();
    await this.page.waitForTimeout(500);
  }

  // ── Contact Info ────────────────────────────────────────

  async fillContactInfo(
    contact: string,
    designation: string,
    email: string,
    phone: string,
    userName: string,
    password: string
  ): Promise<void> {
    logger.info('Filling Contact Info');
    await this.page.waitForSelector(
      'input[placeholder="Enter primary contact person"]', { timeout: 10000 }
    );
    await this.page.fill('input[placeholder="Enter primary contact person"]', contact);
    await this.page.fill('input[placeholder="Enter designation"]', designation);
    await this.page.fill('input[placeholder="Enter email"]', email);
    await this.page.fill('input[placeholder="Enter phone number"]', phone);
    await this.page.fill('input[placeholder="Enter username"]', userName);
    await this.page.fill('input[placeholder="Enter password"]', password);
    logger.success('Contact Info filled');
  }

  // ── Module Selection ────────────────────────────────────

  async selectModule(moduleName: string): Promise<void> {
    logger.info(`Selecting module: ${moduleName}`);
    await this.page.locator(
      `div[role="dialog"] label:has-text("${moduleName}")`
    ).first().click();
    await this.page.waitForTimeout(300);
  }

  // ── Submit ──────────────────────────────────────────────

  async clickCreateCustomer(): Promise<void> {
    logger.info('Clicking Create Customer');
    await this.page.locator(
      'button:has-text("Create Customer")'
    ).first().click();
    await this.page.waitForTimeout(3000);
  }

  // ── Full Flow ───────────────────────────────────────────

  async addCustomerWithPaaS(data: {
    companyName: string;
    serviceType: 'PaaS' | 'On-Premises';
    industryType: string;
    primaryContact: string;
    designation: string;
    email: string;
    phone: string;
    userName: string;
    tempPassword: string;
    modules: string[];
  }): Promise<void> {
    logger.info(`Adding customer: ${data.companyName}`);
    await this.fillCompanyName(data.companyName);
    await this.selectServiceType(data.serviceType);
    await this.selectIndustryType(data.industryType);
    await this.clickContactInfoTab();
    await this.fillContactInfo(
      data.primaryContact, data.designation,
      data.email, data.phone,
      data.userName, data.tempPassword
    );
    await this.clickModuleSelectionTab();
    for (const module of data.modules) {
      await this.selectModule(module);
    }
    await this.clickCreateCustomer();
    logger.success(`Customer ${data.companyName} submitted`);
  }

  // ── Verifications ───────────────────────────────────────

  async isSuccessMessageVisible(): Promise<boolean> {
    try {
      const success = this.page.locator(
        '[class*="toast"], [class*="success"], ' +
        '[class*="snack"], text=successfully, text=created'
      );
      await success.first().waitFor({ timeout: 10000 });
      return await success.first().isVisible();
    } catch {
      return false;
    }
  }

  async isModalOpen(): Promise<boolean> {
    try {
      const modal = this.page.locator(
        'input[placeholder="Enter company name"]'
      );
      await modal.waitFor({ timeout: 3000 });
      return await modal.isVisible();
    } catch {
      return false;
    }
  }

  async isValidationErrorVisible(errorText: string): Promise<boolean> {
    try {
      const error = this.page.locator(
        `text=${errorText}`
      ).first();
      await error.waitFor({ timeout: 5000 });
      return await error.isVisible();
    } catch {
      return false;
    }
  }

  /**
   * Fill contact info and trigger validation with blur event
   */
  async fillContactInfoIndividual(
    contact?: string,
    designation?: string,
    email?: string,
    phone?: string,
    userName?: string,
    password?: string
  ): Promise<void> {
    logger.info('Filling Contact Info fields individually');
    await this.page.waitForSelector(
      'input[placeholder="Enter primary contact person"]', { timeout: 10000 }
    );

    if (contact !== undefined) {
      await this.page.fill('input[placeholder="Enter primary contact person"]', contact);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    if (designation !== undefined) {
      await this.page.fill('input[placeholder="Enter designation"]', designation);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    if (email !== undefined) {
      await this.page.fill('input[placeholder="Enter email"]', email);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    if (phone !== undefined) {
      await this.page.fill('input[placeholder="Enter phone number"]', phone);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    if (userName !== undefined) {
      await this.page.fill('input[placeholder="Enter username"]', userName);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    if (password !== undefined) {
      await this.page.fill('input[placeholder="Enter password"]', password);
      await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
      await this.page.waitForTimeout(500);
    }

    logger.success('Contact Info fields filled');
  }

  /**
   * Fill a field and trigger blur to validate
   */
  async fillAndBlurField(selector: string, value: string): Promise<void> {
    logger.info(`Filling field "${selector}" with value: "${value}"`);
    await this.page.waitForSelector(selector, { timeout: 10000 });
    await this.page.fill(selector, value);
    // Blur by clicking a neutral element (modal title area)
    await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
    await this.page.waitForTimeout(800);
  }

  /**
   * Verify error message is visible
   */
  async verifyFieldError(errorText: string): Promise<boolean> {
    try {
      const error = this.page.locator(
        `text=${errorText}, [class*="error"]:has-text("${errorText}")`
      ).first();
      await error.waitFor({ timeout: 3000 });
      return await error.isVisible();
    } catch {
      return false;
    }
  }

  /**
   * Get validation error for a field
   */
  async getValidationError(fieldSelector: string): Promise<string | null> {
    try {
      const errorElement = this.page.locator(`${fieldSelector} + .error, ${fieldSelector} + div[class*="error"]`).first();
      await errorElement.waitFor({ timeout: 3000 });
      return await errorElement.textContent();
    } catch {
      return null;
    }
  }

  /**
   * Fill company name with validation
   */
  async fillCompanyNameAndValidate(name: string): Promise<void> {
    logger.info(`Filling and validating company name: ${name}`);
    const input = this.page.locator('input[placeholder="Enter company name"]');
    await input.waitFor({ timeout: 10000 });
    await input.fill(name);
    await this.page.locator('div[role="dialog"]').first().click({ position: { x: 10, y: 10 } });
    await this.page.waitForTimeout(800);
  }
}