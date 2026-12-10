import "server-only";

/**
 * ATTENDANCE_CODE (optional): one or more comma-separated codes announced at
 * the orientation venue(s). When set, the form requires one of them.
 */
function attendanceCodes(): string[] {
  return (process.env.ATTENDANCE_CODE ?? "")
    .split(",")
    .map((c) => normalise(c))
    .filter(Boolean);
}

const normalise = (v: string) => v.trim().toUpperCase().replace(/\s+/g, "");

export function attendanceCodeRequired() {
  return attendanceCodes().length > 0;
}

export function attendanceCodeValid(input: string | undefined) {
  const codes = attendanceCodes();
  if (!codes.length) return true;
  const v = normalise(input ?? "");
  return v.length > 0 && codes.includes(v);
}
