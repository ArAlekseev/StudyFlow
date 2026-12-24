import { lazy, Suspense } from 'react'
import { ArrowRight, BookOpen, Clock3, Flag, ListChecks } from 'lucide-react'
import books from '../assets/books.svg'
import { DayPlan, TaskLabel, Warnings, dateLabel, type LogWork } from '../components/DayPlan'
import type { PlanView } from '../planning'

const LoadChart = lazy(() => import('../components/LoadChart'))

function duration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  return hours + ' ч' + (minutes % 60 ? ' ' + minutes % 60 + ' мин' : '')
}

export default function Overview({ view, log }: { view: PlanView, log: LogWork }) {
  const today = view.days.find(day => day.date === view.today)!
  const stats = [
    { icon: BookOpen, label: 'Дисциплины', value: view.subjectCount, tone: 'purple', link: '#subjects' },
    { icon: ListChecks, label: 'Активные задания', value: view.activeCount, tone: 'teal', link: '#tasks' },
    { icon: Clock3, label: 'Осталось работы', value: duration(view.remaining), tone: 'orange', link: '#schedule' },
  ]
  return (
    <div className="grid gap-5">
      {!view.subjectCount && <section className="welcome">
        <h2>Добро пожаловать в StudyFlow!</h2>
        <p>Начните с дисциплин, чтобы собрать задания<br className="hidden sm:block" /> и спланировать учебную неделю.</p>
        <a className="inline-flex items-center gap-3" href="#subjects">
          К дисциплинам <ArrowRight size={17} />
        </a>
        <img src={books} alt="" />
      </section>}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, label, value, tone, link }) => (
          <a key={label} href={link} className="card stat flex items-center gap-4">
            <span className={'tile ' + tone}><Icon /></span>
            <div>{label}<strong className="block">{value}</strong></div>
          </a>
        ))}
      </div>
      <Warnings view={view} />
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card panel">
          <h2><a href="#schedule">План на сегодня <ArrowRight size={19} /></a></h2>
          <DayPlan key={today.date} day={today} log={log} />
        </section>
        <section className="card panel">
          <h2><a href="#tasks">Ближайшие дедлайны <ArrowRight size={19} /></a></h2>
          {view.upcoming.map(item => (
            <div className="plan-row" key={item.task.id}>
              <TaskLabel {...item} />
              <span className="duration">{dateLabel(item.task.deadline)}</span>
            </div>
          ))}
          {!view.upcoming.length && <div className="empty">
            <Flag size={36} /><h3>Нет предстоящих дедлайнов</h3>
          </div>}
        </section>
      </div>
      <Suspense fallback={<p>Загрузка графика…</p>}><LoadChart days={view.days} /></Suspense>
    </div>
  )
}
