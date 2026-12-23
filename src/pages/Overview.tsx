import { ArrowRight, BookOpen, CalendarCheck, Clock3, Flag, ListChecks } from 'lucide-react'
import books from '../assets/books.svg'

const stats = [
  { icon: BookOpen, label: 'Дисциплины', value: '0', tone: 'purple', link: '#subjects' },
  { icon: ListChecks, label: 'Активные задания', value: '0', tone: 'teal', link: '#tasks' },
  { icon: Clock3, label: 'Осталось времени', value: '0 ч', tone: 'orange', link: '#schedule' },
]

export default function Overview({ hasData }: { hasData: boolean }) {
  return (
    <div className="grid gap-5">
      <section className="welcome">
        <h2>Добро пожаловать в StudyFlow!</h2>
        <p>{hasData ? 'Управляйте дисциплинами и заданиями.' :
          <>Начните с дисциплин, чтобы собрать задания<br className="hidden sm:block" /> и спланировать учебную неделю.</>}</p>
        <a className="inline-flex items-center gap-3" href="#subjects">
          К дисциплинам <ArrowRight size={17} />
        </a>
        <img src={books} alt="" />
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ icon: Icon, label, value, tone, link }) => (
          <a key={label} href={link} className="card stat flex items-center gap-4">
            <span className={'tile ' + tone}><Icon /></span>
            <div>{label}<strong className="block">{hasData ? '—' : value}</strong></div>
          </a>
        ))}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <section className="card panel">
          <h2><a href="#schedule">План на сегодня <ArrowRight size={19} /></a></h2>
          <div className="empty">
            <CalendarCheck size={36} />
            <h3>На сегодня планов нет</h3>
            <p>Здесь появятся задания на день.</p>
          </div>
        </section>
        <section className="card panel">
          <h2><a href="#tasks">Ближайшие дедлайны <ArrowRight size={19} /></a></h2>
          <div className="empty">
            <Flag size={36} />
            <h3>{hasData ? 'Сроки доступны в заданиях' : 'Нет ближайших дедлайнов'}</h3>
            <p>Здесь появятся сроки сдачи заданий.</p>
          </div>
        </section>
      </div>
    </div>
  )
}
