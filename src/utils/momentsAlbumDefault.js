export function momentsAlbumDefault(records, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit' }).formatToParts(now)
  const year = Number(parts.find(part => part.type === 'year').value)
  const month = Number(parts.find(part => part.type === 'month').value)
  const years = [...new Set(records.map(record => Number(record.date.slice(0, 4))))].sort((a, b) => a - b)
  const available = records.some(record => Number(record.date.slice(0, 4)) === year && Number(record.date.slice(5, 7)) === month)
  return { year, month, years, autoOpen: available }
}
