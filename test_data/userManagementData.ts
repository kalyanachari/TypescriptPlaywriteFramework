// test_data/userManagementData.ts

export const userManagementData = {
  // ─── Test user (recycled via DB cleanup before each add-user test) ──────────
  // This is the real NSP account that gets deleted from DB and re-added via UI.
  testUser: {
    email: 'rasakumar.m@in.nspglobaltech.com',
    // Partial key typed in the "Search Email" field inside the Add User modal
    searchKey: 'rasa',
    // Display name as shown in the User List table
    displayName: 'Rasa kumar M',
  },

  // ─── Alternate test user for Admin-role tests ────────────────────────────
  // Must also be a real NSP account. Will be deleted from DB and re-added as Admin.
  testUserAdmin: {
    email: 'kalyanachari.s@in.nspglobaltech.com',
    searchKey: 'kalyan',
    displayName: 'Kalyanachari S',
  },

  // ─── Known existing user (always stays in DB — used for duplicate test) ──
  existingUser: {
    email: 'venu.gopal@in.nspglobaltech.com',
    searchKey: 'venu',
    displayName: 'Venu Gopal',
  },

  // ─── Invalid / edge-case inputs ──────────────────────────────────────────
  invalidEmail: 'notavalidemail@@##',
  nonExistingSearch: 'zzz_nonexistent_xyz_99999',

  // ─── Expected UI structure ───────────────────────────────────────────────
  expectedColumns: ['User Name', 'Mail Id', 'User Type', 'Contact Number', 'Status', 'Actions'],

  summaryLabels: {
    total: 'Total Users',
    active: 'Active Users',
    inactive: 'Inactive Users',
  },

  // ─── Role access matrix ──────────────────────────────────────────────────
  // Admin   : Customer Management + User Management (no Edge Devices write)
  // Engineer: Edge Devices only (no Customer / User Management)
  roles: {
    admin: 'Admin',
    engineer: 'Engineer',
  },

  adminNavItems: ['Dashboard', 'Customer', 'User Management'],
  engineerNavItems: ['Dashboard', 'Edge Devices'],
  restrictedForEngineer: ['Customer', 'User Management'],

  // ─── Expected messages ───────────────────────────────────────────────────
  messages: {
    userAdded: /user added successfully/i,
    userDeleted: /success|deactivated|deleted/i,
    roleUpdated: /success|updated/i,
    alreadyExists: /already exists|duplicate/i,
    selectUser: /select a user|required/i,
    selectValidEmail: /valid email|select a valid/i,
  },

  // ─── Pagination ──────────────────────────────────────────────────────────
  defaultPageSize: 10,
  pageSizeOptions: [15, 20, 50, 100],
};
