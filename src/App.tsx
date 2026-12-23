import { useEffect, useState } from 'react'
import { CalendarDays, GraduationCap, Laptop } from 'lucide-react'
import { pageFromHash, pages } from './navigation'
import Overview from './pages/Overview'

export default function App() {
  const [page, setPage] = useState(() => pageFromHash(location.hash))

  useEffect(() => {
    function navigate() {
      setPage(pageFromHash(location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    document.title = page.title + ' — StudyFlow'
  }, [page])

  return (
    <div className="shell">
      <aside className="flex flex-col bg-white">
        <a href="#overview" className="brand flex items-center gap-3">
          <span className="grid place-items-center"><GraduationCap size={27} /></span>
          StudyFlow
        </a>
        <nav aria-label="Основная навигация">
          {pages.map(({ id, title, icon: Icon }) => (
            <a key={id} href={'#' + id} aria-current={page.id === id ? 'page' : undefined}>
              <Icon size={21} />{title}
            </a>
          ))}
        </nav>
        <div className="local mt-auto flex items-center gap-3">
          <Laptop size={19} />Локальный режим
        </div>
      </aside>

      <main>
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h1>{page.title}</h1>
          <div className="date flex items-center gap-2">
            <CalendarDays size={18} />
            <span>{new Date().toLocaleDateString('ru-RU', {
              weekday: 'long', day: 'numeric', month: 'long',
            })}</span>
          </div>
        </header>
        {page.id === 'overview' ? <Overview /> : (
          <section className="card empty">
            <page.icon size={38} />
            <h2>{page.heading}</h2>
            <p>{page.hint}</p>
          </section>
        )}
      </main>
    </div>
  )
}
