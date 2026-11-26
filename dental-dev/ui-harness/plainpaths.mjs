import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../../dental-crew/ui/src/shared.tsx', import.meta.url), 'utf8')
const body = src.slice(src.indexOf('const base = '), src.indexOf('export function ErrText('))
const fn = new Function(body.replace(/: string/g, '').replace('export function', 'function') + '; return plainPaths')()
const cases = [['From `test-data/manifest.json` x', 'From manifest.json x'], ['see `docs/CONTRACT.md`', 'see CONTRACT.md'],
  ['`./docs/a.md` y', 'a.md y'], ['`~/docs/a.md`', 'a.md'], ['`/Users/x/dental-crew/docs/a.md`', 'a.md'], ['`docs\\a.md`', 'a.md'],
  ['mydocs/a.md', 'mydocs/a.md'], ['https://github.com/z/r/blob/main/docs/a.md', 'https://github.com/z/r/blob/main/docs/a.md'],
  ['[docs/a.md](https://e.com/docs/a.md)', '[a.md](https://e.com/docs/a.md)'], ['From dental-crew/reports/batch/SUMMARY.md (one', 'From SUMMARY.md (one'],
  ['`code x`', '`code x`'], ['`https://e.com/a/b`', '`https://e.com/a/b`']]
let bad = 0
for (const [i, want] of cases) { const got = fn(i); if (got !== want) { bad++; console.log('FAIL', JSON.stringify(i), '->', JSON.stringify(got)) } }
console.log('plainPaths cases', cases.length, 'fail', bad)
