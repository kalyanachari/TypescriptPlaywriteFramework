import * as dotenv from 'dotenv';
dotenv.config();

export const config = {
  baseUrl: process.env.BASE_URL || '',
  loginUrl: process.env.LOGIN_URL || '',
  dashboardUrl: process.env.DASHBOARD_URL || '',
  email: process.env.USER_EMAIL || '',
  password: process.env.USER_PASSWORD || '',
  authStatePath: process.env.AUTH_STATE_PATH || 'fixtures/authState.json',
};