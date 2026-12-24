import { useState } from 'react'
import { CirclePlus } from 'lucide-react'
import type { Task } from '../domain'
import type { DayView, PlanView } from '../planning'
import { Editor, minutes } from './Editor'

export function dateLabel(date: string) {
  return new Date(date + 'T12:00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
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
      <p>Занято {day.busy} из {day.limit} мин · Выполнено {day.done} мин · План {day.planned} мин</p>
      <div className="meter" aria-hidden="true">
        <span style={{ width: day.limit ? day.done / day.limit * 100 + '%' : '0%' }} />
        <span style={{ width: day.limit ? day.planned / day.limit * 100 + '%' : '0%' }} />
      </div>
      {day.allocations.map(item => (
        <div className="plan-row" key={item.task.id}>
          <TaskLabel {...item} />
          <span className="duration">{item.minutes} мин</span>
          {log && <button className="purple" title="Записать работу за сегодня"
            aria-label={'Записать работу: ' + item.task.name} onClick={() => setSelected(item)}>
            <CirclePlus size={18} />Записать
          </button>}
        </div>
      ))}
      {!day.allocations.length && <p className="mt-3">Нет запланированных заданий</p>}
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
      {view.overdue.map(({ task, subject, minutes }) => (
        <p key={task.id}><strong>Просрочено</strong> · {subject.name} · {task.name} · срок {dateLabel(task.deadline)} · осталось {minutes} мин</p>
      ))}
      {view.deficits.map(({ task, subject, minutes }) => (
        <p key={task.id}><strong>Дефицит времени</strong> · {subject.name} · {task.name} · до {dateLabel(task.deadline)} не хватает {minutes} мин</p>
      ))}
      <a href="#tasks">Перейти к заданиям →</a>
    </section>
  )
}
