import { z } from 'zod';

export const searchQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
});
export type SearchQuery = z.output<typeof searchQuerySchema>;

export interface SearchItem {
  id: number;
  /** Main text shown in the result. */
  title: string;
  /** Smaller text: the code, email or city. */
  detail: string | null;
  /** Where clicking the result goes; the module page opens with the code filled in. */
  href: string;
}

export interface SearchGroup {
  module: string;
  href: string;
  items: SearchItem[];
}

export interface SearchResponse {
  query: string;
  groups: SearchGroup[];
}
