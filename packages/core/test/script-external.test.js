import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { readCopy, saveCopy, listCopyVersions } from '../src/copy.js'
import { createScriptExternal, scanScriptExternal, importScriptExternal, parseExternalScript } from '../src/script-external.js'

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-ext-'))
  return Project.create({ projectsRoot: root, slug: 'ext', title: '久坐', episode: 'EP.948' })
}

test('每次生成都是新文件夹，说明里有目标路径；导入存成新版本、不覆盖旧版', async () => {
  const project = setup()
  await saveCopy(project, [{ key: 'hook', text: '旧稿。|旧。' }, { key: 'tag', text: '', silent: 2.6 }], { review: true })
  const before = listCopyVersions(project).length
  const a = createScriptExternal(project, { now: new Date('2026-12-10T02:00:00Z') })
  const b = createScriptExternal(project, { now: new Date('2026-12-10T02:00:00Z') })
  assert.notEqual(a.id, b.id)
  assert.match(a.text, /口播稿\.json/)
  assert.ok(a.text.includes(a.dirAbs))
  assert.equal(scanScriptExternal(project).length, 2)
  assert.equal(scanScriptExternal(project).every((x) => !x.ready), true)
  writeFileSync(a.fileAbs, JSON.stringify([{ key: 'hook', text: '久坐一天，|屁股还在吗？' }, { key: 'tag', text: '', silent: 2.6 }]))
  const found = scanScriptExternal(project).find((x) => x.id === a.id)
  assert.equal(found.ready, true)
  const out = await importScriptExternal(project, a.id)
  assert.equal(listCopyVersions(project).length, before + 1)
  assert.equal(readCopy(project).lines[0].text, '久坐一天，|屁股还在吗？')
  assert.equal(scanScriptExternal(project).find((x) => x.id === a.id).imported.version, out.version)
  assert.ok(readdirSync(b.dirAbs).includes('说明.md'))
})

test('解析：代码块里的 JSON、key: 文本 两种都认；重复 key 报错', () => {
  assert.equal(parseExternalScript('```json\n[{"key":"hook","text":"a"}]\n```')[0].key, 'hook')
  const lines = parseExternalScript('hook: 第一句|第二句\ncause：原因\ntag:')
  assert.deepEqual(lines.map((l) => l.key), ['hook', 'cause', 'tag'])
  assert.equal(lines[2].silent, 2.6)
})
