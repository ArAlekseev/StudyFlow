import { useState } from 'react'
import { CalendarClock, CircleCheck, CirclePlus, Clock3, TimerOff } from 'lucide-react'
import { duration } from '../format'
import type { Task } from '../domain'
import type { DayView, PlanView } from '../planning'
import { Editor, minutes } from './Editor'

export function dateLabel(date: string, today = date) {
  return new Date(date + 'T12:00:00').toLocaleDateString('ru-RU', {
    day: 'numeric', month: 'short', year: date.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
  })
}

export function TaskLabel({ task, subject }: PlanView['upcoming'][number]) {
  return (
    <div className="min-w-0 flex-1">
      <strong className="font-semibold">{task.name}</strong>
      <p><span className="dot" style={{ backgroundColor: subject.color }} />{subject.name}</p>
    </div>
  )
}

export type LogWork = (task: Task, amount: number) => void

export function DayPlan({ day, log }: { day: DayView, log?: LogWork }) {
  const [selected, setSelected] = useState<DayView['allocations'][number]>()
  return (
    <div className="day-plan">
      <div className="daily-total">
        <span>Занято <strong>{duration(day.busy)}</strong> из {duration(day.limit)}</span>
        {day.busy > day.limit && <strong>Сверх лимита {duration(day.busy - day.limit)}</strong>}
      </div>
      <div className="meter" aria-hidden="true">
        <span style={{ width: day.done ? Math.min(100, day.done / day.limit * 100) + '%' : '0%' }} />
        <span className={day.done && day.planned ? 'separated' : undefined}
          style={{ width: day.limit ? day.planned / day.limit * 100 + '%' : '0%' }} />
      </div>
      <dl className="load-values" aria-live={log ? 'polite' : undefined} aria-atomic="true">
        <div className="actual"><dt><CircleCheck size={15} />Выполнено</dt><dd>{duration(day.done)}</dd></div>
        <div className="planned"><dt><CalendarClock size={15} />В плане</dt><dd>{duration(day.planned)}</dd></div>
        <div><dt>Свободно</dt><dd>{duration(day.free)}</dd></div>
      </dl>
      {day.allocations.map(item => (
        <div className="plan-row" key={item.task.id}>
          <TaskLabel {...item} />
          <span className="duration">{duration(item.minutes)}</span>
          {log && <button className="purple" title="Записать работу за сегодня"
            aria-label={'Записать работу: ' + item.task.name} onClick={() => setSelected(item)}>
            <CirclePlus size={18} />Записать
          </button>}
        </div>
      ))}
      {!day.allocations.length && log && <p className="mt-3">
        {!day.limit ? 'На сегодня нет доступного времени.' : 'На сегодня больше нет заданий в плане.'}
      </p>}
      {selected && log && <Editor title="Работа за сегодня" close={() => setSelected(undefined)}
        submit={form => log(selected.task, minutes(form.get('minutes')))}>
        <TaskLabel {...selected} />
        <label>Выполнено, мин
          <input required type="number" min="1" name="minutes" defaultValue={selected.minutes} />
        </label>
        <p>Исправить запись можно в разделе «Задания».</p>
      </Editor>}
    </div>
  )
}

export function Warnings({ view }: { view: PlanView }) {
  if (!view.overdue.length && !view.deficits.length) return null
  return (
    <section className="card warnings" aria-label="Предупреждения">
      {!!view.overdue.length && <div className="notice overdue">
        <h2><TimerOff size={19} />Срок прошёл</h2>
        {view.overdue.map(({ task, subject, minutes }) => (
          <div key={task.id}>
            <strong>{task.name}</strong> · {subject.name}
            <p>Срок — {dateLabel(task.deadline, view.today)}. Осталось {duration(minutes)}.</p>
          </div>
        ))}
        <p>Чтобы вернуть работу в план, <a href="#tasks">измените срок задания</a>.</p>
      </div>}
      {!!view.deficits.length && <div className="notice deficit">
        <h2><Clock3 size={19} />Дефицит времени</h2>
        {view.deficits.map(({ task, subject, minutes, scheduled, left }) => (
          <div key={task.id}>
            <strong>{task.name}</strong> · {subject.name}
            <p>До {dateLabel(task.deadline, view.today)} включительно в план помещается {duration(scheduled)} из {duration(left)}.
              {' '}<strong>Не хватает {duration(minutes)}.</strong></p>
          </div>
        ))}
        <p><a href="#settings">Добавьте время</a> до дедлайна или <a href="#tasks">измените срок</a>.</p>
      </div>}
    </section>
  )
}
