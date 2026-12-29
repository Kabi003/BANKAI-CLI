const GLYPHS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ#$%&*+-<>';

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function randomGlyph() {
  return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
}

function makeColumns(width, height) {
  return Array.from({ length: width }, () => ({
    head: -Math.floor(Math.random() * height),
    speed: 1 + Math.floor(Math.random() * 2),
    trail: 4 + Math.floor(Math.random() * 9)
  }));
}

function renderFrame(columns, width, height) {
  const grid = Array.from({ length: height }, () => Array(width).fill(' '));
  const brightness = Array.from({ length: height }, () => Array(width).fill(0));

  for (let x = 0; x < width; x++) {
    const column = columns[x];

    for (let t = 0; t < column.trail; t++) {
      const y = column.head - t;
      if (y < 0 || y >= height) continue;

      grid[y][x] = randomGlyph();
      brightness[y][x] = t === 0 ? 3 : t < 3 ? 2 : 1;
    }

    column.head += column.speed;

    if (column.head - column.trail > height) {
      column.head = -Math.floor(Math.random() * height);
      column.speed = 1 + Math.floor(Math.random() * 2);
      column.trail = 4 + Math.floor(Math.random() * 9);
    }
  }

  let output = '\x1b[H';

  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const level = brightness[y][x];
      if (level === 3) row += '\x1b[92m' + grid[y][x] + '\x1b[0m';
      else if (level === 2) row += '\x1b[32m' + grid[y][x] + '\x1b[0m';
      else if (level === 1) row += '\x1b[2;32m' + grid[y][x] + '\x1b[0m';
      else row += ' ';
    }
    output += row + '\x1b[K';
    if (y < height - 1) output += '\r\n';
  }

  return output;
}

async function playMatrixRain(durationMs = 1200) {
  // Animation is intended for a real Windows Terminal / modern CMD window.
  if (!process.stdout.isTTY || process.env.BANKAI_NO_ANIMATION === '1') return;

  const terminalWidth = process.stdout.columns || 80;
  const terminalHeight = process.stdout.rows || 25;

  // Leave room for the command prompt and avoid wrapping on small windows.
  const width = Math.max(20, Math.min(terminalWidth - 1, 100));
  const height = Math.max(5, Math.min(terminalHeight - 5, 12));

  if (terminalWidth < 22 || terminalHeight < 12) return;

  const columns = makeColumns(width, height);
  let interrupted = false;
  const onSigint = () => { interrupted = true; };

  process.on('SIGINT', onSigint);
  process.stdout.write('\x1b[?25l');
  process.stdout.write('\x1b[2J\x1b[H');

  try {
    const endAt = Date.now() + Math.max(300, durationMs);
    while (!interrupted && Date.now() < endAt) {
      process.stdout.write(renderFrame(columns, width, height));
      await sleep(65);
    }
  } finally {
    process.removeListener('SIGINT', onSigint);
    process.stdout.write('\x1b[0m');
    process.stdout.write('\x1b[?25h');
    process.stdout.write('\x1b[2J\x1b[H');
  }
}

module.exports = { playMatrixRain };
