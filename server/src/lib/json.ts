export function parseList(value?: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function stringifyList(value: unknown): string {
  if (!Array.isArray(value)) return "[]";
  return JSON.stringify(value.map((item) => String(item).trim()).filter(Boolean));
}

export function normalize(value: string): string {
  return value.trim().toLowerCase();
}

export function overlapScore(source: string[], target: string[]): number {
  if (!target.length) return 0;
  const sourceSet = new Set(source.map(normalize));
  const hits = target.filter((item) => sourceSet.has(normalize(item))).length;
  return Math.round((hits / target.length) * 100);
}
