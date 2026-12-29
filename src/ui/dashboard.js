const os = require('os');
const chalk = require('chalk');
const figlet = require('figlet');
const gradient = require('gradient-string');
const { execFileSync } = require('child_process');
const theme = require('./theme');
const monitor = require('../services/monitor');
const config = require('../config');

function fit(text, width) {
  const value = String(text);
  if (value.length > width) return value.slice(0, Math.max(0, width - 3)) + '...';
  return value.padEnd(width);
}

function gitBranch() {
  try {
    return execFileSync('git', ['branch', '--show-current'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 800
    }).trim() || 'detached';
  } catch {
    return 'not in repository';
  }
}

function makeBox(title, rows, width) {
  const inner = Math.max(18, width - 2);
  const titleText = ` ${title} `;
  const top = '+' + titleText + '-'.repeat(Math.max(0, inner - titleText.length)) + '+';
  const body = rows.map(row => '| ' + fit(row, inner - 2) + ' |');
  const bottom = '+' + '-'.repeat(inner) + '+';
  return [top, ...body, bottom];
}

function makeBar(label, value, width) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  const barWidth = Math.max(5, Math.min(16, width - label.length - 9));
  const filled = Math.round((safe / 100) * barWidth);
  return `${label.padEnd(7)} [${'#'.repeat(filled)}${'.'.repeat(barWidth - filled)}] ${safe.toFixed(0)}%`;
}

function colorBox(lines) {
  return lines.map((line, index) => {
    if (index === 0 || index === lines.length - 1) return theme.border(line);
    return theme.accent(line);
  }).join('\n');
}

async function renderDashboard() {
  const columns = process.stdout.columns || 80;
  const width = Math.max(30, Math.min(columns - 1, 100));
  const stats = await monitor.collect();
  const logo = figlet.textSync('BANKAI', {
    font: 'ANSI Shadow',
    horizontalLayout: 'fitted',
    width: Math.min(width, 90)
  });
  const branch = gitBranch();

  process.stdout.write('\x1b[0m\x1b[2J\x1b[H');
  console.log(gradient([theme.palette().primary, theme.palette().secondary])(logo));
  console.log(theme.accent('             MATRIX DEVELOPER ENVIRONMENT'));
  console.log(theme.border('='.repeat(width)));
  console.log(theme.paint('[ ONLINE ]') + '  ' + theme.dim(`BANKAI ${config.version}  |  ${new Date().toLocaleString()}`));

  const systemRows = [
    `HOST     ${os.hostname()}`,
    `OS       ${stats.osName}`,
    `CPU      ${stats.cpuName}`,
    makeBar('CPU', stats.cpu, width),
    makeBar('MEMORY', stats.ram, width),
    makeBar('DISK', stats.disk, width),
    `UPTIME   ${monitor.formatUptime(stats.uptime)}`,
    `BATTERY  ${stats.battery == null ? 'Not detected' : `${stats.battery}%`}`
  ];

  const developerRows = [
    `NODE     ${process.version}`,
    `PLATFORM ${os.platform()} ${os.arch()}`,
    `GIT      ${branch}`,
    `CWD      ${process.cwd()}`,
    `RX       ${monitor.formatBytes(stats.rxSec)}/s`,
    `TX       ${monitor.formatBytes(stats.txSec)}/s`,
    `THEME    ${theme.themeName().toUpperCase()}`
  ];

  if (columns >= 82) {
    const leftWidth = Math.floor((width - 3) / 2);
    const rightWidth = width - leftWidth - 3;
    const left = makeBox('SYSTEM', systemRows, leftWidth);
    const right = makeBox('DEVELOPER', developerRows, rightWidth);
    const height = Math.max(left.length, right.length);

    for (let i = 0; i < height; i++) {
      const l = left[i] || ' '.repeat(leftWidth);
      const r = right[i] || '';
      console.log(theme.accent(fit(l, leftWidth)) + '   ' + theme.accent(r));
    }
  } else {
    console.log(colorBox(makeBox('SYSTEM', systemRows, width)));
    console.log(colorBox(makeBox('DEVELOPER', developerRows, width)));
  }

  console.log(theme.border('='.repeat(width)));
  console.log(theme.dim('Commands: help | dashboard | watch | sys | monitor | exit'));
  console.log(theme.dim('Tip: use theme matrix, theme amber, or theme ice.'));
}

module.exports = { renderDashboard };
