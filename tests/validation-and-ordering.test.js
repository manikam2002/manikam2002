import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isValidHttpUrl,
  MAX_TITLE_LENGTH,
  MAX_URL_LENGTH,
  validateLinkInput,
} from '../src/lib/urls.js';
import {
  computeNextTopSortOrder,
  computeReorderUpdates,
  formatSupabaseError,
} from '../src/lib/links.js';

test('isValidHttpUrl accepts valid http and https URLs', () => {
  assert.equal(isValidHttpUrl('https://example.com'), true);
  assert.equal(isValidHttpUrl('http://example.com/path?a=1&b=2#top'), true);
  assert.equal(isValidHttpUrl('HTTPS://SUB.EXAMPLE.ORG/hello'), true);
  assert.equal(isValidHttpUrl('http://localhost:5173'), true);
});

test('isValidHttpUrl rejects non-http protocols and malformed URLs', () => {
  assert.equal(isValidHttpUrl(''), false);
  assert.equal(isValidHttpUrl('   '), false);
  assert.equal(isValidHttpUrl('example.com'), false);
  assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
  assert.equal(isValidHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isValidHttpUrl('ftp://files.example.com'), false);
  assert.equal(isValidHttpUrl('https://'), false);
  assert.equal(isValidHttpUrl('https://example.com/has space'), false);
  assert.equal(isValidHttpUrl('https://' + 'a'.repeat(MAX_URL_LENGTH)), false);
  assert.equal(isValidHttpUrl(null), false);
});

test('validateLinkInput trims valid inputs and rejects invalid ones', () => {
  assert.deepEqual(validateLinkInput('  My Site  ', '  https://example.com  '), {
    ok: true,
    title: 'My Site',
    url: 'https://example.com',
  });

  assert.equal(validateLinkInput('   ', 'https://example.com').ok, false);
  assert.equal(
    validateLinkInput('a'.repeat(MAX_TITLE_LENGTH + 1), 'https://example.com').ok,
    false
  );
  assert.equal(validateLinkInput('Title', '').ok, false);
  assert.equal(validateLinkInput('Title', 'javascript:void(0)').ok, false);
  assert.equal(validateLinkInput('Title', 'ftp://example.com').ok, false);
});

test('computeNextTopSortOrder places new links at the top', () => {
  assert.equal(computeNextTopSortOrder([]), 0);
  assert.equal(computeNextTopSortOrder([{ sort_order: 0 }]), -1);
  assert.equal(
    computeNextTopSortOrder([{ sort_order: -3 }, { sort_order: 5 }, { sort_order: 1 }]),
    -4
  );
});

test('computeReorderUpdates swaps adjacent strictly sorted links with 2 updates', () => {
  const links = [
    { id: 'a', sort_order: -2 },
    { id: 'b', sort_order: -1 },
    { id: 'c', sort_order: 0 },
  ];

  const { nextLinks, updates } = computeReorderUpdates(links, 2, 1);
  assert.deepEqual(
    nextLinks.map((l) => l.id),
    ['a', 'c', 'b']
  );
  assert.deepEqual(updates, [
    { id: 'c', sort_order: -1 },
    { id: 'b', sort_order: 0 },
  ]);
});

test('computeReorderUpdates normalizes duplicate sort_order values cleanly', () => {
  const links = [
    { id: 'a', sort_order: 0 },
    { id: 'b', sort_order: 0 },
    { id: 'c', sort_order: 0 },
  ];

  const { nextLinks, updates } = computeReorderUpdates(links, 0, 1);
  assert.deepEqual(
    nextLinks.map((l) => ({ id: l.id, sort_order: l.sort_order })),
    [
      { id: 'b', sort_order: 0 },
      { id: 'a', sort_order: 1 },
      { id: 'c', sort_order: 2 },
    ]
  );
  assert.deepEqual(updates, [
    { id: 'a', sort_order: 1 },
    { id: 'c', sort_order: 2 },
  ]);
});

test('computeReorderUpdates ignores out-of-range or no-op moves', () => {
  const links = [{ id: 'a', sort_order: 0 }];
  assert.deepEqual(computeReorderUpdates(links, 0, 0).updates, []);
  assert.deepEqual(computeReorderUpdates(links, 0, -1).updates, []);
  assert.deepEqual(computeReorderUpdates(links, 0, 1).updates, []);
});

test('formatSupabaseError maps RLS and check constraint errors clearly', () => {
  assert.match(
    formatSupabaseError({ code: '42501', message: 'new row violates row-level security policy' }),
    /Permission denied/i
  );
  assert.match(
    formatSupabaseError({ code: '23514', message: 'violates check constraint "links_url_http_only"' }),
    /http:\/\/ and https:\/\//i
  );
  assert.match(
    formatSupabaseError({ code: '23514', message: 'violates check constraint "links_title_length"' }),
    /1 and 200 characters/i
  );
  assert.equal(formatSupabaseError({ message: 'Network error' }), 'Network error');
});
