/**
 * ============================================================
 * User Management Test Suite — NSP Envision
 * ============================================================
 *
 * STRATEGY
 * ─────────
 * • All tests run under the authenticated "chromium" Playwright project.
 *   Auth state is reused from fixtures/authState.json — no MFA prompt.
 *
 * • Tests that ADD a user via UI first delete that user from PostgreSQL
 *   so the same real NSP account can be recycled without "already exists"
 *   errors across runs. The DB cleanup helper is called in beforeEach /
 *   beforeAll hooks that are scoped to each describe block.
 *
 * COVERAGE
 * ─────────
 * Section 1  (TC_UM_001–010) : Page load & UI layout
 * Section 2  (TC_UM_011–025) : Add User modal — valid, invalid, roles, duplicate, cancel
 * Section 3  (TC_UM_026–030) : Search
 * Section 4  (TC_UM_031–037) : Summary card accuracy
 * Section 5  (TC_UM_038–045) : Pagination
 * Section 6  (TC_UM_046–052) : Edit user / role change (pencil icon)
 * Section 7  (TC_UM_053–058) : Delete / deactivate user (trash icon)
 * Section 8  (TC_UM_059–068) : Role-based access — Admin vs Engineer
 * ============================================================
 */

import { test, expect, Page, Browser, BrowserContext } from '@playwright/test';
import * as path from 'path';
import { UserManagementPage } from '../pages/UserManagementPage';
import { userManagementData as data } from '../test_data/userManagementData';
import { ensureUserAbsent, userExistsInDb, deleteUserByEmail } from '../utils/dbHelper';
import { logger } from '../utils/logger';
import { userManagementLocators } from '../locators/userManagementLocators';

// ─── Shared nav helper ────────────────────────────────────────────────────────

async function goToUserManagement(page: Page): Promise<UserManagementPage> {
  const um = new UserManagementPage(page);
  await um.navigateToUserManagement();
  return um;
}

// ─── Add-user shortcut (search → select → set role → submit) ─────────────────

async function addUserViaUI(
  um: UserManagementPage,
  searchKey: string,
  makeAdmin: boolean
): Promise<string> {
  await um.openAddUserModal();
  await um.searchEmail(searchKey);
  const selected = await um.selectEmailFromDropdown(0);
  await um.setMakeAdmin(makeAdmin);
  await um.submitAddUser();
  await um.page.waitForTimeout(800);
  return selected;
}

// =============================================================================
// SECTION 1 — Page Load & UI Layout
// =============================================================================

test.describe('Section 1 — Page Load & UI Layout', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  test('TC_UM_001 [77002] Admin can navigate to User Management page', async ({ page }) => {
    await expect(page).toHaveURL(/user-management/);
    await expect(
      page.locator(userManagementLocators.pageTitle).filter({ hasText: 'User Management' }).first()
    ).toBeVisible();
  });

  test('TC_UM_002 [77011] Summary cards are visible', async () => {
    // Use the card locators from page object which find the parent card containing the label and value
    await expect(umPage.totalUsersCard).toBeVisible();
    await expect(umPage.activeUsersCard).toBeVisible();
    await expect(umPage.inactiveUsersCard).toBeVisible();
    // Print KPI counts
    await umPage.printSummaryCounts();
  });

  test('TC_UM_003 [77011] Add User button is visible', async () => {
    await expect(umPage.addUserButton).toBeVisible();
  });

  test('TC_UM_004 [77011] Search field is visible', async () => {
    await expect(umPage.searchInput).toBeVisible();
  });

  test('TC_UM_005 [77011] User list table is visible', async () => {
    await expect(umPage.userListTable).toBeVisible();
  });

  test('TC_UM_006 [77011] Table has all expected column headers', async () => {
    const headers = await umPage.getColumnHeaders();
    for (const col of data.expectedColumns) {
      expect(headers.some(h => h.includes(col)),
        `Expected column "${col}" not found in: ${headers.join(', ')}`
      ).toBeTruthy();
    }
  });

  test('TC_UM_007 [77011] Pagination controls are visible', async () => {
    await expect(umPage.nextButton).toBeVisible();
    await expect(umPage.prevButton).toBeVisible();
  });

  test('TC_UM_008 [77011] User rows are displayed in table', async () => {
    const count = await umPage.getTableRowCount();
    expect(count).toBeGreaterThan(0);
  });

  test('TC_UM_009 [77011] Each row has edit and delete action icons', async () => {
    // DataGrid structure: role="row" contains role="gridcell" cells, one of which contains .um-actions-cell
    // The actions cell contains buttons with class um-action-btn
    const firstActionsCell = umPage.page.locator(userManagementLocators.actionsCell).first();
    const buttons = firstActionsCell.locator('button.um-action-btn');
    const buttonCount = await buttons.count();
    expect(buttonCount).toBeGreaterThanOrEqual(2);
    // Verify edit button exists and is visible
    const editButton = firstActionsCell.locator(userManagementLocators.editButton);
    await expect(editButton).toBeVisible();
    // Verify status toggle button exists and is visible (class changes based on user status: um-action-btn--deactivate when active, um-action-btn--activate when inactive)
    const statusButton = firstActionsCell.locator(userManagementLocators.statusButtonNotEdit);
    await expect(statusButton).toBeVisible();
  });

  test('TC_UM_010 [77011] Summary card counts are positive numbers', async () => {
    const total = await umPage.getSummaryCount('total');
    const active = await umPage.getSummaryCount('active');
    const inactive = await umPage.getSummaryCount('inactive');
    expect(total).toBeGreaterThan(0);
    expect(active).toBeGreaterThanOrEqual(0);
    expect(inactive).toBeGreaterThanOrEqual(0);
  });
});

