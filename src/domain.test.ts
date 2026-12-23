import { expect, it } from 'vitest'
import {
  completed, finishTask, initialData, latestDeadline, localDate, removeOverride, saveOverride, saveTask, status,
  upsert, validateData, validateDate, type StudyData, type Task,
} from './domain'

const today = '2026-12-23'
const subject = { id: 'a', name: 'Физика', color: '#105baa' }
const task: Task = {
  id: '1', name: 'Тест', subjectId: 'a', deadline: today,
  description: '', priority: 'medium', estimate: 60, work: [],
}

function example(): StudyData {
  return { ...initialData(), subjects: [{ ...subject }], tasks: [{ ...task, work: [] }] }
}

it('сохраняет локальную дату и учитывает високосный день', () => {
  expect(localDate(new Date(2024, 1, 29, 0, 10))).toBe('2024-02-29')
  expect(latestDeadline('2024-01-01')).toBe('2024-12-30')
})

it.each(['', '2026-1-20', '2025-02-29', '2026-04-31', '0000-01-01', '2025-13-01'])(
  'отклоняет некорректную дату %s', value => expect(() => validateDate(value)).toThrow(),
)

it('принимает просроченные задания и дедлайн на 365-й день, отклоняет 366-й', () => {
  const change = (deadline: string) => saveTask(example(), { ...task, deadline }, today)
  expect(change('2026-12-22').tasks[0].deadline).toBe('2026-12-22')
  expect(change('2027-12-22').tasks[0].deadline).toBe('2027-12-22')
  expect(() => change('2027-12-23')).toThrow(/365/)
})

it('не допускает будущие записи работы', () => {
  const work = [{ date: '2026-12-24', minutes: 20 }]
  expect(() => saveTask(example(), { ...task, work }, today)).toThrow(/будущем/)
})

it('после исправления записи пересчитывает прогресс без изменения оригинала', () => {
  const started = { ...task, work: [{ date: '2026-12-22', minutes: 15 }] }
  const done = finishTask(started, today)
  expect(status(task)).toBe('Не начато')
  expect(status(started)).toBe('В работе')
  expect(done.work[1]).toEqual({ date: today, minutes: 45 })
  expect(status(done)).toBe('Завершено')
  expect(finishTask(done, today)).toBe(done)
  done.work[1].minutes = 10
  expect(completed(done)).toBe(25)
  expect(status(done)).toBe('В работе')
})

it('разрешает удаление дисциплины только после переноса или удаления заданий', () => {
  const data = example()
  data.subjects = [{ ...subject, id: 'b' }]
  expect(() => validateData(data)).toThrow(/перенесите/)
  data.tasks = upsert(data.tasks, { ...task, subjectId: 'b' })
  expect(data.tasks).toHaveLength(1)
  expect(() => validateData(data)).not.toThrow()
})

it('инициализирует неделю с понедельника и допускает нулевое время', () => {
  const data = initialData()
  expect(data.weekly).toEqual([120, 120, 120, 120, 120, 240, 240])
  data.weekly[0] = 0
  data.overrides[today] = 0
  expect(() => validateData(data)).not.toThrow()
})

it('переносит исключение без перезаписи другой даты', () => {
  const data = saveOverride(initialData(), '', today, 0)
  expect(() => saveOverride(data, '', today, 20)).toThrow(/уже есть/)
  const next = saveOverride(data, today, '2026-12-24', 45)
  expect(next.overrides).toEqual({ '2026-12-24': 45 })
  expect(data.overrides[today]).toBe(0)
  expect(removeOverride(next, '2026-12-24').overrides).toEqual({})
})

it.each([-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])('отклоняет минуты %s', minutes => {
  const data = example()
  expect(() => validateData({ ...data, overrides: { [today]: minutes } })).toThrow()
  data.tasks[0].work = [{ date: today, minutes }]
  expect(() => validateData(data)).toThrow()
})

it.each([
  (d: StudyData) => { d.subjects[0].name = ' ' },
  (d: StudyData) => { d.subjects[0].color = 'bad' },
  (d: StudyData) => { d.subjects.push(subject) },
  (d: StudyData) => { d.tasks[0].name = '' },
  (d: StudyData) => { d.tasks[0].estimate = 0 },
  (d: StudyData) => { d.weekly.pop() },
  (d: StudyData) => { d.weekly[3] = -1 },
  (d: StudyData) => { d.overrides['2026-02-29'] = 1 },
])('отклоняет нарушение схемы данных %#', mutate => {
  const data = example()
  mutate(data)
  expect(() => validateData(data)).toThrow()
})
