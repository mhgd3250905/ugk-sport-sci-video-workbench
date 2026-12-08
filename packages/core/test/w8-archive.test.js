/** W8：交付归档（纯本地打包 + sha256 校验）。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard } from '../src/storyboard.js'
import { PLATFORM_SPECS, buildArchive, renderArchiveReadme, sha256Of, verifyArchive } from '../src/archive.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

/** 造一个"已经有成片/混音/文案/分镜"的项目，避免跑 ffmpeg。 */
async function seedProject(root) {
  const project = Project.create({ projectsRoot: root, slug: 'wrist', title: '手腕训练', episode: 'EP.99' })
  await saveCopy(project, [
    { key: 'hook', text: '手腕一撑地|就咔咔响？', silent: null },
    { key: 'tag', text: '', silent: 2 },
  ])
  await saveStoryboard(project, [
    { scene: 'hook', copy: '手腕一撑地', picture: '特写', asset: 'hook-wrist', seconds: 2.5 },
  ])
  const out = join(project.dir, 'out')
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'test.mp4'), 'fake-mp4-bytes')
  writeFileSync(join(out, 'mix-zh.wav'), 'fake-wav')
  writeFileSync(join(out, 'mix-zh.meta.json'), JSON.stringify({ durationSeconds: 2.5, lufs: -14.2, truePeak: -1.5 }))
  writeFileSync(
    join(out, 'final.meta.json'),
    JSON.stringify({
      createdAt: '2026-12-08 14:00:00 +08:00',
      file: 'out/test.mp4',
      name: 'test.mp4',
      width: 1080,
      height: 1920,
      fps: 30,
      frames: 75,
      durationSeconds: 2.5,
      mode: 'placeholder-subtitles',
      mix: { lufs: -14.2, truePeak: -1.5 },
    }),
  )
  project.save()
  return project
}

test('buildArchive：打成包、manifest 带 sha256、阶段标已定', async () => {
  const root = makeTempDir('archive-build')
  try {
    const project = await seedProject(root)
    const result = await buildArchive(project, { lang: 'zh' })
    assert.ok(existsSync(result.dir))
    assert.equal(result.manifest.lang, 'zh')
    assert.ok(result.manifest.files.length >= 3, '成片/混音/文案至少 3 个文件')
    assert.ok(result.manifest.files.every((file) => /^[0-9a-f]{64}$/.test(file.sha256)), '每个文件都要有 sha256')
    assert.equal(project.stage('archive').state, 'done')
    assert.match(readFileSync(join(result.dir, 'README.md'), 'utf8'), /发布规格/)
    assert.match(renderArchiveReadme(result.manifest), /抖音/)
  } finally {
    cleanTempDir(root)
  }
})

test('buildArchive：重打包会新建目录，不覆盖旧包', async () => {
  const root = makeTempDir('archive-twice')
  try {
    const project = await seedProject(root)
    const first = await buildArchive(project)
    const second = await buildArchive(project)
    assert.notEqual(first.dir, second.dir, '时间戳不同 → 新目录')
    assert.ok(existsSync(first.dir) && existsSync(second.dir))
  } finally {
    cleanTempDir(root)
  }
})

test('verifyArchive：正常包通过；改一个字节就报 sha256-mismatch', async () => {
  const root = makeTempDir('archive-verify')
  try {
    const project = await seedProject(root)
    const result = await buildArchive(project)
    assert.equal(verifyArchive(result.dir).ok, true)

    const victim = result.manifest.files.find((file) => file.kind === 'final') ?? result.manifest.files[0]
    writeFileSync(join(result.dir, victim.name), 'tampered-bytes')
    const broken = verifyArchive(result.dir)
    assert.equal(broken.ok, false)
    assert.equal(broken.problems[0].reason, 'sha256-mismatch')
    assert.equal(broken.problems[0].name, victim.name)
  } finally {
    cleanTempDir(root)
  }
})

test('sha256Of / PLATFORM_SPECS：基础契约', () => {
  const root = makeTempDir('archive-sha')
  try {
    const file = join(root, 'a.txt')
    writeFileSync(file, 'hello')
    assert.equal(sha256Of(file), sha256Of(file))
    assert.notEqual(sha256Of(file), 'x'.repeat(64))
    assert.ok(PLATFORM_SPECS.length >= 3)
    assert.ok(PLATFORM_SPECS.every((spec) => spec.platform && spec.video && spec.cover && spec.title))
  } finally {
    cleanTempDir(root)
  }
})