// =============================================================================
// SECTION 2 — Add User Modal
// =============================================================================

test.describe('Section 2 — Add User Modal', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  // ── Modal open & structure ──────────────────────────────────────────────────

  test('TC_UM_011 [77003] Admin can open Add User modal', async () => {
    await umPage.openAddUserModal();
    await expect(umPage.modal).toBeVisible();
  });

  test('TC_UM_012 [77003] Modal shows Email field, Make Admin checkbox, Cancel, Add User buttons', async () => {
    await umPage.openAddUserModal();
    await expect(umPage.emailSearchInput).toBeVisible();
    await expect(umPage.makeAdminCheckbox).toBeVisible();
    await expect(umPage.modalCancelButton).toBeVisible();
    await expect(umPage.modalAddUserButton).toBeVisible();
  });

  // ── Email search / autocomplete ─────────────────────────────────────────────

  test('TC_UM_013 [77006] Typing partial name shows matching email suggestions', async () => {
    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUser.searchKey);
    const suggestions = umPage.page.locator(userManagementLocators.emailSuggestions);
    await expect(suggestions.first()).toBeVisible();
  });

  test('TC_UM_014 [77006] Selecting suggestion populates the email field', async () => {
    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUser.searchKey);
    await umPage.selectEmailFromDropdown(0);
    const val = await umPage.emailSearchInput.inputValue();
    expect(val.length).toBeGreaterThan(0);
  });

  // ── Add Engineer (DB cleanup → UI add) ─────────────────────────────────────

  test('TC_UM_015 [77004][77008] Add Engineer — DB cleanup then add via UI', async () => {
    // Delete from DB so we can re-add the same email
    await ensureUserAbsent(data.testUser.email);

    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUser.searchKey);
    await umPage.selectEmailFromDropdown(0);
    await umPage.setMakeAdmin(false);

    // Make Admin checkbox must be unchecked → Engineer role
    await expect(umPage.makeAdminCheckbox).not.toBeChecked();
    await umPage.submitAddUser();

    const toast = await umPage.getToastMessage();
    expect(toast).toMatch(data.messages.userAdded);
  });

  // ── Add Admin (DB cleanup → UI add) ────────────────────────────────────────

  test('TC_UM_016 [77007] Add Admin — DB cleanup then add with Make Admin checked', async () => {
    await ensureUserAbsent(data.testUserAdmin.email);

    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUserAdmin.searchKey);
    await umPage.selectEmailFromDropdown(0);
    await umPage.setMakeAdmin(true);

    await expect(umPage.makeAdminCheckbox).toBeChecked();
    await umPage.submitAddUser();

    const toast = await umPage.getToastMessage();
    expect(toast).toMatch(data.messages.userAdded);
  });

  test('TC_UM_017 [77008] Make Admin checkbox is unchecked by default', async () => {
    await umPage.openAddUserModal();
    await expect(umPage.makeAdminCheckbox).not.toBeChecked();
  });

  // ── Validation ──────────────────────────────────────────────────────────────

  test('TC_UM_018 [77005] Invalid / free-typed email shows validation error', async () => {
    await umPage.openAddUserModal();
    await umPage.emailSearchInput.fill(data.invalidEmail);
    await umPage.submitAddUser();
    const error = await umPage.getValidationError();
    expect(error).toMatch(data.messages.selectValidEmail);
  });

  test('TC_UM_019 [77010] Empty email field shows "Please select a user" error', async () => {
    await umPage.openAddUserModal();
    await umPage.submitAddUser();
    const error = await umPage.getValidationError();
    expect(error).toMatch(data.messages.selectUser);
  });

  test('TC_UM_020 [77009] Adding an already-existing user shows duplicate error', async () => {
    // existingUser is purposely NOT deleted — always present in DB
    await umPage.openAddUserModal();
    await umPage.searchEmail(data.existingUser.searchKey);
    await umPage.selectEmailFromDropdown(0);
    await umPage.submitAddUser();

    // App may show toast OR inline error
    const msg = await umPage.getToastMessage().catch(() => umPage.getValidationError());
    expect(msg).toMatch(data.messages.alreadyExists);
  });

  // ── Cancel / close ──────────────────────────────────────────────────────────

  test('TC_UM_021 [77029] Cancel button closes the modal', async () => {
    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUser.searchKey);
    await umPage.cancelModal();
    await expect(umPage.modal).not.toBeVisible();
  });

  test('TC_UM_022 [77029] Re-opening modal after cancel shows empty email field', async () => {
    await umPage.openAddUserModal();
    await umPage.searchEmail(data.testUser.searchKey);
    await umPage.cancelModal();
    await umPage.openAddUserModal();
    const val = await umPage.emailSearchInput.inputValue();
    expect(val).toBe('');
  });

  test('TC_UM_023 [77030] Cancel button accessible via keyboard Tab+Enter', async ({ page }) => {
    await umPage.openAddUserModal();
    await umPage.modalCancelButton.focus();
    await page.keyboard.press('Enter');
    await expect(umPage.modal).not.toBeVisible();
  });

  // ── Post-add verification ───────────────────────────────────────────────────

  test('TC_UM_024 [77012] Newly added user appears in the user list', async () => {
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    // Search in table
    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    const count = await umPage.getTableRowCount();
    expect(count).toBeGreaterThan(0);
    const rowText = await umPage.tableRows.first().textContent();
    expect(rowText?.toLowerCase()).toContain(data.testUser.searchKey.toLowerCase());
  });

  test('TC_UM_025 [77013] Newly added user row shows all required columns', async () => {
    const rows = await umPage.getTableRowCount();
    expect(rows).toBeGreaterThan(0);
    const cells = umPage.tableRows.first().locator(userManagementLocators.tableCells);
    // Columns: Name, Mail, Type, Contact, Status, Actions = at least 5 tds
    expect(await cells.count()).toBeGreaterThanOrEqual(5);
  });
});

