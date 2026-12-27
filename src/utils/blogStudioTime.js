const malaysiaTime = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function blogStudioTime(value) {
  return value && Number.isFinite(Date.parse(value)) ? malaysiaTime.format(new Date(value)) : '-'
}
