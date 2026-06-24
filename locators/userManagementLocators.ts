export const userManagementLocators = {
  // Summary cards — base selectors (combine with filter in page file)
  kpiCard: '[class*="kpi-card"]',
  kpiLabel: '[class*="kpi-label"]',
  kpiValue: '[class*="kpi-value"]',
  kpiCount: '[class*="count"]',
  totalUsersLabel: 'text=Total Users',
  activeUsersLabel: 'text=Active Users',
  inactiveUsersLabel: 'text=Inactive Users',

  // User list table
  userListTable: 'table, [class*="table"], [class*="user-list"]',
  tableRows: '[role="row"], tbody tr, [class*="table"] [class*="row"]',
  searchInput: 'input[placeholder*="Search"], input[placeholder*="search"]',
  addUserButton: 'button:has-text("Add User"), button:has-text("+ Add User")',

  // Pagination
  nextButton: 'button:has-text("Next"), [aria-label*="next"], [class*="next"]',
  prevButton: 'button:has-text("Prev"), button:has-text("Previous"), [aria-label*="prev"], [class*="prev"]',
  pageSizeSelector: 'select[class*="page"], [class*="pageSize"] select, select:near(:text("rows"))',

  // Modal
  modal: '[role="dialog"], [class*="modal"], [class*="dialog"]',
  modalTitle: '[role="dialog"] h2, [role="dialog"] h3, [class*="modal"] h2, [class*="modal"] h3',
  emailSearchInput: '[role="dialog"] input[placeholder*="Search Email"], [role="dialog"] input[placeholder*="search"], [role="dialog"] input[type="text"]',
  makeAdminCheckbox: '[role="dialog"] input[type="checkbox"], [role="dialog"] [class*="checkbox"]',
  modalAddUserButton: '[role="dialog"] button:has-text("Add User")',
  modalCancelButton: '[role="dialog"] button:has-text("Cancel")',
  modalCloseButton: '[role="dialog"] button[aria-label*="close"], [role="dialog"] button:has-text("×"), [role="dialog"] [class*="close"]',

  // Delete dialog
  deleteDialog: '[role="dialog"], [role="alertdialog"]',
  deleteConfirmYes: '[role="dialog"] button:has-text("Yes"), [role="alertdialog"] button:has-text("Yes")',
  deleteConfirmNo: '[role="dialog"] button:has-text("No"), [role="alertdialog"] button:has-text("No")',

  // Edit button
  editIcon: 'button[aria-label*="edit"], button:has([class*="edit"]), [class*="edit"] button, button:has(svg)',

  // Delete icon
  deleteIcon: 'button[aria-label*="delete"], button:has([class*="delete"]), [class*="delete"] button, button:has(svg)',

  // Toast/Notifications
  toast: '[class*="toast"], [class*="snack"], [class*="alert"], [role="alert"]',

  // Validation
  error: '[class*="error"], [class*="validation"], [role="alert"]:visible, [class*="invalid"]',

  // No results
  noResults: 'text=/no results|no data|not found/i',

  // Column headers
  columnHeaders: '[role="columnheader"], thead th, [class*="table-header"] [class*="cell"], th',

  // Table cells
  tableCells: 'td',

  // Sidebar navigation
  userManagementNav: 'a:has-text("User Management"), button:has-text("User Management"), [role="link"]:has-text("User Management"), [class*="sidebar"] [class*="nav"], [class*="sidebar"] [class*="menu"]',

  // Email dropdown suggestions
  emailSuggestions: '[role="option"], [class*="suggestion"], [class*="dropdown"] li, ul[class*="list"] li',

  // Page title
  pageTitle: 'h1, h2, [class*="title"]',

  // Table row action buttons - DataGrid uses role="row" and role="gridcell" structure
  // Actions are inside .um-actions-cell which is inside role="gridcell"
  actionsCell: '.um-actions-cell',
  // Relative locators - to be used inside .um-actions-cell context (without .um-actions-cell prefix)
  actionsCellButton: 'button.um-action-btn',
  editButton: 'button.um-action-btn--edit',
  // Status toggle button - class changes based on user status (um-action-btn--deactivate when active, um-action-btn--activate when inactive)
  statusToggleButton: 'button[class*="um-action-btn--"]',
  // Alternative: any action button that is not the edit button
  statusButtonNotEdit: 'button.um-action-btn:not(.um-action-btn--edit)',
  // Absolute locators - to be used from page level (with .um-actions-cell prefix)
  actionsCellButtonAbsolute: '.um-actions-cell button.um-action-btn',
  editButtonAbsolute: '.um-actions-cell button.um-action-btn--edit',
  statusToggleButtonAbsolute: '.um-actions-cell button[class*="um-action-btn--"]',
  statusButtonNotEditAbsolute: '.um-actions-cell button.um-action-btn:not(.um-action-btn--edit)',
  // Grid row cells - for DataGrid structure
  gridRowCell: '[role="row"] [role="gridcell"]',
  // Any row cell with action buttons
  rowCellWithActions: '[role="row"] [class*="actions-cell"]',

  // Sidebar navigation links
  sidebarNav: 'nav, [class*="sidebar"]',
  sidebarCustomerLink: 'text=Customer',
  sidebarUserManagementLink: 'text=User Management',
  sidebarEdgeDevicesLink: 'text=Edge Devices',
};
