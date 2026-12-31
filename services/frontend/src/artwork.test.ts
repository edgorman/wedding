import { art } from './artwork'
import { pictures } from './heroScenes'

test('every drawn asset the page uses has an artwork file', () => {
  const names = [
    ...pictures,
    'footer/trees',
    ...['gift-bow', 'peeking', 'sleeping', 'bowing'].map((n) => `dolly/${n}`),
    ...[0, 1, 2, 3].map((i) => `paws/paw-${i}`),
  ]
  for (const name of names) expect(art(name)).toBeTruthy()
})

test('a missing artwork file is reported by name', () => {
  expect(() => art('timeline/nope')).toThrow('src/artwork/timeline/nope')
})
