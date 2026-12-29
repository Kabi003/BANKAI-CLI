const readline = require('readline');
const chalk = require('chalk');
const ora = require('ora');
const theme = require('../ui/theme');
const { playMatrixRain } = require('../ui/matrixRain');
const { renderDashboard } = require('../ui/dashboard');
const { dispatch, COMMANDS } = require('../commands');
const storage = require('./storage');

function completer(line) {
  const hits = COMMANDS.filter(item => item.startsWith(line.toLowerCase()));
  return [hits.length ? hits : COMMANDS, line];
}

async function start() {
  storage.ensureDataDir();

  const spinner = ora({
    text: 'Initializing BANKAI 2.0 systems...',
    color: 'green'
  }).start();

  await new Promise(resolve => setTimeout(resolve, 450));
  spinner.succeed('BANKAI systems initialized');

  // Matrix animation and dashboard are startup-only.
  await playMatrixRain(850);
  await renderDashboard();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    historySize: 100,
    history: storage.loadHistory(),
    completer
  });

  const prompt = () => {
    rl.setPrompt(`${chalk.green.bold('BANKAI')} ${chalk.gray('»')} `);
    rl.prompt();
  };

  rl.on('line', async line => {
    const result = await dispatch(line, rl);
    storage.saveHistory(rl.history || []);

    if (result.exit) {
      console.log(theme.paint('\nBANKAI session terminated. Stay sharp.'));
      rl.close();
      return;
    }

    // Do not redraw the dashboard after ordinary commands.
    // Commands such as "dashboard" render it explicitly in dispatch().
    prompt();
  });

  rl.on('SIGINT', () => {
    console.log(chalk.gray('\nBANKAI is still running. Type "exit" to close it.'));
    prompt();
  });

  rl.on('close', () => process.exit(0));
  prompt();
}

module.exports = { start };