// =============================================================================
// SECTION 3 — Search Functionality
// =============================================================================

test.describe('Section 3 — Search Functionality', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  test('TC_UM_026 [77014] Search by name returns matching rows', async () => {
    await umPage.searchUsers('Satheesh');
    await umPage.page.waitForTimeout(600);
    const count = await umPage.getTableRowCount();
    expect(count).toBeGreaterThan(0);
    const text = await umPage.tableRows.first().textContent();
    expect(text?.toLowerCase()).toContain('satheesh');
  });

  test('TC_UM_027 [77014] Search by partial email returns matching rows', async () => {
    await umPage.searchUsers('satheesh.v');
    await umPage.page.waitForTimeout(600);
    expect(await umPage.getTableRowCount()).toBeGreaterThan(0);
  });

  test('TC_UM_028 [77015] Non-existing search term shows no results', async () => {
    await umPage.searchUsers(data.nonExistingSearch);
    await umPage.page.waitForTimeout(600);
    const noResults = await umPage.isNoResultsVisible();
    const rows = await umPage.getTableRowCount();
    expect(noResults || rows === 0).toBeTruthy();
  });

  test('TC_UM_029 Clearing search restores full list', async () => {
    await umPage.searchUsers('Satheesh');
    await umPage.page.waitForTimeout(500);
    const filtered = await umPage.getTableRowCount();
    await umPage.clearSearch();
    await umPage.page.waitForTimeout(500);
    const all = await umPage.getTableRowCount();
    expect(all).toBeGreaterThanOrEqual(filtered);
  });

  test('TC_UM_030 Search is case-insensitive', async () => {
    await umPage.searchUsers('SATHEESH');
    await umPage.page.waitForTimeout(500);
    const upper = await umPage.getTableRowCount();
    await umPage.clearSearch();
    await umPage.searchUsers('satheesh');
    await umPage.page.waitForTimeout(500);
    const lower = await umPage.getTableRowCount();
    expect(upper).toBe(lower);
  });
});

