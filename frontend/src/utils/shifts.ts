// Mirrors backend/shifts.js. The backend enforces the rule with the server clock;
// this copy only drives the form (which shift is open, countdown, lock message).
export interface Shift { id: string; label: string; start: string; end: string }

export const SHIFTS: Shift[] = [
  { id: '06-15', label: '06.00 - 15.00', start: '06:00', end: '15:00' },
  { id: '09-20', label: '09.00 - 20.00', start: '09:00', end: '20:00' },
  { id: '14-23', label: '14.00 - 23.00', start: '14:00', end: '23:00' },
];

const EARLY_OPEN_SECONDS = 60 * 60;
const LATE_GRACE_SECONDS = 15 * 60 + 59;

export const findShift = (id?: string | null) => SHIFTS.find(shift => shift.id === id) ?? null;
export const shiftLabel = (id?: string | null) => findShift(id)?.label ?? '-';

const toSeconds = (hhmm: string) => { const [h, m, s = 0] = hhmm.split(':').map(Number); return h * 3600 + m * 60 + s; };
const toClock = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, '0')}.${String(Math.floor((seconds % 3600) / 60)).padStart(2, '0')}.${String(seconds % 60).padStart(2, '0')}`;

export const wibSecondsOfDay = (date: Date) => {
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .format(date).split(':').map(Number);
  return h * 3600 + m * 60 + s;
};

export type ShiftGate = { state: 'early' | 'open' | 'locked'; opensAt: string; closesAt: string };

export function shiftGate(shift: Shift, secondsOfDay: number): ShiftGate {
  const start = toSeconds(shift.start);
  const open = start - EARLY_OPEN_SECONDS, close = start + LATE_GRACE_SECONDS;
  const state = secondsOfDay < open ? 'early' : secondsOfDay > close ? 'locked' : 'open';
  return { state, opensAt: toClock(open), closesAt: toClock(close) };
}
