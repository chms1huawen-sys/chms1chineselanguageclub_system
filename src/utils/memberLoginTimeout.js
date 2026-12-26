export const LOGIN_TIMEOUT_MS = 12000

// Abort password requests rather than letting a timed-out request sign in later.
export function memberAuthFetch(projectUrl, request = globalThis.fetch, timeoutMs = LOGIN_TIMEOUT_MS) {
  const endpoint = new URL('/auth/v1/token', projectUrl)
  return (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url ?? input.href)
    if (url.origin !== endpoint.origin || url.pathname !== endpoint.pathname || url.searchParams.get('grant_type') !== 'password') return request(input, init)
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
