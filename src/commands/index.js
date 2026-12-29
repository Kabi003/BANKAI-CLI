const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');
const { execFileSync } = require('child_process');
const si = require('systeminformation');
const chalk = require('chalk');
const config = require('../config');
const theme = require('../ui/theme');
const monitor = require('../services/monitor');
const { renderDashboard } = require('../ui/dashboard');
const { parse } = require('../core/parser');
const storage = require('../core/storage');

const COMMANDS = [
  'help','clear','banner','dashboard','sys','monitor','watch','battery','disks','net','ping','ip',
  'gs','gl','npm','docker','code','serve','pwd','ls','cd','find','timer','note','theme','ai','apps','processes','exit'
];

function runNative(command) {
  return new Promise(resolve => {
    const child = spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', command], {
      stdio: 'inherit', cwd: process.cwd(), windowsHide: false
    });
    child.on('error', error => { console.error(chalk.red(`Command failed: ${error.message}`)); resolve(1); });
    child.on('close', code => resolve(code ?? 0));
  });
}
function help() {
  const rows = [
    ['CORE', 'help | clear | banner | dashboard | exit'],
    ['SYSTEM', 'sys | monitor | watch | battery | disks | net | ip | ping <host> | processes | apps'],
    ['DEVELOPER', 'gs | gl | npm <args> | docker <args> | code [path] | serve'],
    ['FILES', 'pwd | ls | cd <path> | find <name>'],
    ['PRODUCTIVITY', 'timer <seconds> | note add <text> | note list'],
    ['CUSTOMIZATION', 'theme <matrix|amber|ice>'],
    ['AI', 'ai <question>  (requires OPENAI_API_KEY)'],
    ['', 'Unknown commands are executed by Windows CMD.']
  ];
  console.log('');
  for (const [heading, value] of rows) {
    if (heading) console.log(theme.paint(heading.padEnd(16)) + value);
    else console.log(theme.dim(value));
  }
  console.log('');
}
async function showSystem() {
  const data = await monitor.collect();
  console.log(theme.paint('SYSTEM OVERVIEW'));
  console.log(`OS: ${data.osName}\nCPU: ${data.cpuName}\nCPU load: ${data.cpu.toFixed(1)}%\nRAM: ${monitor.formatBytes(data.ramUsed)} / ${monitor.formatBytes(data.ramTotal)} (${data.ram.toFixed(1)}%)\nDisk: ${data.diskMount} (${data.disk.toFixed(1)}%)\nUptime: ${monitor.formatUptime(data.uptime)}`);
}
async function watch(rl) {
  console.log(theme.dim('Live monitor running. Press Ctrl+C to return to BANKAI.'));
  let stopped = false;
  rl.__bankaiWatching = true;
  const stop = () => {
    stopped = true;
    rl.__bankaiWatching = false;
  };
  rl.once('SIGINT', stop);
  while (!stopped) {
    const data = await monitor.collect();
    process.stdout.write('\x1b[2J\x1b[H');
    console.log(theme.paint('BANKAI LIVE MONITOR'));
    console.log(`CPU     ${monitor.percentBar(data.cpu, 28)}`);
    console.log(`MEMORY  ${monitor.percentBar(data.ram, 28)}`);
    console.log(`DISK    ${monitor.percentBar(data.disk, 28)}`);
    console.log(`RX      ${monitor.formatBytes(data.rxSec)}/s`);
    console.log(`TX      ${monitor.formatBytes(data.txSec)}/s`);
    console.log(theme.dim('\nPress Ctrl+C to stop.'));
    await new Promise(resolve => setTimeout(resolve, 1200));
  }
  rl.removeListener('SIGINT', stop);
  rl.__bankaiWatching = false;
  await renderDashboard();
}
async function battery() {
  const result = await si.battery().catch(() => []);
  const b = Array.isArray(result) ? result[0] : result;
  if (!b || b.hasBattery === false) return console.log('No battery detected.');
  console.log(`Battery: ${b.percent ?? 'N/A'}% | ${b.isCharging ? 'Charging' : 'Not charging'} | ${b.timeRemaining > 0 ? `${Math.round(b.timeRemaining / 60)} minutes remaining` : 'Time estimate unavailable'}`);
}
async function disks() {
  const list = await si.fsSize();
  if (!list.length) return console.log('No disk information available.');
  for (const d of list) console.log(`${d.mount.padEnd(12)} ${monitor.formatBytes(d.used)} / ${monitor.formatBytes(d.size)}  (${d.use.toFixed(0)}%)`);
}
async function network() {
  const list = await si.networkInterfaces();
  for (const item of list) console.log(`${item.iface.padEnd(20)} ${String(item.ip4 || 'No IPv4').padEnd(18)} ${item.operstate || 'unknown'}`);
}
async function findFiles(term) {
  if (!term) return console.log('Usage: find <filename-or-fragment>');
  const ignored = new Set(['node_modules', '.git', '$recycle.bin', 'system volume information']);
  let found = 0;
  function walk(dir, depth) {
    if (depth > 7 || found >= 60) return;
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (ignored.has(entry.name.toLowerCase())) continue;
      const full = path.join(dir, entry.name);
      if (entry.name.toLowerCase().includes(term.toLowerCase())) {
        console.log(full); found++;
      }
      if (entry.isDirectory()) walk(full, depth + 1);
      if (found >= 60) break;
    }
  }
  walk(process.cwd(), 0);
  if (!found) console.log('No matches found (search depth is limited to 7 folders).');
}
async function timer(seconds) {
  const total = Number(seconds);
  if (!Number.isInteger(total) || total < 1 || total > 86400) return console.log('Usage: timer <seconds> (1–86400)');
  for (let remaining = total; remaining > 0; remaining--) {
    process.stdout.write(`\r${theme.paint(`Timer: ${remaining}s remaining`)}`);
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  process.stdout.write('\r' + ' '.repeat(40) + '\r');
  process.stdout.write('\x07');
  console.log(theme.paint('TIMER COMPLETE'));
}
function notes(args) {
  storage.ensureDataDir();
  if (args[0] === 'add' && args.length > 1) {
    fs.appendFileSync(config.notesFile, `${new Date().toISOString()}  ${args.slice(1).join(' ')}\n`);
    console.log(theme.paint('NOTE SAVED'));
  } else if (args[0] === 'list') {
    console.log(fs.existsSync(config.notesFile) ? fs.readFileSync(config.notesFile, 'utf8') : 'No notes yet.');
  } else console.log('Usage: note add <text> | note list');
}
async function askAI(question) {
  if (!question) return console.log('Usage: ai <question>');
  const key = process.env.OPENAI_API_KEY;
  if (!key) return console.log('AI is disabled. Set OPENAI_API_KEY in CMD before launching BANKAI.');
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.BANKAI_AI_MODEL || 'gpt-4o-mini',
        messages: [{ role: 'user', content: question }]
      })
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.message || `HTTP ${response.status}`);
    console.log(body.choices?.[0]?.message?.content || 'No response returned.');
  } catch (error) { console.log(chalk.red(`AI request failed: ${error.message}`)); }
}
async function dispatch(input, rl) {
  const [rawCommand, ...args] = parse(input.trim());
  const command = (rawCommand || '').toLowerCase();
  if (!command) return { exit: false, refresh: false };
  try {
    switch (command) {
      case 'help': help(); break;
      case 'clear': console.clear(); break;
      case 'banner': await renderDashboard(); break;
      case 'dashboard': await renderDashboard(); break;
      case 'exit': case 'quit': return { exit: true };
      case 'sys': await showSystem(); break;
      case 'monitor': {
        const d = await monitor.collect();
        console.log(`CPU ${d.cpu.toFixed(1)}% | RAM ${d.ram.toFixed(1)}% | DISK ${d.disk.toFixed(1)}%`);
        break;
      }
      case 'watch': await watch(rl); break;
      case 'battery': await battery(); break;
      case 'disks': await disks(); break;
      case 'net': await network(); break;
      case 'ping':
        if (!args[0]) console.log('Usage: ping <host>');
        else await runNative(`ping ${args.map(a => `"${a.replace(/"/g, '')}"`).join(' ')}`);
        break;
      case 'ip': await runNative('ipconfig /all'); break;
      case 'gs': await runNative('git status'); break;
      case 'gl': await runNative('git log -8 --oneline'); break;
      case 'npm': await runNative(`npm ${args.join(' ')}`); break;
      case 'docker': await runNative(`docker ${args.join(' ')}`); break;
      case 'code': await runNative(`code ${args.length ? args.map(a => `"${a.replace(/"/g, '')}"`).join(' ') : '.'}`); break;
      case 'serve': await runNative('npx --yes http-server .'); break;
      case 'pwd': console.log(process.cwd()); break;
      case 'ls': await runNative('dir'); break;
      case 'cd': {
        const target = args.length ? path.resolve(process.cwd(), args.join(' ')) : os.homedir();
        if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) console.log('Directory not found.');
        else process.chdir(target);
        break;
      }
      case 'find': await findFiles(args.join(' ')); break;
      case 'timer': await timer(args[0]); break;
      case 'note': notes(args); break;
      case 'theme':
        if (theme.setTheme(args[0])) console.log(theme.paint(`Theme changed to ${args[0]}.`));
        else console.log('Available themes: matrix, amber, ice');
        break;
      case 'ai': await askAI(args.join(' ')); break;
      case 'apps': await runNative('powershell -NoProfile -Command "Get-Process | Sort-Object CPU -Descending | Select-Object -First 15 ProcessName,Id,CPU | Format-Table -AutoSize"'); break;
      case 'processes': await runNative('tasklist'); break;
      default: await runNative(input);
    }
  } catch (error) {
    console.error(chalk.red(`BANKAI error: ${error.message}`));
  }
  return { exit: false, refresh: false };
}
module.exports = { dispatch, COMMANDS };
