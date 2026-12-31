import { act, fireEvent, render, screen } from '@testing-library/react'
import { HeroScene } from './HeroScene'
import { scenes } from './heroScenes'

const later = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const button = () => screen.getByRole('button', { name: /next scene/ })
const showing = () => scenes.findIndex(({ says }) => says === screen.getByRole('img').getAttribute('aria-label'))

// Pictures arrive as soon as they are asked for, except any whose address contains `missing`.
function stubPictures(missing = 'none') {
  vi.stubGlobal(
    'Image',
    class {
      onload = () => {}
      onerror = () => {}
      set src(url: string) {
        queueMicrotask(() => (url.includes(missing) ? this.onerror() : this.onload()))
      }
    },
  )
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('each tap shows the next scene, and the last leads back to the church', async () => {
  stubPictures()
  render(<HeroScene />)
  await later(1500) // Dolly says hello
  expect(showing()).toBe(0)
  const captions = ['', "St James' Church", 'En route to...', 'Burrows Lea']
  for (const next of [1, 2, 3, 0]) {
    fireEvent.click(button())
    await later(8000)
    expect(showing()).toBe(next)
    expect(document.querySelector('.caption')?.textContent).toBe(captions[next])
  }
})

test('taps are ignored while the scene is changing', async () => {
  stubPictures()
  render(<HeroScene />)
  await later(1500)
  fireEvent.click(button())
  await later(1000)
  fireEvent.click(button())
  await later(8000)
  expect(showing()).toBe(1)
})

test('stays at the church if a later picture is missing', async () => {
  stubPictures('gate-1')
  render(<HeroScene />)
  await later(1500)
  fireEvent.click(button())
  await later(8000)
  expect(showing()).toBe(0)
})

test('with reduced motion a tap changes the scene at once', async () => {
  stubPictures()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  render(<HeroScene />)
  await later(100)
  fireEvent.click(button())
  expect(showing()).toBe(1)
})

test('the couple only ever show a frame that is on their sheet', () => {
  for (const { couple } of scenes) {
    if (!couple) continue
    for (let i = -1; i < 200; i++) {
      const frame = couple.show(i, (i + 1) % 3, i + 1)
      expect(frame).toBeGreaterThanOrEqual(0)
      expect(frame).toBeLessThan(couple.frames)
    }
  }
})
