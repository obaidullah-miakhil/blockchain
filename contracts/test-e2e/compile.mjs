import solc from 'solc';
import fs from 'fs';
import path from 'path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'); // contracts/
const sources = {};
for (const f of ['PactFlowEscrow.sol', 'MockUSDC.sol'])
  sources[`src/${f}`] = { content: fs.readFileSync(path.join(root, 'src', f), 'utf8') };
const findImports = (p) => {
  for (const c of [path.join(root, 'test-e2e/node_modules', p), path.join(root, p)])
    if (fs.existsSync(c)) return { contents: fs.readFileSync(c, 'utf8') };
  return { error: 'not found ' + p };
};
const input = { language: 'Solidity', sources, settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: 'cancun',
  outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } } } };
const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
let bad = false;
for (const e of out.errors || []) { console.log(e.formattedMessage); if (e.severity === 'error') bad = true; }
if (bad) process.exit(1);
const art = {};
for (const cs of Object.values(out.contracts)) for (const [n, c] of Object.entries(cs))
  if (['PactFlowEscrow', 'MockUSDC'].includes(n)) art[n] = { abi: c.abi, bytecode: '0x' + c.evm.bytecode.object };
fs.writeFileSync('artifacts.json', JSON.stringify(art));
for (const n in art) console.log(n, (art[n].bytecode.length - 2) / 2, 'bytes');
