/**
 * Computes sort_order so newly added links always appear at the top.
 * Links are sorted by sort_order ASC, then created_at DESC.
 */
export function computeNextTopSortOrder(links) {
  if (!Array.isArray(links) || links.length === 0) {
    return 0;
  }

  let minOrder = links[0].sort_order;
  for (let i = 1; i < links.length; i += 1) {
    if (links[i].sort_order < minOrder) {
      minOrder = links[i].sort_order;
    }
  }
  return minOrder - 1;
}

/**
 * Computes the minimal list of { id, sort_order } updates needed to move
 * a link from fromIndex to toIndex while keeping sort_order strictly unique
 * and sequential (even if existing rows had duplicate sort_order values).
 */
export function computeReorderUpdates(links, fromIndex, toIndex) {
  if (
    !Array.isArray(links) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= links.length ||
    toIndex >= links.length ||
    fromIndex === toIndex
  ) {
    return { nextLinks: links, updates: [] };
  }

  const nextLinks = links.slice();
  const [moved] = nextLinks.splice(fromIndex, 1);
  nextLinks.splice(toIndex, 0, moved);

  const hasDuplicateOrders =
    new Set(links.map((item) => item.sort_order)).size !== links.length;

  const isStrictlySorted = links.every(
    (item, idx) => idx === 0 || links[idx - 1].sort_order < item.sort_order
  );

  // Fast path: when moving an adjacent item in a strictly sorted list,
  // just swap those two sort_order values (only 2 DB writes).
  if (!hasDuplicateOrders && isStrictlySorted && Math.abs(fromIndex - toIndex) === 1) {
    const a = links[fromIndex];
    const b = links[toIndex];

    const updates = [
      { id: a.id, sort_order: b.sort_order },
      { id: b.id, sort_order: a.sort_order },
    ];

    const swapped = nextLinks.map((item) => {
      if (item.id === a.id) return { ...item, sort_order: b.sort_order };
      if (item.id === b.id) return { ...item, sort_order: a.sort_order };
      return item;
    });

    return { nextLinks: swapped, updates };
  }

  // Normalization path: assign 0..n-1 so reordering works reliably even with ties.
  const updates = [];
  const normalized = nextLinks.map((item, idx) => {
    if (item.sort_order !== idx) {
      updates.push({ id: item.id, sort_order: idx });
    }
    return { ...item, sort_order: idx };
  });

  return { nextLinks: normalized, updates };
}

/**
 * Formats Supabase/PostgREST errors into clear user-facing messages.
 */
export function formatSupabaseError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const code = error.code || '';
  const message = typeof error.message === 'string' ? error.message : '';

  if (
    code === '42501' ||
    /row-level security/i.test(message) ||
    /permission denied/i.test(message)
  ) {
    return 'Permission denied. Make sure your signed-in User UID matches the admin UUID in your Supabase RLS policies.';
  }

  if (code === '23514' && /links_url_http_only/i.test(message)) {
    return 'Only valid http:// and https:// URLs are allowed.';
  }

  if (code === '23514' && /links_title_length/i.test(message)) {
    return 'Link title must be between 1 and 200 characters.';
  }

  return message || fallback;
}
