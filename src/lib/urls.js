export const MAX_TITLE_LENGTH = 200;
export const MAX_URL_LENGTH = 2048;

/**
 * Validates that a URL is a well-formed HTTP or HTTPS URL with no internal whitespace.
 */
export function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return false;
  if (/\s/.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return false;

  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.length > 0
    );
  } catch {
    return false;
  }
}

/**
 * Validates and trims link form inputs.
 * Returns { ok: true, title, url } or { ok: false, error }.
 */
export function validateLinkInput(rawTitle, rawUrl) {
  const title = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';

  if (!title) {
    return { ok: false, error: 'Please enter a link title.' };
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `Link title must be ${MAX_TITLE_LENGTH} characters or fewer.`,
    };
  }

  if (!url) {
    return { ok: false, error: 'Please enter a link URL.' };
  }

  if (url.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `Link URL must be ${MAX_URL_LENGTH} characters or fewer.`,
    };
  }

  if (!isValidHttpUrl(url)) {
    return {
      ok: false,
      error: 'Please enter a valid URL starting with http:// or https://.',
    };
  }

  return { ok: true, title, url };
}
