import { BookOpen, CalendarDays, LayoutDashboard, ListChecks, Settings } from 'lucide-react'

export const pages = [
  { id: 'overview', title: 'Обзор', icon: LayoutDashboard },
  { id: 'subjects', title: 'Дисциплины', icon: BookOpen },
  { id: 'tasks', title: 'Задания', icon: ListChecks },
  { id: 'schedule', title: 'Расписание', icon: CalendarDays,
    heading: 'Расписание пока пусто', hint: 'Здесь появится учебный план на неделю.' },
  { id: 'settings', title: 'Настройки', icon: Settings },
] as const

export function pageFromHash(hash: string) {
  return pages.find(page => hash === '#' + page.id) ?? pages[0]
}