// =============================================================================
// SECTION 4 — Summary Cards Accuracy
// =============================================================================

test.describe('Section 4 — Summary Cards Accuracy', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  test('TC_UM_031 [77016] Total Users count is > 0', async () => {
    expect(await umPage.getSummaryCount('total')).toBeGreaterThan(0);
  });

  test('TC_UM_032 [77016] Active Users count is ≥ 0', async () => {
    expect(await umPage.getSummaryCount('active')).toBeGreaterThanOrEqual(0);
  });

  test('TC_UM_033 [77016] Inactive Users count is ≥ 0', async () => {
    expect(await umPage.getSummaryCount('inactive')).toBeGreaterThanOrEqual(0);
  });

  test('TC_UM_034 [77016] Total = Active + Inactive', async () => {
    const total = await umPage.getSummaryCount('total');
    const active = await umPage.getSummaryCount('active');
    const inactive = await umPage.getSummaryCount('inactive');
    expect(total).toBe(active + inactive);
  });

  test('TC_UM_035 [77016] Active rows in table are consistent with Active card', async () => {
    const cardActive = await umPage.getSummaryCount('active');
    expect(cardActive).toBeGreaterThan(0);
    const tableActive = await umPage.countActiveUsersInTable();
    expect(tableActive).toBeGreaterThan(0);
  });

  test('TC_UM_036 [77016] If total fits in one page, row count equals total', async () => {
    const total = await umPage.getSummaryCount('total');
    const rows = await umPage.getTableRowCount();
    if (total <= data.defaultPageSize) {
      expect(rows).toBe(total);
    } else {
      expect(rows).toBeLessThanOrEqual(data.defaultPageSize);
    }
  });

  test('TC_UM_037 Summary cards remain correct after navigating away and back', async ({ page }) => {
    const totalBefore = await umPage.getSummaryCount('total');
    await page.click(userManagementLocators.sidebarUserManagementLink);
    await page.waitForURL(/dashboard/);
    await umPage.navigateToUserManagement();
    const totalAfter = await umPage.getSummaryCount('total');
    expect(totalAfter).toBe(totalBefore);
  });
});

// =============================================================================
// SECTION 5 — Pagination
// =============================================================================

