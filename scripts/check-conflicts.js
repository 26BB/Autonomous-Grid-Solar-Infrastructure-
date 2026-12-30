import { execSync } from 'node:child_process';

const marker = String.fromCharCode(60).repeat(7) + '|' + '='.repeat(7) + '|' + String.fromCharCode(62).repeat(7);

try {
  const out = execSync('git grep -nE "' + marker + '" -- src/ public/ scripts/ index.html', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim();
  if (out) {
    console.error('\n❌ Build Failed: Unresolved git conflict markers found in source code:');
    console.error(out);
    process.exit(1);
  }
} catch (err) {
  const stderr = err && err.stderr ? String(err.stderr).trim() : '';
  if (err && err.status === 1 && !stderr) {
    console.log('✓ Conflict check passed: 0 merge markers found.');
    process.exit(0);
  }
  console.error('\n❌ Conflict check failed unexpectedly:', stderr || (err && err.message ? err.message : err));
  process.exit(1);
}
