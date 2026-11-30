export function formatCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const absoluteDollars = (Math.abs(cents) / 100).toFixed(2);
  return `${sign}$${absoluteDollars}`;
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}
