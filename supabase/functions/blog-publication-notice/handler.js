import { BLOG_MANAGER_ROLES, canManageBlog } from '../../../src/utils/blogAccess.js'

export function createPublicationNotice(db, secret) {
  return async request => {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    if (!secret || request.headers.get('x-blog-notice-secret') !== secret) return new Response(null, { status: 401 })
    try {
      const posts = await request.json()
      if (!Array.isArray(posts) || !posts.length || posts.length > 10 || posts.some(post =>
        !/^[a-f0-9-]{36}$/.test(post?.id || '') || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug) ||
        typeof post.title !== 'string' || !post.title.trim() || post.title.length > 1000 || !Number.isFinite(Date.parse(post.publishedAt))
      )) return new Response(null, { status: 400 })
      const { data, error } = await db.from('users').select('id,role,is_active,can_manage_blog,notification_enabled')
        .eq('is_active', true).in('role', BLOG_MANAGER_ROLES)
      if (error) throw error
      const managers = data.filter(canManageBlog)
      const rows = managers.flatMap(member => posts.map(post => ({
        user_id: member.id, type: 'blog_publication', title: '文章已发布',
        body: post.title + '\nhttps://chms1clc.org/blog/' + post.slug,
        dedupe_key: `blog-publication:${post.id}:${new Date(post.publishedAt).toISOString()}:${member.id}`,
      })))
      if (rows.length) {
        for (let offset = 0; offset < rows.length; offset += 100) {
          const { error } = await db.from('notifications').upsert(rows.slice(offset, offset + 100), { onConflict: 'dedupe_key', ignoreDuplicates: true })
          if (error) throw error
        }
        await queuePublicationPushes(db, managers, rows)
      }
      return Response.json({ delivered: true })
    } catch { return new Response(null, { status: 503 }) }
  }
}

async function queuePublicationPushes(db, managers, rows) {
  const optedIn = managers.filter(member => member.notification_enabled === true).map(member => member.id)
  for (let offset = 0; offset < optedIn.length; offset += 25) {
    const members = optedIn.slice(offset, offset + 25)
    const { data: devices, error } = await db.from('push_subscriptions').select('id,user_id')
      .in('user_id', members).eq('is_active', true)
    if (error) throw error
    if (!devices.length) continue
    const targets = new Map(rows.filter(row => members.includes(row.user_id))
      .map(row => [row.dedupe_key, row.body.split('\n').at(-1)]))
    const keys = [...targets.keys()]
    for (let start = 0; start < keys.length; start += 25) {
      const { data: alerts, error } = await db.from('notifications').select('id,user_id,dedupe_key')
        .in('dedupe_key', keys.slice(start, start + 25))
      if (error) throw error
      const jobs = alerts.flatMap(alert => devices.filter(device => device.user_id === alert.user_id)
        .map(device => ({ notification_id: alert.id, subscription_id: device.id, target_url: targets.get(alert.dedupe_key), next_attempt_at: new Date().toISOString() })))
      for (let job = 0; job < jobs.length; job += 100) {
        const { error } = await db.from('push_retry_jobs').upsert(jobs.slice(job, job + 100), { onConflict: 'notification_id,subscription_id', ignoreDuplicates: true })
        if (error) throw error
      }
    }
  }
}
