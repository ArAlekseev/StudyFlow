import { expect, it } from 'vitest'
import { pageFromHash, pages } from './navigation'

it.each(pages)('открывает раздел $title по прямой ссылке', page => {
  expect(pageFromHash('#' + page.id)).toBe(page)
})

it.each(['', '#missing'])('показывает обзор для адреса "%s"', hash => {
  expect(pageFromHash(hash).id).toBe('overview')
})
