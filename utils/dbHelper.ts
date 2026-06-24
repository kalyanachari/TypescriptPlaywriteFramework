/**
 * dbHelper.ts
 *
 * Generic PostgreSQL database utility for test data operations.
 * Provides reusable methods for SELECT, UPDATE, DELETE queries against
 * the envision_master database, enabling UI spec tests to:
 *   - Query DB to fetch test data (SELECT)
 *   - Pre-cleanse records before UI actions (DELETE/UPDATE)
 *   - Verify DB state after UI operations
 *
 * DB: envision_master @ 10.140.242.153:5432
 *
 * INSTALL ONCE:
 *   npm install pg
 *   npm install --save-dev @types/pg
 */

import { Client, QueryResult } from 'pg';
import { logger } from './logger';

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface DbQueryOptions {
  /** SQL query with $1, $2 placeholders for parameters */
  text: string;
  /** Array of parameter values to substitute */
  values?: any[];
  /** Enable logging (default: true) */
  log?: boolean;
}

export interface DbResult<T = any> {
  /** Query success status */
  success: boolean;
  /** Result rows (for SELECT) */
  rows: T[];
  /** Number of rows affected (for UPDATE/DELETE/INSERT) */
  rowCount: number | null;
  /** Column definitions (for SELECT) */
  fields?: string[];
  /** Error message if failed */
  error?: string;
  /** Duration in ms */
  durationMs: number;
}

export interface DbConnectionConfig {
  host?: string;
  port?: number;
  database?: string;
  user?: string;
  password?: string;
  connectionTimeoutMillis?: number;
  ssl?: boolean;
}

// ─── Connection config ────────────────────────────────────────────────────────

const DEFAULT_DB_CONFIG: DbConnectionConfig = {
  host: process.env.MASTER_DB_HOST || '10.140.242.153',
  port: parseInt(process.env.MASTER_DB_PORT || '5432', 10),
  database: process.env.MASTER_DB_NAME || 'envision_master',
  user: process.env.MASTER_DB_USER || 'qa_user',
  password: process.env.MASTER_DB_PASSWORD || 'qa_pass',
  connectionTimeoutMillis: 10000,
  ssl: false,
};

// ─── Core DB Operations ────────────────────────────────────────────────────────

/**
 * Create a new database client connection.
 */
async function createClient(config: DbConnectionConfig = DEFAULT_DB_CONFIG): Promise<Client> {
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.user,
    password: config.password,
    connectionTimeoutMillis: config.connectionTimeoutMillis || 10000,
    ssl: config.ssl || false,
  });
  await client.connect();
  return client;
}

/**
 * Generic SELECT query executor.
 * Executes a SELECT statement and returns all matching rows.
 *
 * @param query - SQL SELECT query with optional $1, $2 parameters
 * @param params - Array of parameter values
 * @returns DbResult containing rows, rowCount, fields, and duration
 *
 * @example
 * ```ts
 * const result = await dbQuery('SELECT * FROM public.nsp_users WHERE id = $1', [1]);
 * console.log(result.rows); // Array of user objects
 * console.log(result.rowCount); // Number of rows
 * ```
 */
export async function dbQuery<T = any>(
  query: string,
  params: any[] = []
): Promise<DbResult<T>> {
  const startTime = Date.now();
  const client = await createClient();

  try {
    const logMsg = params.length > 0 ? `${query} [Params: ${params.join(', ')}]` : query;
    logger.info(`[DB-SELECT] ${logMsg}`);

    const result = await client.query(query, params);
    const durationMs = Date.now() - startTime;

    const fields = result.fields?.map(f => f.name) || [];

    logger.info(`[DB-SELECT] SUCCESS | Rows: ${result.rowCount}, Duration: ${durationMs}ms`);

    return {
      success: true,
      rows: result.rows,
      rowCount: result.rowCount,
      fields,
      durationMs,
    };
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const errorMsg = error.message || 'Unknown error';

    logger.error(`[DB-SELECT] FAILED: ${errorMsg}`);

    return {
      success: false,
      rows: [],
      rowCount: 0,
      error: errorMsg,
      durationMs,
    };
  } finally {
    await client.end();
  }
}

/**
 * Generic UPDATE query executor.
 * Executes an UPDATE statement and returns the number of rows affected.
 *
 * @param query - SQL UPDATE query with optional $1, $2 parameters
 * @param params - Array of parameter values
 * @returns DbResult containing rowCount (rows affected), success status, and duration
 *
 * @example
 * ```ts
 * const result = await dbUpdate('UPDATE public.nsp_users SET active = $1 WHERE id = $2', [true, 5]);
 * console.log(result.rowCount); // Number of rows updated
 * ```
 */
