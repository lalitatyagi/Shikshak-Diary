export function greetingForNow(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function firstName(name: string | undefined): string {
  return name?.trim().split(/\s+/)[0] ?? "there";
}
