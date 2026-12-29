const fs = require('fs');
const path = require('path');
const config = require('../config');

function ensureDataDir() {
  fs.mkdirSync(config.dataDir, { recursive: true });
}
function readJson(file, fallback) {
  ensureDataDir();
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return fallback; }
}
function writeJson(file, value) {
  ensureDataDir();
  fs.writeFileSync(file, JSON.stringify(value, null, 2), 'utf8');
}
function loadConfig() {
  return readJson(config.configFile, { theme: 'matrix', dashboard: true });
}
function saveConfig(value) {
  writeJson(config.configFile, value);
}
function loadHistory() {
  const history = readJson(config.historyFile, []);
  return Array.isArray(history) ? history.slice(0, 100) : [];
}
function saveHistory(history) {
  writeJson(config.historyFile, history.slice(0, 100));
}
module.exports = { ensureDataDir, readJson, writeJson, loadConfig, saveConfig, loadHistory, saveHistory };