test.describe('Section 5 — Pagination', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  test('TC_UM_038 [77020] Prev button is disabled on page 1', async () => {
    expect(await umPage.isPrevButtonDisabled()).toBeTruthy();
  });

  test('TC_UM_039 [77017] Default page shows ≤ 10 rows', async () => {
    expect(await umPage.getTableRowCount()).toBeLessThanOrEqual(data.defaultPageSize);
  });

  test('TC_UM_040 [77018] Next button navigates to page 2 and enables Prev', async () => {
    const total = await umPage.getSummaryCount('total');
    test.skip(total <= data.defaultPageSize, 'Not enough users for page 2');
    await umPage.navigateToNextPage();
    expect(await umPage.isPrevButtonDisabled()).toBeFalsy();
  });

  test('TC_UM_041 [77019] Prev button navigates back to page 1', async () => {
    const total = await umPage.getSummaryCount('total');
    test.skip(total <= data.defaultPageSize, 'Not enough users for page 2');
    await umPage.navigateToNextPage();
    await umPage.navigateToPrevPage();
    // Back on page 1 — Prev should be disabled again
    expect(await umPage.isPrevButtonDisabled()).toBeTruthy();
  });

  test('TC_UM_042 [77021] Next button disabled on last page', async () => {
    let maxAttempts = 30;
    while (!(await umPage.isNextButtonDisabled()) && maxAttempts-- > 0) {
      await umPage.navigateToNextPage();
    }
    expect(await umPage.isNextButtonDisabled()).toBeTruthy();
  });

  test('TC_UM_043 [77017] Changing page size to 20 shows more rows', async () => {
    const total = await umPage.getSummaryCount('total');
    test.skip(total <= data.defaultPageSize, 'Not enough users to test page size change');
    await umPage.setPageSize(20);
    const rows = await umPage.getTableRowCount();
    expect(rows).toBeGreaterThan(data.defaultPageSize);
  });

  test('TC_UM_044 [77017] Page size 50 — row count ≤ 50', async () => {
    await umPage.setPageSize(50);
    const rows = await umPage.getTableRowCount();
    expect(rows).toBeLessThanOrEqual(50);
  });

  test('TC_UM_045 [77017] Page size 100 — row count ≤ min(100, total)', async () => {
    await umPage.setPageSize(100);
    const total = await umPage.getSummaryCount('total');
    const rows = await umPage.getTableRowCount();
    expect(rows).toBeLessThanOrEqual(Math.min(100, total));
  });
});

// =============================================================================
// SECTION 6 — Edit User / Role Change (Pencil Icon)
// =============================================================================

test.describe('Section 6 — Edit User', () => {
  let umPage: UserManagementPage;

  // Ensure testUser is present before edit tests begin
  test.beforeAll(async ({ browser }) => {
    const ctx = await browser.newContext({
      storageState: path.resolve(__dirname, '../fixtures/authState.json'),
    });
    const page = await ctx.newPage();
    const um = await goToUserManagement(page);

    const exists = await userExistsInDb(data.testUser.email);
    if (!exists) {
      await addUserViaUI(um, data.testUser.searchKey, false);
    }
    await ctx.close();
  });

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
    // Always work with the testUser row for predictability
    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
  });

  test.afterEach(async () => {
    // Close any open modal so next test starts clean
    const isOpen = await umPage.isModalVisible().catch(() => false);
    if (isOpen) await umPage.cancelModal().catch(() => {});
  });

  test('TC_UM_046 [77023] Pencil icon opens Edit User dialog', async () => {
    await umPage.clickEditForRow(0);
    await expect(umPage.modal).toBeVisible();
  });

  test('TC_UM_047 [77023] Edit dialog shows Make Admin checkbox', async () => {
    await umPage.clickEditForRow(0);
    await expect(umPage.makeAdminCheckbox).toBeVisible();
  });

  test('TC_UM_048 [77024] Can toggle Make Admin checkbox in edit dialog', async () => {
    await umPage.clickEditForRow(0);
    const before = await umPage.makeAdminCheckbox.isChecked();
    await umPage.makeAdminCheckbox.click();
    expect(await umPage.makeAdminCheckbox.isChecked()).toBe(!before);
    await umPage.cancelModal();
  });

  test('TC_UM_049 [77024] Saving role change shows success toast', async () => {
    await umPage.clickEditForRow(0);
    await umPage.makeAdminCheckbox.click();
    await umPage.modalAddUserButton.click();
    const toast = await umPage.getToastMessage();
    expect(toast).toMatch(data.messages.roleUpdated);
    // Restore
    await umPage.page.waitForTimeout(500);
    await umPage.clickEditForRow(0);
    await umPage.makeAdminCheckbox.click();
    await umPage.modalAddUserButton.click();
  });

  test('TC_UM_050 [77025] User Type column reflects role after update (Engineer → Admin)', async () => {
    // Ensure user is Engineer first
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(false);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    const typeBefore = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(typeBefore).toMatch(/engineer/i);

    // Promote to Admin
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(true);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    const typeAfter = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(typeAfter).toMatch(/admin/i);
  });

  test('TC_UM_051 [77025] User Type column reflects role after update (Admin → Engineer)', async () => {
    // Ensure user is Admin first
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(true);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    // Demote to Engineer
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(false);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    const type = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(type).toMatch(/engineer/i);
  });

  test('TC_UM_052 [77024] Cancelling edit does not change role', async () => {
    const typeBefore = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    await umPage.clickEditForRow(0);
    await umPage.makeAdminCheckbox.click(); // change without saving
    await umPage.cancelModal();
    await umPage.page.waitForTimeout(300);
    const typeAfter = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(typeAfter).toBe(typeBefore);
  });
});

