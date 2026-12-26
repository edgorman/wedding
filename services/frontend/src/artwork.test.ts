import { art } from './artwork'

test('every drawn asset the page uses has an artwork file', () => {
  const names = [
    'hero/church',
    'footer/trees',
    ...['sitting', 'gift-bow', 'peeking', 'sleeping', 'bowing'].map((n) => `dolly/${n}`),
    ...[0, 1, 2, 3].map((i) => `paws/paw-${i}`),
  ]
  for (const name of names) expect(art(name)).toBeTruthy()
})

test('a missing artwork file is reported by name', () => {
  expect(() => art('timeline/nope')).toThrow('src/artwork/timeline/nope')
})
