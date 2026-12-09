export const STRATEGY_STATUS = {
  RUNNING: 'running',
  PAUSED: 'paused',
  STOPPED: 'stopped',
  ERROR: 'error',
};

export const STRATEGY_STATUS_META = {
  running: {
    label: 'Running',
    dotColor: '#3DD68C',
    textColor: '#3DD68C',
    sortOrder: 1,
  },
  paused: {
    label: 'Paused',
    dotColor: '#F5A524',
    textColor: '#F5A524',
    sortOrder: 2,
  },
  error: {
    label: 'Error',
    dotColor: '#FF7A6E',
    textColor: '#FF7A6E',
    sortOrder: 3,
  },
  stopped: {
    label: 'Stopped',
    dotColor: '#9AA3B2',
    textColor: '#9AA3B2',
    sortOrder: 4,
  },
};

export const TRADING_MODE = {
  LIVE: 'live',
  PAPER: 'paper',
};

export const ORDER_STATUS = {
  OPEN: 'open',
  EXECUTED: 'executed',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

export const LOG_LEVEL = {
  INFO: 'INFO',
  WARNING: 'WARNING',
  ERROR: 'ERROR',
};

export const PERFORMANCE_RANGES = [
  { id: 'today', label: 'Today', days: 1 },
  { id: '1w', label: '1W', days: 7 },
  { id: '1m', label: '1M', days: 30 },
  { id: '3m', label: '3M', days: 90 },
  { id: '1y', label: '1Y', days: 365 },
  { id: 'all', label: 'All', days: null },
];

export const STALE_DATA_THRESHOLD_MS = 5000;
export const SIMULATION_TICK_MS = 1000;
export const CURRENCY_SYMBOL = '₹';
export const REFERENCE_DATE = '2026-12-04';
