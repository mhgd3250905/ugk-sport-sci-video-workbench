/** 版本留档：永不覆盖、指针可切、磁盘缺记录也能续号。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import {
  createVersion,
  currentVersionDir,
  importVersion,
  listVersionIds,
  nextVersionId,
  setCurrent,
  versionReport,
} from '../src/versions.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('连续三次产出得到 v001 / v002 / v003，旧内容不被覆盖', async () => {
  const root = makeTempDir('versions-basic')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })

    const first = await createVersion(project, 'copy', (dir) => {
      writeFileSync(join(dir, 'lines.json'), JSON.stringify({ v: 1 }), 'utf8')
    })
    const second = await createVersion(project, 'copy', (dir) => {
      writeFileSync(join(dir, 'lines.json'), JSON.stringify({ v: 2 }), 'utf8')
    })
    const third = await createVersion(project, 'copy', (dir) => {
      writeFileSync(join(dir, 'lines.json'), JSON.stringify({ v: 3 }), 'utf8')
    })

    assert.equal(first.id, 'v001')
    assert.equal(second.id, 'v002')
    assert.equal(third.id, 'v003')
    assert.deepEqual(listVersionIds(project, 'copy'), ['v001', 'v002', 'v003'])

    // 旧版本内容仍在，且各不相同
    for (const id of ['v001', 'v002', 'v003']) {
      const file = join(project.dir, 'stages', 'copy', id, 'lines.json')
      assert.ok(existsSync(file), `缺 ${id}`)
    }
    assert.equal(JSON.parse(readFileSync(join(first.dir, 'lines.json'), 'utf8')).v, 1)
    assert.equal(JSON.parse(readFileSync(join(third.dir, 'lines.json'), 'utf8')).v, 3)

    // 指针默认指向最新
    assert.equal(project.stage('copy').version, 'v003')
    assert.equal(project.data.currentVersion.copy, 'v003')
    assert.equal(currentVersionDir(project, 'copy'), join(project.dir, 'stages', 'copy', 'v003'))
  } finally {
    cleanTempDir(root)
  }
})

test('setCurrent 只挪指针，不动文件', async () => {
  const root = makeTempDir('versions-pointer')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await createVersion(project, 'copy', (dir) => writeFileSync(join(dir, 'a.txt'), 'one'))
    const second = await createVersion(project, 'copy', (dir) => writeFileSync(join(dir, 'a.txt'), 'two'))

    setCurrent(project, 'copy', 'v001')
    assert.equal(project.stage('copy').version, 'v001')
    assert.ok(existsSync(join(second.dir, 'a.txt')), 'v002 目录必须还在')

    assert.throws(() => setCurrent(project, 'copy', 'v999'), /版本不存在/)
  } finally {
    cleanTempDir(root)
  }
})

test('nextVersionId 以磁盘为准：手工塞进 v007 后下一个是 v008', async () => {
  const root = makeTempDir('versions-disk')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await createVersion(project, 'copy', () => {})
    mkdirSync(join(project.dir, 'stages', 'copy', 'v007'), { recursive: true })
    assert.equal(nextVersionId(project, 'copy'), 'v008')
  } finally {
    cleanTempDir(root)
  }
})

test('importVersion 把外部目录整包复制成一个新版本', async () => {
  const root = makeTempDir('versions-import')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const source = join(root, 'external')
    mkdirSync(join(source, 'lines'), { recursive: true })
    writeFileSync(join(source, 'lines', 'zh.json'), '[]', 'utf8')
    writeFileSync(join(source, 'skip.bin'), 'x', 'utf8')

    const version = await importVersion(project, 'copy', source, {
      include: (rel) => rel === '' || rel.startsWith('lines/'),
    })
    assert.equal(version.id, 'v001')
    assert.ok(existsSync(join(version.dir, 'lines', 'zh.json')))
    assert.ok(!existsSync(join(version.dir, 'skip.bin')), 'include 之外的必须不被复制')
  } finally {
    cleanTempDir(root)
  }
})

test('versionReport 报出每个版本的文件数与大小', async () => {
  const root = makeTempDir('versions-report')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await createVersion(project, 'copy', (dir) => writeFileSync(join(dir, 'a.txt'), 'x'.repeat(100)))
    await createVersion(project, 'copy', (dir) => writeFileSync(join(dir, 'b.txt'), 'y'.repeat(50)))
    const report = versionReport(project, 'copy')
    assert.equal(report.length, 2)
    assert.equal(report[0].files, 1)
    assert.ok(report[0].bytes >= 100)
    assert.equal(report[1].current, true)
  } finally {
    cleanTempDir(root)
  }
})
