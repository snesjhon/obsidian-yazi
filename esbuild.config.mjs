import * as esbuild from 'esbuild';
import builtinModules from 'builtin-modules';

const isWatch = process.argv.includes('--watch');
const isProd = process.env.NODE_ENV === 'production';

const baseConfig = {
  entryPoints: ['src/main.ts'],
  outfile: 'main.js',
  format: 'cjs',
  platform: 'node',
  target: 'node16',
  bundle: true,
  sourcemap: isProd ? false : 'inline',
  loader: { '.css': 'text' },
  external: [
    'obsidian',
    'electron',
    'node-pty',
    '@codemirror/*',
    '@lezer/*',
    ...builtinModules,
  ],
};

if (isWatch) {
  const ctx = await esbuild.context(baseConfig);
  await ctx.watch();
  console.log('Watching for changes...');
} else {
  await esbuild.build(baseConfig);
}
