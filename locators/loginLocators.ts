export const loginLocators = {
  // NSP Login Page
  continueWithMicrosoft: 'button:has-text("Continue with Microsoft")',
  welcomeNSPUser: 'text=Welcome NSP User',
  secureSSO: 'text=Secure single sign-on',

  // Microsoft Email Page
  emailInput: 'input[type="email"]',
  nextButton: 'input[value="Next"]',

  // Microsoft Password Page
  passwordInput: 'input[type="password"]',
  signInButton: 'input[value="Sign in"]',

  // MFA Page
  staySignedInYes: 'input[value="Yes"]',

  // Error Messages — Invalid Scenarios
  emailError: '#usernameError',
  passwordError: '#passwordError',
  genericError: '#errorText',
  invalidEmailError: 'text=No account found',
  invalidPasswordError: 'text=The password is incorrect. Please try again.',
  emptyEmailError: 'text=Enter a valid email address, phone number, or Skype name.',
  emptyPasswordError: 'text=Please enter your password.',
  microsoftInvalidUsernameError: 'text=This username may be incorrect',

  // Dashboard / Login Success
  loginSuccessMessage: 'text=Login successful!',
  loginSuccessToast: '[class*="toast"]:has-text("Login successful!")',
  loginSuccessAlert: '[class*="alert-success"]:has-text("Login successful!")',
  userProfileIcon: '.topbar-avatar-wrap',
  userProfileInitials: '.topbar-avatar-initials',

  // User Profile Popup
  settingsButton: 'text=Settings',
  logoutButton: 'text=Logout',
  logoutButtonSvg: '.vp-btn',

  // Login Page (after logout redirect)
  loginPageUrl: '/login',
};