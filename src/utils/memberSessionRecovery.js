function memberSessionKey(projectUrl) {
  const project = new URL(projectUrl).hostname.split('.')[0]
  if (!/^[a-z0-9-]+$/.test(project)) throw new Error('Invalid auth project')
  return `sb-${project}-auth-token`
}

export function readStoredMemberSession(projectUrl, browserWindow) {
  try {
    const session = JSON.parse(browserWindow.localStorage.getItem(memberSessionKey(projectUrl)))
    if (typeof session?.access_token === 'string' && session.access_token &&
        typeof session?.refresh_token === 'string' && session.refresh_token &&
        Number.isFinite(session.expires_at) && typeof session.user?.id === 'string' && session.user.id) return session
  } catch { /* The auth SDK still handles unavailable or malformed browser storage. */ }
  return null
}

export function clearLocalMemberSession(projectUrl, storage) {
  const key = memberSessionKey(projectUrl)
  storage.removeItem(key)
  storage.removeItem(`${key}-code-verifier`)
  storage.removeItem(`${key}-user`)
}
