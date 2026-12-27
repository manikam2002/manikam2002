import { supabase } from './supabase.js';
import { computeNextTopSortOrder, computeReorderUpdates } from './links.js';

const LINK_COLUMNS = 'id, title, url, sort_order, created_at, updated_at';

export async function fetchLinks() {
  const { data, error } = await supabase
    .from('links')
    .select(LINK_COLUMNS)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createLink({ title, url }, currentLinks) {
  const sortOrder = computeNextTopSortOrder(currentLinks);

  const { data, error } = await supabase
    .from('links')
    .insert({ title, url, sort_order: sortOrder })
    .select(LINK_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updateLink(id, { title, url }) {
  const { data, error } = await supabase
    .from('links')
    .update({ title, url })
    .eq('id', id)
    .select(LINK_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function deleteLink(id) {
  const { error } = await supabase.from('links').delete().eq('id', id);
  if (error) throw error;
}

export async function reorderLinks(currentLinks, fromIndex, toIndex) {
  const { nextLinks, updates } = computeReorderUpdates(currentLinks, fromIndex, toIndex);
  if (updates.length === 0) return currentLinks;

  const results = await Promise.all(
    updates.map((update) =>
      supabase
        .from('links')
        .update({ sort_order: update.sort_order })
        .eq('id', update.id)
    )
  );

  const failed = results.find((res) => res.error);
  if (failed) {
    throw failed.error;
  }

  return nextLinks;
}
