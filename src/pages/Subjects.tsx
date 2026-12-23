import { useState } from 'react'
import { BookOpen, Plus } from 'lucide-react'
import { Actions, Editor, field, type PageProps } from '../components/Editor'
import { upsert, type Subject } from '../domain'

export default function Subjects({ data, save }: PageProps) {
  const [editing, setEditing] = useState<Subject | null>()
  return (
    <div className="grid gap-4">
      <button className="primary justify-self-end" onClick={() => setEditing(null)}>
        <Plus size={18} />Добавить дисциплину
      </button>
      {!data.subjects.length && <section className="card empty">
        <BookOpen size={38} /><h2>Дисциплин пока нет</h2>
        <p>Добавьте первую дисциплину, чтобы создавать задания.</p>
      </section>}
      <div className="grid gap-4 md:grid-cols-2">
        {data.subjects.map(subject => (
          <section className="card entry" key={subject.id}>
            <span className="tile" style={{ backgroundColor: subject.color + '20' }}>
              <BookOpen color={subject.color} />
            </span>
            <div className="flex-1 min-w-0">
              <h2>{subject.name}</h2>
              <p>Заданий: {data.tasks.filter(task => task.subjectId === subject.id).length}</p>
            </div>
            <Actions name={subject.name} edit={() => setEditing(subject)}
              remove={() => save({ ...data, subjects: data.subjects.filter(s => s.id !== subject.id) })} />
          </section>
        ))}
      </div>
      {editing !== undefined && <Editor title={editing ? 'Изменить дисциплину' : 'Новая дисциплина'}
        close={() => setEditing(undefined)} submit={form => {
          const subject = {
            id: editing?.id ?? crypto.randomUUID(),
            name: field(form, 'name'),
            color: field(form, 'color'),
          }
          save({ ...data, subjects: upsert(data.subjects, subject) })
        }}>
        <label>Название<input name="name" defaultValue={editing?.name} required /></label>
        <label>Цвет<input name="color" type="color" defaultValue={editing?.color ?? '#594bd5'} /></label>
      </Editor>}
    </div>
  )
}
