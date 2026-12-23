import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { initialData } from './domain'
import { load, persist, storageKey } from './storage'

let raw: string | null
const setItem = vi.fn((_key: string, value: string) => { raw = value })

beforeEach(() => {
  raw = null
  setItem.mockClear()
  vi.stubGlobal('window', { localStorage: { getItem: () => raw, setItem } })
})
afterEach(() => vi.unstubAllGlobals())

it('не пишет при первом запуске и восстанавливает сохранённые значения', () => {
  const first = load()
  expect(first.data).toEqual(initialData())
  expect(setItem).not.toHaveBeenCalled()
  const changed = persist(first, { ...first.data, overrides: { '2026-12-24': 0 } })
  expect(setItem).toHaveBeenCalledWith(storageKey, changed.raw)
  expect(load()).toEqual(changed)
})

it.each(['', 'null', '{', '{"version":2}', '{"version":1,"data":{}}',
  JSON.stringify({ version: 1, data: { ...initialData(), weekly: Array(7).fill('0') } }),
])('не перезаписывает повреждённую или неизвестную схему %#', value => {
  raw = value
  expect(load).toThrow(/версия/)
  expect(setItem).not.toHaveBeenCalled()
})

it('блокирует удаление связанной дисциплины без переноса задания в оставшуюся', () => {
  const other = { id: 'a', name: 'Физика', color: '#105baa' }
  const linked = { id: 'b', name: 'Химия', color: '#116644' }
  const saved = persist(load(), {
    ...initialData(),
    subjects: [other, linked],
    tasks: [{
      id: '1', name: 'Тест', subjectId: linked.id, description: '',
      deadline: '2026-12-23', estimate: 30, priority: 'medium', work: [],
    }],
  })
  setItem.mockClear()

  expect(() => persist(saved, { ...saved.data, subjects: [other] })).toThrow(/перенесите или удалите/)
  expect(setItem).not.toHaveBeenCalled()
  expect(saved.data.tasks[0].subjectId).toBe(linked.id)
  expect(load()).toEqual(saved)
})

it('отклоняет запись из устаревшей вкладки', () => {
  const first = load()
  raw = 'other'
  expect(() => persist(first, initialData())).toThrow(/вкладке/)
  expect(setItem).not.toHaveBeenCalled()
})

it('сообщает об ошибке записи и оставляет предыдущие данные', () => {
  const first = persist(load(), initialData())
  setItem.mockImplementationOnce(() => { throw new Error('quota') })
  expect(() => persist(first, { ...initialData(), overrides: { '2026-12-25': 1 } })).toThrow(/не сохранены/)
  expect(load()).toEqual(first)
})

it('не заменяет недоступное хранилище пустым состоянием', () => {
  vi.stubGlobal('window', { get localStorage() { throw new Error('blocked') } })
  expect(load).toThrow(/Нет доступа/)
})
