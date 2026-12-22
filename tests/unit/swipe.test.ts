import { expect, test } from 'vitest'
import { direction } from '../../app/reader/swipe'

const at = (clientX: number, clientY: number) => ({ clientX, clientY })

test('a clear sideways swipe changes the verse', () => {
  expect(direction(at(300, 400), at(150, 410), 412)).toBe('next')
  expect(direction(at(100, 400), at(260, 380), 412)).toBe('previous')
})

test('scrolling, short movements and the phone’s own Back swipe do not', () => {
  expect(direction(at(300, 600), at(200, 200), 412)).toBeNull()
  expect(direction(at(300, 400), at(260, 400), 412)).toBeNull()
  expect(direction(at(5, 400), at(250, 400), 412)).toBeNull()
  expect(direction(at(408, 400), at(150, 400), 412)).toBeNull()
})
