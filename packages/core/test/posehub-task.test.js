import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPoseHubTask, listPoseHubTasks, episodeTag } from '../src/posehub-task.js'

const list = {
  project: { dir: '/p', episode: 'EP.947', title: '久坐' },
  inboxDir: '/p/materials/inbox', inboxRel: 'materials/inbox', fps: 30, only: null,
  shots: [{ index: 2, key: 'cause', seconds: 8, frames: 240, picture: '侧面坐姿', voice: '久坐', poseHubHint: '', inboxDir: '/p/materials/inbox', files: { rgbAlpha: 'cause.rgb-alpha.mp4', keypoints: 'cause.kp.json', video: 'cause.mp4', still: 'cause.png' }, recommended: '/p/materials/inbox/cause.rgb-alpha.mp4', statusLabel: '缺素材', delivered: null }],
}

test('任务书：基于 PoseHub 已有素材、独立分支、不改已有东西', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ph-'))
  const project = { dir, slug: 'ep947', data: { episode: 'EP.947', title: '久坐' } }
  assert.equal(episodeTag(project), 'ep947')
  const made = createPoseHubTask(project, list, { poseHubDir: 'E:/AII-3D/3D-Pose-Hub', now: new Date('2026-12-10T06:00:00Z') })
  assert.ok(existsSync(made.file))
  const text = readFileSync(made.file, 'utf8')
  assert.match(text, /基于 PoseHub 项目里已有的动作素材/)
  assert.match(text, /已有文件一个都不改/)
  assert.match(text, /git -C ".*" worktree add/)
  assert.match(text, /-video\/ep947-20261210-140000`（素材专用目录/)
  assert.ok(made.branch.startsWith('video/ep947-20261210-140000'))
  assert.match(text, /video-assets\/ep947/)
  assert.match(text, /不合并 main/)
  assert.match(text, /@cause/)
  assert.deepEqual(listPoseHubTasks(project).map((t) => t.keys), [['cause']])
})
