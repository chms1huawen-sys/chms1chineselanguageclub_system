import test from 'node:test'
import assert from 'node:assert/strict'
import { currentLeaveSummary, currentLeaveTermStart, leaveTermQuery } from '../src/utils/leaveTerm.js'

const start = '2026-12-27T04:00:00.123456Z'
const response = (startAt, leaves) => ({
  from(table) {
    let rows = [...leaves]
    let limit = Infinity
    const query = {
      select() { return this },
      eq() { return this },
      order() { return this },
      limit(value) { limit = value; return this },
      maybeSingle() { return { data: startAt ? { created_at: startAt } : null } },
      lt(key, value) { rows = rows.filter(row => row[key] < value); return this },
      gte(key, value) { rows = rows.filter(row => row[key] >= value); return this },
      then(resolve) {
        assert.equal(table, 'leave_applications')
        resolve({ data: rows.slice(0, limit), count: rows.length })
      },
    }
    return query
  },
})

test('cutover separates submissions even on the same day; the dashboard totals only the new term', async () => {
  const old = { created_at: '2026-12-27T04:00:00.123455Z' }
  const newRows = Array.from({ length: 8 }, () => ({ created_at: start }))
  const db = response(start, [old, ...newRows])
  assert.equal(await currentLeaveTermStart(db), start)
  assert.deepEqual((await leaveTermQuery(db.from('leave_applications'), start, true)).data, [old])
  assert.deepEqual(await currentLeaveSummary(db), { data: newRows.slice(0, 5), count: 8 })
  assert.deepEqual(await currentLeaveSummary(response(start, [old])), { data: [], count: 0 })
})

test('missing roster never treats old leave records as current', async () => {
  const old = { created_at: start }
  const db = response(null, [old])
  assert.equal(leaveTermQuery(db.from('leave_applications'), null), null)
  assert.deepEqual((await leaveTermQuery(db.from('leave_applications'), null, true)).data, [old])
  assert.deepEqual(await currentLeaveSummary(db), { data: [], count: null })
})
