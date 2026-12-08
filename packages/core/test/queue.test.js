/** 持久化队列：串行、超时、取消、崩溃恢复、续跑。 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { nowIso } from '../src/atomic.js'
import { resolveRoots } from '../src/env.js'
import { JOB_STATUS, Queue } from '../src/queue.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const NODE = process.execPath

function newQueue(dir) {
  const roots = resolveRoots({ projectsRoot: dir, cacheRoot: join(dir, 'cache') })
  return new Queue({ dir: join(dir, '.queue'), roots, heartbeatMs: 100, staleMs: 500 })
}

test('入队 → 执行成功 → 状态 completed，日志落盘', async () => {
  const root = makeTempDir('queue-ok')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '打招呼',
      command: { file: NODE, args: ['-e', "console.log('hi-from-job')"] },
    })
    assert.equal(job.status, JOB_STATUS.QUEUED)

    const outcome = await queue.runOnce()
    assert.equal(outcome.skipped, false)
    const done = queue.get(job.id)
    assert.equal(done.status, JOB_STATUS.COMPLETED)
    assert.equal(done.exitCode, 0)
    assert.ok(done.exitSummary.stdoutTail.includes('hi-from-job'))
    assert.ok(existsSync(done.logFile), '日志文件必须存在')
    assert.match(readFileSync(done.logFile, 'utf8'), /hi-from-job/)
  } finally {
    cleanTempDir(root)
  }
})

test('非零退出码 → failed，并记录错误摘要', async () => {
  const root = makeTempDir('queue-fail')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '故意失败',
      command: { file: NODE, args: ['-e', "console.error('boom'); process.exit(3)"] },
    })
    await queue.runOnce()
    const done = queue.get(job.id)
    assert.equal(done.status, JOB_STATUS.FAILED)
    assert.equal(done.exitCode, 3)
    assert.match(done.error, /boom|退出码 3/)
  } finally {
    cleanTempDir(root)
  }
})

test('超时 → failed 且 error 标明超时（不会永远挂着）', async () => {
  const root = makeTempDir('queue-timeout')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '睡很久',
      timeoutMs: 600,
      command: { file: NODE, args: ['-e', 'setTimeout(()=>{}, 60000)'] },
    })
    const startedAt = Date.now()
    await queue.runOnce()
    const done = queue.get(job.id)
    assert.equal(done.status, JOB_STATUS.FAILED)
    assert.match(done.error, /超时/)
    assert.ok(Date.now() - startedAt < 15000, '超时后必须及时返回')
  } finally {
    cleanTempDir(root)
  }
})

test('运行中取消 → cancelled', async () => {
  const root = makeTempDir('queue-cancel')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '跑着跑着取消',
      timeoutMs: 60000,
      command: { file: NODE, args: ['-e', 'setTimeout(()=>{}, 60000)'] },
    })
    const running = queue.runOnce()
    await waitUntil(() => queue.get(job.id)?.status === JOB_STATUS.RUNNING, 5000)
    queue.cancel(job.id)
    await running
    assert.equal(queue.get(job.id).status, JOB_STATUS.CANCELLED)
  } finally {
    cleanTempDir(root)
  }
})

test('全局串行：锁被占时第二个 runner 直接跳过', async () => {
  const root = makeTempDir('queue-lock')
  try {
    const queue = newQueue(root)
    assert.equal(queue.acquireLock(), true)
    try {
      const outcome = await queue.runOnce()
      assert.equal(outcome.skipped, true)
      assert.match(outcome.reason, /另一个 runner/)
    } finally {
      queue.releaseLock()
    }
  } finally {
    cleanTempDir(root)
  }
})

test('心跳过期 → recover 标成 interrupted，resume 后可再跑', async () => {
  const root = makeTempDir('queue-recover')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '假装被杀',
      command: { file: NODE, args: ['-e', "console.log('second-life')"] },
    })
    // 模拟"进程被杀"：状态是 running，但心跳停在 5 秒前
    queue.update(job.id, {
      status: JOB_STATUS.RUNNING,
      startedAt: new Date(Date.now() - 5000).toISOString(),
      heartbeatAt: new Date(Date.now() - 5000).toISOString(),
      attempts: 1,
    })

    const outcome = queue.recover()
    assert.deepEqual(outcome.recovered, [job.id])
    assert.deepEqual(outcome.resumed, [job.id], '默认应自动续跑')
    // 自动续跑后状态直接回到 queued（中间经历过 interrupted，resume 会清掉 error）
    const recoveredJob = queue.get(job.id)
    assert.equal(recoveredJob.status, JOB_STATUS.QUEUED)
    assert.equal(recoveredJob.attempts, 1, 'resume 不该自己加尝试次数')

    await queue.runOnce()
    assert.equal(queue.get(job.id).status, JOB_STATUS.COMPLETED)
    assert.equal(queue.get(job.id).attempts, 2)
  } finally {
    cleanTempDir(root)
  }
})

test('recover(autoResume:false)：只标 interrupted，等人工续跑', () => {
  const root = makeTempDir('queue-noresume')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({ label: '只标记', command: { file: NODE, args: ['-e', '0'] } })
    queue.update(job.id, {
      status: JOB_STATUS.RUNNING,
      startedAt: new Date(Date.now() - 30_000).toISOString(),
      heartbeatAt: new Date(Date.now() - 30_000).toISOString(),
      attempts: 1,
    })
    const outcome = queue.recover({ autoResume: false })
    assert.deepEqual(outcome.recovered, [job.id])
    assert.deepEqual(outcome.resumed, [])
    assert.equal(queue.get(job.id).status, JOB_STATUS.INTERRUPTED)
    assert.match(queue.get(job.id).error, /中断/)
  } finally {
    cleanTempDir(root)
  }
})

test('runOnce 自带自愈：崩溃留下的 running 任务不需要手动 recover 也能续跑', async () => {
  const root = makeTempDir('queue-selfheal')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '崩溃残留',
      command: { file: NODE, args: ['-e', "console.log('healed')"] },
    })
    queue.update(job.id, {
      status: JOB_STATUS.RUNNING,
      startedAt: new Date(Date.now() - 60_000).toISOString(),
      heartbeatAt: new Date(Date.now() - 60_000).toISOString(),
      attempts: 1,
    })

    // 不手动调用 recover，直接跑一个任务 —— 内部应该先自愈再把它跑掉
    const outcome = await queue.runOnce()
    assert.equal(outcome.skipped, false)
    assert.equal(outcome.job.id, job.id)
    assert.equal(queue.get(job.id).status, JOB_STATUS.COMPLETED)
    assert.equal(queue.get(job.id).attempts, 2)
  } finally {
    cleanTempDir(root)
  }
})

test('重试次数用尽的中断任务：只标 interrupted，不再自动续跑', async () => {
  const root = makeTempDir('queue-maxattempts')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({
      label: '反复崩',
      command: { file: NODE, args: ['-e', '0'] },
      maxAttempts: 2,
    })
    queue.update(job.id, {
      status: JOB_STATUS.RUNNING,
      startedAt: new Date(Date.now() - 60_000).toISOString(),
      heartbeatAt: new Date(Date.now() - 60_000).toISOString(),
      attempts: 2,
    })

    const outcome = queue.recover()
    assert.deepEqual(outcome.recovered, [job.id])
    assert.deepEqual(outcome.resumed, [], '达到上限不能再自动续跑')
    assert.equal(queue.get(job.id).status, JOB_STATUS.INTERRUPTED)
  } finally {
    cleanTempDir(root)
  }
})

test('心跳新鲜的任务不会被误判为中断', () => {
  const root = makeTempDir('queue-fresh')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({ label: '还在跑', command: { file: NODE, args: ['-e', '0'] } })
    queue.update(job.id, { status: JOB_STATUS.RUNNING, heartbeatAt: nowIso() })
    assert.deepEqual(queue.recover().recovered, [])
  } finally {
    cleanTempDir(root)
  }
})

test('attempts 达上限后拒绝 resume', () => {
  const root = makeTempDir('queue-max')
  try {
    const queue = newQueue(root)
    const job = queue.enqueue({ label: 'x', maxAttempts: 1, command: { file: NODE, args: ['-e', '0'] } })
    queue.update(job.id, { status: JOB_STATUS.FAILED, attempts: 1 })
    assert.throws(() => queue.resume(job.id), /上限/)
  } finally {
    cleanTempDir(root)
  }
})

test('队列索引 queue.json 与 summary 一致', async () => {
  const root = makeTempDir('queue-index')
  try {
    const queue = newQueue(root)
    queue.enqueue({ label: 'a', command: { file: NODE, args: ['-e', '0'] } })
    queue.enqueue({ label: 'b', command: { file: NODE, args: ['-e', 'raise'] } })
    await queue.drain({ max: 10 })

    const index = JSON.parse(readFileSync(join(root, '.queue', 'queue.json'), 'utf8'))
    assert.equal(index.total, 2)
    assert.equal(index.pending, 0)
    const summary = queue.summary()
    assert.equal(summary.total, 2)
    assert.equal(summary.counts.completed, 1)
    assert.equal(summary.counts.failed, 1)
  } finally {
    cleanTempDir(root)
  }
})

test('drain 一次跑完所有排队任务，且顺序先进先出', async () => {
  const root = makeTempDir('queue-drain')
  try {
    const queue = newQueue(root)
    const order = []
    for (const name of ['one', 'two', 'three']) {
      const job = queue.enqueue({
        label: name,
        command: { file: NODE, args: ['-e', `console.log('${name}')`] },
      })
      order.push(job.id)
    }
    const done = await queue.drain()
    assert.deepEqual(
      done.map((job) => job.id),
      order,
    )
    assert.ok(done.every((job) => job.status === JOB_STATUS.COMPLETED))
  } finally {
    cleanTempDir(root)
  }
})

test('seq 单调递增：同一毫秒入队也严格先进先出', () => {
  const root = makeTempDir('queue-seq')
  try {
    const queue = newQueue(root)
    // 连续入队（大概率落在同一毫秒），createdAt 可能完全相同
    const ids = ['a', 'b', 'c', 'd'].map(
      (label) => queue.enqueue({ label, command: { file: NODE, args: ['-e', '0'] } }).id,
    )
    const listed = queue.list()
    assert.deepEqual(
      listed.map((job) => job.id),
      ids,
      'list 必须按入队顺序返回',
    )
    assert.deepEqual(
      listed.map((job) => job.seq),
      [1, 2, 3, 4],
      'seq 必须严格递增',
    )
    // 索引里也带 seq，UI/CLI 排序同源
    const index = JSON.parse(readFileSync(join(root, '.queue', 'queue.json'), 'utf8'))
    assert.deepEqual(
      index.jobs.map((job) => job.seq),
      [1, 2, 3, 4],
    )
  } finally {
    cleanTempDir(root)
  }
})

test('seq 跨重启续号：从磁盘最大值 +1，且旧任务（无 seq）排在新任务之后', () => {
  const root = makeTempDir('queue-seq-restart')
  try {
    const first = newQueue(root)
    first.enqueue({ label: 'x', command: { file: NODE, args: ['-e', '0'] } })
    first.enqueue({ label: 'y', command: { file: NODE, args: ['-e', '0'] } })

    // 模拟"旧版本写下的任务"：没有 seq 字段
    const legacy = first.enqueue({ label: 'legacy', command: { file: NODE, args: ['-e', '0'] } })
    first.update(legacy.id, { seq: undefined })

    // 新进程（新 Queue 实例）读同一个目录
    const second = newQueue(root)
    const next = second.enqueue({ label: 'z', command: { file: NODE, args: ['-e', '0'] } })
    assert.equal(next.seq, 3, '应从盘上最大 seq(2) 续到 3')

    const listed = second.list()
    assert.equal(listed[listed.length - 1].id, legacy.id, '没有 seq 的旧任务排最后')
  } finally {
    cleanTempDir(root)
  }
})

async function waitUntil(predicate, timeoutMs) {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeoutMs) {
    if (predicate()) return true
    await new Promise((resolveWait) => setTimeout(resolveWait, 50))
  }
  throw new Error('等待条件超时')
}
