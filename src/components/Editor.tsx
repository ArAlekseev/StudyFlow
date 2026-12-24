import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Pencil, Trash2, X } from 'lucide-react'
import type { StudyData } from '../domain'

export type PageProps = { data: StudyData, save: (data: StudyData) => void }

export function field(form: FormData, name: string) {
  return String(form.get(name) ?? '').trim()
}

export function minutes(value: FormDataEntryValue | null) {
  return typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN
}

type EditorProps = {
  title: string
  close: () => void
  submit: (form: FormData) => void
  action?: string
  children: ReactNode
}

export function Editor({ title, close, submit, action = 'Сохранить', children }: EditorProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    element.querySelector<HTMLInputElement>('input')?.focus()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} onCancel={close} aria-labelledby="editor-title">
      <form className="grid gap-4" onSubmit={event => {
        event.preventDefault()
        try {
          submit(new FormData(event.currentTarget))
          close()
        } catch (reason) {
          setError((reason as Error).message)
        }
      }}>
        <div className="flex items-center justify-between">
          <h2 id="editor-title">{title}</h2>
          <button type="button" aria-label="Закрыть" onClick={close}><X size={18} /></button>
        </div>
        {children}
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={close}>Отмена</button>
          <button className={action === 'Удалить' ? 'danger' : 'primary'}>{action}</button>
        </div>
      </form>
    </dialog>
  )
}

export function Actions({ name, edit, remove }: { name: string, edit: () => void, remove: () => void }) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="flex gap-1">
      <button onClick={edit} aria-label={'Изменить ' + name}><Pencil size={17} /></button>
      <button onClick={() => setConfirm(true)} aria-label={'Удалить ' + name}><Trash2 size={17} /></button>
      {confirm && <Editor title="Подтвердите удаление" action="Удалить"
        close={() => setConfirm(false)} submit={remove}>
        <p>Удалить «{name}»? Это действие нельзя отменить.</p>
      </Editor>}
    </div>
  )
}
