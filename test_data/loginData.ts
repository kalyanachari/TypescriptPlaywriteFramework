import { config } from '../utils/config';

export const loginData = {
  email: config.email,
  password: config.password,
  loginUrl: config.loginUrl,
  dashboardUrl: config.dashboardUrl,
  authStatePath: config.authStatePath,
};

export const invalidLoginData = {
  invalidEmail: 'testqa@in.nspglobaltech.com',
  invalidPassword: 'WrongPassword@123',
  emptyEmail: '',
  emptyPassword: '',
};