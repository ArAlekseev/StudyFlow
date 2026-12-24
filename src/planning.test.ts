import { expect, it } from 'vitest'
import { demoData } from './demo'
import { finishTask, initialData, saveOverride, saveTask, validateData } from './domain'
import { buildView, recordWork } from './planning'

const today = '2026-12-21' // понедельник

it('показывает полную неделю и доступность даже без заданий', () => {
  const view = buildView(initialData(), today)
  expect(view.days.map(d => d.limit)).toEqual([120, 120, 120, 120, 120, 240, 240])
  expect(view.days.every(d => d.free === d.limit && !d.busy)).toBe(true)
  expect(view).toMatchObject({ activeCount: 0, remaining: 0, upcoming: [], deficits: [], overdue: [] })
})

it('связывает план и предупреждения с заданиями и дисциплинами', () => {
  const data = demoData(today)
  validateData(data)
  const view = buildView(data, today)
  expect(view).toMatchObject({ subjectCount: 3, activeCount: 4, remaining: 365 })
  expect(view.upcoming.map(item => item.task.id)).toEqual(['1', '2', '3'])
  expect(view.overdue).toMatchObject([{ task: { id: '4' }, minutes: 30 }])
  expect(view.deficits).toMatchObject([{ task: { id: '2' }, minutes: 30, left: 60, scheduled: 30 }])
  expect(view.days[0].allocations).toMatchObject([
    { subject: { id: 'math' }, minutes: 65 }, { subject: { id: 'cs' }, minutes: 30 },
  ])
})

it('показывает дефицит по остатку задания с учётом плана за всю неделю', () => {
  const data = demoData(today)
  data.tasks = [{ ...data.tasks[0], deadline: '2026-12-22', estimate: 300 }]
  const view = buildView(data, today)
  expect(view.deficits).toMatchObject([{ left: 275, scheduled: 215, minutes: 60 }])
})

it('пересчитывает занятость и остаток после записи и исправления работы', () => {
  const data = demoData(today)
  const changed = recordWork(data, data.tasks[0], 45, today)
  expect(data.tasks[0].work).toHaveLength(1)
  const after = buildView(changed, today)
  expect(after.remaining).toBe(320)
  expect(after.days[0]).toMatchObject({ done: 70, planned: 50, busy: 120, free: 0 })
  const corrected = saveTask(changed, {
    ...changed.tasks[0], work: [{ date: today, minutes: 25 }, { date: today, minutes: 10 }],
  }, today)
  expect(buildView(corrected, today).days[0]).toMatchObject({ done: 35, planned: 85, busy: 120 })
  expect(Object.keys(changed).sort()).toEqual(['overrides', 'subjects', 'tasks', 'weekly'])
})

it('завершённое задание исчезает из плана, его время остаётся на графике', () => {
  const data = demoData(today)
  const changed = saveTask(data, finishTask(data.tasks[0], today), today)
  const view = buildView(changed, today)
  expect(view.activeCount).toBe(3)
  expect(view.upcoming.map(item => item.task.id)).toEqual(['2', '3'])
  expect(view.days[0]).toMatchObject({ done: 90, planned: 30, allocations: [{ task: { id: '2' } }] })
})

it('учитывает переработку и историю даже при отсутствии активных заданий', () => {
  const data = demoData(today)
  data.tasks = [{ ...data.tasks[0], work: [{ date: today, minutes: 180 }] }]
  const view = buildView(data, today)
  expect(view.remaining).toBe(0)
  expect(view.days[0]).toMatchObject({ done: 180, busy: 180, free: 0, planned: 0 })
  const next = buildView(data, '2026-12-22')
  expect(next.days[0].done).toBe(180)
  expect(next.days[1].free).toBe(120)
})

it('обновляет дефицит после изменения доступности или срока', () => {
  const data = demoData(today)
  const extra = saveOverride(data, today, today, 150)
  expect(buildView(extra, today).deficits).toEqual([])
  const moved = saveTask(data, { ...data.tasks[1], deadline: '2026-12-22' }, today)
  expect(buildView(moved, today).deficits).toEqual([])
  moved.weekly[1] = 0
  expect(buildView(moved, today).deficits[0].minutes).toBe(30)
})

it('смена недели не переносит начало расчёта на выбранный понедельник', () => {
  const sunday = '2027-01-03'
  const data = demoData(sunday)
  const current = buildView(data, sunday)
  const next = buildView(data, sunday, 1)
  expect(current.days[0].date).toBe('2026-12-28')
  expect(next.days[0]).toMatchObject({ date: '2027-01-04', planned: 120 })
  expect(next.days[1].planned).toBe(90)
  expect(next.deficits).toEqual(current.deficits)
  expect(buildView(data, sunday, -1).days.every(d => d.busy === 0)).toBe(true)
})

it('при наступлении нового дня не распределяет вчерашние незавершённые задания', () => {
  const view = buildView(demoData(today), '2026-12-22')
  expect(view.overdue.map(item => item.task.id)).toEqual(['4', '1', '2'])
  expect(view.days[0]).toMatchObject({ planned: 0, done: 25 })
  expect(view.days[1].planned).toBe(120)
})

it.each([0, -5, 1.2, NaN])('не записывает некорректное количество минут %s', value => {
  const data = demoData(today)
  expect(() => recordWork(data, data.tasks[0], value, today)).toThrow(/минут/)
})
