import * as fs from 'node:fs';
import type { AbsolutePath, ChooserResult } from './types';

export function readChooserFile(chooserFilePath: AbsolutePath): ChooserResult | null {
  let content: string;
  try {
    content = fs.readFileSync(chooserFilePath, 'utf8');
  } catch {
    return null;
  }

  try {
    fs.unlinkSync(chooserFilePath);
  } catch {
    // best-effort cleanup
  }

  const trimmed = content.trim();
  if (!trimmed) return null;

  return { pickedPath: trimmed as AbsolutePath };
}
