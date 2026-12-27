import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createPublicationNotice } from './handler.js'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
Deno.serve(createPublicationNotice(db, Deno.env.get('BLOG_PUBLICATION_NOTICE_SECRET')))
