// Walks through a module with the Playwright MCP server, the way a person would:
//   node e2e/mcp.mjs 03          (needs `npm run dev` and a database)
// Every step reads the page's accessibility tree, so a button that a screen reader cannot find
// stops the walk. Pictures land in e2e/shots/mcp-*.png.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEV_PORT } from '../scripts/ports.mjs';

const module = process.argv[2] ?? '03';
const shots = resolve('e2e/shots');
mkdirSync(shots, { recursive: true });

const args = ['e2e/mcp-server.mjs', '--headless', '--isolated', '--output-dir', resolve('e2e/.results/mcp'), '--allow-unrestricted-file-access'];
const mcp = new Client({ name: 'sbm-walk', version: '1.0.0' });
await mcp.connect(new StdioClientTransport({ command: process.execPath, args, env: { ...process.env }, stderr: 'ignore' }));

async function call(name, input = {}) {
  const r = await mcp.callTool({ name, arguments: input });
  const text = (r.content ?? []).filter((c) => c.type === 'text').map((c) => c.text).join('\n');
  if (r.isError) throw new Error(`${name}: ${text.slice(0, 600)}`);
  return text;
}
const tree = () => call('browser_snapshot');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Finds the element with this role and name in the page's tree, waiting for it if needed. */
async function find(role, name, tries = 24) {
  const exact = name instanceof RegExp ? name : `${role} "${name}"`;
  const fits = (l) => (name instanceof RegExp ? name.test(l) : l.includes(exact));
  for (let i = 0; i < tries; i++) {
    const line = (await tree()).split('\n').find((l) => fits(l) && l.includes('[ref='));
    if (line) return line.match(/\[ref=([^\]]+)\]/)[1];
    await wait(250);
  }
  throw new Error(`No ${exact} on the page:\n${await tree()}`);
}

export const walk = {
  call,
  tree,
  find,
  wait,
  open: (path) => call('browser_navigate', { url: `http://localhost:${DEV_PORT}${path}` }),
  click: async (role, name) => call('browser_click', { element: String(name), target: await find(role, name) }),
  type: async (name, text, role = 'textbox') => call('browser_type', { element: name, target: await find(role, name), text }),
  /**
   * Moves the page's date to the last time it was this hour, since check-ins open at 6 pm. Only the
   * date: Playwright's own clock also replaces the timers, and then animations can stop halfway.
   */
  clock: async (hour) => {
    const t = new Date();
    t.setHours(hour, 0, 0, 0);
    if (t > new Date()) t.setDate(t.getDate() - 1);
    const shift = t.getTime() - Date.now();
    const move = `const Real = Date; globalThis.Date = class extends Real {
      constructor(...a) { if (a.length) super(...a); else super(Real.now() + ${shift}); }
      static now() { return Real.now() + ${shift}; }
    };`;
    await call('browser_run_code_unsafe', { code: `async (page) => { await page.addInitScript(${JSON.stringify(move)}); }` });
  },
  press: (key) => call('browser_press_key', { key }),
  see: async (text) => {
    for (let i = 0; i < 24; i++) {
      if ((await tree()).includes(text)) return;
      await wait(250);
    }
    throw new Error(`"${text}" never appeared:\n${await tree()}`);
  },
  shot: async (name) => {
    await wait(1_000);
    await call('browser_take_screenshot', { type: 'png', scale: 'device', filename: resolve(shots, `mcp-${name}.png`) });
  },
  say: (text) => console.log(`  ${text}`),
};

let failed = false;
try {
  const { default: steps } = await import(`./walks/${module}.mjs`);
  await steps(walk);
  const errors = await call('browser_console_messages', { level: 'error' });
  if (!/Errors: 0/.test(errors)) throw new Error(`Errors in the console:\n${errors}`);
  console.log(`Module ${module}: walked through with the Playwright MCP server, no errors in the console.`);
} catch (error) {
  failed = true;
  console.error(String(error.message ?? error));
} finally {
  await mcp.close();
}
process.exit(failed ? 1 : 0);
