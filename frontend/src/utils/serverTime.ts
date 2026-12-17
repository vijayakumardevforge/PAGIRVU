export const IST_TIME_ZONE = 'Asia/Kolkata';

let serverOffsetMs = 0;

/**
 * Synchronises the browser clock offset against the backend IST server timestamp
 * (using midpoint RTT estimation when provided).
 */
export function syncServerTime(serverEpochMs: number, clientReceiveMs: number = Date.now()): void {
  if (!Number.isFinite(serverEpochMs) || serverEpochMs <= 0) return;
  serverOffsetMs = serverEpochMs - clientReceiveMs;
}

export function getServerNow(): Date {
  return new Date(Date.now() + serverOffsetMs);
}

export function getIstDateStr(date: Date = getServerNow()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function getIstClockParts(date: Date = getServerNow()): {
  dateStr: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const getNum = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  const y = parts.find((p) => p.type === 'year')?.value ?? '1970';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  const hour = getNum('hour') % 24;
  const minute = getNum('minute');

  return {
    dateStr: `${y}-${m}-${d}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export function formatIstTimeLabel(date: Date = getServerNow()): string {
  return date.toLocaleTimeString('en-IN', {
    timeZone: IST_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export function formatIstDateLabel(date: Date = getServerNow()): string {
  return date.toLocaleDateString('en-IN', {
    timeZone: IST_TIME_ZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
