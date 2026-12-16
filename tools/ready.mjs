// Runs before `npm run dev`, so that `npm run dev` is the only command a new player needs.
// Plain JavaScript on purpose: it has to run, and say something useful, on any old Node.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const NEED = [22, 12];
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < NEED[0] || (major === NEED[0] && minor < NEED[1])) {
  console.error(`
  Shorting Doomsday needs Node ${NEED.join('.')} or newer. This computer is using Node ${process.versions.node}.

  Install the LTS version from https://nodejs.org, open a new terminal, and run \`npm run dev\` again.
  (If you use nvm: \`nvm install\` then \`nvm use\`. The project's .nvmrc says which version.)
`);
  process.exit(1);
}

const npm = (args) => spawnSync('npm', args, { stdio: 'inherit', shell: true }).status === 0;
const works = async () => {
  try {
    await import('vite');
    return true;
  } catch {
    return false;
  }
};

if (!existsSync('node_modules/.package-lock.json')) {
  console.log('\n  First run: installing what the game needs. This happens once.\n');
  if (!npm(['ci'])) process.exit(1);
} else if (!(await works())) {
  // Usually packages installed by another Node, or on another system (Windows and WSL share folders).
  console.log('\n  The installed packages do not work on this computer. Reinstalling them.\n');
  if (!npm(['ci'])) process.exit(1);
}
