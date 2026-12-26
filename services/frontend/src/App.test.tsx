import { fireEvent, render, screen } from '@testing-library/react'
import App from './App'

test('renders the painting and wedding details', () => {
  render(<App />)
  expect(screen.getByRole('img', { name: /watercolour of the church spire/ })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Edward & Katie' })).toBeInTheDocument()
  const church = screen.getByRole('link', { name: "St James' Church, Shere" })
  expect(church).toHaveAttribute('href', expect.stringContaining('maps.app.goo.gl'))
  const date = screen.getByRole('link', { name: 'Saturday 16th October 2027' })
  expect(date).toHaveAttribute('href', expect.stringContaining('calendar.google.com'))
})

test('shows the day timeline, with Dolly at the cake', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'The day' })).toBeInTheDocument()
  expect(screen.getByText('Did someone say open bar?')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: /bowing at the word cake/ })).toBeInTheDocument()
})

test('shows the gift list and the questions', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Gift list' })).toBeInTheDocument()
  expect(screen.getByText('Honeymoon fund')).toBeInTheDocument()
  expect(screen.getByText('Will Dolly be there?')).toBeInTheDocument()
})

test('the work-in-progress banner can be closed', () => {
  render(<App />)
  expect(screen.getByRole('status')).toHaveTextContent('Work in progress')
  fireEvent.click(screen.getByRole('button', { name: 'Close banner' }))
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

test('the dev site says it is not the real site and links to it', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => ({ environment: 'staging', siteUrl: 'https://katieanded.com' }) }))
  render(<App />)
  expect(await screen.findByText("This isn't the real site.")).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to the real site' })).toHaveAttribute('href', 'https://katieanded.com')
  vi.unstubAllGlobals()
})

test('the work-in-progress banner closes once the hero has scrolled away', () => {
  render(<App />)
  const hero = document.querySelector('.hero') as HTMLElement
  const rect = vi.spyOn(hero, 'getBoundingClientRect')
  rect.mockReturnValue({ top: 0, bottom: 500 } as DOMRect)
  fireEvent.scroll(window)
  expect(screen.getByRole('status')).toBeInTheDocument()
  rect.mockReturnValue({ top: -600, bottom: -100 } as DOMRect)
  fireEvent.scroll(window)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

test('the scroll chevron scrolls down and hides at the bottom of the page', () => {
  const height = vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5000)
  window.scrollTo = vi.fn()
  render(<App />)
  fireEvent.click(screen.getByRole('button', { name: 'Scroll down' }))
  expect(window.scrollTo).toHaveBeenCalledWith({ top: window.innerHeight, behavior: 'smooth' })
  height.mockReturnValue(100)
  fireEvent.scroll(window)
  expect(screen.queryByRole('button', { name: 'Scroll down' })).not.toBeInTheDocument()
  height.mockRestore()
})

test('sends a guest\'s RSVP', async () => {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), { target: { value: 'Ann Smith' } })
  fireEvent.click(screen.getByRole('radio', { name: "Yes, we'll be there" }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Anything we should know about food?' }), { target: { value: 'Vegan' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
  expect(await screen.findByText("Thank you, we've got your answer.")).toBeInTheDocument()
  const [, init] = fetchMock.mock.calls.find(([url]) => url === '/api/rsvps')!
  expect(JSON.parse(String(init!.body))).toEqual({ name: 'Ann Smith', attending: 'yes', dietary: 'Vegan' })
  vi.unstubAllGlobals()
})
