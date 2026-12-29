const { start } = require('./core/engine');

start().catch(error => {
  console.error('\nBANKAI failed to start:', error);
  process.exitCode = 1;
});
