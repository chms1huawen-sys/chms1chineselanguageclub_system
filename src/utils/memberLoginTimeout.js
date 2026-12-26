export const LOGIN_TIMEOUT_MS = 12000

// Bound password submission and explicit user verification without changing refresh behavior.
export function memberAuthFetch(projectUrl, request = globalThis.fetch, timeoutMs = LOGIN_TIMEOUT_MS) {
  const endpoint = new URL('/auth/v1/token', projectUrl)
  return (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input.href)
    const password = url.pathname === endpoint.pathname && url.searchParams.get('grant_type') === 'password'
    const verifyUser = url.pathname === '/auth/v1/user' && (init?.method ?? input?.method ?? 'GET') === 'GET'
    if (url.origin !== endpoint.origin || (!password && !verifyUser)) return request(input, init)
    const timeout = AbortSignal.timeout(timeoutMs)
    const original = init?.signal ?? input?.signal
    return request(input, { ...init, signal: original ? AbortSignal.any([original, timeout]) : timeout })
  }
}

export async function readLoginProfile(query, timeoutMs = LOGIN_TIMEOUT_MS) {
  const controller = new AbortController()
  let timer
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error('LOGIN_PROFILE_TIMEOUT'))
      controller.abort()
    }, timeoutMs)
  })
  try { return await Promise.race([deadline, query.abortSignal(controller.signal).single()]) }
  finally { clearTimeout(timer) }
}
