import { LOG_LEVEL } from '../constants/tradingConstants';

let logCounter = 2000;

export function createLogEvent({
  timeIso,
  level = LOG_LEVEL.INFO,
  strategyId = 'SYSTEM',
  message,
}) {
  logCounter += 1;
  return {
    id: `LOG-${logCounter}`,
    time: timeIso || new Date().toISOString(),
    level,
    strategyId: strategyId || 'SYSTEM',
    message,
  };
}

export function prependLogEvent(logs, eventParams) {
  const entry = createLogEvent(eventParams);
  return {
    entry,
    logs: [entry, ...(Array.isArray(logs) ? logs : [])],
  };
}
