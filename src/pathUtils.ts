import * as path from 'node:path';
import type { AbsolutePath, VaultRelativePath } from './types';

export function toVaultRelative(absPath: AbsolutePath, vaultBasePath: AbsolutePath): VaultRelativePath {
  const rel = path.relative(vaultBasePath, absPath);
  if (rel.startsWith('..')) {
    throw new Error(`Path "${absPath}" is not under vault root "${vaultBasePath}"`);
  }
  return rel as VaultRelativePath;
}

export function makeChooserFilePath(): AbsolutePath {
  return `/tmp/yazi-obsidian-pick-${Date.now()}.txt` as AbsolutePath;
}

export function resolveActiveFilePath(vaultRelativePath: string, vaultBasePath: AbsolutePath): AbsolutePath {
  return path.join(vaultBasePath, vaultRelativePath) as AbsolutePath;
}
