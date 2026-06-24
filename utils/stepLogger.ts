import { test } from '@playwright/test';
import { logger } from './logger';

/**
 * Execute an action with a custom name in the Playwright HTML report.
 * Uses Playwright's test.step() API to add custom action names to the HTML report.
 * 
 * Example usage:
 *   await action('Navigate to User Management', async () => {
 *     await page.goto('/dashboard');
 *   });
 * 
 *   await action('Click on Add User button', async () => {
 *     await addUserButton.click();
 *   });
 * 
 * @param actionName - The custom name to display in the HTML report
 * @param callback - The async function to execute
 * @returns The result of the callback function
 */
export async function action<T>(actionName: string, callback: () => Promise<T>): Promise<T> {
  return await test.step(actionName, async () => {
    return await callback();
  });
}

/**
 * Execute an action with a custom name and log message.
 * Shows the action name in the Playwright HTML report AND logs a message to console.
 * 
 * Example usage:
 *   await actionWithLog('Navigate to User Management', 'Navigating to User Management page', async () => {
 *     await page.goto('/dashboard');
 *   });
 * 
 *   await actionWithLog('Click Add User button', 'Clicking the Add User button', async () => {
 *     await addUserButton.click();
 *   });
 * 
 * @param stepName - The step name to display in the Playwright HTML report
 * @param logMessage - The message to log to console
 * @param callback - Optional async function to execute
 * @returns The result of the callback function, or void if no callback provided
 */
export async function actionWithLog<T>(
  stepName: string,
  logMessage: string,
  callback?: () => Promise<T>
): Promise<T | void> {
  logger.info(logMessage);
  
  if (callback) {
    return await test.step(stepName, async () => {
      return await callback();
    });
  }
}
