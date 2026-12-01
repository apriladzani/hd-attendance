// Work shifts and the clock-in window rule.
//
// Clock-in opens 1 hour before the shift starts and closes 15 minutes 59 seconds
// after it starts (shift 06.00: 05:00:00 – 06:15:59). From 06:16:00 the employee
// can no longer clock in and counts as absent that day.
// Clock-out is free; a record without clock-out at the end of the day (23:59:59)
// counts as absent (it never becomes a valid working day).

export const SHIFTS = [
  { id: '06-15', label: '06.00 - 15.00', start: '06:00', end: '15:00' },
  { id: '09-20', label: '09.00 - 20.00', start: '09:00', end: '20:00' },
  { id: '14-23', label: '14.00 - 23.00', start: '14:00', end: '23:00' },
];

export const EARLY_OPEN_SECONDS = 60 * 60;   // 1 hour before start
export const LATE_GRACE_SECONDS = 15 * 60 + 59; // up to start + 15:59

export const findShift = (id) => SHIFTS.find((shift) => shift.id === String(id ?? '').trim()) || null;

const toSeconds = (hhmm) => {
  const [h, m, s = 0] = String(hhmm).split(':').map(Number);
  return h * 3600 + m * 60 + s;
};
const toClock = (seconds) => {
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), s = seconds % 60;
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}.${String(s).padStart(2, '0')}`;
};

// Current date and time in Asia/Jakarta, independent of the server's timezone.
export function wibNow(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  const time = `${parts.hour}:${parts.minute}:${parts.second}`;
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time, seconds: toSeconds(time) };
}

// Whether clock-in is allowed for `shift` at `secondsOfDay` (WIB).
export function clockInWindow(shift, secondsOfDay) {
  const start = toSeconds(shift.start);
  const open = start - EARLY_OPEN_SECONDS;
  const close = start + LATE_GRACE_SECONDS;
  if (secondsOfDay < open) {
    return { ok: false, code: 'TOO_EARLY', message: `Absen datang shift ${shift.label} baru dibuka pukul ${toClock(open)} WIB.` };
  }
  if (secondsOfDay > close) {
    return { ok: false, code: 'LOCKED', message: `Absen datang shift ${shift.label} sudah dikunci sejak ${toClock(close + 1)} WIB (terlambat lebih dari 15 menit). Hari ini dianggap tidak hadir.` };
  }
  return { ok: true };
}
