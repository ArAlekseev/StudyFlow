import {
  completed, localDate, validateAvailability, validateDate, validateTaskDates, validateTasks,
  type Availability, type Task,
} from './domain'

export interface TaskMinutes {
  taskId: string
  minutes: number
}

export interface PlanDay {
  date: string
  availableMinutes: number // После учёта фактической работы, до распределения плана.
  allocations: TaskMinutes[]
}

export interface Schedule {
  days: PlanDay[]
  overdue: TaskMinutes[]
  deficits: TaskMinutes[]
}

const rank = { high: 0, medium: 1, low: 2 }

export function compareTasks(a: Task, b: Task) {
  if (a.deadline !== b.deadline) return a.deadline < b.deadline ? -1 : 1
  if (a.priority !== b.priority) return rank[a.priority] - rank[b.priority]
  return a.id === b.id ? 0 : a.id < b.id ? -1 : 1
}

export function dailyLimit(availability: Availability, day: Date) {
  const weekday = (day.getDay() + 6) % 7
  return availability.overrides[localDate(day)] ?? availability.weekly[weekday]
}

function calendar(today: string, last: string, availability: Availability): PlanDay[] {
  const days: PlanDay[] = []
  const cursor = new Date(today + 'T12:00:00')
  const end = new Date(last + 'T12:00:00')
  // При переводе часов календарный день может быть длиннее или короче 24 часов.
  while (cursor <= end) {
    const date = localDate(cursor)
    const availableMinutes = dailyLimit(availability, cursor)
    days.push({ date, availableMinutes, allocations: [] })
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

export function buildSchedule(tasks: Task[], availability: Availability, today: string): Schedule {
  validateDate(today)
  validateAvailability(availability)
  validateTasks(tasks)

  const overdue: TaskMinutes[] = []
  const deficits: TaskMinutes[] = []
  const pending: { task: Task, remaining: number }[] = []
  for (const task of [...tasks].sort(compareTasks)) {
    validateTaskDates(task, today)
    const remaining = Math.max(0, task.estimate - completed(task))
    if (remaining === 0) continue
    if (task.deadline < today) overdue.push({ taskId: task.id, minutes: remaining })
    else pending.push({ task, remaining })
  }

  if (!pending.length) return { days: [], overdue, deficits }
  const days = calendar(today, pending[pending.length - 1].task.deadline, availability)
  // Работа по уже закрытым и просроченным заданиям тоже заняла время сегодня.
  for (const task of tasks) {
    for (const entry of task.work) {
      if (entry.date === today) {
        days[0].availableMinutes = Math.max(0, days[0].availableMinutes - entry.minutes)
      }
    }
  }

  // Дедлайны не убывают, поэтому к заполненным дням возвращаться не нужно.
  let index = 0
  let used = 0
  for (const { task, remaining } of pending) {
    let left = remaining
    while (left > 0 && index < days.length && days[index].date <= task.deadline) {
      const day = days[index]
      const minutes = Math.min(left, day.availableMinutes - used)
      if (minutes > 0) {
        day.allocations.push({ taskId: task.id, minutes })
        left -= minutes
        used += minutes
      }
      if (used === day.availableMinutes) {
        index++
        used = 0
      }
    }
    if (left > 0) deficits.push({ taskId: task.id, minutes: left })
  }
  return { days, overdue, deficits }
}
