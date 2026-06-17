import { Plugin, Notice, PluginSettingTab, App, Setting, TFile } from 'obsidian';
import * as path from 'node:path';
import { YaziModal } from './YaziModal';
import { makeChooserFilePath, resolveActiveFilePath } from './pathUtils';
import type { AbsolutePath, YaziLaunchConfig, PluginSettings } from './types';
import { DEFAULT_SETTINGS } from './types';

export default class YaziPlugin extends Plugin {
  settings!: PluginSettings;

  async onload(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<PluginSettings>);

    this.addSettingTab(new YaziSettingTab(this.app, this));

    this.addCommand({
      id: 'open-yazi',
      name: 'Open Yazi file picker',
      callback: () => this.openYazi(),
    });
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private openYazi(): void {
    const activeFile: TFile | null = this.app.workspace.getActiveFile();
    // getBasePath() exists at runtime on FileSystemAdapter (desktop only)
    const vaultBasePath = (this.app.vault.adapter as { getBasePath(): string }).getBasePath() as AbsolutePath;

    const activeFilePath: AbsolutePath = activeFile
      ? resolveActiveFilePath(activeFile.path, vaultBasePath)
      : vaultBasePath;

    // this.manifest.dir is vault-relative (e.g. .obsidian/plugins/obsidian-yazi)
    const pluginDir = path.join(vaultBasePath, this.manifest.dir) as AbsolutePath;

    const config: YaziLaunchConfig = {
      activeFilePath,
      chooserFilePath: makeChooserFilePath(),
      pluginDir,
      yaziConfigDir: this.settings.yaziConfigDir,
      fontFamily: this.settings.fontFamily,
    };

    new YaziModal(this.app, config).open();
  }

  onunload(): void {}
}

class YaziSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: YaziPlugin) {
    super(app, plugin);
  }

  display(): void {
    this.containerEl.empty();

    new Setting(this.containerEl)
      .setName('Yazi config directory')
      .setDesc('Absolute path to your yazi config folder (sets YAZI_CONFIG_HOME). Leave blank to use the yazi default (~/.config/yazi).')
      .addText(text =>
        text
          .setPlaceholder('/Users/you/.config/yazi')
          .setValue(this.plugin.settings.yaziConfigDir)
          .onChange(async (value) => {
            this.plugin.settings.yaziConfigDir = value.trim();
            await this.plugin.saveSettings();
          })
      );

    new Setting(this.containerEl)
      .setName('Font family')
      .setDesc('CSS font-family for the terminal (e.g. "JetBrainsMono Nerd Font Mono"). Leave blank to use the default monospace font.')
      .addText(text =>
        text
          .setPlaceholder('JetBrainsMono Nerd Font Mono')
          .setValue(this.plugin.settings.fontFamily)
          .onChange(async (value) => {
            this.plugin.settings.fontFamily = value.trim();
            await this.plugin.saveSettings();
          })
      );
  }
}
