// Starts the Playwright MCP server with the browser this computer has. Used by .mcp.json and by the
// walks in e2e/mcp.mjs.
import { spawn } from 'node:child_process';

const args = ['-y', '@playwright/mcp@0.0.88', '--browser', 'chrome', '--viewport-size', '390x844', ...process.argv.slice(2)];
if (process.env.CHROME_PATH) args.push('--executable-path', process.env.CHROME_PATH);
// Rented machines have no screen, and run as root, where Chrome's own sandbox cannot start.
if (process.platform === 'linux' && !process.env.DISPLAY && !args.includes('--headless')) args.push('--headless');
if (process.getuid?.() === 0) args.push('--no-sandbox');
const [command, all] = process.platform === 'win32' ? ['cmd', ['/c', 'npx', ...args]] : ['npx', args];
spawn(command, all, { stdio: 'inherit' }).on('exit', (code) => process.exit(code ?? 0));
