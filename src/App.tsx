import { useEffect, useState } from 'react'
import { CalendarDays, GraduationCap, Laptop } from 'lucide-react'
import { pageFromHash, pages } from './navigation'
import Overview from './pages/Overview'
import Subjects from './pages/Subjects'
import Tasks from './pages/Tasks'
import Settings from './pages/Settings'
import { load, persist } from './storage'
import type { StudyData } from './domain'

function readStorage() {
  try {
    return load()
  } catch (reason) {
    return reason as Error
  }
}

export default function App() {
  const [page, setPage] = useState(() => pageFromHash(location.hash))
  const [snapshot, setSnapshot] = useState(readStorage)

  function save(data: StudyData) {
    if (snapshot instanceof Error) throw snapshot
    setSnapshot(persist(snapshot, data))
  }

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
        {snapshot instanceof Error ? <p role="alert">{snapshot.message}</p>
          : page.id === 'subjects' ? <Subjects data={snapshot.data} save={save} />
          : page.id === 'tasks' ? <Tasks data={snapshot.data} save={save} />
          : page.id === 'settings' ? <Settings data={snapshot.data} save={save} />
          : page.id === 'overview' ? <Overview hasData={snapshot.data.subjects.length > 0} /> : (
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
