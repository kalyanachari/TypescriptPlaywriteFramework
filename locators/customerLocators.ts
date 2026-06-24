export const customerLocators = {
  // Sidebar — use exact role
  customerSidebarNav: 'nav >> text=Customer',

  // Customer page heading
  customerManagementHeading: 'h1:has-text("Customer Management"), div:has-text("Customer Management") >> nth=0',

  // Buttons
  addCustomerButton: 'button.customer-add-btn, button:has-text("Add Customer")',

  // Stats — use exact class to avoid strict mode
  totalCustomers: '.customer-kpi-label:text-is("Total Customers")',
  activeCustomers: '.customer-kpi-label:text-is("Active Customers")',
  inactiveCustomers: '.customer-kpi-label:text-is("Inactive Customers")',

  // Modal
  addCustomerModalTitle: 'h1:has-text("Add Customer"), span:has-text("Add Customer") >> nth=0',
  cancelButton: 'button:has-text("Cancel")',
  createCustomerButton: 'button:has-text("Create Customer")',

  // Tabs — use role
  basicInfoTab: 'role=tab[name="Basic Info"]',
  contactInfoTab: 'role=tab[name="Contact Info"]',
  moduleSelectionTab: 'role=tab[name="Module Selection"]',

  // Basic Info
  companyNameInput: 'input[placeholder="Enter company name"]',
  logoUploadInput: 'input[type="file"]',
  logoBrowseButton: 'button:has-text("browse"), button:has-text("Browse"), button:has-text("Upload Logo"), button:has-text("Upload")',
  logoPreview: 'img[alt*="logo"], img[alt*="Logo"], [class*="logo-preview"] img',
  logoRemoveButton: 'button[aria-label*="remove"], button[aria-label*="delete"], button:has-text("Remove")',
  logoUploadError: '[class*="upload-error"], [class*="error"]:has-text("logo")',
  serviceTypePaaS: 'label:has-text("PaaS") >> nth=0',
  serviceTypeOnPremises: 'label:has-text("On-Premises") >> nth=0',
  industryTypeDropdown: 'button[role="combobox"], div:has-text("Select type") >> nth=0',

  // Contact Info
  primaryContactInput: 'input[placeholder="Enter primary contact person"]',
  designationInput: 'input[placeholder="Enter designation"]',
  emailInput: 'input[placeholder="Enter email"]',
  phoneInput: 'input[placeholder="Enter phone number"]',
  userNameInput: 'input[placeholder="Enter username"]',
  tempPasswordInput: 'input[placeholder="Enter password"]',

  // Module Selection — use label role inside modal
  moduleCheckboxLabel: (name: string) => `[aria-label="Add Customer"] label:has-text("${name}")`,

  // Success
  successToast: '[class*="toast"], [class*="success"], [class*="snack"]',

  // Company list
  companyListTable: 'text=Company List',
};