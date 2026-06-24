import { Page, Locator } from '@playwright/test';
import { userManagementLocators } from '../locators/userManagementLocators';
import { logger } from '../utils/logger';
import BasePage from './BasePage';

export class UserManagementPage extends BasePage {
  // Summary cards — locators using the locators file
  readonly totalUsersCard: Locator;
  readonly activeUsersCard: Locator;
  readonly inactiveUsersCard: Locator;
  readonly kpiValue: Locator;
  readonly kpiCount: Locator;

  // User list table
  readonly userListTable: Locator;
  readonly tableRows: Locator;
  readonly searchInput: Locator;
  readonly addUserButton: Locator;

  // Pagination
  readonly nextButton: Locator;
  readonly prevButton: Locator;
  readonly pageSizeSelector: Locator;

  // Modal
  readonly modal: Locator;
  readonly modalTitle: Locator;
  readonly emailSearchInput: Locator;
  readonly makeAdminCheckbox: Locator;
  readonly modalAddUserButton: Locator;
  readonly modalCancelButton: Locator;
  readonly modalCloseButton: Locator;

  // Delete dialog
  readonly deleteDialog: Locator;
  readonly deleteConfirmYes: Locator;
  readonly deleteConfirmNo: Locator;

  constructor(page: Page) {
    super(page);

    // Summary cards — find the um-kpi-card container that contains the specific label element
    // HTML structure: <div class="um-kpi-card"> with nested:
    //   <div><div class="um-kpi-label">Label Text</div><div class="um-kpi-value">Number</div></div>
    // Use has() to find the card that contains the label element with the specific text
    this.totalUsersCard = page.locator(userManagementLocators.kpiCard).filter({ has: page.locator(userManagementLocators.totalUsersLabel) }).first();
    this.activeUsersCard = page.locator(userManagementLocators.kpiCard).filter({ has: page.locator(userManagementLocators.activeUsersLabel) }).first();
    	this.inactiveUsersCard = page.locator(userManagementLocators.kpiCard).filter({ has: page.locator(userManagementLocators.inactiveUsersLabel) }).first();

    // The value is in the element with class "um-kpi-value" inside the card
    this.kpiValue = page.locator(userManagementLocators.kpiValue);
    this.kpiCount = page.locator(userManagementLocators.kpiCount);

    // Table
    this.userListTable = page.locator(userManagementLocators.userListTable).first();
    this.tableRows = page.locator(userManagementLocators.tableRows);
    this.searchInput = page.locator(userManagementLocators.searchInput);
    this.addUserButton = page.locator(userManagementLocators.addUserButton);

    // Pagination
    this.nextButton = page.locator(userManagementLocators.nextButton).last();
    this.prevButton = page.locator(userManagementLocators.prevButton).last();
    this.pageSizeSelector = page.locator(userManagementLocators.pageSizeSelector).first();

    // Modal — use getByRole with regex name to match dialog with accessible name containing "Add User" (e.g., "Add User Close")
    this.modal = page.getByRole('dialog', { name: /Add User/ });
    this.modalTitle = page.locator(userManagementLocators.modalTitle);
    this.emailSearchInput = page.locator(userManagementLocators.emailSearchInput).first();
    this.makeAdminCheckbox = page.locator(userManagementLocators.makeAdminCheckbox).first();
    this.modalAddUserButton = page.locator(userManagementLocators.modalAddUserButton);
    this.modalCancelButton = page.locator(userManagementLocators.modalCancelButton);
    this.modalCloseButton = page.locator(userManagementLocators.modalCloseButton);

    // Delete dialog
    this.deleteDialog = page.locator(userManagementLocators.deleteDialog).filter({ hasText: /delete|remove|confirm/i });
    this.deleteConfirmYes = page.locator(userManagementLocators.deleteConfirmYes);
    this.deleteConfirmNo = page.locator(userManagementLocators.deleteConfirmNo);
  }

  // ── Navigation ──────────────────────────────────────────

