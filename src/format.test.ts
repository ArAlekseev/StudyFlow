import { expect, it } from 'vitest'
import { duration } from './format'

it.each([
  [0, '0 мин'], [59, '59 мин'], [60, '1 ч'], [65, '1 ч 5 мин'],
  [120, '2 ч'], [1501, '25 ч 1 мин'],
] as const)('отображает %i минут без округления', (value, label) => {
  expect(duration(value)).toBe(label)
})
