import { spawn } from 'node:child_process';

export async function localNextServer(port, environment = {}) {
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', String(port)], { env: { ...process.env, NEXT_DIST_DIR: process.env.NEXT_DIST_DIR || '.next', ...environment }, stdio: ['ignore', 'pipe', 'pipe'] });
  const stop = async () => { if (child.exitCode === null) { child.kill('SIGTERM'); await new Promise(resolve => child.once('exit', resolve)); } };
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Local Next test server timed out')), 30000);
      let output = '';
      const capture = chunk => { output = (output + chunk.toString()).slice(-4000); if (output.includes('Ready in')) { clearTimeout(timer); resolve(); } };
      child.stdout.on('data', capture);
      child.stderr.on('data', capture);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', code => { clearTimeout(timer); reject(new Error('Local Next server exited before readiness: ' + code)); });
    });
    return { base: 'http://127.0.0.1:' + port, stop };
  } catch (error) { await stop(); throw error; }
}
