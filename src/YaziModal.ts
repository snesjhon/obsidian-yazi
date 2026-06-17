import { App, Modal, Notice } from 'obsidian';
import { YaziTerminal } from './YaziTerminal';
import { readChooserFile } from './chooser';
import { toVaultRelative } from './pathUtils';
import type { YaziLaunchConfig, AbsolutePath } from './types';

export class YaziModal extends Modal {
  private yaziTerminal: YaziTerminal | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(app: App, private readonly config: YaziLaunchConfig) {
    super(app);
  }

  onOpen(): void {
    this.modalEl.addClass('yazi-modal');
    this.contentEl.style.padding = '0';
    this.contentEl.style.overflow = 'hidden';
    this.contentEl.style.height = '600px';

    const termContainer = this.contentEl.createDiv('yazi-terminal-container');
    termContainer.style.height = '100%';
    termContainer.style.width = '100%';

    this.yaziTerminal = new YaziTerminal(termContainer, this.config, {
      onExit: (chooserFilePath: AbsolutePath) => {
        void this.handleExit(chooserFilePath);
      },
      onError: (err: Error) => {
        new Notice(`Yazi: ${err.message}`);
        this.close();
      },
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.yaziTerminal?.fit();
    });
    this.resizeObserver.observe(termContainer);

    // Defer open until after the modal is painted so fit() gets real dimensions
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.yaziTerminal?.open();
        this.yaziTerminal?.focus();
      });
    });

    // Prevent Obsidian's Escape handler — yazi uses Escape internally
    this.scope.register([], 'Escape', (evt) => {
      evt.preventDefault();
      return false;
    });
  }

  onClose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.yaziTerminal?.dispose();
    this.yaziTerminal = null;
  }

  private async handleExit(chooserFilePath: AbsolutePath): Promise<void> {
    const result = readChooserFile(chooserFilePath);
    this.close();
    if (!result) return;
    try {
      const vaultBasePath = (this.app.vault.adapter as { getBasePath(): string }).getBasePath() as AbsolutePath;
      const vaultRelativePath = toVaultRelative(result.pickedPath, vaultBasePath);
      await this.app.workspace.openLinkText(vaultRelativePath, '', false);
    } catch (err) {
      new Notice(`Yazi: could not open file — ${String(err)}`);
    }
  }
}
