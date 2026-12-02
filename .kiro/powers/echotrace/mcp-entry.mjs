import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const powerDir = dirname(fileURLToPath(import.meta.url));
const candidates = [
  resolve(process.cwd(), 'packages/mcp/dist/index.js'),
  resolve(powerDir, '../../../packages/mcp/dist/index.js'),
];

const target = candidates.find((p) => existsSync(p));
if (!target) {
  process.stderr.write(
    `[echotrace power] Missing compiled MCP server. Run "npm run build:packages". Checked: ${candidates.join(', ')}\n`
  );
  process.exit(2);
}

await import(pathToFileURL(target).href);
