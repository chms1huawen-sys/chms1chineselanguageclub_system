import { createClient } from '@supabase/supabase-js'
import { memberAuthFetch, readLoginProfile } from './utils/memberLoginTimeout'
import { MEMBER_PROFILE_FIELDS } from './utils/memberProfile'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase URL or Anon Key is missing. Make sure to define VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, { global: { fetch: memberAuthFetch(supabaseUrl) } })

export function readMemberProfile(session) {
  // This read already has a session; do not wait on the shared client's auth lock again.
  const client = createClient(supabaseUrl, supabaseAnonKey, { accessToken: () => session.access_token })
  return readLoginProfile(client.from('users').select(MEMBER_PROFILE_FIELDS).eq('id', session.user.id))
}
