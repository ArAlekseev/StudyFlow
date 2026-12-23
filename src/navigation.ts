import { BookOpen, CalendarDays, LayoutDashboard, ListChecks, Settings } from 'lucide-react'

export const pages = [
  { id: 'overview', title: 'Обзор', icon: LayoutDashboard },
  { id: 'subjects', title: 'Дисциплины', icon: BookOpen,
    heading: 'Дисциплин пока нет', hint: 'Здесь будут собраны ваши учебные дисциплины.' },
  { id: 'tasks', title: 'Задания', icon: ListChecks,
    heading: 'Заданий пока нет', hint: 'Здесь появятся задания по дисциплинам и сроки их сдачи.' },
  { id: 'schedule', title: 'Расписание', icon: CalendarDays,
    heading: 'Расписание пока пусто', hint: 'Здесь появится учебный план на неделю.' },
  { id: 'settings', title: 'Настройки', icon: Settings,
    heading: 'Время на учёбу', hint: 'Здесь можно будет указать доступное время по дням недели.' },
] as const

export function pageFromHash(hash: string) {
  return pages.find(page => hash === '#' + page.id) ?? pages[0]
}
