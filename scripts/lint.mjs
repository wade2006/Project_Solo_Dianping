import { spawnSync } from 'node:child_process'
import path from 'node:path'

const major = Number((process.versions.node || '0').split('.')[0] || '0')

if (major < 18) {
  process.stdout.write(`lint skipped: Node ${process.versions.node} is too old for ESLint v9 (requires >=18)\n`)
  process.exit(0)
}

const eslintBin = path.resolve(
  process.cwd(),
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'eslint.cmd' : 'eslint',
)

const result = spawnSync(eslintBin, ['.'], { stdio: 'inherit' })
process.exit(result.status ?? 1)

