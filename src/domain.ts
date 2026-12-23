export interface Subject {
  id: string
  name: string
  color: string
}

export const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий' }
export interface WorkRecord {
  date: string
  minutes: number
}

export interface Task {
  id: string
  name: string
  subjectId: string
  description: string
  deadline: string
  estimate: number
  priority: keyof typeof priorities
  work: WorkRecord[]
}

export interface StudyData {
  subjects: Subject[]
  tasks: Task[]
  weekly: number[] // Monday first
  overrides: Record<string, number>
}

export function initialData(): StudyData {
  return { subjects: [], tasks: [], weekly: [120, 120, 120, 120, 120, 240, 240], overrides: {} }
}

export function localDate(now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return String(now.getFullYear()).padStart(4, '0') + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

export function latestDeadline(today: string) {
  const date = new Date(today + 'T12:00:00')
  date.setDate(date.getDate() + 364)
  return date.getFullYear() > 9999 ? '9999-12-31' : localDate(date)
}

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

export function validateDate(value: string) {
  check(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    value >= '0001-01-01' && localDate(new Date(value + 'T12:00:00')) === value,
    'Укажите корректную календарную дату.')
}

function validateMinutes(value: number, min = 0) {
  check(Number.isSafeInteger(value) && value >= min,
    'Введите целое число минут от ' + min + '.')
}

export function completed(task: Task) {
  return task.work.reduce((total, entry) => total + entry.minutes, 0)
}

export function status(task: Task) {
  const done = completed(task)
  return done >= task.estimate ? 'Завершено' : done ? 'В работе' : 'Не начато'
}

function validateItems(items: Subject[] | Task[]) {
  check(Array.isArray(items), 'Некорректный список.')
  const ids = new Set<string>()
  for (const item of items) {
    check(typeof item.id === 'string' && item.id.trim() && !ids.has(item.id), 'Некорректный идентификатор.')
    ids.add(item.id)
    check(typeof item.name === 'string' && item.name.trim(), 'Укажите название.')
  }
  return ids
}

export function validateTasks(tasks: Task[]) {
  validateItems(tasks)
  for (const task of tasks) {
    check(typeof task.description === 'string', 'Некорректное описание.')
    check(typeof task.priority === 'string' && Object.hasOwn(priorities, task.priority), 'Выберите приоритет.')
    validateDate(task.deadline)
    validateMinutes(task.estimate, 1)
    check(Array.isArray(task.work), 'Некорректные записи работы.')
    for (const entry of task.work) {
      validateDate(entry.date)
      validateMinutes(entry.minutes)
    }
    validateMinutes(completed(task))
  }
}

export type Availability = Pick<StudyData, 'weekly' | 'overrides'>

export function validateAvailability(data: Availability) {
  check(Array.isArray(data.weekly) && data.weekly.length === 7, 'Укажите время для всех дней недели.')
  for (const minutes of data.weekly) validateMinutes(minutes)
  check(data.overrides && typeof data.overrides === 'object' && !Array.isArray(data.overrides),
    'Некорректные исключения.')
  for (const [date, minutes] of Object.entries(data.overrides)) {
    validateDate(date)
    validateMinutes(minutes)
  }
}

export function validateData(data: StudyData) {
  const subjects = validateItems(data.subjects)
  for (const subject of data.subjects) {
    check(typeof subject.color === 'string' && /^#[0-9a-f]{6}$/i.test(subject.color), 'Выберите цвет.')
  }
  validateTasks(data.tasks)
  for (const task of data.tasks) {
    check(subjects.has(task.subjectId), 'Сначала перенесите или удалите задания этой дисциплины.')
  }
  validateAvailability(data)
}

export function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return items.some(old => old.id === item.id)
    ? items.map(old => old.id === item.id ? item : old)
    : [...items, item]
}

export function validateTaskDates(task: Task, today: string) {
  validateDate(task.deadline)
  check(task.deadline <= latestDeadline(today), 'Дедлайн должен быть в пределах 365 дней, включая сегодня.')
  check(task.work.every(entry => entry.date <= today), 'Дата выполненной работы не может быть в будущем.')
}

export function saveTask(data: StudyData, task: Task, today: string): StudyData {
  validateTaskDates(task, today)
  return { ...data, tasks: upsert(data.tasks, task) }
}

export function finishTask(task: Task, today: string): Task {
  const minutes = task.estimate - completed(task)
  if (minutes <= 0) return task
  return { ...task, work: [...task.work, { date: today, minutes }] }
}

export function removeOverride(data: StudyData, date: string): StudyData {
  const overrides = { ...data.overrides }
  delete overrides[date]
  return { ...data, overrides }
}

export function saveOverride(data: StudyData, previous: string, date: string, minutes: number): StudyData {
  validateDate(date)
  validateMinutes(minutes)
  check(date === previous || !Object.hasOwn(data.overrides, date),
    'Для этой даты уже есть исключение. Измените его в списке.')
  const next = removeOverride(data, previous)
  next.overrides[date] = minutes
  return next
}
