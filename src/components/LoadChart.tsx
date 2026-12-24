import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DayView } from '../planning'

const series = [
  { key: 'done', name: 'Выполнено', color: '#179d8d' },
  { key: 'planned', name: 'План', color: '#6954db' },
  { key: 'free', name: 'Свободно', color: '#e4e6f4' },
]

export default function LoadChart({ days }: { days: DayView[] }) {
  return (
    <section className="card p-5 min-w-0">
      <h2>Загрузка текущей недели, мин</h2>
      <div className="flex flex-wrap gap-3 text-sm my-4">
        {series.map(s => <span key={s.key}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={days} maxBarSize={40}>
          <CartesianGrid vertical={false} stroke="#ebeef6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={13} />
          <YAxis width={38} tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
          <Tooltip cursor={{ fill: '#f7f8fc' }} />
          {series.map(s => <Bar key={s.key} dataKey={s.key} stackId="minutes" name={s.name}
            fill={s.color} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
