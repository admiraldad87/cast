import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

async function waitForStartup(child: ReturnType<typeof spawn>) {
  return new Promise<void>((resolve, reject) => {
    const timeout = globalThis.setTimeout(() => reject(new Error('Server startup timeout')), 30000);
    const onData = (chunk: Buffer) => {
      const msg = chunk.toString();
      process.stdout.write(msg);
      if (msg.includes('Server started successfully on port')) {
        clearTimeout(timeout);
        child.stdout?.off('data', onData);
        child.stderr?.off('data', onData);
        resolve();
      }
    };
    child.stdout?.on('data', onData);
    child.stderr?.on('data', onData);
  });
}

async function main() {
  const [command, commandArgs] = process.platform === 'win32'
    ? ['cmd', ['/c', 'npm', 'run', 'dev']]
    : ['npm', ['run', 'dev']];
  const server = spawn(command, commandArgs, {
    env: { ...process.env, NODE_ENV: 'development' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  try {
    await waitForStartup(server);
    await sleep(2000);
    const response = await fetch('http://localhost:5000/admin/api/reports');
    const body = await response.text();
    console.log('API status', response.status);
    console.log('API body:', body);
  } catch (error) {
    console.error('Failed to call API:', error);
  } finally {
    server.kill();
  }
}

main().catch((err) => {
  console.error('Script failed:', err);
  process.exit(1);
});
