import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { PageProps } from '../components/Editor'
import { DayPlan, Warnings, dateLabel, type LogWork } from '../components/DayPlan'
import { buildView, recordWork, type PlanView } from '../planning'
import { localDate } from '../domain'
import { duration } from '../format'
import Overview from './Overview'

export default function Planning({ data, save, today, overview }: PageProps & { today: string, overview: boolean }) {
  const [offset, setOffset] = useState(0)
  let view: PlanView
  try {
    view = buildView(data, today, offset)
  } catch (reason) {
    return <p role="alert">{(reason as Error).message} Проверьте даты в разделе «Задания».</p>
  }
  const log: LogWork = (task, amount) => save(recordWork(data, task, amount, localDate()))
  if (overview) return <Overview view={view} log={log} />

  const range = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' })
    .formatRange(new Date(view.days[0].date + 'T12:00:00'), new Date(view.days[6].date + 'T12:00:00'))
  return (
    <div className="grid gap-4">
      <div className="week-controls card">
        <button aria-label="Предыдущая неделя" onClick={() => setOffset(offset - 1)}><ChevronLeft /></button>
        <h2 aria-live="polite" aria-atomic="true">{range}</h2>
        <button aria-label="Следующая неделя" onClick={() => setOffset(offset + 1)}><ChevronRight /></button>
        <button className="purple" onClick={() => setOffset(0)}>Текущая неделя</button>
      </div>
      <Warnings view={view} />
      {view.days.map(day => (
        <section key={day.date} className="card schedule-day" aria-current={day.date === today ? 'date' : undefined}>
          <div className="day-title">
            <h2><time dateTime={day.date}>{day.label}, {dateLabel(day.date)}</time></h2>
            {day.date === today && <strong>Сегодня</strong>}
          </div>
          {day.busy > 0 || day.date === today
            ? <DayPlan day={day} log={day.date === today ? log : undefined} />
            : <p>{day.date < today ? 'Нет записей работы' : day.limit ? 'Нет заданий' : 'Выходной'} · Лимит {duration(day.limit)}</p>}
        </section>
      ))}
    </div>
  )
}
