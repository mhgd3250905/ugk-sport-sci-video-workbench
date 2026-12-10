import { getCopy } from '../api.js'

/** 从口播接口重读磁盘：最新版本在前，当前版本由项目指针决定。 */
export async function readScriptVersions(slug) {
  const { copy, versions } = await getCopy(slug)
  return {
    current: copy?.version ?? null,
    versions: (versions ?? []).map(({ id, note }) => ({
      id,
      note: note ?? '',
      badge: note?.includes('DSH 会话改稿') ? '会话' : '',
    })),
  }
}
