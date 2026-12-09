export const MAX_MONEY_AMOUNT = 9_999_999;

/** @param {string|number|null|undefined} value */
export function parseMoneyAmount(value) {
  if (value === '' || value == null) return NaN;
  const n = parseFloat(String(value));
  return Number.isFinite(n) ? n : NaN;
}

/** @param {string|number|null|undefined} value */
export function isPositiveMoneyAmount(value) {
  const n = typeof value === 'number' ? value : parseMoneyAmount(value);
  return !Number.isNaN(n) && n > 0 && n <= MAX_MONEY_AMOUNT;
}

/** Commission percent: 0–100, at most two decimal places. Empty or invalid is NaN. */
export function parseCommissionPercent(value) {
  const text = String(value ?? '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
  const n = Number(text);
  if (!Number.isFinite(n) || n > 100) return NaN;
  return n;
}

/** @param {string|number|null|undefined} value */
export function isNonNegativeMoneyAmount(value) {
  const n = typeof value === 'number' ? value : parseMoneyAmount(value);
  return !Number.isNaN(n) && n >= 0 && n <= MAX_MONEY_AMOUNT;
}
