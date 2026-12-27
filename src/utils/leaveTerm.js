export async function currentLeaveTermStart(db) {
  const { data, error } = await db.from('teams').select('created_at')
    .eq('type', 'board').eq('is_archived', false)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  if (error) throw error
  return data?.created_at ?? null
}

export function leaveTermQuery(query, start, history = false) {
  if (!start) return history ? query : null
  return history ? query.lt('created_at', start) : query.gte('created_at', start)
}

export async function currentLeaveSummary(db) {
  try {
    const start = await currentLeaveTermStart(db)
    if (!start) return { data: [], count: null }
    return await leaveTermQuery(db.from('leave_applications').select('*', { count: 'exact' }), start)
      .order('created_at', { ascending: false }).limit(5)
  } catch (error) {
    return { data: [], count: null, error }
  }
}