export async function dbUpdate(query: string, params: any[] = []): Promise<DbResult> {
  const startTime = Date.now();
  const client = await createClient();

  try {
    const logMsg = params.length > 0 ? `${query} [Params: ${params.join(', ')}]` : query;
    logger.info(`[DB-UPDATE] ${logMsg}`);

    const result = await client.query(query, params);
    const durationMs = Date.now() - startTime;

    logger.info(`[DB-UPDATE] SUCCESS | Rows Affected: ${result.rowCount}, Duration: ${durationMs}ms`);

    return {
      success: true,
      rows: [],
      rowCount: result.rowCount,
      durationMs,
    };
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const errorMsg = error.message || 'Unknown error';

    logger.error(`[DB-UPDATE] FAILED: ${errorMsg}`);

    return {
      success: false,
      rows: [],
      rowCount: 0,
      error: errorMsg,
      durationMs,
    };
  } finally {
    await client.end();
  }
}

/**
 * Generic DELETE query executor.
 * Executes a DELETE statement and returns the number of rows deleted.
 *
 * @param query - SQL DELETE query with optional $1, $2 parameters
 * @param params - Array of parameter values
 * @returns DbResult containing rowCount (rows deleted), success status, and duration
 *
 * @example
 * ```ts
 * const result = await dbDelete('DELETE FROM public.nsp_users WHERE id = $1', [5]);
 * console.log(result.rowCount); // Number of rows deleted
 * ```
 */
export async function dbDelete(query: string, params: any[] = []): Promise<DbResult> {
  const startTime = Date.now();
  const client = await createClient();

  try {
    const logMsg = params.length > 0 ? `${query} [Params: ${params.join(', ')}]` : query;
    logger.info(`[DB-DELETE] ${logMsg}`);

    const result = await client.query(query, params);
    const durationMs = Date.now() - startTime;

    logger.info(`[DB-DELETE] SUCCESS | Rows Deleted: ${result.rowCount}, Duration: ${durationMs}ms`);

    return {
      success: true,
      rows: [],
      rowCount: result.rowCount,
      durationMs,
    };
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const errorMsg = error.message || 'Unknown error';

    logger.error(`[DB-DELETE] FAILED: ${errorMsg}`);

    return {
      success: false,
      rows: [],
      rowCount: 0,
      error: errorMsg,
      durationMs,
    };
  } finally {
    await client.end();
  }
}

/**
 * Generic INSERT query executor.
 * Executes an INSERT statement and returns the affected rows.
 *
 * @param query - SQL INSERT query with optional $1, $2 parameters and RETURNING clause
 * @param params - Array of parameter values
 * @returns DbResult containing rows (returned values), rowCount, and duration
 *
 * @example
 * ```ts
 * const result = await dbInsert(
 *   'INSERT INTO public.nsp_users (username, email, role) VALUES ($1, $2, $3) RETURNING id',
 *   ['newuser', 'user@example.com', 2]
 * );
 * console.log(result.rows[0].id); // New user ID
 * ```
 */
export async function dbInsert<T = any>(query: string, params: any[] = []): Promise<DbResult<T>> {
  const startTime = Date.now();
  const client = await createClient();

  try {
    const logMsg = params.length > 0 ? `${query} [Params: ${params.join(', ')}]` : query;
    logger.info(`[DB-INSERT] ${logMsg}`);

    const result = await client.query(query, params);
    const durationMs = Date.now() - startTime;

    const fields = result.fields?.map(f => f.name) || [];

    logger.info(`[DB-INSERT] SUCCESS | Rows Affected: ${result.rowCount}, Duration: ${durationMs}ms`);

    return {
      success: true,
      rows: result.rows,
      rowCount: result.rowCount,
      fields,
      durationMs,
    };
  } catch (error: any) {
    const durationMs = Date.now() - startTime;
    const errorMsg = error.message || 'Unknown error';

    logger.error(`[DB-INSERT] FAILED: ${errorMsg}`);

    return {
      success: false,
      rows: [],
      rowCount: 0,
      error: errorMsg,
      durationMs,
    };
  } finally {
    await client.end();
  }
}

// ─── Convenience Methods ──────────────────────────────────────────────────────

/**
 * Fetch user by email from nsp_users table.
 */
export async function getUserByEmail(email: string): Promise<DbResult> {
  return dbQuery('SELECT * FROM public.nsp_users WHERE email = $1', [email]);
}

/**
 * Fetch user by ID from nsp_users table.
 */
export async function getUserById(userId: number): Promise<DbResult> {
  return dbQuery('SELECT * FROM public.nsp_users WHERE id = $1', [userId]);
}

/**
 * Fetch all users from nsp_users table ordered by id.
 */
export async function getAllUsers(): Promise<DbResult> {
  return dbQuery('SELECT * FROM public.nsp_users ORDER BY id ASC');
}

/**
 * Check if a user exists by email.
 */
