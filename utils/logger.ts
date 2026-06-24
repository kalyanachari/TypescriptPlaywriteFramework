export const logger = {
  info: (msg: string) => console.log(`[INFO]  ${new Date().toISOString()} — ${msg}`),
  success: (msg: string) => console.log(`[PASS]  ${new Date().toISOString()} — ${msg}`),
  warn: (msg: string) => console.warn(`[WARN]  ${new Date().toISOString()} — ${msg}`),
  error: (msg: string) => console.error(`[FAIL]  ${new Date().toISOString()} — ${msg}`),
  step: (step: number, msg: string) => console.log(`[STEP ${step}] ${msg}`),
};