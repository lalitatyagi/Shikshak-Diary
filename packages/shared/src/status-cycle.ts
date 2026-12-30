import type { StatusValue, TaskType } from "./enums.js";

/** Bulk “mark all done” target for a task type. */
export function completeStatusForType(type: TaskType): StatusValue {
  if (type === "NOTEBOOK_CHECK") {
    return "CHECKED";
  }
  // ATTENDANCE → mark all present (DONE)
  return "DONE";
}

export function incompletePairForType(type: TaskType): {
  done: StatusValue;
  notDone: StatusValue;
} {
  if (type === "NOTEBOOK_CHECK") {
    return { done: "CHECKED", notDone: "NOT_CHECKED" };
  }
  if (type === "ATTENDANCE") {
    return { done: "DONE", notDone: "ABSENT" };
  }
  return { done: "DONE", notDone: "NOT_DONE" };
}

/**
 * Single tap: PENDING → done; then toggle done ↔ not-done.
 * INCOMPLETE / ABSENT tap returns to done (quick recover); set via long-press.
 */
export function primaryTapStatus(
  type: TaskType,
  current: StatusValue,
): StatusValue {
  const { done, notDone } = incompletePairForType(type);
  if (current === done) {
    return notDone;
  }
  if (current === notDone) {
    return done;
  }
  // PENDING, INCOMPLETE, ABSENT, or unexpected → mark done
  return done;
}

/**
 * Extra statuses behind a long-press.
 * Daily homework has none: a tap is only checked or not checked.
 */
export function longPressStatuses(type: TaskType): StatusValue[] {
  if (type === "DAILY_HOMEWORK") {
    return [];
  }
  if (type === "ATTENDANCE") {
    // Present/Absent via tap; Late + Clear via long-press.
    return ["INCOMPLETE", "PENDING"];
  }
  return ["INCOMPLETE", "ABSENT", "PENDING"];
}

export function isStatusAllowedForType(
  type: TaskType,
  status: StatusValue,
): boolean {
  return allowedStatusesForType(type).includes(status);
}

/** @deprecated Prefer primaryTapStatus + explicit PUT status. */
export function nextStatus(type: TaskType, current: StatusValue): StatusValue {
  return primaryTapStatus(type, current);
}

export function allowedStatusesForType(type: TaskType): StatusValue[] {
  const { done, notDone } = incompletePairForType(type);
  if (type === "DAILY_HOMEWORK") {
    return ["PENDING", "DONE", "NOT_DONE"];
  }
  if (type === "ATTENDANCE") {
    return ["PENDING", done, notDone, "INCOMPLETE"];
  }
  return ["PENDING", done, notDone, "INCOMPLETE", "ABSENT"];
}
