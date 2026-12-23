import { initialData, validateData, type StudyData } from './domain'

export const storageKey = 'studyflow'
const version = 1

export interface Snapshot {
  data: StudyData
  raw: string | null
}

export function load(): Snapshot {
  let raw
  try {
    raw = window.localStorage.getItem(storageKey)
  } catch {
    throw new Error('Нет доступа к локальному хранилищу. Разрешите хранение данных и обновите страницу.')
  }
  if (raw === null) return { raw, data: initialData() }
  try {
    const saved = JSON.parse(raw)
    if (saved.version !== version) throw new Error()
    validateData(saved.data)
    return { data: saved.data, raw }
  } catch {
    throw new Error('Данные повреждены или версия неизвестна. Исходная запись studyflow сохранена без изменений. Восстановите её и обновите страницу.')
  }
}

export function persist(previous: Snapshot, data: StudyData): Snapshot {
  validateData(data)
  const raw = JSON.stringify({ version, data })
  try {
    if (window.localStorage.getItem(storageKey) === previous.raw) {
      window.localStorage.setItem(storageKey, raw)
      return { data, raw }
    }
  } catch {
    throw new Error('Изменения не сохранены. Проверьте доступ к хранилищу и свободное место.')
  }
  throw new Error('Данные изменились в другой вкладке. Обновите страницу перед сохранением.')
}
