import { useState } from 'react'
import { duration } from '../format'
import { Check, ListChecks, Plus } from 'lucide-react'
import { Actions, Editor, field, minutes, type PageProps } from '../components/Editor'
import { completed, finishTask, localDate, priorities, saveTask, status, type Task } from '../domain'

function TaskEditor({ data, save, task, close }: PageProps & { task: Task | null, close: () => void }) {
  const today = localDate()
  return (
    <Editor title={task ? 'Изменить задание' : 'Новое задание'} close={close} submit={form => {
      const amounts = form.getAll('minutes')
      const work = form.getAll('date').map((date, index) => ({
        date: String(date), minutes: minutes(amounts[index]),
      })).filter(entry => entry.minutes !== 0)
      save(saveTask(data, {
        id: task?.id ?? crypto.randomUUID(),
        name: field(form, 'name'),
        subjectId: field(form, 'subjectId'),
        description: field(form, 'description'),
        deadline: field(form, 'deadline'),
        estimate: minutes(form.get('estimate')),
        priority: field(form, 'priority') as Task['priority'],
        work,
      }, localDate()))
    }}>
      <label>Название<input name="name" required defaultValue={task?.name} /></label>
      <label>Дисциплина
        <select name="subjectId" defaultValue={task?.subjectId}>
          {data.subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Описание (необязательно)<textarea rows={2} name="description" defaultValue={task?.description} /></label>
      <div className="fields">
        <label>Дедлайн<input type="date" name="deadline" required defaultValue={task?.deadline} /></label>
        <label>Приоритет
          <select name="priority" defaultValue={task?.priority ?? 'medium'}>
            {Object.entries(priorities).map(([id, title]) => <option value={id} key={id}>{title}</option>)}
          </select>
        </label>
      </div>
      <label>Оценка трудоёмкости, мин
        <input type="number" name="estimate" min="1" required defaultValue={task?.estimate} />
      </label>
      <fieldset className="grid gap-2">
        <legend>Выполненная работа</legend>
        {task?.work.length ? <p>Чтобы убрать запись, укажите 0 минут.</p> : null}
        {[...task?.work ?? [], { date: today, minutes: 0 }].map((entry, index) => (
          <div className="fields" key={index}>
            <label>Дата работы<input type="date" name="date" required max={today} defaultValue={entry.date} /></label>
            <label>{index === (task?.work.length ?? 0) ? 'Добавить' : 'Выполнено'}, мин
              <input type="number" min="0" name="minutes" required defaultValue={entry.minutes} />
            </label>
          </div>
        ))}
      </fieldset>
    </Editor>
  )
}

export default function Tasks({ data, save }: PageProps) {
  const [editing, setEditing] = useState<Task | null>()
  const [finishing, setFinishing] = useState<Task>()
  if (!data.subjects.length) return (
    <section className="card empty">
      <ListChecks size={38} /><h2>Сначала добавьте дисциплину</h2>
      <a className="primary mt-4" href="#subjects">К дисциплинам</a>
    </section>
  )
  return (
    <div className="grid gap-4">
      <button className="primary justify-self-end" onClick={() => setEditing(null)}>
        <Plus size={18} />Добавить задание
      </button>
      {!data.tasks.length && <section className="card empty">
        <ListChecks size={38} /><h2>Заданий пока нет</h2>
        <p>Добавьте задание и укажите срок сдачи.</p>
      </section>}
      {data.tasks.map(task => {
        const subject = data.subjects.find(s => s.id === task.subjectId)!
        return (
          <section className="card grid gap-3 p-5" key={task.id}>
            <div className="flex items-start gap-2 justify-between">
              <div className="min-w-0">
                <p><span className="dot" style={{ backgroundColor: subject.color }} />{subject.name}</p>
                <h2>{task.name}</h2>
              </div>
              <Actions name={task.name} edit={() => setEditing(task)}
                remove={() => save({ ...data, tasks: data.tasks.filter(t => t.id !== task.id) })} />
            </div>
            {task.description && <p className="whitespace-pre-wrap">{task.description}</p>}
            <div className="flex items-center flex-wrap gap-3 text-sm">
              <span className={completed(task) >= task.estimate ? 'task-status teal' : 'task-status purple'}>{status(task)}</span>
              <span>До {task.deadline.split('-').reverse().join('.')}</span>
              <span>Приоритет: {priorities[task.priority].toLowerCase()}</span>
              <span>Выполнено {duration(completed(task))} из {duration(task.estimate)}</span>
              {completed(task) < task.estimate && <button className="ml-auto" onClick={() => setFinishing(task)}>
                <Check size={17} />Завершить
              </button>}
            </div>
          </section>
        )
      })}
      {editing !== undefined && <TaskEditor data={data} save={save} task={editing} close={() => setEditing(undefined)} />}
      {finishing && <Editor title="Завершить задание?" action="Завершить" close={() => setFinishing(undefined)}
        submit={() => save({ ...data, tasks: data.tasks.map(task =>
          task.id === finishing.id ? finishTask(task, localDate()) : task) })}>
        <p>Записать оставшиеся {duration(finishing.estimate - completed(finishing))} за сегодня для «{finishing.name}»?</p>
      </Editor>}
    </div>
  )
}