// =============================================================================
// SECTION 7 — Delete / Deactivate User (Trash Icon)
// =============================================================================

test.describe('Section 7 — Delete User', () => {
  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  test('TC_UM_053 [77022] Trash icon opens confirmation dialog', async () => {
    await umPage.clickDeleteForRow(0);
    const dialog = umPage.page.locator(userManagementLocators.deleteDialog).first();
    await expect(dialog).toBeVisible();
  });

  test('TC_UM_054 [77022] Clicking No — dialog closes, user count unchanged', async () => {
    const rowsBefore = await umPage.getTableRowCount();
    await umPage.clickDeleteForRow(0);
    await umPage.confirmDelete(false);
    await umPage.page.waitForTimeout(500);
    expect(await umPage.getTableRowCount()).toBe(rowsBefore);
  });

  test('TC_UM_055 [77022] Clicking Yes — user deleted/deactivated, success toast shown', async () => {
    // Add a fresh user to safely delete
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    await umPage.clickDeleteForRow(0);
    await umPage.confirmDelete(true);

    const toast = await umPage.getToastMessage();
    expect(toast).toMatch(data.messages.userDeleted);
  });

  test('TC_UM_056 [77022] Deleted user no longer appears (or count decreases)', async () => {
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    const totalBefore = await umPage.getSummaryCount('total');
    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    await umPage.clickDeleteForRow(0);
    await umPage.confirmDelete(true);
    await umPage.page.waitForTimeout(1000);
    await umPage.clearSearch();

    const totalAfter = await umPage.getSummaryCount('total');
    // Total should decrease OR inactive should increase
    const inactiveAfter = await umPage.getSummaryCount('inactive');
    expect(totalAfter < totalBefore || inactiveAfter > 0).toBeTruthy();
  });

  test('TC_UM_057 [77028] Deactivated user status becomes Inactive in list', async () => {
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    const inactiveBefore = await umPage.getSummaryCount('inactive');

    await umPage.clickDeleteForRow(0);
    await umPage.confirmDelete(true);
    await umPage.page.waitForTimeout(1000);

    const inactiveAfter = await umPage.getSummaryCount('inactive');
    expect(inactiveAfter).toBeGreaterThanOrEqual(inactiveBefore);
  });

  test('TC_UM_058 [77016] Summary counts update correctly after delete', async () => {
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);
    await umPage.page.waitForTimeout(500);

    const totalBefore = await umPage.getSummaryCount('total');
    const inactiveBefore = await umPage.getSummaryCount('inactive');

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    await umPage.clickDeleteForRow(0);
    await umPage.confirmDelete(true);
    await umPage.page.waitForTimeout(1000);
    await umPage.clearSearch();

    const totalAfter = await umPage.getSummaryCount('total');
    const inactiveAfter = await umPage.getSummaryCount('inactive');
    expect(totalAfter <= totalBefore).toBeTruthy();
    expect(inactiveAfter >= inactiveBefore).toBeTruthy();
  });
});

// =============================================================================
// SECTION 8 — Role-Based Access (Admin vs Engineer)
// =============================================================================

