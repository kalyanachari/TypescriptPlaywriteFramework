/**
 * ============================================================
 * Database User Fetch Test Suite — NSP Envision
 * ============================================================
 *
 * PURPOSE
 * ─────────
 * • Validates database connectivity to envision_master
 * • Fetches all users from public.nsp_users table
 * • Verifies user records exist and contain expected fields
 * • Captures SQL request/response details in Playwright report
 *
 * TABLE
 * ─────────
 * SELECT * FROM public.nsp_users ORDER BY id ASC
 *
 * PREREQUISITES
 * ─────────
 * • Database: envision_master @ 10.140.242.153:5432
 * • Connection credentials from env vars (MASTER_DB_*) or defaults
 * ============================================================
 */

import { test, expect } from '@playwright/test';
import { Client } from 'pg';
import { logger } from '../utils/logger';

// ─── DB Connection Helper ──────────────────────────────────────────────────────

function getDbConfig() {
  return {
    host: process.env.MASTER_DB_HOST || '10.140.242.153',
    port: parseInt(process.env.MASTER_DB_PORT || '5432', 10),
    database: process.env.MASTER_DB_NAME || 'envision_master',
    user: process.env.MASTER_DB_USER || 'qa_user',
    password: process.env.MASTER_DB_PASSWORD || 'qa_pass',
    connectionTimeoutMillis: 10000,
    ssl: false,
  };
}

/**
 * Helper: Attach request/response JSON to Playwright HTML report
 */
async function attachRequestResponse(testInfo: any, request: any, response: any): Promise<void> {
  const payload = JSON.stringify({ request, response }, null, 2);
  await testInfo.attach('db_request_response', {
    body: payload,
    contentType: 'application/json',
  });
}

// ─── Test Suite ────────────────────────────────────────────────────────────────

test.describe('Database User Fetch Tests', () => {
  /**
   * TC_DB_001: Fetch all users with request/response capture
   */
  test('TC_DB_001: Fetch all users from nsp_users table', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = {
      type: 'DATABASE_QUERY',
      operation: 'SELECT',
      table: 'public.nsp_users',
      query: 'SELECT * FROM public.nsp_users ORDER BY id ASC',
      connectionConfig: { host: dbConfig.host, port: dbConfig.port, database: dbConfig.database, user: dbConfig.user },
      timestamp: new Date().toISOString(),
    };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users ORDER BY id ASC');
      responsePayload = {
        status: 'SUCCESS',
        rowCount: result.rowCount,
        columns: result.fields.map((f: any) => f.name),
        rows: result.rows,
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      expect(Array.isArray(result.rows)).toBe(true);
      expect(result.rowCount).toBeGreaterThan(0);
      logger.info(`[TC_DB_001] PASS: Fetched ${result.rowCount} users`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });

  /**
   * TC_DB_002: Verify user record structure
   */
  test('TC_DB_002: Verify user record structure', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = { type: 'SCHEMA_VALIDATION', query: 'SELECT * FROM public.nsp_users', timestamp: new Date().toISOString() };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users ORDER BY id ASC');
      responsePayload = {
        status: 'SUCCESS',
        rowCount: result.rowCount,
        columns: result.fields.map((f: any) => f.name),
        firstRecord: result.rows[0] || null,
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      expect(result.rowCount).toBeGreaterThan(0);
      const firstUser = result.rows[0];
      expect(firstUser).toHaveProperty('id');
      expect(firstUser).toHaveProperty('username');
      expect(firstUser).toHaveProperty('email');
      expect(firstUser).toHaveProperty('full_name');
      expect(firstUser).toHaveProperty('active');
      expect(firstUser).toHaveProperty('role');
      logger.info(`[TC_DB_002] PASS: Record structure validated`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });

  /**
   * TC_DB_003: Verify users ordered by id ascending
   */
  test('TC_DB_003: Verify users ordered by id ascending', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = { type: 'ORDER_VALIDATION', query: 'SELECT * FROM public.nsp_users ORDER BY id ASC', timestamp: new Date().toISOString() };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users ORDER BY id ASC');
      const ids = result.rows.map((row: any) => row.id);
      responsePayload = {
        status: 'SUCCESS',
        rowCount: result.rowCount,
        ids: ids,
        isOrderedAsc: ids.every((id: number, i: number) => i === 0 || id >= ids[i - 1]),
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      expect(result.rowCount).toBeGreaterThan(1);
      for (let i = 1; i < result.rows.length; i++) {
        expect(result.rows[i].id).toBeGreaterThanOrEqual(result.rows[i - 1].id);
      }
      logger.info(`[TC_DB_003] PASS: Order verification passed`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });

  /**
   * TC_DB_004: Fetch user by specific ID
   */
  test('TC_DB_004: Fetch user by ID', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = { type: 'USER_LOOKUP', query: 'SELECT * FROM public.nsp_users WHERE id = $1', parameters: { id: 1 }, timestamp: new Date().toISOString() };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users WHERE id = $1', [1]);
      responsePayload = {
        status: (result.rowCount ?? 0) > 0 ? 'SUCCESS' : 'NOT_FOUND',
        rowCount: result.rowCount,
        user: result.rows[0] || null,
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      expect(result.rowCount).toBeGreaterThan(0);
      expect(result.rows[0]).toHaveProperty('id', 1);
      logger.info(`[TC_DB_004] PASS: User with id=1 fetched`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });

  /**
   * TC_DB_005: Fetch non-existent user returns null
   */
  test('TC_DB_005: Fetch non-existent user returns null', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = { type: 'USER_LOOKUP', query: 'SELECT * FROM public.nsp_users WHERE id = $1', parameters: { id: -1 }, timestamp: new Date().toISOString() };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users WHERE id = $1', [-1]);
      responsePayload = {
        status: result.rowCount === 0 ? 'NOT_FOUND (EXPECTED)' : 'SUCCESS',
        rowCount: result.rowCount,
        user: result.rows[0] || null,
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      expect(result.rowCount).toBe(0);
      logger.info(`[TC_DB_005] PASS: Non-existent user correctly not found`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });

  /**
   * TC_DB_006: Print all user records
   */
  test('TC_DB_006: Print all user records', async ({}, testInfo) => {
    const dbConfig = getDbConfig();
    const client = new Client(dbConfig);
    const requestPayload = { type: 'FULL_DATA_EXPORT', query: 'SELECT * FROM public.nsp_users ORDER BY id ASC', timestamp: new Date().toISOString() };
    let responsePayload: any = null;

    try {
      await client.connect();
      const result = await client.query('SELECT * FROM public.nsp_users ORDER BY id ASC');
      responsePayload = {
        status: 'SUCCESS',
        rowCount: result.rowCount,
        columns: result.fields.map((f: any) => f.name),
        allUsers: result.rows,
      };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      for (const user of result.rows) {
        logger.info(`[TC_DB_006] User [id=${user.id}]: ${JSON.stringify(user)}`);
      }
      expect(result.rowCount).toBeGreaterThan(0);
      logger.info(`[TC_DB_006] PASS: Printed ${result.rowCount} user records`);
    } catch (error: any) {
      responsePayload = { status: 'FAILURE', error: error.message };
      await attachRequestResponse(testInfo, requestPayload, responsePayload);
      throw error;
    } finally {
      await client.end();
    }
  });
});
