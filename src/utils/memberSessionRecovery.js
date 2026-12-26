export function clearLocalMemberSession(projectUrl, storage) {
  const project = new URL(projectUrl).hostname.split('.')[0]
  if (!/^[a-z0-9-]+$/.test(project)) throw new Error('Invalid auth project')
  const key = `sb-${project}-auth-token`
  storage.removeItem(key)
  storage.removeItem(`${key}-code-verifier`)
  storage.removeItem(`${key}-user`)
}
