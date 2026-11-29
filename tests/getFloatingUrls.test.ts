import { describe, expect, it } from 'vitest';
import getFloatingUrls from '../lib/getFloatingUrls';

describe('getFloatingUrls', () => {
  it('returns matching link text and URL pairs', () => {
    const html = '<p><a href="https://github.com/alfe/blog">https://github.com/alfe/blog</a>';

    expect(getFloatingUrls(html)).toEqual(['https://github.com/alfe/blog']);
  });

  it('returns an empty array for unmatched input', () => {
    expect(getFloatingUrls()).toEqual([]);
    expect(getFloatingUrls('<p>plain text</p>')).toEqual([]);
  });
});
