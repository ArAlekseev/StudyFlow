import { expect, it } from 'vitest'
import { initialData, type Task } from './domain'
import { buildSchedule } from './scheduler'

const today = '2026-12-21' // понедельник
const tomorrow = '2026-12-22'
const yesterday = '2026-12-20'
const availability = { weekly: [120, 60, 120, 120, 120, 240, 240], overrides: {} }

function task(id: string, estimate: number, changes: Partial<Task> = {}): Task {
  return {
    id, estimate, name: id, subjectId: 'math', description: '', priority: 'medium',
    deadline: tomorrow, work: [], ...changes,
  }
}

function part(taskId: string, minutes: number) {
  return { taskId, minutes }
}

it('воспроизводит пример PRD, включая дефицит второго задания', () => {
  const plan = buildSchedule([task('B', 60), task('A', 150, { priority: 'high' })], availability, today)
  expect(plan).toEqual({
    days: [
      { date: today, availableMinutes: 120, allocations: [part('A', 120)] },
      { date: tomorrow, availableMinutes: 60, allocations: [part('A', 30), part('B', 30)] },
    ],
    deficits: [part('B', 30)], overdue: [],
  })
})

it('сначала учитывает срок, затем приоритет и ID независимо от порядка ввода', () => {
  const tasks = [
    task('z', 10), task('b', 10), task('a', 10, { priority: 'low' }),
    task('h', 10, { priority: 'high' }), task('urgent', 10, { deadline: today, priority: 'low' }),
  ]
  const original = structuredClone({ tasks, availability })
  const plan = buildSchedule(tasks, availability, today)
  expect(plan.days[0].allocations.map(a => a.taskId)).toEqual(['urgent', 'h', 'b', 'z', 'a'])
  expect(buildSchedule(tasks, availability, today)).toEqual(plan)
  expect(buildSchedule([...tasks].reverse(), availability, today)).toEqual(plan)
  expect({ tasks, availability }).toEqual(original)
})

it('не переносит нехватку за сегодняшний дедлайн даже при наличии времени завтра', () => {
  const tasks = [task('a', 121, { deadline: today }), task('b', 1, { deadline: today }), task('c', 10)]
  const plan = buildSchedule(tasks, availability, today)
  expect(plan.days.map(day => day.allocations)).toEqual([[part('a', 120)], [part('c', 10)]])
  expect(plan.deficits).toEqual([part('a', 1), part('b', 1)])
})

it('при полностью занятой неделе весь остаток становится дефицитом', () => {
  const tasks = [task('a', 40, { work: [{ date: yesterday, minutes: 5 }] })]
  const plan = buildSchedule(tasks, { weekly: Array(7).fill(0), overrides: {} }, today)
  expect(plan.days.flatMap(d => d.allocations)).toEqual([])
  expect(plan.deficits).toEqual([part('a', 35)])
})

it('заменяет недельные значения исключениями, включая ноль', () => {
  const overrides = { [today]: 0, [tomorrow]: 150 }
  const plan = buildSchedule([task('a', 150)], { ...availability, overrides }, today)
  expect(plan.days.map(day => day.allocations)).toEqual([[], [part('a', 150)]])
  expect(plan.deficits).toEqual([])
})

it('раздельно учитывает общий прогресс и сегодняшнюю занятость по всем заданиям', () => {
  const tasks = [
    task('done', 10, { work: [{ date: today, minutes: 15 }] }),
    task('late', 30, { deadline: yesterday, work: [{ date: today, minutes: 10 }] }),
    task('active', 160, { work: [
      { date: yesterday, minutes: 30 }, { date: today, minutes: 20 }, { date: today, minutes: 5 },
    ] }),
  ]
  const settings = { ...availability, overrides: { [today]: 100 } }
  const plan = buildSchedule(tasks, settings, today)
  expect(plan.overdue).toEqual([part('late', 20)])
  expect(plan.days.map(d => d.allocations)).toEqual([[part('active', 50)], [part('active', 55)]])
  expect(plan.deficits).toEqual([])
  tasks[0].work[0].minutes = 25
  const corrected = buildSchedule(tasks, settings, today)
  expect(corrected.days[0].allocations).toEqual([part('active', 40)])
  expect(corrected.deficits).toEqual([part('active', 5)])
})

it('переработка сегодня не уменьшает завтрашнюю доступность', () => {
  const tasks = [task('a', 200, { work: [{ date: today, minutes: 140 }] })]
  const plan = buildSchedule(tasks, availability, today)
  expect(plan.days.map(d => d.availableMinutes)).toEqual([0, 60])
  expect(plan.days[1].allocations).toEqual([part('a', 60)])
  expect(plan.deficits).toEqual([])
})

