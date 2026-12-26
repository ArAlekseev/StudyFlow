import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DayView } from '../planning'
import { duration } from '../format'

const series = [
  { key: 'done', name: 'Выполнено', color: '#087967' },
  { key: 'planned', name: 'В плане', color: '#6954db' },
  { key: 'free', name: 'Свободно', color: '#dce0ee' },
]

export default function LoadChart({ days }: { days: DayView[] }) {
  return (
    <section className="card p-5 min-w-0">
      <h2>Загрузка текущей недели</h2>
      <div className="sr-only">
        <table>
          <caption>Загрузка по дням недели</caption>
          <thead><tr><th>Дата</th>{series.map(s => <th key={s.key}>{s.name}</th>)}</tr></thead>
          <tbody>{days.map(day => <tr key={day.date}>
            <th scope="row">{day.label}, {day.date.split('-').reverse().join('.')}</th>
            <td>{duration(day.done)}</td><td>{duration(day.planned)}</td><td>{duration(day.free)}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3 text-sm my-4">
        {series.map(s => <span key={s.key}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
      </div>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={days} maxBarSize={40}>
          <CartesianGrid vertical={false} stroke="#ebeef6" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={13} interval={0} />
          <YAxis width={62} tickLine={false} axisLine={false} fontSize={12} allowDecimals={false}
            tickFormatter={duration} />
          <Tooltip cursor={{ fill: '#f7f8fc' }} itemStyle={{ color: '#1c233a' }}
            formatter={value => duration(Number(value))} />
          {series.map(s => <Bar key={s.key} dataKey={s.key} stackId="minutes" name={s.name}
            fill={s.color} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