  async navigateToUserManagement(): Promise<void> {
    logger.info('Navigating to User Management');
    // Navigate to dashboard first (if not already there)
    await this.page.goto(`${process.env.BASE_URL}/dashboard`);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1000);
    // Click the sidebar navigation item for User Management
    const userManagementLink = this.page.locator(userManagementLocators.userManagementNav).first();
    await userManagementLink.waitFor({ state: 'visible', timeout: 10000 });
    await userManagementLink.click();
    await this.page.waitForURL(/user-management/, { timeout: 30000 });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2000);
  }

  // ── Summary Cards ───────────────────────────────────────

  async getSummaryCount(card: 'total' | 'active' | 'inactive'): Promise<number> {
    const locatorMap = {
      total: this.totalUsersCard,
      active: this.activeUsersCard,
      inactive: this.inactiveUsersCard,
    };
    // Try kpi-value first, then fall back to other possible value selectors
    const text = await locatorMap[card].locator(userManagementLocators.kpiValue).first().textContent();
    if (text?.trim()) {
      const count = parseInt(text.trim(), 10);
      logger.info(`📊 ${card.charAt(0).toUpperCase() + card.slice(1)} Users: ${count}`);
      return count;
    }
    // Fallback: try other value selectors
    const fallbackText = await locatorMap[card].locator(userManagementLocators.kpiCount).first().textContent();
    const count = parseInt(fallbackText?.trim() || '0', 10);
    logger.info(`📊 ${card.charAt(0).toUpperCase() + card.slice(1)} Users: ${count}`);
    return count;
  }

  /**
   * Prints all KPI counts to the log
   */
  async printSummaryCounts(): Promise<void> {
    logger.info('═══════════════════════════════════════');
    logger.info('📊 SUMMARY CARDS COUNTS');
    logger.info('═══════════════════════════════════════');
    const total = await this.getSummaryCount('total');
    const active = await this.getSummaryCount('active');
    const inactive = await this.getSummaryCount('inactive');
    logger.info(`  Total Users:  ${total}`);
    logger.info(`  Active Users: ${active}`);
    logger.info(`  Inactive Users: ${inactive}`);
    logger.info(`  Check: ${active} + ${inactive} = ${active + inactive} ${total === active + inactive ? '✓' : '✗'}`);
    logger.info('═══════════════════════════════════════');
  }

  // ── Add User Modal ──────────────────────────────────────

  async openAddUserModal(): Promise<void> {
    logger.info('Opening Add User modal');
    await this.addUserButton.click();
    await this.modal.waitFor({ state: 'visible', timeout: 10000 });
  }

  async searchEmail(partial: string): Promise<void> {
    logger.info(`Searching email with: ${partial}`);
    await this.emailSearchInput.fill(partial);
    await this.page.waitForTimeout(1000); // wait for dropdown suggestions
  }

  async selectEmailFromDropdown(index = 0): Promise<string> {
    const suggestions = this.page.locator(userManagementLocators.emailSuggestions);
    await suggestions.first().waitFor({ state: 'visible', timeout: 8000 });
    const selected = await suggestions.nth(index).textContent();
    await suggestions.nth(index).click();
    logger.info(`Selected email: ${selected}`);
    return selected?.trim() || '';
  }

  async setMakeAdmin(check: boolean): Promise<void> {
    const isChecked = await this.makeAdminCheckbox.isChecked();
    if (check !== isChecked) {
      await this.makeAdminCheckbox.click();
    }
  }

  async submitAddUser(): Promise<void> {
    logger.info('Submitting Add User');
    await this.modalAddUserButton.click();
  }

  async cancelModal(): Promise<void> {
    logger.info('Cancelling modal');
    await this.modalCancelButton.click();
  }

  // ── User Table ──────────────────────────────────────────

  async getTableRowCount(): Promise<number> {
    return await this.tableRows.count();
  }

  async searchUsers(query: string): Promise<void> {
    logger.info(`Searching users: ${query}`);
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(800);
  }

  async clearSearch(): Promise<void> {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(500);
  }

  async clickEditForRow(rowIndex: number): Promise<void> {
    logger.info(`Clicking edit for row ${rowIndex}`);
    const editIcon = this.tableRows.nth(rowIndex).locator(userManagementLocators.editIcon).first();
    await editIcon.click();
    await this.modal.waitFor({ state: 'visible', timeout: 10000 });
  }

  async clickDeleteForRow(rowIndex: number): Promise<void> {
    logger.info(`Clicking delete for row ${rowIndex}`);
    const deleteIcon = this.tableRows.nth(rowIndex).locator(userManagementLocators.deleteIcon).last();
    await deleteIcon.click();
  }

  async confirmDelete(confirm: boolean): Promise<void> {
    if (confirm) {
      await this.deleteConfirmYes.click();
    } else {
      await this.deleteConfirmNo.click();
    }
  }

  // ── Toast & Validation ──────────────────────────────────

  async getToastMessage(): Promise<string> {
    const toast = this.page.locator(userManagementLocators.toast).first();
    await toast.waitFor({ state: 'visible', timeout: 8000 });
    const text = await toast.textContent();
    return text?.trim() || '';
  }

  async getUserRowByEmail(email: string): Promise<Locator | null> {
    const rows = this.tableRows;
    const count = await rows.count();
    for (let i = 0; i < count; i++) {
      const rowText = await rows.nth(i).textContent();
      if (rowText?.includes(email)) {
        return rows.nth(i);
      }
    }
    return null;
  }

  async getColumnHeaders(): Promise<string[]> {
    const headers = this.page.locator(userManagementLocators.columnHeaders);
    const count = await headers.count();
    const texts: string[] = [];
    for (let i = 0; i < count; i++) {
      const text = await headers.nth(i).textContent();
      if (text?.trim()) texts.push(text.trim());
    }
    return texts;
  }

  // ── Pagination ──────────────────────────────────────────

  async navigateToNextPage(): Promise<void> {
    await this.nextButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  async navigateToPrevPage(): Promise<void> {
    await this.prevButton.click();
    await this.page.waitForLoadState('networkidle');
  }

  async isNextButtonDisabled(): Promise<boolean> {
    return await this.nextButton.isDisabled();
  }

  async isPrevButtonDisabled(): Promise<boolean> {
    return await this.prevButton.isDisabled();
  }

  async setPageSize(size: number): Promise<void> {
    await this.pageSizeSelector.selectOption(String(size));
    await this.page.waitForLoadState('networkidle');
  }

  // ── Validation & Status ─────────────────────────────────

  async getValidationError(): Promise<string> {
    const error = this.page.locator(userManagementLocators.error).first();
    await error.waitFor({ state: 'visible', timeout: 5000 });
    return (await error.textContent())?.trim() || '';
  }

  async getUserTypeFromRow(row: Locator): Promise<string> {
    // User Type column — 3rd data column based on screenshot: Name, Mail, Type, Contact, Status, Actions
    const cells = row.locator(userManagementLocators.tableCells);
    const text = await cells.nth(2).textContent();
    return text?.trim() || '';
  }

  async getStatusFromRow(row: Locator): Promise<string> {
    const cells = row.locator(userManagementLocators.tableCells);
    const text = await cells.nth(4).textContent();
    return text?.trim() || '';
  }

  async countActiveUsersInTable(): Promise<number> {
    const rows = this.tableRows;
    const count = await rows.count();
    let active = 0;
    for (let i = 0; i < count; i++) {
      const status = await this.getStatusFromRow(rows.nth(i));
      if (status.toLowerCase() === 'active') active++;
    }
    return active;
  }

  async isModalVisible(): Promise<boolean> {
    return await this.modal.isVisible();
  }

  async isNoResultsVisible(): Promise<boolean> {
    const noResults = this.page.locator(userManagementLocators.noResults);
    return await noResults.isVisible();
  }
}
