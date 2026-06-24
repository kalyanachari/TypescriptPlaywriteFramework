import { Page } from '@playwright/test';
import { loginLocators } from '../locators/loginLocators';
import {
  logger,
  handleNetworkPopup,
  waitForDashboard,
  navigateToLoginAndHandlePopup,
} from '../utils';
import BasePage from './BasePage';

export default class LoginPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // ── Valid Flow ──────────────────────────────────────────

  async clickContinueWithMicrosoft(): Promise<void> {
    logger.step(1, 'Clicking Continue with Microsoft');
    try {
      const btn = this.page.locator('button:has-text("Continue with Microsoft")');
      await btn.waitFor({ timeout: 15000 });
      await btn.click();
      logger.info('✓ Clicked Continue with Microsoft');
    } catch (error) {
      logger.error(`✗ Failed to click Continue with Microsoft: ${error}`);
      throw error;
    }
  }

  async enterEmail(email: string): Promise<void> {
    logger.step(2, `Entering email: ${email}`);
    try {
      const input = this.page.locator('input[type="email"]');
      await input.waitFor({ timeout: 20000 });
      await input.fill(email);
      const nextBtn = this.page.locator('input[value="Next"]');
      await nextBtn.waitFor({ timeout: 10000 });
      await nextBtn.click();
      logger.info('✓ Email entered and Next clicked');
    } catch (error) {
      logger.error(`✗ Failed to enter email: ${error}`);
      throw error;
    }
  }

  async enterPassword(password: string): Promise<void> {
    logger.step(3, 'Entering password');
    try {
      const input = this.page.locator('input[type="password"]');
      await input.waitFor({ timeout: 20000 });
      await input.fill(password);
      const signInBtn = this.page.locator('input[value="Sign in"]');
      await signInBtn.waitFor({ timeout: 10000 });
      await signInBtn.click();
      logger.info('✓ Password entered and Sign In clicked');
    } catch (error) {
      logger.error(`✗ Failed to enter password: ${error}`);
      throw error;
    }
  }

  async approveMFA(): Promise<void> {
    logger.step(4, 'Waiting for MFA approval on phone...');
    try {
      const yesBtn = this.page.locator('input[value="Yes"]');
      await yesBtn.waitFor({ timeout: 120000 });
      await yesBtn.click();
      logger.info('✓ MFA approved');
    } catch (error) {
      logger.warn(`⚠ MFA approval timeout or not found: ${error}`);
    }
  }

  async handleNetworkPopup(): Promise<void> {
    await handleNetworkPopup(this.page);
  }

  async waitForDashboard(): Promise<void> {
    await waitForDashboard(this.page);
  }

  async navigateToLogin(loginUrl: string): Promise<void> {
    await navigateToLoginAndHandlePopup(this.page, loginUrl);
  }

  // ── Invalid Flow — navigates in same tab ───────────────

  async clickMicrosoftAndWaitForPage(): Promise<void> {
    logger.step(1, 'Clicking Continue with Microsoft');
    await this.page.waitForSelector(
      loginLocators.continueWithMicrosoft, { timeout: 15000 }
    );
    await this.page.click(loginLocators.continueWithMicrosoft);

    // Wait for page to navigate — could be microsoftonline or back to /login
    await this.page.waitForLoadState('domcontentloaded', { timeout: 15000 });
    await this.page.waitForTimeout(2000);

    logger.info(`Current URL after click: ${this.page.url()}`);
  }

  async enterEmailOnly(email: string): Promise<void> {
    logger.info(`Entering email: ${email}`);
    await this.page.waitForSelector(
      loginLocators.emailInput, { timeout: 20000 }
    );
    await this.page.fill(loginLocators.emailInput, email);
    await this.page.click(loginLocators.nextButton);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async clickNextWithoutEmail(): Promise<void> {
    logger.info('Clicking Next without email');
    await this.page.waitForSelector(
      loginLocators.emailInput, { timeout: 20000 }
    );
    await this.page.fill(loginLocators.emailInput, '');
    await this.page.click(loginLocators.nextButton);
    // Wait longer for Microsoft validation to trigger
    await this.page.waitForTimeout(8000);
  }

  async enterPasswordOnly(password: string): Promise<void> {
    logger.info('Entering wrong password');
    await this.page.waitForSelector(
      loginLocators.passwordInput, { timeout: 20000 }
    );
    await this.page.fill(loginLocators.passwordInput, password);
    await this.page.click(loginLocators.signInButton);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async clickSignInWithoutPassword(): Promise<void> {
    logger.info('Clicking Sign In without password');
    await this.page.waitForSelector(
      loginLocators.passwordInput, { timeout: 20000 }
    );
    await this.page.fill(loginLocators.passwordInput, '');
    await this.page.click(loginLocators.signInButton);
    await this.page.waitForTimeout(2000);
  }

  // ── Error Checks ────────────────────────────────────────

  async isEmailErrorVisible(): Promise<boolean> {
    // Small delay to allow validation to render
    await this.page.waitForTimeout(1500);

    // Try each locator individually (compound OR locators can be unreliable)
    const locatorsToTry = [
      loginLocators.emailError,           // #usernameError
      loginLocators.microsoftInvalidUsernameError,  // text=This username may be incorrect
      loginLocators.invalidEmailError,    // text=No account found
      loginLocators.emptyEmailError,      // text=Enter a valid email address...
      loginLocators.genericError,         // #errorText
    ];

    for (const locatorStr of locatorsToTry) {
      try {
        const error = this.page.locator(locatorStr);
        await error.waitFor({ timeout: 5000 });
        const visible = await error.isVisible();
        if (visible) {
          const text = (await error.textContent())?.trim() || '';
          logger.info(`Email error found (${locatorStr}): ${text}`);
          return true;
        }
      } catch {
        // Locator not found or not visible, continue to next
      }
    }

    // Fallback: Check if the email input has ARIA invalid state
    try {
      const emailInput = this.page.locator(loginLocators.emailInput);
      const isInvalid = await emailInput.getAttribute('aria-invalid');
      if (isInvalid === 'true') {
        logger.info('Email input has aria-invalid="true"');
        return true;
      }
    } catch {
      // Ignore errors from this check
    }

    // Fallback: Check for error styling class on the email input
    try {
      const emailInput = this.page.locator(loginLocators.emailInput);
      const hasErrorClass = await emailInput.evaluate((el: HTMLElement) => {
        const classes = el.className || '';
        return classes.toLowerCase().includes('error') || classes.toLowerCase().includes('invalid');
      });
      if (hasErrorClass) {
        logger.info('Email input has error/invalid class');
        return true;
      }
    } catch {
      // Ignore errors
    }

    // Fallback: Check for any visible alert/error banner on the page
    try {
      const alert = this.page.locator('role=alert').first();
      await alert.waitFor({ timeout: 3000 });
      const text = (await alert.textContent())?.trim();
      if (text && text.length > 0) {
        logger.info(`Found alert message: ${text}`);
        return true;
      }
    } catch {
      // No alert found
    }

    // Fallback: Check for any visible element containing "Enter a valid email" text
    try {
      const emailValidationText = this.page.locator('text=/Enter a valid email/');
      const count = await emailValidationText.count();
      if (count > 0 && await emailValidationText.first().isVisible()) {
        logger.info('Found email validation text');
        return true;
      }
    } catch {
      // No validation text found
    }

    logger.warn('No email error found');
    return false;
  }

  async getEmailErrorMessage(): Promise<string> {
    try {
      // Try the specific microsoftInvalidUsernameError locator first (text-based)
      const microsoftError = this.page.locator(loginLocators.microsoftInvalidUsernameError);
      try {
        await microsoftError.waitFor({ timeout: 5000 });
        const message = await microsoftError.textContent();
        if (message?.trim()) {
          return message.trim();
        }
      } catch {
        // Not found, try other locators
      }

      // Try emailError by ID
      const emailError = this.page.locator(loginLocators.emailError);
      try {
        await emailError.waitFor({ timeout: 3000 });
        const message = await emailError.textContent();
        if (message?.trim()) {
          return message.trim();
        }
      } catch {
        // Not found, try other locators
      }

      // Try invalidEmailError (text-based)
      const invalidEmailError = this.page.locator(loginLocators.invalidEmailError);
      try {
        await invalidEmailError.waitFor({ timeout: 3000 });
        const message = await invalidEmailError.textContent();
        if (message?.trim()) {
          return message.trim();
        }
      } catch {
        // Not found, try other locators
      }

      // Fallback: try generic error
      const genericError = this.page.locator(loginLocators.genericError);
      try {
        await genericError.waitFor({ timeout: 3000 });
        const message = await genericError.textContent();
        return message?.trim() || '';
      } catch {
        logger.warn('No email error message found');
        return '';
      }
    } catch {
      logger.warn('No email error message found');
      return '';
    }
  }

  async isPasswordErrorVisible(): Promise<boolean> {
    // Small delay to allow Microsoft's JS validation to render
    await this.page.waitForTimeout(2000);

    try {
      // Try explicit error message locators first
      const error = this.page.locator(
        `${loginLocators.passwordError}, ` +
        `${loginLocators.invalidPasswordError}, ` +
        `${loginLocators.emptyPasswordError}, ` +
        `${loginLocators.microsoftInvalidUsernameError}, ` +
        `${loginLocators.genericError}`
      );
      await error.first().waitFor({ timeout: 10000 });
      const visible = await error.first().isVisible();
      logger.info(`Password error visible: ${visible}`);
      if (visible) return true;
    } catch {
      logger.warn('No explicit password error message found, checking for validation indicators...');
    }

    // Fallback: Check if the password input has ARIA invalid state
    try {
      const passwordInput = this.page.locator(loginLocators.passwordInput);
      const isInvalid = await passwordInput.getAttribute('aria-invalid');
      if (isInvalid === 'true') {
        logger.info('Password input has aria-invalid="true"');
        return true;
      }
    } catch {
      // Ignore errors from this check
    }

    // Fallback: Check for Microsoft-specific password error classes/elements
    // Microsoft uses <span> elements with error text near the password input
    try {
      const passwordErrorSpan = this.page.locator('span.error-msg, span.field-error, [class*="error"], [class*="invalid"]');
      const errorElements = await passwordErrorSpan.all();
      for (const el of errorElements) {
        const textContent = await el.textContent();
        if (textContent && (await el.isVisible()) && textContent.trim().length > 0) {
          const text = textContent.trim();
          logger.info(`Found password error element: ${text}`);
          return true;
        }
      }
    } catch {
      // No error elements found
    }

    // Fallback: Check for any visible alert/error banner on the page
    try {
      const alert = this.page.locator('role=alert').first();
      await alert.waitFor({ timeout: 5000 });
      const text = (await alert.textContent())?.trim();
      if (text && text.length > 0) {
        logger.info(`Found alert message: ${text}`);
        return true;
      }
    } catch {
      // No alert found
    }

    // Fallback: Check for any visible error-like text on the page using multiple regex locators
    try {
      const passwordErrorPatterns = [
        this.page.locator('text=/[Pp]assword.*[Ee]rror/'),
        this.page.locator('text=/[Pp]lease.*[Ee]nter.*[Pp]assword/'),
        this.page.locator('text=/[Ii]nvalid.*[Pp]assword/'),
        this.page.locator('text=/[Yy]our password is incorrect/'),
        this.page.locator('text=/Enter your password/'),
      ];
      for (const errorText of passwordErrorPatterns) {
        const count = await errorText.count();
        if (count > 0) {
          const isVisible = await errorText.isVisible();
          if (isVisible) {
            const text = (await errorText.textContent())?.trim() || '';
            logger.info(`Found password-related error text: ${text}`);
            return true;
          }
        }
      }
    } catch {
      // No error text found
    }

    logger.warn('No password error found');
    return false;
  }

  async isLoginPageVisible(): Promise<boolean> {
    try {
      const btn = this.page.locator(loginLocators.continueWithMicrosoft);
      await btn.waitFor({ timeout: 15000 });
      return await btn.isVisible();
    } catch {
      return false;
    }
  }

  async isMicrosoftLoginFailedVisible(): Promise<boolean> {
    try {
      const err = this.page.locator('text=Microsoft login failed');
      await err.waitFor({ timeout: 5000 });
      return await err.isVisible();
    } catch {
      return false;
    }
  }

  async verifyLoginPageElements(): Promise<void> {
    logger.info('Verifying login page UI elements');
    const { expect } = await import('@playwright/test');
    await expect(
      this.page.locator(loginLocators.welcomeNSPUser)
    ).toBeVisible({ timeout: 10000 });
    await expect(
      this.page.locator(loginLocators.continueWithMicrosoft)
    ).toBeVisible({ timeout: 10000 });
    await expect(
      this.page.locator(loginLocators.secureSSO)
    ).toBeVisible({ timeout: 10000 });
    logger.success('Login page elements verified');
  }

  // ── Dashboard / Logout Flows ──────────────────────────────

  async verifyLoginSuccessMessage(): Promise<boolean> {
    logger.step(1, 'Verifying login success message');
    try {
      // Try multiple locator strategies for the login success toast
      const successMsg = this.page.locator(
        loginLocators.loginSuccessMessage
      ).or(this.page.locator(loginLocators.loginSuccessToast)).or(this.page.locator(loginLocators.loginSuccessAlert));
      await successMsg.waitFor({ timeout: 10000 });
      const isVisible = await successMsg.isVisible();
      if (isVisible) {
        logger.success('Login success message verified');
      }
      return isVisible;
    } catch (error) {
      logger.error(`Login success message not found: ${error}`);
      return false;
    }
  }

  async clickUserProfile(): Promise<void> {
    logger.step(1, 'Clicking user profile icon');
    try {
      const profileIcon = this.page.locator(loginLocators.userProfileIcon);
      await profileIcon.waitFor({ timeout: 10000 });
      await profileIcon.click();
      logger.info('✓ User profile clicked');
    } catch (error) {
      logger.error(`Failed to click user profile: ${error}`);
      throw error;
    }
  }

  async clickLogout(): Promise<void> {
    logger.step(2, 'Clicking logout button');
    try {
      // Use getByRole to target the Logout button in the profile popup (first match)
      // This avoids strict mode conflict with the sidebar Logout button
      const logoutBtn = this.page.getByRole('button', { name: 'Logout' }).first();
      await logoutBtn.waitFor({ timeout: 10000 });
      await logoutBtn.click();
      logger.info('✓ Logout clicked');
    } catch (error) {
      logger.error(`Failed to click logout: ${error}`);
      throw error;
    }
  }

  async waitForLoginRedirect(): Promise<void> {
    logger.step(3, 'Waiting for login page redirect');
    try {
      await this.page.waitForURL(url => url.pathname.includes('login'), {
        timeout: 15000,
      });
      logger.success('Redirected to login page');
    } catch (error) {
      logger.error(`Login redirect wait failed: ${error}`);
      throw error;
    }
  }

  async verifyMicrosoftButtonVisible(): Promise<boolean> {
    logger.step(4, 'Verifying Continue with Microsoft button');
    try {
      const btn = this.page.locator(loginLocators.continueWithMicrosoft);
      await btn.waitFor({ timeout: 10000 });
      const isVisible = await btn.isVisible();
      if (isVisible) {
        logger.success('Continue with Microsoft button is visible');
      }
      return isVisible;
    } catch (error) {
      logger.error(`Microsoft button not found: ${error}`);
      return false;
    }
  }

  async logout(): Promise<void> {
    logger.step(1, 'Executing full logout flow');
    await this.clickUserProfile();
    await this.page.waitForTimeout(1000);
    await this.clickLogout();
    await this.waitForLoginRedirect();
    logger.success('Logout completed');
  }
}