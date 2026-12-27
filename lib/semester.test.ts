import assert from 'node:assert/strict'
import { getDefaultSemester, resolveSemester } from './semester'

const DATES = ['2025-03-19', '2025-12-10', '2026-11-18']

// The year turns: stay on the last year with matches until the first score.
assert.equal(getDefaultSemester(DATES, '2026'), '2026')
assert.equal(getDefaultSemester(DATES, '2027'), '2026')
assert.equal(getDefaultSemester([...DATES, '2027-03-10'], '2027'), '2027')
assert.equal(getDefaultSemester([], '2027'), '2027')

assert.equal(resolveSemester(null, DATES, '2027'), '2026')
assert.equal(resolveSemester('2025', DATES, '2027'), '2025')
assert.equal(resolveSemester('all', DATES, '2027'), 'all')
// A year without matches falls back instead of opening an empty panel.
assert.equal(resolveSemester('2027', DATES, '2027'), '2026')
assert.equal(resolveSemester('lixo', DATES, '2026'), '2026')

console.log('semester tests passed')
