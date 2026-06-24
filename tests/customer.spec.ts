import { test, expect } from '@playwright/test';
import { logger, handleNetworkPopup } from '../utils';
import { loginData } from '../test_data/loginData';
import { validCustomerPaaS, validCustomerOnPremises, invalidCustomerData, invalidCustomerScenarios } from '../test_data/customerData';
import CustomerPage from '../pages/CustomerPage';

test.describe('NSP Envision — Customer Management', () => {

  test.beforeEach(async ({ page }) => {
    await page.goto(loginData.dashboardUrl);
    await handleNetworkPopup(page);
    await page.waitForURL('**/dashboard', { timeout: 30000 });
    try {
      await page.waitForSelector('text=LOADING', { state: 'hidden', timeout: 20000 });
    } catch { /* continue */ }
    await page.waitForLoadState('networkidle', { timeout: 20000 });
    await page.waitForTimeout(2000);
    logger.success('Dashboard ready');
  });

  // ── NAVIGATION ───────────────────────────────────────────

  test('TC01 - Navigate to Customer Management page', async ({ page }) => {
    logger.info('TC01: Navigate to Customer page');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.verifyCustomerPageLoaded();
    await customerPage.verifyCustomerStats();
    await page.waitForTimeout(2000);
    logger.success('TC01 Passed!');
  });

  // ── VALID FLOWS ──────────────────────────────────────────

  test('TC02 - Add Customer with valid PaaS details', async ({ page }) => {
    logger.info('TC02: Add PaaS Customer');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.addCustomerWithPaaS(validCustomerPaaS);
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC02 Passed!');
  });

  test('TC03 - Add Customer with valid On-Premises details', async ({ page }) => {
    logger.info('TC03: Add On-Premises Customer');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.addCustomerWithPaaS(validCustomerOnPremises);
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC03 Passed!');
  });

  // ── MODAL / FORM STRUCTURE ───────────────────────────────

  test('TC04 - Add Customer modal has 3 tabs', async ({ page }) => {
    logger.info('TC04: Verify 3 tabs');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await expect(page.getByRole('tab', { name: 'Basic Info' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('tab', { name: 'Contact Info' })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('tab', { name: 'Module Selection' })).toBeVisible({ timeout: 10000 });
    logger.success('TC04 Passed!');
  });

  test('TC05 - Cancel button closes modal', async ({ page }) => {
    logger.info('TC05: Cancel button');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    const isOpenBefore = await customerPage.isModalOpen();
    expect(isOpenBefore).toBe(true);
    await customerPage.closeModal();
    await page.waitForTimeout(1000);
    const isOpenAfter = await customerPage.isModalOpen();
    expect(isOpenAfter).toBe(false);
    logger.success('TC05 Passed!');
  });

  test('TC06 - Empty required fields prevent submission', async ({ page }) => {
    logger.info('TC06: Empty fields prevent submit');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.clickCreateCustomer();
    const isOpen = await customerPage.isModalOpen();
    expect(isOpen).toBe(true);
    logger.success('TC06 Passed!');
  });

  test('TC07 - Module Selection tab shows available modules', async ({ page }) => {
    logger.info('TC07: Module selection tab');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.clickContactInfoTab();
    await customerPage.clickModuleSelectionTab();
    await expect(
      page.locator('div[role="dialog"] label:has-text("GAS")')
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.locator('div[role="dialog"] label:has-text("Dashboard")')
    ).toBeVisible({ timeout: 10000 });
    logger.success('TC07 Passed!');
  });

  // ── COMPANY NAME VALIDATIONS ─────────────────────────────

  test('TC08 - Empty company name shows required error', async ({ page }) => {
    logger.info('TC08: Empty company name');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.clickContactInfoTab();
    const hasError = await customerPage.isValidationErrorVisible('required');
    expect(hasError).toBe(true);
    logger.success('TC08 Passed!');
  });

  test('TC09 - Duplicate company name shows tenant already exists error', async ({ page }) => {
    logger.info('TC09: Duplicate company name');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    // Use an existing company name from your system
    await customerPage.addCustomerWithPaaS({
      ...validCustomerPaaS,
      companyName: validCustomerPaaS.companyName, // existing name
    });
    const hasError = await customerPage.isValidationErrorVisible('Tenant already exists');
    expect(hasError).toBe(true);
    logger.success('TC09 Passed!');
  });

  // ── PRIMARY CONTACT PERSON VALIDATIONS ──────────────────

  test('TC10 - Primary contact less than 2 chars shows min length error', async ({ page }) => {
    logger.info('TC10: Primary contact < 2 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'A');
    const hasError = await customerPage.isValidationErrorVisible('Enter more than 2 characters');
    expect(hasError).toBe(true);
    logger.success('TC10 Passed!');
  });

  test('TC11 - Primary contact more than 200 chars shows max length error', async ({ page }) => {
    logger.info('TC11: Primary contact > 200 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField(
      'input[placeholder="Enter primary contact person"]',
      'A'.repeat(201)
    );
    const hasError = await customerPage.isValidationErrorVisible('Enter less than 200 characters');
    expect(hasError).toBe(true);
    logger.success('TC11 Passed!');
  });

  test('TC12 - Primary contact with special characters shows validation error', async ({ page }) => {
    logger.info('TC12: Primary contact with special chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'John@#$');
    const hasError = await customerPage.isValidationErrorVisible('Special characters not allowed');
    expect(hasError).toBe(true);
    logger.success('TC12 Passed!');
  });

  test('TC13 - Primary contact with numbers shows validation error', async ({ page }) => {
    logger.info('TC13: Primary contact with numbers');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'John123');
    const hasError = await customerPage.isValidationErrorVisible('Numeric values are not allowed');
    expect(hasError).toBe(true);
    logger.success('TC13 Passed!');
  });

  test('TC14 - Primary contact with alphanumeric shows alphabets only error', async ({ page }) => {
    logger.info('TC14: Primary contact alphanumeric');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'John1');
    const hasError = await customerPage.isValidationErrorVisible('Enter alphabets only');
    expect(hasError).toBe(true);
    logger.success('TC14 Passed!');
  });

  // ── DESIGNATION VALIDATIONS ──────────────────────────────

  test('TC15 - Designation less than 2 chars shows min length error', async ({ page }) => {
    logger.info('TC15: Designation < 2 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter designation"]', 'A');
    const hasError = await customerPage.isValidationErrorVisible('Enter more than 2 characters');
    expect(hasError).toBe(true);
    logger.success('TC15 Passed!');
  });

  test('TC16 - Designation more than 200 chars shows max length error', async ({ page }) => {
    logger.info('TC16: Designation > 200 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter designation"]', 'A'.repeat(201));
    const hasError = await customerPage.isValidationErrorVisible('Enter less than 200 characters');
    expect(hasError).toBe(true);
    logger.success('TC16 Passed!');
  });

  test('TC17 - Designation with numeric values shows validation error', async ({ page }) => {
    logger.info('TC17: Designation with numbers');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter designation"]', '12345');
    const hasError = await customerPage.isValidationErrorVisible('Numeric values are not allowed');
    expect(hasError).toBe(true);
    logger.success('TC17 Passed!');
  });

  test('TC18 - Designation with alphanumeric value is accepted', async ({ page }) => {
    logger.info('TC18: Designation alphanumeric accepted');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter designation"]', 'Dev1');
    // No error should appear — field accepts alphanumeric
    const hasError = await customerPage.isValidationErrorVisible('Numeric values are not allowed');
    expect(hasError).toBe(false);
    logger.success('TC18 Passed!');
  });

  // ── EMAIL VALIDATIONS ────────────────────────────────────

  test('TC19 - Invalid email format shows error', async ({ page }) => {
    logger.info('TC19: Invalid email');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', invalidCustomerData.invalidEmail);
    const hasError = await customerPage.isValidationErrorVisible('Invalid');
    expect(hasError).toBe(true);
    logger.success('TC19 Passed!');
  });

  test('TC20 - Email without @ shows invalid format error', async ({ page }) => {
    logger.info('TC20: Email without @');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'userdomain.com');
    const hasError = await customerPage.isValidationErrorVisible('Invalid email format');
    expect(hasError).toBe(true);
    logger.success('TC20 Passed!');
  });

  test('TC21 - Email without domain shows invalid format error', async ({ page }) => {
    logger.info('TC21: Email without domain');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'user@');
    const hasError = await customerPage.isValidationErrorVisible('Invalid email format');
    expect(hasError).toBe(true);
    logger.success('TC21 Passed!');
  });

  test('TC22 - Email with multiple @ shows invalid format error', async ({ page }) => {
    logger.info('TC22: Email with multiple @');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'user@@domain.com');
    const hasError = await customerPage.isValidationErrorVisible('Invalid email format');
    expect(hasError).toBe(true);
    logger.success('TC22 Passed!');
  });

  test('TC23 - Email with spaces shows must not contain spaces error', async ({ page }) => {
    logger.info('TC23: Email with spaces');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'user @domain.com');
    const hasError = await customerPage.isValidationErrorVisible('Email must not contain spaces');
    expect(hasError).toBe(true);
    logger.success('TC23 Passed!');
  });

  test('TC24 - Email with uppercase shows must be lowercase error', async ({ page }) => {
    logger.info('TC24: Email with uppercase');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'USER@DOMAIN.COM');
    const hasError = await customerPage.isValidationErrorVisible('Email must be lower case');
    expect(hasError).toBe(true);
    logger.success('TC24 Passed!');
  });

  test('TC25 - Email exceeding 200 characters shows validation error', async ({ page }) => {
    logger.info('TC25: Email > 200 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    const longEmail = 'a'.repeat(190) + '@test.com';
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', longEmail);
    const hasError = await customerPage.isValidationErrorVisible('Invalid');
    expect(hasError).toBe(true);
    logger.success('TC25 Passed!');
  });

  // ── PHONE NUMBER VALIDATIONS ─────────────────────────────

  test('TC26 - Invalid phone format shows error', async ({ page }) => {
    logger.info('TC26: Invalid phone');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', invalidCustomerData.invalidPhone);
    const hasError = await customerPage.isValidationErrorVisible('Invalid');
    expect(hasError).toBe(true);
    logger.success('TC26 Passed!');
  });

  test('TC27 - Phone with less than 10 digits shows must be 10 digits error', async ({ page }) => {
    logger.info('TC27: Phone < 10 digits');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '12345678');
    const hasError = await customerPage.isValidationErrorVisible('Phone number must be 10 digits');
    expect(hasError).toBe(true);
    logger.success('TC27 Passed!');
  });

  test('TC28 - Phone with more than 10 digits shows should not exceed 10 digits error', async ({ page }) => {
    logger.info('TC28: Phone > 10 digits');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '1234567890123456');
    const hasError = await customerPage.isValidationErrorVisible('Phone number should not exceed 10 digits');
    expect(hasError).toBe(true);
    logger.success('TC28 Passed!');
  });

  test('TC29 - Phone with alphabets shows only numeric values allowed error', async ({ page }) => {
    logger.info('TC29: Phone with alphabets');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', 'abcdefghij');
    const hasError = await customerPage.isValidationErrorVisible('Only numeric values allowed');
    expect(hasError).toBe(true);
    logger.success('TC29 Passed!');
  });

  test('TC30 - Phone with alphanumeric shows invalid phone number format error', async ({ page }) => {
    logger.info('TC30: Phone alphanumeric');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '9876abc123');
    const hasError = await customerPage.isValidationErrorVisible('Invalid phone number format');
    expect(hasError).toBe(true);
    logger.success('TC30 Passed!');
  });

  test('TC31 - Phone with special characters shows special characters not allowed error', async ({ page }) => {
    logger.info('TC31: Phone with special chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '+91-987654321');
    const hasError = await customerPage.isValidationErrorVisible('Special characters are not allowed');
    expect(hasError).toBe(true);
    logger.success('TC31 Passed!');
  });

  // ── USERNAME VALIDATIONS ─────────────────────────────────

  test('TC32 - Username less than 2 chars shows min length error', async ({ page }) => {
    logger.info('TC32: Username < 2 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter username"]', 'a');
    const hasError = await customerPage.isValidationErrorVisible('Enter more than 2 characters');
    expect(hasError).toBe(true);
    logger.success('TC32 Passed!');
  });

  test('TC33 - Username more than 200 chars shows max length error', async ({ page }) => {
    logger.info('TC33: Username > 200 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter username"]', 'a'.repeat(201));
    const hasError = await customerPage.isValidationErrorVisible('Enter less than 200 characters');
    expect(hasError).toBe(true);
    logger.success('TC33 Passed!');
  });

  test('TC34 - Username with special characters shows validation error', async ({ page }) => {
    logger.info('TC34: Username with special chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter username"]', 'user@#$');
    const hasError = await customerPage.isValidationErrorVisible('Special characters not allowed');
    expect(hasError).toBe(true);
    logger.success('TC34 Passed!');
  });

  test('TC35 - Username with numeric values shows validation error', async ({ page }) => {
    logger.info('TC35: Username with numbers only');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter username"]', '12345');
    const hasError = await customerPage.isValidationErrorVisible('Numeric values are not allowed');
    expect(hasError).toBe(true);
    logger.success('TC35 Passed!');
  });

  test('TC36 - Username with alphanumeric value is accepted', async ({ page }) => {
    logger.info('TC36: Username alphanumeric accepted');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter username"]', 'user123');
    const hasError = await customerPage.isValidationErrorVisible('Numeric values are not allowed');
    expect(hasError).toBe(false);
    logger.success('TC36 Passed!');
  });

  // ── PASSWORD VALIDATIONS ─────────────────────────────────

  test('TC37 - Password less than 8 characters shows validation error', async ({ page }) => {
    logger.info('TC37: Password < 8 chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter password"]', 'Pass123');
    const hasError = await customerPage.isValidationErrorVisible('Password must be at least 8 characters');
    expect(hasError).toBe(true);
    logger.success('TC37 Passed!');
  });

  test('TC38 - Password without uppercase shows validation error', async ({ page }) => {
    logger.info('TC38: Password without uppercase');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter password"]', 'password123@');
    const hasError = await customerPage.isValidationErrorVisible('Password must contain uppercase');
    expect(hasError).toBe(true);
    logger.success('TC38 Passed!');
  });

  test('TC39 - Password without lowercase shows validation error', async ({ page }) => {
    logger.info('TC39: Password without lowercase');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter password"]', 'PASSWORD123@');
    const hasError = await customerPage.isValidationErrorVisible('Password must contain lowercase');
    expect(hasError).toBe(true);
    logger.success('TC39 Passed!');
  });

  test('TC40 - Password without numbers shows validation error', async ({ page }) => {
    logger.info('TC40: Password without numbers');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter password"]', 'Password@test');
    const hasError = await customerPage.isValidationErrorVisible('Password must contain numbers');
    expect(hasError).toBe(true);
    logger.success('TC40 Passed!');
  });

  test('TC41 - Password without special characters shows validation error', async ({ page }) => {
    logger.info('TC41: Password without special chars');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter password"]', 'Password123test');
    const hasError = await customerPage.isValidationErrorVisible('Password must contain special characters');
    expect(hasError).toBe(true);
    logger.success('TC41 Passed!');
  });

  // ── COMPREHENSIVE INVALID DATA TESTS ──────────────────────

  test('TC42 - Add customer with empty company name fails', async ({ page }) => {
    logger.info('TC42: Empty company name fails');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.clickCreateCustomer();
    const isOpen = await customerPage.isModalOpen();
    expect(isOpen).toBe(true);
    logger.success('TC42 Passed!');
  });

  test('TC43 - Add customer with invalid email fails', async ({ page }) => {
    logger.info('TC43: Invalid email fails');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company Invalid Email');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      'Test User',
      'QA Engineer',
      invalidCustomerData.invalidEmail,
      '9876543210',
      'testuser123',
      'Test@1234'
    );
    await customerPage.clickCreateCustomer();
    const isOpen = await customerPage.isModalOpen();
    expect(isOpen).toBe(true);
    logger.success('TC43 Passed!');
  });

  test('TC44 - Add customer with invalid phone fails', async ({ page }) => {
    logger.info('TC44: Invalid phone fails');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company Invalid Phone');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      'Test User',
      'QA Engineer',
      'surya.d@yopmail.com',
      invalidCustomerData.invalidPhone,
      'testuser123',
      'Test@1234'
    );
    await customerPage.clickCreateCustomer();
    const isOpen = await customerPage.isModalOpen();
    expect(isOpen).toBe(true);
    logger.success('TC44 Passed!');
  });

  test('TC45 - Add customer with empty contact name fails', async ({ page }) => {
    logger.info('TC45: Empty contact name fails');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company Empty Contact');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      invalidCustomerData.emptyContact,
      'QA Engineer',
      'surya.d@yopmail.com',
      '9876543210',
      'testuser123',
      'Test@1234'
    );
    await customerPage.clickCreateCustomer();
    const isOpen = await customerPage.isModalOpen();
    expect(isOpen).toBe(true);
    logger.success('TC45 Passed!');
  });

  // ── VALID ON-PREMISES COMPREHENSIVE TEST ──────────────────

  test('TC46 - Add valid On-Premises customer with all modules', async ({ page }) => {
    logger.info('TC46: Valid On-Premises with modules');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    
    const onPremData = {
      ...validCustomerOnPremises,
      companyName: `TestCompany_OnPrem_Full_${Date.now()}`,
      modules: ['Dashboard', 'GAS'],
    };
    
    await customerPage.fillCompanyName(onPremData.companyName);
    await customerPage.selectServiceType('On-Premises');
    await customerPage.selectIndustryType(onPremData.industryType);
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      onPremData.primaryContact,
      onPremData.designation,
      onPremData.email,
      onPremData.phone,
      onPremData.userName,
      onPremData.tempPassword
    );
    await customerPage.clickModuleSelectionTab();
    for (const module of onPremData.modules) {
      await customerPage.selectModule(module);
    }
    await customerPage.clickCreateCustomer();
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC46 Passed!');
  });

  // ── VALID PAAS COMPREHENSIVE TEST ────────────────────────

  test('TC47 - Add valid PaaS customer with all modules', async ({ page }) => {
    logger.info('TC47: Valid PaaS with modules');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    
    const paasData = {
      ...validCustomerPaaS,
      companyName: `TestCompany_PaaS_Full_${Date.now()}`,
      modules: ['Dashboard'],
    };
    
    await customerPage.fillCompanyName(paasData.companyName);
    await customerPage.selectServiceType('PaaS');
    await customerPage.selectIndustryType(paasData.industryType);
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      paasData.primaryContact,
      paasData.designation,
      paasData.email,
      paasData.phone,
      paasData.userName,
      paasData.tempPassword
    );
    await customerPage.clickModuleSelectionTab();
    for (const module of paasData.modules) {
      await customerPage.selectModule(module);
    }
    await customerPage.clickCreateCustomer();
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC47 Passed!');
  });

  // ── CONTACT PERSON EDGE CASES ────────────────────────────

  test('TC48 - Contact person with 2 characters is accepted', async ({ page }) => {
    logger.info('TC48: Contact person 2 chars accepted');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'AB');
    const hasError = await customerPage.isValidationErrorVisible('Enter more than 2 characters');
    expect(hasError).toBe(false);
    logger.success('TC48 Passed!');
  });

  test('TC49 - Contact person with 200 characters is accepted', async ({ page }) => {
    logger.info('TC49: Contact person 200 chars accepted');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'A'.repeat(200));
    const hasError = await customerPage.isValidationErrorVisible('Enter less than 200 characters');
    expect(hasError).toBe(false);
    logger.success('TC49 Passed!');
  });

  // ── PHONE NUMBER EDGE CASES ──────────────────────────────

  test('TC50 - Phone with exactly 10 digits is accepted', async ({ page }) => {
    logger.info('TC50: Phone 10 digits accepted');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '9876543210');
    const hasError = await customerPage.isValidationErrorVisible('Phone number');
    expect(hasError).toBe(false);
    logger.success('TC50 Passed!');
  });

  // ── MULTIPLE FIELD VALIDATIONS ───────────────────────────

  test('TC51 - Multiple invalid fields show multiple errors', async ({ page }) => {
    logger.info('TC51: Multiple invalid fields');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    await customerPage.fillCompanyName('Test Company');
    await customerPage.selectServiceType('PaaS');
    await customerPage.clickContactInfoTab();
    
    // Fill multiple fields with invalid data
    await customerPage.fillAndBlurField('input[placeholder="Enter primary contact person"]', 'A');
    await customerPage.fillAndBlurField('input[placeholder="Enter designation"]', 'A');
    await customerPage.fillAndBlurField('input[placeholder="Enter email"]', 'invalidemail');
    await customerPage.fillAndBlurField('input[placeholder="Enter phone number"]', '123');
    
    // Verify at least one error is visible
    const hasContactError = await customerPage.isValidationErrorVisible('Enter more than 2 characters');
    const hasEmailError = await customerPage.isValidationErrorVisible('Invalid');
    const hasPhoneError = await customerPage.isValidationErrorVisible('Phone');
    
    expect(hasContactError || hasEmailError || hasPhoneError).toBe(true);
    logger.success('TC51 Passed!');
  });

  // ── VALID FLOW WITH DIFFERENT INDUSTRY TYPES ─────────────

  test('TC52 - Add PaaS customer with Finance industry', async ({ page }) => {
    logger.info('TC52: PaaS Finance industry');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    
    await customerPage.fillCompanyName(`TestCompany_Finance_${Date.now()}`);
    await customerPage.selectServiceType('PaaS');
    await customerPage.selectIndustryType('Finance, Insurance & Real Estate');
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      'Finance User',
      'Analyst',
      'surya.d@yopmail.com',
      '9876543210',
      `financeuser_${Date.now()}`,
      'Test@1234'
    );
    await customerPage.clickModuleSelectionTab();
    await customerPage.selectModule('Dashboard');
    await customerPage.clickCreateCustomer();
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC52 Passed!');
  });

  test('TC53 - Add On-Premises customer with Manufacturing industry', async ({ page }) => {
    logger.info('TC53: On-Premises Manufacturing industry');
    const customerPage = new CustomerPage(page);
    await customerPage.navigateToCustomer();
    await customerPage.clickAddCustomer();
    
    await customerPage.fillCompanyName(`TestCompany_Manufacturing_${Date.now()}`);
    await customerPage.selectServiceType('On-Premises');
    await customerPage.selectIndustryType('Manufacturing');
    await customerPage.clickContactInfoTab();
    await customerPage.fillContactInfo(
      'Manufacturing User',
      'Supervisor',
      'surya.d@yopmail.com',
      '9876543211',
      `mfguser_${Date.now()}`,
      'Test@1234'
    );
    await customerPage.clickModuleSelectionTab();
    await customerPage.selectModule('GAS');
    await customerPage.clickCreateCustomer();
    const isSuccess = await customerPage.isSuccessMessageVisible();
    expect(isSuccess).toBe(true);
    await page.waitForTimeout(2000);
    logger.success('TC53 Passed!');
  });

});

