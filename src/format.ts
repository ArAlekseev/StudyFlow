export function duration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return rest + ' мин'
  return hours + ' ч' + (rest ? ' ' + rest + ' мин' : '')
}
