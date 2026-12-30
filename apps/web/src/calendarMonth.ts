export type CalendarCell = {
  date: string;
  dayOfMonth: number;
  inMonth: boolean;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function toDateString(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const shifted = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: shifted.getUTCFullYear(), month: shifted.getUTCMonth() + 1 };
}

/** Monday-first month grid, including leading and trailing days. */
export function buildMonthCells(year: number, month: number): CalendarCell[] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const pad = (first.getUTCDay() + 6) % 7;
  const cells: CalendarCell[] = [];

  const prev = shiftMonth(year, month, -1);
  const prevDays = new Date(Date.UTC(prev.year, prev.month, 0)).getUTCDate();
  for (let i = pad - 1; i >= 0; i -= 1) {
    const day = prevDays - i;
    cells.push({
      date: toDateString(prev.year, prev.month, day),
      dayOfMonth: day,
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      date: toDateString(year, month, day),
      dayOfMonth: day,
      inMonth: true,
    });
  }

  const next = shiftMonth(year, month, 1);
  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    cells.push({
      date: toDateString(next.year, next.month, nextDay),
      dayOfMonth: nextDay,
      inMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function monthLabel(year: number, month: number): string {
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
