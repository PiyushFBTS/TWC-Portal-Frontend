'use client';

import { useEffect } from 'react';

export const SITE_NAME = 'Store Activity Tracker';

/**
 * Sets the browser tab title and the meta description for the current screen.
 * Client pages cannot export metadata, so this runs when the screen mounts or its title changes.
 */
export function usePageMeta(title: string | undefined, description?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_NAME}` : SITE_NAME;
    if (description === undefined) return;
    let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.name = 'description';
      document.head.appendChild(tag);
    }
    tag.content = description;
  }, [title, description]);
}
