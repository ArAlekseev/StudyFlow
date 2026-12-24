import { initialData, type StudyData } from './domain'
import { shiftDate } from './planning'

export function demoData(today: string): StudyData {
  const base = { description: '', priority: 'medium' } as const
  return {
    ...initialData(),
    subjects: [
      { id: 'math', name: 'Математика', color: '#6554d9' },
      { id: 'cs', name: 'Информатика', color: '#108879' },
      { id: 'history', name: 'История', color: '#dd7a21' },
    ],
    overrides: { [today]: 120 },
    tasks: [
      { ...base, id: '1', name: 'Решить уравнения', subjectId: 'math', deadline: today,
        priority: 'high', estimate: 90, work: [{ date: today, minutes: 25 }] },
      { ...base, id: '2', name: 'Лабораторная работа', subjectId: 'cs', deadline: today,
        estimate: 60, work: [] },
      { ...base, id: '3', name: 'Подготовить доклад', subjectId: 'history', deadline: shiftDate(today, 3),
        estimate: 210, work: [] },
      { ...base, id: '4', name: 'Повторить формулы', subjectId: 'math', deadline: shiftDate(today, -1),
        estimate: 30, work: [] },
    ],
  }
}
