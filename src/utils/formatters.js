import { CURRENCY_SYMBOL } from '../constants/tradingConstants';

const numberFormatter2 = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Symmetrically rounds a numeric value to 2 decimal places (half away from zero)
 * and normalizes -0 to +0 so display sign and formatted digits always agree.
 */
function roundToTwoDecimals(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric === 0) return 0;
  const sign = numeric < 0 ? -1 : 1;
  const roundedAbs =
    Math.round((Math.abs(numeric) + Number.EPSILON) * 100) / 100;
  return roundedAbs === 0 ? 0 : sign * roundedAbs;
}

export function formatPrice(value) {
  const normalized = roundToTwoDecimals(value);
  const absFormatted = numberFormatter2.format(Math.abs(normalized));
  return normalized < 0 ? `-${absFormatted}` : absFormatted;
}

export function formatCurrency(value) {
  const normalized = roundToTwoDecimals(value);
  const absFormatted = numberFormatter2.format(Math.abs(normalized));
  if (normalized < 0) {
    return `-${CURRENCY_SYMBOL}${absFormatted}`;
  }
  return `${CURRENCY_SYMBOL}${absFormatted}`;
}

export function formatSignedPnL(value) {
  const normalized = roundToTwoDecimals(value);
  const absFormatted = numberFormatter2.format(Math.abs(normalized));
  if (normalized > 0) {
    return `+${CURRENCY_SYMBOL}${absFormatted}`;
  }
  if (normalized < 0) {
    return `-${CURRENCY_SYMBOL}${absFormatted}`;
  }
  return `${CURRENCY_SYMBOL}0.00`;
}

export function formatSignedPercent(value) {
  const normalized = roundToTwoDecimals(value);
  const abs = Math.abs(normalized).toFixed(2);
  if (normalized > 0) return `+${abs}%`;
  if (normalized < 0) return `-${abs}%`;
  return '0.00%';
}

export function formatPercent(value, decimals = 1) {
  const numeric = Number(value) || 0;
  return `${numeric.toFixed(decimals)}%`;
}

export function formatTimeHMS(dateInput) {
  if (!dateInput) return '--:--:--';
  if (typeof dateInput === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function formatDateTimeCompact(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return isoString;
  const day = String(d.getDate()).padStart(2, '0');
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const mon = months[d.getMonth()];
  const yr = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${day} ${mon} ${yr}, ${hh}:${mm}:${ss}`;
}

export function formatDateShort(isoDateString) {
  if (!isoDateString) return '—';
  const d = new Date(isoDateString);
  if (Number.isNaN(d.getTime())) return isoDateString;
  const day = String(d.getDate()).padStart(2, '0');
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  return `${day} ${months[d.getMonth()]}`;
}
