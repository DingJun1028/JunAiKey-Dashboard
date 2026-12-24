import { execSync } from 'node:child_process';

const steps = [
  { name: 'TypeScript strict typecheck', cmd: 'npm run typecheck' },
  { name: 'Vitest unit + boundary tests', cmd: 'npm run test' },
  { name: 'Tailwind CSS production build', cmd: 'npm run build:css' },
  { name: 'Vite React production build', cmd: 'npm run build:react' },
  { name: 'Schema baseline export', cmd: 'npm run schema:baseline' },
  { name: 'Schema current export', cmd: 'npm run schema:export' },
  { name: 'Schema backward-compat gate', cmd: 'npm run schema:check' },
];

let failed = 0;
console.log('\n=== esggo-sync-worker verify-all ===\n');
for (const step of steps) {
  process.stdout.write(`[RUN] ${step.name} ... `);
  try {
    execSync(step.cmd, { stdio: 'pipe' });
    console.log('PASS');
  } catch (err) {
    failed += 1;
    console.log('FAIL');
    const out = (err.stdout?.toString() ?? '') + (err.stderr?.toString() ?? '');
    console.log(out.slice(0, 500));
  }
}
console.log(`\nResult: ${steps.length - failed}/${steps.length} passed${failed ? ' — FAIL' : ' — OK'}\n`);
process.exit(failed ? 1 : 0);
