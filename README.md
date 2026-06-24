# NSP Envision Insight — Playwright Test Automation Framework

A comprehensive **Playwright** test automation framework for the **NSP Envision Insight** application, built with **TypeScript**. The framework supports end-to-end testing for Login, Customer Management, User Management, and Dashboard modules with Microsoft SSO authentication.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running Tests](#running-tests)
- [Test Suites](#test-suites)
- [Architecture](#architecture)
- [Database Integration](#database-integration)
- [Authentication Flow](#authentication-flow)
- [Reporting](#reporting)
- [Contributing](#contributing)

---

## Features

- **Page Object Model (POM)** — Clean separation of locators and page logic
- **Microsoft SSO Authentication** — Automated SSO login with MFA handling
- **Authentication State Management** — Cookie-based session persistence with automatic cleanup
- **Database Integration** — PostgreSQL queries for test data verification and cleanup
- **Comprehensive Logging** — Structured logging with `[INFO]`, `[PASS]`, `[FAIL]`, `[WARN]`, and `[STEP N]` prefixes
- **HTML Reports** — Playwright HTML test reports with screenshots and video on failure
- **Separate Projects** — Isolated test execution for valid (authenticated) and invalid (unauthenticated) scenarios
- **Global Teardown** — Automatic auth state purge after every test run to prevent cross-session contamination
- **Network Popup Handling** — Automatic browser permission popup dismissal

---

## Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| [Playwright](https://playwright.dev/) | ^1.60.0 | End-to-end testing framework |
| [TypeScript](https://www.typescriptlang.org/) | ^6.0.3 | Type-safe test development |
| [PostgreSQL (pg)](https://node-postgres.com/) | ^8.21.0 | Database integration for test data |
| [Winston](https://winstonjs.com/) | ^3.19.0 | Structured logging |
| [dotenv](https://github.com/motdotla/dotenv) | ^17.4.2 | Environment variable management |

---

## Project Structure

```
NSP Envision insight automation project/
├── .env                          # Environment variables (credentials, URLs)
├── .gitignore                    # Git ignore rules
├── playwright.config.ts          # Playwright configuration
├── tsconfig.json                 # TypeScript configuration
├── package.json                  # Dependencies and scripts
├── CUSTOMER_TESTS_SUMMARY.md     # Customer test documentation
│
├── fixtures/
│   └── testFixture.ts            # Custom Playwright fixtures
│
├── locators/                     # Page locators (separation of concerns)
│   ├── customerLocators.ts       # Customer page element locators
│   ├── dashboardLocators.ts      # Dashboard page element locators
│   ├── loginLocators.ts          # Login page element locators
│   └── userManagementLocators.ts # User Management element locators
│
├── pages/                        # Page Object classes
│   ├── BasePage.ts               # Base page with common methods
│   ├── CustomerPage.ts           # Customer management page operations
│   ├── dashboard.ts              # Dashboard page operations
│   ├── LoginPage.ts              # Login page operations (valid & invalid flows)
│   └── UserManagementPage.ts     # User Management page operations
│
├── test_data/                    # Test data files
│   ├── customerData.ts           # Valid & invalid customer test data
│   ├── loginData.ts              # Login credentials & test data
│   └── userManagementData.ts     # User management test data
│
├── tests/                        # Test spec files
│   ├── auth.setup.ts             # Authentication setup (SSO login)
│   ├── customer.spec.ts          # Customer Management tests (TC01-TC53)
│   ├── dbUserFetch.spec.ts       # Database user fetch tests
│   ├── login.spec.ts             # Login tests (TC01-TC09)
│   └── userManagement.spec.ts    # User Management tests (TC_UM_001-080+)
│
├── utils/                        # Shared utilities
│   ├── authCleanup.ts            # Authentication state cleanup utilities
│   ├── config.ts                 # Environment configuration loader
│   ├── globalTeardown.ts         # Playwright global teardown hook
│   ├── helpers.ts                # Shared helper functions
│   ├── index.ts                  # Utility exports
│   ├── logger.ts                 # Structured logger
│   ├── stepLogger.ts             # Step-by-step test logger
│   └── dbHelper.ts               # PostgreSQL database operations
│
└── playwright-report/            # HTML test reports (generated)
```

---

## Prerequisites

- **Node.js** v18+ (recommended v20 LTS)
- **npm** v9+
- **Windows 11** / **macOS** / **Linux**
- Access to the **NSP Envision QA environment** (`https://ibmsadminqa.nspenvision.com`)
- **Microsoft Authenticator** app on phone for MFA approval during auth setup
- **PostgreSQL** client access (optional, for database-dependent tests)

---

## Installation

### 1. Clone / Navigate to the Project Directory

```bash
cd "NSP Envision insight automation project"
```

### 2. Install Dependencies

```bash
npm install
```

This installs:
- `@playwright/test` — Playwright testing framework
- `playwright` browsers — Chromium, Firefox, WebKit
- `typescript` — TypeScript compiler
- `pg` — PostgreSQL client
- `dotenv` — Environment variable loader
- `winston` — Logging library

### 3. Install Playwright Browsers

```bash
npx playwright install chromium
```

---

## Configuration

### Environment Variables (`.env`)

All sensitive configuration is stored in the `.env` file at the project root:

| Variable | Description | Example |
|----------|-------------|---------|
| `BASE_URL` | Base URL of the QA environment | `https://ibmsadminqa.nspenvision.com` |
| `LOGIN_URL` | Login page URL | `https://ibmsadminqa.nspenvision.com/login` |
| `DASHBOARD_URL` | Dashboard page URL | `https://ibmsadminqa.nspenvision.com/dashboard` |
| `USER_EMAIL` | Test user email for SSO login | `rasakumar.m@in.nspglobaltech.com` |
| `USER_PASSWORD` | Test user password | `****` |
| `AUTH_STATE_PATH` | Path to auth state JSON file | `fixtures/authState.json` |

### Database Configuration

Database connection is configured in [`utils/dbHelper.ts`](utils/dbHelper.ts):

| Variable | Description | Default |
|----------|-------------|---------|
| `MASTER_DB_HOST` | PostgreSQL host | `10.140.242.153` |
| `MASTER_DB_PORT` | PostgreSQL port | `5432` |
| `MASTER_DB_NAME` | Database name | `envision_master` |
| `MASTER_DB_USER` | Database user | `qa_user` |
| `MASTER_DB_PASSWORD` | Database password | `qa_pass` |

### Changing Authentication Credentials

To authenticate with a different user:

```bash
# Edit .env file
USER_EMAIL=newuser@in.nspglobaltech.com
USER_PASSWORD=NewPassword123

# Re-run auth setup
npx playwright test --project=setup
```

---

## Running Tests

### Basic Commands

| Command | Description |
|---------|-------------|
| `npm test` | Run all tests |
| `npm run test:ui` | Run tests with Playwright UI mode (interactive) |
| `npm run test:headed` | Run tests in headed (visible) browser mode |

### Running Specific Projects

The framework defines 4 Playwright projects in [`playwright.config.ts`](playwright.config.ts):

| Project | Description | Auth State |
|---------|-------------|------------|
| `setup` | Authentication setup (SSO login) | N/A |
| `chromium` | Valid login scenarios (authenticated) | From `authState.json` |
| `unauthenticated` | Invalid login scenarios (fresh browser) | None |
| `userManagement` | User Management tests (authenticated) | From `authState.json` |
| `db-tests` | Database tests | None |

```bash
# Run only valid login tests
npx playwright test --project=chromium

# Run only invalid login tests
npx playwright test --project=unauthenticated

# Run only User Management tests
npx playwright test --project=userManagement

# Run only database tests
npx playwright test --project=db-tests

# Run only auth setup
npx playwright test --project=setup
```

### Running Specific Test Files

```bash
# Run only login tests
npx playwright test tests/login.spec.ts

# Run only customer tests
npx playwright test tests/customer.spec.ts

# Run only User Management tests
npx playwright test tests/userManagement.spec.ts
```

### Running Specific Tests

```bash
# Run a specific test by name
npx playwright test -g "TC01 - Valid login navigates to dashboard"

# Run tests matching a pattern
npx playwright test -g "TC02"
```

### Auth Setup (Required Before Running Authenticated Tests)

Before running authenticated tests, you must perform the SSO login setup:

```bash
npx playwright test --project=setup
```

This will:
1. Navigate to the login page
2. Enter credentials from `.env`
3. Complete Microsoft SSO authentication
4. Handle MFA approval (requires phone)
5. Save browser cookies/localStorage to `fixtures/authState.json`

> **Important**: The auth state is automatically purged after each full test suite run via [`globalTeardown.ts`](utils/globalTeardown.ts). Re-run the setup for subsequent test runs.

---

## Test Suites

### 1. Login Tests ([`tests/login.spec.ts`](tests/login.spec.ts))

#### Valid Login Scenarios (authenticated project)

| Test ID | Description | Project |
|---------|-------------|---------|
| TC01 | Valid login navigates to dashboard | chromium |
| TC09 | Valid logout flow | chromium |

#### Invalid Login Scenarios (unauthenticated project)

| Test ID | Description | Project |
|---------|-------------|---------|
| TC02 | Login page UI elements visible | unauthenticated |
| TC03-TC08 | Various invalid input validations | unauthenticated |

### 2. Customer Management Tests ([`tests/customer.spec.ts`](tests/customer.spec.ts))

**53 comprehensive test cases** (TC01-TC53) covering:

| Category | Tests | Description |
|----------|-------|-------------|
| Navigation | TC01 | Navigate to Customer Management page |
| Valid Creation | TC02-TC03, TC46-TC47 | Add PaaS and On-Premises customers |
| Modal Structure | TC04-TC07 | Tab verification, cancel, validation |
| Company Name Validation | TC08-TC09 | Empty and duplicate checks |
| Contact Validation | TC10-TC14, TC48-TC49 | Length, special chars, numbers |
| Designation Validation | TC15-TC18 | Length and format checks |
| Email Validation | TC19-TC25 | Format, special chars, limits |
| Phone Validation | TC26-TC31, TC50 | Format, length, character checks |
| Username Validation | TC32-TC36 | Length, special chars, format |
| Password Validation | TC37-TC41 | Complexity requirements |
| Comprehensive Invalid | TC42-TC45 | Multiple invalid data scenarios |

### 3. User Management Tests ([`tests/userManagement.spec.ts`](tests/userManagement.spec.ts))

**80+ test cases** organized into 8 sections:

| Section | Tests | Description |
|---------|-------|-------------|
| 1 | TC_UM_001-010 | Page load & UI layout |
| 2 | TC_UM_011-025 | Add User modal — valid, invalid, roles, duplicate, cancel |
| 3 | TC_UM_026-030 | Search functionality |
| 4 | TC_UM_031-037 | Summary card accuracy |
| 5 | TC_UM_038-045 | Pagination |
| 6 | TC_UM_046-052 | Edit user / role change |
| 7 | TC_UM_053-058 | Delete / deactivate user |
| 8 | TC_UM_059-068 | Role-based access (Admin vs Engineer) |

### 4. Database Tests ([`tests/dbUserFetch.spec.ts`](tests/dbUserFetch.spec.ts))

Tests for database connectivity and user data retrieval from PostgreSQL.

---

## Architecture

### Page Object Model (POM)

The framework follows the Page Object Model pattern for clean test code:

```
tests/ (Test Specs)
   │
   ├── uses
   ▼
pages/ (Page Objects — business logic)
   │
   ├── uses
   ▼
locators/ (Locators — element selectors)
```

#### BasePage ([`pages/BasePage.ts`](pages/BasePage.ts))

Base class providing common navigation and wait methods:
- `navigateTo(url)` — Navigate to a URL
- `waitForPageLoad()` — Wait for network idle
- `getPageTitle()` — Get page title

#### LoginPage ([`pages/LoginPage.ts`](pages/LoginPage.ts))

Handles both valid and invalid login flows:
- **Valid Flow**: `clickContinueWithMicrosoft()` → `enterEmail()` → `enterPassword()` → `approveMFA()` → `waitForDashboard()`
- **Invalid Flow**: Methods for testing error conditions without full authentication

#### CustomerPage ([`pages/CustomerPage.ts`](pages/CustomerPage.ts))

Customer management operations:
- `navigateToCustomer()` — Navigate to Customer page
- `addCustomerWithPaaS(data)` — Full customer creation flow
- `fillCompanyName()`, `selectServiceType()`, `selectIndustryType()` — Form field operations
- `fillContactInfo()` — Contact information fields
- `selectModule()` — Module selection

#### UserManagementPage ([`pages/UserManagementPage.ts`](pages/UserManagementPage.ts))

User management operations:
- `navigateToUserManagement()` — Navigate to User Management
- `getSummaryCount(card)` — Get KPI card counts
- `openAddUserModal()`, `searchEmail()`, `selectEmailFromDropdown()` — Add user flow
- Pagination and search operations

### Locators ([`locators/`](locators/))

All element selectors are centralized:
- [`loginLocators.ts`](locators/loginLocators.ts) — Microsoft SSO, email, password, MFA, error messages
- [`customerLocators.ts`](locators/customerLocators.ts) — Customer form fields, modals, validation
- [`userManagementLocators.ts`](locators/userManagementLocators.ts) — User table, modal, pagination, actions
- [`dashboardLocators.ts`](locators/dashboardLocators.ts) — Dashboard cards, navigation

### Utilities ([`utils/`](utils/))

| Module | Purpose |
|--------|---------|
| [`config.ts`](utils/config.ts) | Loads and exports environment variables |
| [`logger.ts`](utils/logger.ts) | Structured logging with timestamps |
| [`helpers.ts`](utils/helpers.ts) | Network popup handling, browser management, navigation helpers |
| [`dbHelper.ts`](utils/dbHelper.ts) | PostgreSQL queries for test data operations |
| [`authCleanup.ts`](utils/authCleanup.ts) | Auth state purge, validation, empty state creation |
| [`globalTeardown.ts`](utils/globalTeardown.ts) | Playwright global teardown hook |

---

## Database Integration

The framework integrates with PostgreSQL (`envision_master` database) for:

### Test Data Operations

```typescript
import { dbQuery, deleteUserByEmail, userExistsInDb, ensureUserAbsent } from '../utils/dbHelper';

// SELECT — Fetch user data
const result = await dbQuery('SELECT * FROM public.nsp_users WHERE email = $1', ['user@example.com']);

// UPDATE — Update user status
await dbQuery('UPDATE public.nsp_users SET status = $1 WHERE id = $2', ['inactive', 123]);

// DELETE — Remove test user
await deleteUserByEmail('test@example.com');

// Check existence
const exists = await userExistsInDb('test@example.com');

// Ensure user is absent before test (for add-user tests)
await ensureUserAbsent('test@example.com');
```

### Key Database Functions

| Function | Purpose |
|----------|---------|
| `dbQuery(text, values)` | Generic SELECT query executor |
| `dbExecute(text, values)` | UPDATE / DELETE / INSERT executor |
| `userExistsInDb(email)` | Check if user exists by email |
| `deleteUserByEmail(email)` | Delete user by email |
| `ensureUserAbsent(email)` | Delete user if exists (pre-test cleanup) |
| `updateUserStatus(email, status)` | Update user active/inactive status |

---

## Authentication Flow

### Overview

```
┌─────────────┐     ┌──────────────┐     ┌─────────────┐     ┌──────────────┐
│  .env file  │────▶│  auth.setup │────▶│ Microsoft   │────▶│  authState   │
│  credentials│     │  (SSO Login) │     │  SSO        │     │  .json       │
└─────────────┘     └──────────────┘     └─────────────┘     └──────────────┘
                                                             │
                    ┌────────────────────────────────────────┘
                    ▼
            ┌──────────────┐     ┌─────────────────┐
            │ globalTeardown│────▶│  authState file │
            │  (after tests)│     │  DELETED        │
            └──────────────┘     └─────────────────┘
```

### Step-by-Step

1. **Auth Setup** (`auth.setup.ts`):
   - Reads credentials from `.env`
   - Navigates to login page
   - Clicks "Continue with Microsoft"
   - Enters email and password
   - Handles MFA approval (Yes/No prompt)
   - Waits for dashboard redirect
   - Saves browser context (cookies + localStorage) to `fixtures/authState.json`

2. **Authenticated Tests** (`chromium` project):
   - Reuses saved auth state
   - No MFA prompts needed
   - Runs tests marked with `grep: /NSP Envision — Valid Login/`

3. **Global Teardown** (`globalTeardown.ts`):
   - Runs after ALL tests complete
   - Deletes `authState.json` file
   - Ensures clean state for next run

### Auth State File

Location: `fixtures/authState.json` (default)

Structure:
```json
{
  "cookies": [...],
  "origins": [...]
}
```

> **Note**: This file is auto-deleted after each test run. Re-run `--project=setup` for the next execution.

---

## Reporting

### HTML Report

Playwright generates an HTML report in the `playwright-report/` directory after each test run.

```bash
# Open the report
npx playwright show-report
```

The report includes:
- Test pass/fail status
- Test duration
- Screenshots (on failure)
- Video recordings (on failure)
- Step-by-step test execution details
- Error messages and stack traces

### Configuration

Report settings in [`playwright.config.ts`](playwright.config.ts):

```typescript
reporter: [['html', { outputFolder: 'playwright-report' }]]
```

### Artifacts

| Setting | Value | Description |
|---------|-------|-------------|
| `screenshot` | `only-on-failure` | Captures screenshots when tests fail |
| `video` | `retain-on-failure` | Records video only for failed tests |
| `headless` | `false` | Runs tests in headed browser |
| `timeout` | `120000` (2 min) | Global test timeout |
| `actionTimeout` | `30000` (30 sec) | Action timeout per interaction |
| `navigationTimeout` | `60000` (60 sec) | Navigation timeout |

---

## Contributing

### Adding New Tests

1. Create or update locators in the appropriate file under [`locators/`](locators/)
2. Add page methods in the corresponding Page Object under [`pages/`](pages/)
3. Create test cases in the appropriate spec file under [`tests/`](tests/)
4. Add test data in the corresponding file under [`test_data/`](test_data/)

### Code Style

- All code is written in **TypeScript** with strict mode enabled
- Use the shared [`logger`](utils/logger.ts) for all console output
- Follow the existing naming conventions (test IDs: `TC01`, `TC02`, etc.)
- Page Object methods should be async and return `Promise<void>` or appropriate types

### Best Practices

- Always use locators from the `locators/` directory — avoid inline selectors in tests
- Use the `logger.step()` method for multi-step test flows
- Leverage `ensureUserAbsent()` in tests that add users via UI
- Always handle network popups with `handleNetworkPopup()` when navigating

---

## Troubleshooting

### MFA Timeout During Auth Setup

If the MFA prompt times out:
1. Ensure Microsoft Authenticator is installed and active
2. Increase `SETUP_TIMEOUT` in [`tests/auth.setup.ts`](tests/auth.setup.ts:12)
3. Verify the user credentials in `.env` are correct

### Auth State Issues

If tests fail with authentication errors:
1. Delete `fixtures/authState.json` manually
2. Re-run: `npx playwright test --project=setup`
3. Ensure MFA approval is completed within 2 minutes

### Database Connection Errors

If database tests fail:
1. Verify `MASTER_DB_HOST` is accessible from your network
2. Check database credentials in [`utils/dbHelper.ts`](utils/dbHelper.ts:59-67)
3. Ensure the `envision_master` database exists

### Browser Launch Issues

If browsers fail to launch:
1. Run: `npx playwright install --with-deps chromium`
2. Check that `headless: false` in config is compatible with your environment
3. Try running with `npm run test:ui` for interactive debugging

---

## License

ISC
