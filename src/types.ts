/** Absolute path on the macOS filesystem */
export type AbsolutePath = string & { readonly _brand: 'AbsolutePath' };

/** Path relative to the Obsidian vault root */
export type VaultRelativePath = string & { readonly _brand: 'VaultRelativePath' };

export interface ChooserResult {
  readonly pickedPath: AbsolutePath;
}

export interface PluginSettings {
  yaziConfigDir: string;
  fontFamily: string;
}

export const DEFAULT_SETTINGS: PluginSettings = {
  yaziConfigDir: '',
  fontFamily: '',
};

export interface YaziLaunchConfig {
  readonly activeFilePath: AbsolutePath;
  readonly chooserFilePath: AbsolutePath;
  readonly pluginDir: AbsolutePath;
  readonly yaziConfigDir: string;
  readonly fontFamily: string;
}

export interface YaziTerminalEvents {
  onExit: (chooserFilePath: AbsolutePath) => void;
  onError: (err: Error) => void;
}