it('при отсутствии заданий возвращает пустой план', () => {
  expect(buildSchedule([], availability, today)).toEqual({ days: [], overdue: [], deficits: [] })
})

it('исключает завершённые и отделяет просроченные до изменения срока', () => {
  const done = task('done', 20, { deadline: yesterday, work: [{ date: yesterday, minutes: 20 }] })
  const late = task('late', 30, { deadline: yesterday })
  expect(buildSchedule([late, done], availability, today)).toEqual({
    days: [], overdue: [part('late', 30)], deficits: [],
  })
  const next = buildSchedule([{ ...late, deadline: today }, done], availability, today)
  expect(next.overdue).toEqual([])
  expect(next.days[0].allocations).toEqual([part('late', 30)])
})

it.each([
  ['2024-02-28', '2024-02-29', '2024-03-01'],
  ['2026-12-31', '2027-01-01', '2027-01-02'],
  ['2026-03-28', '2026-03-29', '2026-03-30'],
  ['2026-10-24', '2026-10-25', '2026-10-26'],
  ['2026-03-07', '2026-03-08', '2026-03-09'],
  ['2026-10-31', '2026-11-01', '2026-11-02'],
])('перебирает календарные даты от %s без пропусков и повторов', (start, middle, deadline) => {
  const plan = buildSchedule([task('a', 1000, { deadline })], initialData(), start)
  expect(plan.days.map(d => d.date)).toEqual([start, middle, deadline])
})

it('переходит с воскресенья на понедельник с правильными лимитами', () => {
  const plan = buildSchedule([task('a', 360, { deadline: today })], initialData(), yesterday)
  expect(plan.days.map(d => d.allocations)).toEqual([[part('a', 240)], [part('a', 120)]])
})

it('использует 365-й день включительно и не допускает 366-й', () => {
  const settings = { weekly: Array(7).fill(1), overrides: {} }
  const make = (deadline: string) => buildSchedule([task('a', 366, { deadline })], settings, '2024-01-01')
  const plan = make('2024-12-30')
  expect(plan.days).toHaveLength(365)
  expect(plan.days.at(-1)?.allocations).toEqual([part('a', 1)])
  expect(plan.deficits).toEqual([part('a', 1)])
  expect(() => make('2024-12-31')).toThrow(/365/)
})

it('не выходит за пределы четырёхзначного календарного года', () => {
  const deadline = '9999-12-31'
  const plan = buildSchedule([task('a', 1, { deadline })], availability, deadline)
  expect(plan.days.map(day => day.date)).toEqual([deadline])
})

it('отклоняет некорректные данные до распределения', () => {
  expect(() => buildSchedule([], availability, '2026-02-29')).toThrow()
  expect(() => buildSchedule([task('a', 1.5)], availability, today)).toThrow()
  expect(() => buildSchedule([task('a', 1), task('a', 2)], availability, today)).toThrow()
  expect(() => buildSchedule([], { ...availability, overrides: { [today]: -1 } }, today)).toThrow()
  const future = task('a', 60, { work: [{ date: tomorrow, minutes: 5 }] })
  expect(() => buildSchedule([future], availability, today)).toThrow(/будущем/)
})

it('сохраняет баланс минут каждого задания и лимиты каждого дня при разной загрузке', () => {
  for (const limit of [0, 1, 45, 120, 500]) {
    const tasks = Array.from({ length: 20 }, (_, i) => task(String(i), 10 + i * 3, {
      deadline: '2026-12-' + (20 + i % 8),
      work: [{ date: i % 2 ? today : yesterday, minutes: 2 }],
    }))
    const settings = { weekly: Array(7).fill(limit), overrides: { [tomorrow]: 11 } }
    const plan = buildSchedule(tasks, settings, today)
    const parts = [...plan.deficits, ...plan.overdue]
    for (const day of plan.days) {
      const capacity = day.date === tomorrow ? 11 : limit
      const logged = day.date === today ? 20 : 0
      const assigned = day.allocations.reduce((sum, a) => sum + a.minutes, 0)
      expect(assigned).toBeLessThanOrEqual(Math.max(0, capacity - logged))
      for (const allocation of day.allocations) {
        expect(allocation.minutes).toBeGreaterThan(0)
        expect(day.date <= tasks[Number(allocation.taskId)].deadline).toBe(true)
        parts.push(allocation)
      }
    }
    for (const item of tasks) {
      const total = parts.filter(p => p.taskId === item.id).reduce((sum, p) => sum + p.minutes, 0)
      expect(total + 2).toBe(item.estimate)
    }
  }
})
