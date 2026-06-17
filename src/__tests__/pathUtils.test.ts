import { describe, it, expect } from 'vitest';
import type { AbsolutePath } from '../types';
import { toVaultRelative, resolveActiveFilePath, makeChooserFilePath } from '../pathUtils';

const vault = '/Users/alice/vault' as AbsolutePath;

describe('toVaultRelative', () => {
  it('returns vault-relative path with no leading slash', () => {
    const result = toVaultRelative('/Users/alice/vault/notes/foo.md' as AbsolutePath, vault);
    expect(result).toBe('notes/foo.md');
  });

  it('throws when path is not under vault root', () => {
    expect(() =>
      toVaultRelative('/other/path/file.md' as AbsolutePath, vault)
    ).toThrow();
  });
});

describe('resolveActiveFilePath', () => {
  it('joins vault base path with vault-relative path', () => {
    const result = resolveActiveFilePath('notes/foo.md', vault);
    expect(result).toBe('/Users/alice/vault/notes/foo.md');
  });
});

describe('makeChooserFilePath', () => {
  it('starts with /tmp/yazi-obsidian-pick- and ends with .txt', () => {
    const result = makeChooserFilePath();
    expect(result).toMatch(/^\/tmp\/yazi-obsidian-pick-\d+\.txt$/);
  });
});
