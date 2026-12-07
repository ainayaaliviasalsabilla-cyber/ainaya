declare module 'date-fns-tz' {
  export function formatInTimeZone(
    date: Date,
    timeZone: string,
    format: string,
    options?: Record<string, unknown>
  ): string;
  export function formatInTimeZoneWithOptions(
    date: Date,
    timeZone: string,
    format: string,
    options: Record<string, unknown>
  ): string;
}
