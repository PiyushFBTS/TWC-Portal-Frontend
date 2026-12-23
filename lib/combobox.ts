export interface ComboOption {
  value: string;
  label: string;
}

/** Options whose label contains every word typed, ignoring case and extra spaces. */
export function filterOptions<T extends ComboOption>(options: T[], query: string): T[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return options;
  return options.filter((o) => {
    const label = o.label.toLowerCase();
    return words.every((w) => label.includes(w));
  });
}
