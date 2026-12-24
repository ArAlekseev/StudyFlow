import { completed, localDate, saveTask, type StudyData, type Task } from './domain'
import { buildSchedule, compareTasks, dailyLimit, type TaskMinutes } from './scheduler'

export function shiftDate(date: string, days: number) {
  const cursor = new Date(date + 'T12:00:00')
  cursor.setDate(cursor.getDate() + days)
  return localDate(cursor)
}

export function recordWork(data: StudyData, task: Task, minutes: number, today: string) {
  if (!Number.isSafeInteger(minutes) || minutes < 1) {
    throw new Error('Введите целое число минут больше нуля.')
  }
  return saveTask(data, { ...task, work: [...task.work, { date: today, minutes }] }, today)
}

export function buildView(data: StudyData, today: string, weekOffset = 0) {
  const plan = buildSchedule(data.tasks, data, today)
  const subjects = new Map(data.subjects.map(s => [s.id, s]))
  const tasks = new Map(data.tasks.map(task => [task.id, task]))
  const logged = new Map<string, number>()
  const active: Task[] = []
  let remaining = 0
  for (const task of data.tasks) {
    for (const entry of task.work) {
      logged.set(entry.date, (logged.get(entry.date) ?? 0) + entry.minutes)
    }
    const left = task.estimate - completed(task)
    if (left > 0) {
      active.push(task)
      remaining += left
    }
  }

  function describe(task: Task) {
    return { task, subject: subjects.get(task.subjectId)! }
  }
  function detail({ taskId, minutes }: TaskMinutes) {
    return { ...describe(tasks.get(taskId)!), minutes }
  }

  const mondayIndex = (new Date(today + 'T12:00:00').getDay() + 6) % 7
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, weekOffset * 7 - mondayIndex + index)
    const day = new Date(date + 'T12:00:00')
    const limit = dailyLimit(data, day)
    const done = logged.get(date) ?? 0
    const allocations = plan.days.find(d => d.date === date)?.allocations.map(detail) ?? []
    const planned = allocations.reduce((sum, item) => sum + item.minutes, 0)
    const busy = planned + done
    return {
      date, label: day.toLocaleDateString('ru-RU', { weekday: 'short' }),
      limit, done, allocations, planned, busy, free: Math.max(0, limit - busy),
    }
  })
  return {
    today, days, remaining, activeCount: active.length, subjectCount: data.subjects.length,
    upcoming: active.filter(t => t.deadline >= today).sort(compareTasks).slice(0, 5).map(describe),
    overdue: plan.overdue.map(detail),
    deficits: plan.deficits.map(entry => {
      const item = detail(entry)
      const left = item.task.estimate - completed(item.task)
      return { ...item, left, scheduled: left - item.minutes }
    }),
  }
}

export type PlanView = ReturnType<typeof buildView>
export type DayView = PlanView['days'][number]
