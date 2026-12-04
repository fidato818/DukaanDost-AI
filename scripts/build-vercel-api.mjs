import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

const entries = [
  {
    inFile: 'server/vercelEntries/health.ts',
    outFile: 'api/health.mjs',
  },
  {
    inFile: 'server/vercelEntries/agent/chat.ts',
    outFile: 'api/agent/chat.mjs',
  },
  {
    inFile: 'server/vercelEntries/agent/transcribe.ts',
    outFile: 'api/agent/transcribe.mjs',
  },
  {
    inFile: 'server/vercelEntries/agent/tts.ts',
    outFile: 'api/agent/tts.mjs',
  },
];

async function buildAll() {
  for (const entry of entries) {
    const outDir = path.dirname(entry.outFile);
    fs.mkdirSync(outDir, { recursive: true });
    await esbuild.build({
      entryPoints: [entry.inFile],
      bundle: true,
      platform: 'node',
      target: 'node22',
      format: 'esm',
      packages: 'external',
      outfile: entry.outFile,
      banner: {
        js: '// Auto-generated standalone ESM Vercel Serverless Function — do not edit directly.\n',
      },
    });
  }
  console.log(`Built ${entries.length} Vercel ESM serverless function bundles.`);
}

buildAll().catch((err) => {
  console.error('Failed to build Vercel API bundles:', err);
  process.exit(1);
});
