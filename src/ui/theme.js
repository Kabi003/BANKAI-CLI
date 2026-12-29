const chalk = require('chalk');
const config = require('../config');
const storage = require('../core/storage');

const saved = storage.loadConfig();
let current = config.themes[saved.theme] ? saved.theme : 'matrix';

function setTheme(name) {
  if (!config.themes[name]) return false;
  current = name;
  const next = { ...saved, theme: name };
  storage.saveConfig(next);
  return true;
}
function themeName() { return current; }
function palette() { return config.themes[current]; }
function paint(value) { return chalk.hex(palette().primary)(String(value)); }
function dim(value) { return chalk.gray(String(value)); }
function accent(value) { return chalk.hex(palette().muted)(String(value)); }
function border(value) { return chalk.hex(palette().secondary)(String(value)); }

module.exports = { setTheme, themeName, palette, paint, dim, accent, border };
