import { navFor } from './nav';
import type { Role, SearchGroup } from './shared';

export const MIN_QUERY = 2;

/** Pages the user can open whose name matches the query. Matched in the browser, so it is instant. */
export function pageResults(role: Role, query: string): SearchGroup | null {
  const q = query.trim().toLowerCase();
  if (q.length < MIN_QUERY) return null;
  const items = navFor(role)
    .flatMap((section) => section.items)
    .filter((item) => item.label.toLowerCase().includes(q))
    .map((item, id) => ({ id, title: item.label, detail: null, href: item.href }));
  return items.length > 0 ? { module: 'Pages', href: items[0]!.href, items } : null;
}
