import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { AbsolutePath } from '../types';

vi.mock('node:fs');

import * as fs from 'node:fs';
import { readChooserFile } from '../chooser';

const CHOOSER_PATH = '/tmp/yazi-test-chooser.txt' as AbsolutePath;

beforeEach(() => {
  vi.resetAllMocks();
});

describe('readChooserFile', () => {
  it('returns null when file does not exist (ENOENT)', () => {
    const err = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    vi.mocked(fs.readFileSync).mockImplementation(() => { throw err; });

    expect(readChooserFile(CHOOSER_PATH)).toBeNull();
  });

  it('returns null when file is empty', () => {
    vi.mocked(fs.readFileSync).mockReturnValue('');

    expect(readChooserFile(CHOOSER_PATH)).toBeNull();
  });

  it('returns ChooserResult when file contains a path', () => {
    vi.mocked(fs.readFileSync).mockReturnValue('/Users/alice/vault/note.md\n');

    const result = readChooserFile(CHOOSER_PATH);
    expect(result).toEqual({ pickedPath: '/Users/alice/vault/note.md' });
  });

  it('calls unlinkSync with the chooser path when a result is returned', () => {
    vi.mocked(fs.readFileSync).mockReturnValue('/Users/alice/vault/note.md\n');

    readChooserFile(CHOOSER_PATH);
    expect(fs.unlinkSync).toHaveBeenCalledWith(CHOOSER_PATH);
  });

  it('swallows unlinkSync ENOENT failure', () => {
    vi.mocked(fs.readFileSync).mockReturnValue('/Users/alice/vault/note.md\n');
    const err = Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    vi.mocked(fs.unlinkSync).mockImplementation(() => { throw err; });

    expect(() => readChooserFile(CHOOSER_PATH)).not.toThrow();
  });
});
