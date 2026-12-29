const os = require('os');
const path = require('path');

const DATA_DIR = path.join(os.homedir(), '.bankai');

module.exports = {
  name: 'BANKAI',
  version: '2.0.0',
  dataDir: DATA_DIR,
  notesFile: path.join(DATA_DIR, 'notes.txt'),
  historyFile: path.join(DATA_DIR, 'history.json'),
  configFile: path.join(DATA_DIR, 'config.json'),
  refreshMs: 1800,
  themes: {
    matrix: { primary: '#00ff41', secondary: '#008f11', muted: '#75ff91', border: 'green' },
    amber: { primary: '#ffbf00', secondary: '#a87900', muted: '#ffe08a', border: 'yellow' },
    ice: { primary: '#00d9ff', secondary: '#087f9c', muted: '#9beeff', border: 'cyan' }
  }
};