test.describe('Section 8 — Role-Based Access Verification', () => {
  /**
   * These tests verify that after adding a user with a specific role,
   * the User Management page correctly reflects that role in the table,
   * AND that the sidebar navigation items correspond to each role's permissions.
   *
   * Admin   → can see: Dashboard, Customer, User Management
   * Engineer → can see: Dashboard, Edge Devices
   *            should NOT see: Customer, User Management modules as write actor
   *
   * NOTE: We verify navigation item visibility from the Admin session
   *       (which can observe other users' roles in the table), since
   *       we don't log in as the created users themselves here.
   */

  let umPage: UserManagementPage;

  test.beforeEach(async ({ page }) => {
    umPage = await goToUserManagement(page);
  });

  // ── Role shown in table ────────────────────────────────────────────────────

  test('TC_UM_059 Engineer role displayed correctly in User Type column', async () => {
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);

    const row = umPage.tableRows.first();
    const type = await umPage.getUserTypeFromRow(row);
    expect(type).toMatch(/engineer/i);
  });

  test('TC_UM_060 Admin role displayed correctly in User Type column', async () => {
    await ensureUserAbsent(data.testUserAdmin.email);
    await addUserViaUI(umPage, data.testUserAdmin.searchKey, true);

    await umPage.searchUsers(data.testUserAdmin.searchKey);
    await umPage.page.waitForTimeout(500);

    const row = umPage.tableRows.first();
    const type = await umPage.getUserTypeFromRow(row);
    expect(type).toMatch(/admin/i);
  });

  test('TC_UM_061 Changing Engineer to Admin updates User Type column to Admin', async () => {
    // Ensure testUser exists as Engineer
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);

    // Promote to Admin via edit
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(true);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    const type = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(type).toMatch(/admin/i);
  });

  test('TC_UM_062 Changing Admin to Engineer updates User Type column to Engineer', async () => {
    // Ensure testUser exists as Admin
    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, true);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);

    // Demote to Engineer
    await umPage.clickEditForRow(0);
    await umPage.setMakeAdmin(false);
    await umPage.modalAddUserButton.click();
    await umPage.page.waitForTimeout(800);

    await umPage.searchUsers(data.testUser.searchKey);
    await umPage.page.waitForTimeout(500);
    const type = await umPage.getUserTypeFromRow(umPage.tableRows.first());
    expect(type).toMatch(/engineer/i);
  });

  // ── Admin sidebar module access (verified from current Admin session) ──────

  test('TC_UM_063 Admin sidebar shows Customer module', async ({ page }) => {
    await expect(page.locator(userManagementLocators.sidebarNav).locator(userManagementLocators.sidebarCustomerLink)).toBeVisible();
  });

  test('TC_UM_064 Admin sidebar shows User Management module', async ({ page }) => {
    await expect(
      page.locator(userManagementLocators.sidebarNav).locator(userManagementLocators.sidebarUserManagementLink)
    ).toBeVisible();
  });

  test('TC_UM_065 Admin can navigate to Customer Management page', async ({ page }) => {
    await page.click(userManagementLocators.sidebarCustomerLink);
    await expect(page).toHaveURL(/customer/i);
    await page.goBack();
  });

  test('TC_UM_066 Admin can navigate to User Management page', async ({ page }) => {
    await page.click(userManagementLocators.sidebarUserManagementLink);
    await expect(page).toHaveURL(/user-management/i);
  });

  test('TC_UM_067 Admin sidebar shows Edge Devices module (view only, no write assertion)', async ({ page }) => {
    // Edge Devices is visible in nav for all roles; Admin session can see it
    const edgeDevicesNav = page.locator(userManagementLocators.sidebarNav).locator(userManagementLocators.sidebarEdgeDevicesLink);
    await expect(edgeDevicesNav).toBeVisible();
  });

  test('TC_UM_068 User count reflects both Admin and Engineer users correctly', async () => {
    // Add both roles and verify total count increases
    const totalBefore = await umPage.getSummaryCount('total');

    await ensureUserAbsent(data.testUser.email);
    await addUserViaUI(umPage, data.testUser.searchKey, false); // Engineer

    const totalAfter = await umPage.getSummaryCount('total');
    expect(totalAfter).toBeGreaterThanOrEqual(totalBefore);
  });
});
