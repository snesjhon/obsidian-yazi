import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import { execSync } from 'node:child_process';
import * as path from 'node:path';
import type { IPty } from 'node-pty';
import type { YaziLaunchConfig, YaziTerminalEvents } from './types';

export class YaziTerminal {
  private terminal!: Terminal;
  private fitAddon!: FitAddon;
  private pty: IPty | null = null;
  private disposed = false;

  constructor(
    private readonly container: HTMLElement,
    private readonly config: YaziLaunchConfig,
    private readonly events: YaziTerminalEvents
  ) {}

  open(): void {
    console.log('[yazi] open() called');
    console.log('[yazi] container dimensions:', this.container.offsetWidth, 'x', this.container.offsetHeight);

    // Inject xterm CSS once
    if (!document.getElementById('xterm-css')) {
      const style = document.createElement('style');
      style.id = 'xterm-css';
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      style.textContent = require('@xterm/xterm/css/xterm.css') as string;
      document.head.appendChild(style);
      console.log('[yazi] xterm CSS injected');
    }

    const background = getComputedStyle(document.body).getPropertyValue('--background-primary').trim() || '#000000';

    this.terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      theme: { background },
      ...(this.config.fontFamily ? { fontFamily: this.config.fontFamily } : {}),
    });

    this.fitAddon = new FitAddon();
    this.terminal.loadAddon(this.fitAddon);

    try {
      const webglAddon = new WebglAddon();
      this.terminal.loadAddon(webglAddon);
      console.log('[yazi] WebGL addon loaded');
    } catch (e) {
      console.log('[yazi] WebGL unavailable, using canvas:', e);
    }

    this.terminal.open(this.container);
    console.log('[yazi] terminal.open() done, cols/rows before fit:', this.terminal.cols, this.terminal.rows);
    this.fit();
    console.log('[yazi] after fit(), cols/rows:', this.terminal.cols, this.terminal.rows);

    // Resolve full login-shell PATH first so Electron's stripped environment works
    const shellPath = process.env.SHELL ?? '/bin/zsh';
    let resolvedPath = process.env.PATH ?? '';
    try {
      resolvedPath = execSync(`${shellPath} -l -c 'echo $PATH'`, { encoding: 'utf8' }).trim();
      console.log('[yazi] resolved PATH (first 80 chars):', resolvedPath.slice(0, 80));
    } catch (e) {
      console.warn('[yazi] failed to resolve login-shell PATH:', e);
    }

    // Guard: yazi must be on PATH — capture full path for spawn
    let yaziBin: string;
    try {
      yaziBin = execSync('which yazi', { encoding: 'utf8', env: { ...process.env, PATH: resolvedPath } }).trim();
      console.log('[yazi] yazi binary at:', yaziBin);
    } catch {
      this.events.onError(new Error('yazi not found on PATH. Install yazi: brew install yazi'));
      return;
    }

    console.log('[yazi] spawning PTY — activeFilePath:', this.config.activeFilePath);
    console.log('[yazi] chooserFilePath:', this.config.chooserFilePath);

    let nodePty: typeof import('node-pty');
    try {
      // Must use explicit path — Electron renderer won't resolve bare 'node-pty'
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      nodePty = require(path.join(this.config.pluginDir, 'node_modules', 'node-pty')) as typeof import('node-pty');
      console.log('[yazi] node-pty required successfully');
    } catch (e) {
      this.events.onError(new Error(`Failed to load node-pty: ${String(e)}`));
      return;
    }

    const spawnArgs = [this.config.activeFilePath, '--chooser-file', this.config.chooserFilePath];
    const spawnCwd = path.dirname(this.config.activeFilePath);
    console.log('[yazi] spawn binary:', yaziBin);
    console.log('[yazi] spawn args:', spawnArgs);
    console.log('[yazi] spawn cwd:', spawnCwd);
    console.log('[yazi] terminal cols/rows:', this.terminal.cols, this.terminal.rows);

    try {
      this.pty = nodePty.spawn(
        yaziBin,
        spawnArgs,
        {
          name: 'xterm-256color',
          cols: this.terminal.cols,
          rows: this.terminal.rows,
          cwd: spawnCwd,
          env: {
            ...process.env,
            PATH: resolvedPath,
            TERM: 'xterm-256color',
            ...(this.config.yaziConfigDir ? { YAZI_CONFIG_HOME: this.config.yaziConfigDir } : {}),
          },
        }
      );
      console.log('[yazi] PTY spawned, pid:', this.pty.pid);
    } catch (e) {
      const detail = e instanceof Error ? `${e.message}\n${e.stack ?? ''}` : String(e);
      console.error('[yazi] spawn failed:', e);
      this.events.onError(new Error(`Failed to spawn yazi:\nbinary: ${yaziBin}\ncwd: ${spawnCwd}\ncols: ${this.terminal.cols} rows: ${this.terminal.rows}\n${detail}`));
      return;
    }

    this.pty.onData((data) => {
      console.log('[yazi] PTY data:', JSON.stringify(data.slice(0, 40)));
      this.terminal.write(data);
    });
    this.terminal.onData((data) => this.pty?.write(data));
    this.pty.onExit(({ exitCode }) => {
      console.log('[yazi] PTY exited with code:', exitCode);
      if (!this.disposed) {
        this.events.onExit(this.config.chooserFilePath);
      }
      this.dispose();
    });
  }

  focus(): void {
    this.terminal?.focus();
  }

  fit(): void {
    this.fitAddon.fit();
    if (this.pty) {
      this.pty.resize(this.terminal.cols, this.terminal.rows);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    try {
      this.pty?.kill();
    } catch {
      // swallow
    }
    this.fitAddon.dispose();
    this.terminal.dispose();
  }
}
