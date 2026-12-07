import type { RentalRulesSummary } from "@/lib/catalog";

export interface ScheduleSelection {
  date: string;
  startTime: string;
  durationHours: number;
}

export interface ComputedScheduleWindow {
  startDate: Date;
  endDate: Date;
  effectiveEndDate: Date;
  startIso: string;
  endIso: string;
  effectiveEndIso: string;
  durationHours: number;
  bufferMinutes: number;
}

export interface ScheduleValidationResult {
  valid: boolean;
  error?: string;
  window?: ComputedScheduleWindow;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [rawHours, rawMinutes] = timeStr.split(":");
  const hours = Number(rawHours);
  const minutes = Number(rawMinutes ?? "0");
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return 0;
  }
  return hours * 60 + minutes;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const safeMinutes = Number.isFinite(totalMinutes) ? totalMinutes : 0;
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(safeMinutes)));
  const hours = Math.floor(clamped / 60);
  const minutes = clamped % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function formatLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getStartTimeOptions(rules: RentalRulesSummary): string[] {
  const openMinutes = parseTimeToMinutes(rules.open_time);
  const closeMinutes = parseTimeToMinutes(rules.close_time);
  const latestStartMinutes = closeMinutes - rules.min_rental_hours * 60;

  const options: string[] = [];
  for (let mins = openMinutes; mins <= latestStartMinutes; mins += 30) {
    options.push(formatMinutesToTime(mins));
  }

  return options.length > 0 ? options : [rules.open_time];
}

export function getMaxDurationForStartTime(
  startTime: string,
  rules: RentalRulesSummary
): number {
  const startMinutes = parseTimeToMinutes(startTime);
  const closeMinutes = parseTimeToMinutes(rules.close_time);
  const remainingHours = Math.floor((closeMinutes - startMinutes) / 60);
  return Math.max(
    rules.min_rental_hours,
    Math.min(rules.max_rental_hours, remainingHours)
  );
}

export function getDefaultSchedule(
  rules: RentalRulesSummary,
  now: Date = new Date()
): ScheduleSelection {
  const openMinutes = parseTimeToMinutes(rules.open_time);
  const closeMinutes = parseTimeToMinutes(rules.close_time);
  const latestStartMinutes = closeMinutes - rules.min_rental_hours * 60;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const nextSlotMinutes = Math.ceil((currentMinutes + 30) / 30) * 30;

  if (nextSlotMinutes <= latestStartMinutes) {
    const startMinutes = Math.max(openMinutes, nextSlotMinutes);
    const maxDuration = getMaxDurationForStartTime(
      formatMinutesToTime(startMinutes),
      rules
    );
    return {
      date: formatLocalDateInput(now),
      startTime: formatMinutesToTime(startMinutes),
      durationHours: Math.min(2, maxDuration),
    };
  }

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const defaultStart = formatMinutesToTime(openMinutes);
  const maxDuration = getMaxDurationForStartTime(defaultStart, rules);

  return {
    date: formatLocalDateInput(tomorrow),
    startTime: defaultStart,
    durationHours: Math.min(2, maxDuration),
  };
}

export function validateScheduleSelection(
  selection: ScheduleSelection,
  rules: RentalRulesSummary,
  now: Date = new Date()
): ScheduleValidationResult {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(selection.date)) {
    return { valid: false, error: "Format tanggal sewa tidak valid." };
  }

  if (!/^\d{2}:\d{2}$/.test(selection.startTime)) {
    return { valid: false, error: "Format jam mulai sewa tidak valid." };
  }

  const duration = Math.floor(selection.durationHours);
  if (
    !Number.isFinite(duration) ||
    duration < rules.min_rental_hours ||
    duration > rules.max_rental_hours
  ) {
    return {
      valid: false,
      error: `Durasi sewa harus antara ${rules.min_rental_hours} hingga ${rules.max_rental_hours} jam.`,
    };
  }

  const openMinutes = parseTimeToMinutes(rules.open_time);
  const closeMinutes = parseTimeToMinutes(rules.close_time);
  const startMinutes = parseTimeToMinutes(selection.startTime);
  const endMinutes = startMinutes + duration * 60;

  if (startMinutes < openMinutes) {
    return {
      valid: false,
      error: `Jam mulai paling awal adalah ${rules.open_time}.`,
    };
  }

  if (endMinutes > closeMinutes) {
    return {
      valid: false,
      error: `Jam selesai (${formatMinutesToTime(endMinutes)}) melebihi jam tutup operasional (${rules.close_time}).`,
    };
  }

  const [year, month, day] = selection.date.split("-").map(Number);
  const [startHour, startMinute] = selection.startTime.split(":").map(Number);
  const startDate = new Date(year, month - 1, day, startHour, startMinute, 0, 0);

  if (Number.isNaN(startDate.getTime())) {
    return { valid: false, error: "Tanggal atau jam mulai tidak valid." };
  }

  if (startDate.getTime() < now.getTime() - 60_000) {
    return {
      valid: false,
      error: "Waktu mulai sewa sudah terlewat. Pilih jam atau tanggal berikutnya.",
    };
  }

  const endDate = new Date(startDate.getTime() + duration * 60 * 60 * 1000);
  const effectiveEndDate = new Date(
    endDate.getTime() + rules.buffer_minutes * 60 * 1000
  );

  return {
    valid: true,
    window: {
      startDate,
      endDate,
      effectiveEndDate,
      startIso: startDate.toISOString(),
      endIso: endDate.toISOString(),
      effectiveEndIso: effectiveEndDate.toISOString(),
      durationHours: duration,
      bufferMinutes: rules.buffer_minutes,
    },
  };
}

const displayDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatReadableDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return displayDateFormatter.format(parsed);
}

export function formatTimeRange(startTime: string, durationHours: number): string {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = startMinutes + durationHours * 60;
  return `${startTime} â€“ ${formatMinutesToTime(endMinutes)}`;
}
