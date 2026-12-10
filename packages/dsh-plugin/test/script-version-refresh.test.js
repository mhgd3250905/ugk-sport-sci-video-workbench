import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setCurrentVersion } from '../client-src/api.js'
import { readScriptVersions } from '../client-src/lib/script-versions.js'

const slug = 'script-refresh-fixture'
const root = `/video-workbench/projects/${slug}`
const old = { id: 'v001', note: '初稿' }
const session = { id: 'v002', note: '开场缩短：DSH 会话改稿，保留片尾' }

async function useCopyFixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'vwb-script-refresh-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const file = join(dir, 'copy.json')
  const save = (current, versions) => writeFile(file, JSON.stringify({ copy: { version: current }, versions }))
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([init.method, url])
    const payload = JSON.parse(await readFile(file, 'utf8'))
    if (init.method === 'GET' && url === `${root}/copy`) return Response.json({ ok: true, ...payload })
    if (init.method === 'POST' && url === `${root}/versions`) {
      const { stage, version } = JSON.parse(init.body)
      assert.equal(stage, 'copy')
      assert.ok(payload.versions.some((entry) => entry.id === version))
      await save(version, payload.versions)
      return Response.json({ ok: true, stage, current: version })
    }
    throw new Error(`unexpected route: ${init.method} ${url}`)
  })
  await save(old.id, [old])
  return { save, calls }
}

test('刷新从现有 copy 接口重读新版本和会话标记，旧版仍可切换', async (t) => {
  const { save, calls } = await useCopyFixture(t)
  const first = await readScriptVersions(slug)
  assert.deepEqual(first, { current: old.id, versions: [{ ...old, badge: '' }] })

  await save(session.id, [session, old])
  const refreshed = await readScriptVersions(slug)
  assert.deepEqual(refreshed, {
    current: session.id,
    versions: [{ ...session, badge: '会话' }, { ...old, badge: '' }],
  })
  assert.deepEqual(calls, [['GET', `${root}/copy`], ['GET', `${root}/copy`]])

  await setCurrentVersion(slug, 'copy', old.id)
  const restored = await readScriptVersions(slug)
  assert.equal(restored.current, old.id)
  assert.deepEqual(restored.versions, refreshed.versions)

  await setCurrentVersion(slug, 'copy', session.id)
  assert.deepEqual(await readScriptVersions(slug), refreshed)
})
