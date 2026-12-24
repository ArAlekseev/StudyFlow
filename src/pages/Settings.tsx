import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Actions, Editor, field, minutes, type PageProps } from '../components/Editor'
import { localDate, removeOverride, saveOverride } from '../domain'
import { demoData } from '../demo'
import { duration } from '../format'

const weekdays = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']

export default function Settings({ data, save }: PageProps) {
  const [editing, setEditing] = useState<string>()
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [demo, setDemo] = useState(false)

  return (
    <div className="grid gap-5">
      <form className="card grid gap-4 p-5" onChange={() => setSaved(false)} onSubmit={event => {
        event.preventDefault()
        try {
          const weekly = new FormData(event.currentTarget).getAll('weekly').map(minutes)
          save({ ...data, weekly })
          setError('')
          setSaved(true)
        } catch (reason) {
          setError((reason as Error).message)
        }
      }}>
        <div>
          <h2>Время на учёбу</h2>
          <p>Укажите минуты для каждого дня недели. Для выходного укажите 0.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {weekdays.map((day, i) => <label key={day}>{day}
            <input type="number" name="weekly" min="0" required defaultValue={data.weekly[i]} />
          </label>)}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="flex items-center gap-3 flex-wrap">
          <button className="primary">Сохранить неделю</button>
          {saved && <p role="status">Изменения сохранены</p>}
        </div>
      </form>
      <section className="card grid gap-4 p-5">
        <div>
          <h2>Исключения</h2>
          <p>Для выбранной даты это время заменит обычное значение дня недели.</p>
        </div>
        {Object.keys(data.overrides).sort().map(date => (
          <div className="flex gap-2 items-center flex-wrap" key={date}>
            <span className="flex-1">{date.split('-').reverse().join('.')}</span>
            <span>{duration(data.overrides[date])}</span>
            <Actions name={date} edit={() => setEditing(date)}
              remove={() => save(removeOverride(data, date))} />
          </div>
        ))}
        <button className="primary justify-self-start" onClick={() => setEditing('')}>
          <Plus size={18} />Добавить исключение
        </button>
      </section>
      <section className="card p-5">
        <h2>Демоданные</h2>
        <p>Пример учебной недели с заданиями и записями работы.</p>
        <button className="purple mt-3" onClick={() => setDemo(true)}>Загрузить демоданные</button>
      </section>
      {demo && <Editor title="Заменить текущие данные?" action="Заменить данные"
        close={() => setDemo(false)} submit={() => {
          save(demoData(localDate()))
          location.hash = 'overview'
        }}>
        <p>Дисциплины, задания, записи работы и настройки будут заменены примером. Отменить замену нельзя.</p>
      </Editor>}
      {editing !== undefined && <Editor title="Исключение" close={() => setEditing(undefined)} submit={form => {
        save(saveOverride(data, editing, field(form, 'date'), minutes(form.get('minutes'))))
      }}>
        <label>Дата<input type="date" name="date" required defaultValue={editing} /></label>
        <label>Доступно, мин<input name="minutes" type="number" min="0" required defaultValue={data.overrides[editing] ?? 0} /></label>
      </Editor>}
    </div>
  )
}