export async function userExists(email: string): Promise<boolean> {
  const result = await getUserByEmail(email);
  return result.success && (result.rowCount ?? 0) > 0;
}

/**
 * Delete user by email from nsp_users table.
 * @returns DbResult containing delete status and affected rows
 */
export async function deleteNspUserByEmail(email: string): Promise<DbResult> {
  return dbDelete('DELETE FROM public.nsp_users WHERE email = $1', [email]);
}

/**
 * deleteUserByEmail — deletes user from public.nsp_users table and returns boolean.
 * Used by userManagement.spec.ts for backward compatibility.
 * Note: The DB only has a single nsp_users table; no separate user_roles/user_sessions/user_permissions tables exist.
 */
export async function deleteUserByEmail(email: string): Promise<boolean> {
  const client = await createClient();
  try {
    logger.info(`[DB-DELETE] Checking if user exists: ${email}`);

    const findResult = await client.query(`SELECT id FROM public.nsp_users WHERE email = $1 LIMIT 1`, [email]);

    if (findResult.rowCount === 0) {
      logger.info(`[DB-DELETE] User not found: ${email}`);
      return false;
    }

    const userId = findResult.rows[0].id;
    logger.info(`[DB-DELETE] Found user id=${userId}, deleting user record...`);

    await client.query(`DELETE FROM public.nsp_users WHERE id = $1`, [userId]);

    logger.info(`[DB-DELETE] User deleted successfully: ${email} (id=${userId})`);
    return true;
  } catch (err: any) {
    logger.error(`[DB-DELETE] deleteUserByEmail failed for ${email}: ${err.message}`);
    throw err;
  } finally {
    await client.end();
  }
}

/**
 * Update user fields by ID (dynamic column/value mapping).
 *
 * @param userId - The user ID to update
 * @param updates - Object containing column names and new values
 * @returns DbResult with rowCount of updated rows
 *
 * @example
 * ```ts
 * await updateUserById(5, { active: false, role: 2 });
 * // Generates: UPDATE public.nsp_users SET active = $1, role = $2 WHERE id = $3
 * ```
 */
export async function updateUserById(userId: number, updates: Record<string, any>): Promise<DbResult> {
  const columns = Object.keys(updates);
  if (columns.length === 0) {
    logger.warn('[DB-UPDATE] No columns to update');
    return { success: true, rows: [], rowCount: 0, durationMs: 0 };
  }

  const setClauses = columns.map((col, idx) => `${col} = $${idx + 1}`).join(', ');
  const values = [...Object.values(updates), userId];
  const query = `UPDATE public.nsp_users SET ${setClauses} WHERE id = $${columns.length + 1}`;

  return dbUpdate(query, values);
}

/**
 * Update user role by email.
 */
export async function updateUserRole(email: string, roleId: number): Promise<DbResult> {
  return dbUpdate('UPDATE public.nsp_users SET role = $1 WHERE email = $2', [roleId, email]);
}

/**
 * Activate/deactivate user by email.
 */
export async function toggleUserStatus(email: string, active: boolean): Promise<DbResult> {
  return dbUpdate('UPDATE public.nsp_users SET active = $1 WHERE email = $2', [active, email]);
}

/**
 * Ensure user is absent from DB before a UI add-user test.
 */
export async function ensureUserAbsent(email: string): Promise<void> {
  const exists = await userExists(email);
  if (exists) {
    await deleteUserByEmail(email);
    logger.info(`[DB] Pre-test cleanup: removed ${email}`);
  } else {
    logger.info(`[DB] Pre-test cleanup: ${email} not present, no action needed`);
  }
}

/**
 * Ensure user exists in DB (create if absent).
 * Useful for setup tests.
 */
export async function ensureUserExists(
  username: string,
  email: string,
  password: string = '$2a$11$CWUDdBGt124nzBz45nxdN.q1FSEhabjJstvuBlU6EP/bzc0H.oR7S',
  roleId: number = 2,
  fullName: string = ''
): Promise<DbResult> {
  const exists = await userExists(email);
  if (exists) {
    logger.info(`[DB] User already exists: ${email}`);
    return getUserByEmail(email);
  }

  return dbInsert(
    `INSERT INTO public.nsp_users (username, email, password, role, full_name, active, created_at)
     VALUES ($1, $2, $3, $4, $5, true, NOW())`,
    [username, email, password, roleId, fullName || username]
  );
}

// ─── Backward-Compatible Aliases (for legacy spec files) ────────────────────────

/**
 * Legacy alias for userExists (used by userManagement.spec.ts)
 * @deprecated Use userExists() instead
 */
export async function userExistsInDb(email: string): Promise<boolean> {
  return userExists(email);
}

// ─── Export all ────────────────────────────────────────────────────────────────

export { DEFAULT_DB_CONFIG as DB_CONFIG, createClient };
