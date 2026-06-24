import * as path from 'path';

// Use process.cwd() since tests run from project root
const projectRoot = process.cwd();
const testFilesDir = path.join(projectRoot, 'test_files');

export const validCustomerPaaS = {
  companyName: `TestCompany_PaaS_${Date.now()}`,
  serviceType: 'PaaS' as 'PaaS' | 'On-Premises',
  industryType: 'Information Technology (IT) & Telecom',
  primaryContact: 'Test User',
  designation: 'QA Engineer',
  email: 'surya.d@yopmail.com',
  phone: '9876543210',
  userName: `testuser_${Date.now()}`,
  tempPassword: 'Test@1234',
  modules: ['Dashboard'],
};

export const validCustomerOnPremises = {
  companyName: `TestCompany_OnPrem_${Date.now()}`,
  serviceType: 'On-Premises' as 'PaaS' | 'On-Premises',
  industryType: 'Healthcare & Social Assistance',
  primaryContact: 'OnPrem User',
  designation: 'Manager',
  email: 'surya.d@yopmail.com',
  phone: '9876543211',
  userName: `onpremuser_${Date.now()}`,
  tempPassword: 'Test@1234',
  modules: ['GAS'],
};

/**
 * Customer data with logo for valid creation flow
 */
export const validCustomerWithLogo = {
  companyName: `LogoCompany_${Date.now()}`,
  logoPath: path.join(testFilesDir, 'test_logo.png'),
  serviceType: 'PaaS' as 'PaaS' | 'On-Premises',
  industryType: 'Information Technology (IT) & Telecom',
  primaryContact: 'Logo User',
  designation: 'Director',
  email: 'logo@yopmail.com',
  phone: '9876543212',
  userName: `logouser_${Date.now()}`,
  tempPassword: 'Test@1234',
  modules: ['Dashboard'],
};

/**
 * Logo test data for various formats
 */
export const logoTestData = {
  validLogoPNG: path.join(testFilesDir, 'test_logo.png'),
  validLogoJPG: path.join(testFilesDir, 'test_logo.jpg'),
  validLogoSVG: path.join(testFilesDir, 'test_logo.svg'),
};

export const invalidCustomerData = {
  // Company Name Validations
  emptyCompanyName: '',
  companyNameWithSpecialChars: 'Company@#$%',
  
  // Contact Person Validations
  emptyContact: '',
  contactLessThan2Chars: 'A',
  contactMoreThan200Chars: 'A'.repeat(201),
  contactWithNumbers: 'John123',
  contactWithSpecialChars: 'John@#$',
  
  // Designation Validations
  emptyDesignation: '',
  designationLessThan2Chars: 'A',
  designationMoreThan200Chars: 'A'.repeat(201),
  designationWithNumbers: 'Manager123',
  
  // Email Validations
  invalidEmail: 'invalidemail',
  emailWithoutAt: 'userdomain.com',
  emailWithoutDomain: 'user@',
  emailWithMultipleAt: 'user@@domain.com',
  emailWithSpaces: 'user @domain.com',
  emailWithUppercase: 'USER@DOMAIN.COM',
  emailMoreThan200Chars: 'a'.repeat(190) + '@test.com',
  
  // Phone Validations
  invalidPhone: '123',
  phoneLessThan10Digits: '12345678',
  phoneMoreThan10Digits: '1234567890123456',
  phoneWithAlphabets: 'abcdefghij',
  phoneWithAlphanumeric: '9876abc123',
  phoneWithSpecialChars: '+91-987654321',
  
  // Username Validations
  emptyUserName: '',
  usernameLessThan2Chars: 'a',
  usernameMoreThan200Chars: 'a'.repeat(201),
  usernameWithSpecialChars: 'user@#$',
  usernameWithOnlyNumbers: '12345',
  
  // Password Validations
  shortPassword: '123',
  passwordEmpty: '',
};

/**
 * Test data for comprehensive invalid scenarios
 */
export const invalidCustomerScenarios = [
  {
    name: 'Empty company name',
    data: {
      companyName: '',
      serviceType: 'PaaS' as 'PaaS' | 'On-Premises',
      industryType: 'Information Technology (IT) & Telecom',
      primaryContact: 'Test User',
      designation: 'QA Engineer',
      email: 'surya.d@yopmail.com',
      phone: '9876543210',
      userName: 'testuser',
      tempPassword: 'Test@1234',
      modules: ['Dashboard'],
    },
    expectedError: 'required',
  },
  {
    name: 'Invalid email format',
    data: {
      companyName: `TestCompany_Invalid_${Date.now()}`,
      serviceType: 'PaaS' as 'PaaS' | 'On-Premises',
      industryType: 'Information Technology (IT) & Telecom',
      primaryContact: 'Test User',
      designation: 'QA Engineer',
      email: 'invalidemail',
      phone: '9876543210',
      userName: 'testuser',
      tempPassword: 'Test@1234',
      modules: ['Dashboard'],
    },
    expectedError: 'Invalid email format',
  },
  {
    name: 'Invalid phone format',
    data: {
      companyName: `TestCompany_Phone_${Date.now()}`,
      serviceType: 'On-Premises' as 'PaaS' | 'On-Premises',
      industryType: 'Healthcare & Social Assistance',
      primaryContact: 'Test User',
      designation: 'QA Engineer',
      email: 'surya.d@yopmail.com',
      phone: '123',
      userName: 'testuser',
      tempPassword: 'Test@1234',
      modules: ['GAS'],
    },
    expectedError: 'Phone number must be 10 digits',
  },
  {
    name: 'Contact with special characters',
    data: {
      companyName: `TestCompany_Contact_${Date.now()}`,
      serviceType: 'PaaS' as 'PaaS' | 'On-Premises',
      industryType: 'Information Technology (IT) & Telecom',
      primaryContact: 'Test@#$',
      designation: 'QA Engineer',
      email: 'surya.d@yopmail.com',
      phone: '9876543210',
      userName: 'testuser',
      tempPassword: 'Test@1234',
      modules: ['Dashboard'],
    },
    expectedError: 'Special characters not allowed',
  },
];