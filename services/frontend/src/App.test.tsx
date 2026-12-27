import { readFileSync } from 'node:fs'
import { fireEvent, render, screen, within } from '@testing-library/react'
import App from './App'
import { calendarLink } from './links'
import { events } from './timeline'

test('renders the painting and wedding details', () => {
  render(<App />)
  expect(screen.getByRole('img', { name: /watercolour of the church spire/ })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Katie & Edward' })).toBeInTheDocument()
  const church = screen.getByRole('link', { name: "St James' Church, Shere" })
  expect(church).toHaveAttribute('href', expect.stringContaining('maps.app.goo.gl'))
  const date = screen.getByRole('link', { name: 'Saturday 16th October 2027' })
  expect(date).toHaveAttribute('href', expect.stringContaining('calendar.google.com'))
})

test('the calendar event has the same arrival times as the page', () => {
  const event = new URL(calendarLink().href).searchParams
  expect(event.get('dates')).toBe('20271016T123000/20271016T230000')
  const times = event.get('details')!.match(/\d+:\d\d pm/g)
  expect(times).toEqual(['Guests arrive', 'Drinks and canapés', 'Evening guests arrive'].map((what) => events.find((e) => e.what === what)!.time))
})

test('iPhones and iPads open the same event in their own calendar', () => {
  const href = (userAgent: string, maxTouchPoints: number) => calendarLink({ userAgent, maxTouchPoints }).href
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15'
  expect(href('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15', 5)).toBe('/wedding.ics')
  expect(href(mac, 5)).toBe('/wedding.ics')
  expect(href(mac, 0)).toContain('calendar.google.com')
  expect(href('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36', 5)).toContain('calendar.google.com')

  const google = new URL(calendarLink().href).searchParams
  const file = readFileSync('public/wedding.ics', 'utf8').replaceAll('\r\n ', '')
  const field = (name: string) =>
    file.match(new RegExp(`^${name}:(.*)`, 'm'))![1].replace(/\\(.)/g, (_, c: string) => (c === 'n' ? '\n' : c))
  const zone = `TZID=${google.get('ctz')}`
  expect(`${field(`DTSTART;${zone}`)}/${field(`DTEND;${zone}`)}`).toBe(google.get('dates'))
  expect([field('SUMMARY'), field('LOCATION'), field('DESCRIPTION')]).toEqual(['text', 'location', 'details'].map((key) => google.get(key)))
})

test('shows the day timeline, with Dolly at the cake', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'The day' })).toBeInTheDocument()
  expect(screen.getByText('Did someone say open bar?')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: /gazing up at the word cake/ })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'See FAQ for how to get there' }))
  expect(document.getElementById('parking')).toHaveAttribute('open')
})

test('shows the gift list and the questions', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Gift list' })).toBeInTheDocument()
  expect(screen.getByText('Honeymoon fund')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Reserve' })).not.toBeInTheDocument()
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

test('sends a guest\'s RSVP', async () => {
  const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', fetchMock)
  render(<App />)
  fireEvent.change(screen.getByRole('textbox', { name: 'Your name' }), { target: { value: 'Ann Smith' } })
  fireEvent.click(screen.getByRole('radio', { name: "Yes, I'll be there" }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Any allergies?' }), { target: { value: 'Vegan' } })
  fireEvent.click(screen.getByRole('button', { name: 'Send RSVP' }))
  expect(await screen.findByText("Thank you, we've got your answer.")).toBeInTheDocument()
  const [, init] = fetchMock.mock.calls.find(([url]) => url === '/api/rsvps')!
  expect(JSON.parse(String(init!.body))).toEqual({ name: 'Ann Smith', attending: 'yes', dietary: 'Vegan' })
  vi.unstubAllGlobals()
})

test('sends answers for several people, and never leaves the form empty', async () => {
  const posts: unknown[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/rsvps') posts.push(JSON.parse(String(init!.body)))
      return new Response(null, { status: 204 })
    }),
  )
  render(<App />)
  const type = (name: string) => fireEvent.change(screen.getByRole('textbox', { name: /(Your|Their) name/ }), { target: { value: name } })
  const answer = (name: RegExp) => fireEvent.click(screen.getByRole('radio', { name }))
  const add = () => fireEvent.click(screen.getByRole('button', { name: 'Add another person' }))

  expect(screen.queryByRole('button', { name: /^Remove/ })).not.toBeInTheDocument()
  type('Ann Smith')
  add()
  type('Bo Smith')
  answer(/No, sorry/)

  // Ann's answer is unfinished, so sending goes back to her tab.
  fireEvent.click(screen.getByRole('button', { name: 'Send RSVPs' }))
  expect(screen.getByRole('textbox', { name: 'Their name' })).toHaveValue('Ann Smith')
  expect(posts).toEqual([])
  answer(/Yes, they/)

  for (let i = 0; i < 8; i++) add()
  expect(screen.queryByRole('button', { name: 'Add another person' })).not.toBeInTheDocument()
  for (let i = 10; i > 2; i--) fireEvent.click(screen.getByRole('button', { name: `Remove Person ${i}` }))

  fireEvent.click(screen.getByRole('button', { name: 'Send RSVPs' }))
  expect(await screen.findByText("Thank you, we've got your answers.")).toBeInTheDocument()
  expect(posts).toEqual([
    { name: 'Ann Smith', attending: 'yes', dietary: '' },
    { name: 'Bo Smith', attending: 'no', dietary: '' },
  ])
  vi.unstubAllGlobals()
})

test('reserves a gift and gives to the honeymoon fund', async () => {
  const posts: [string, unknown][] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/gifts') return Response.json({ open: true, reserved: ['blanket'] })
      if (init?.method === 'POST') posts.push([url, JSON.parse(String(init.body))])
      return new Response(null, { status: 204 })
    }),
  )
  render(<App />)
  expect(await screen.findByText('Reserved')).toBeInTheDocument()
  expect(screen.getByText('Picnic blanket').closest('li')).toBe(document.querySelector('.registry li:last-child'))
  const amount = screen.getByRole('textbox', { name: 'Amount in pounds' })
  fireEvent.click(screen.getByRole('button', { name: '£10 more' }))
  expect(amount).toHaveValue('60')
  fireEvent.change(amount, { target: { value: '7a5' } })
  fireEvent.click(screen.getByRole('button', { name: '£10 less' }))
  expect(amount).toHaveValue('65')

  fireEvent.click(screen.getByRole('button', { name: 'Give' }))
  const dialog = within(screen.getByRole('dialog', { name: '£65 to the honeymoon' }))
  fireEvent.change(dialog.getByRole('textbox', { name: 'Your name' }), { target: { value: 'Ann' } })
  fireEvent.change(dialog.getByRole('textbox', { name: 'Your email' }), { target: { value: 'ann@example.com' } })
  fireEvent.change(dialog.getByRole('textbox', { name: 'Your message (optional)' }), { target: { value: 'Have fun!' } })
  fireEvent.click(dialog.getByRole('button', { name: 'I have paid for this' }))
  expect(await dialog.findByText(/Thank you/)).toBeInTheDocument()
  expect(posts).toEqual([['/api/gifts/honeymoon/claims', { name: 'Ann', email: 'ann@example.com', amount: 65, message: 'Have fun!' }]])
  vi.unstubAllGlobals()
})

test('Dolly barks once when loaded, and again only when tapped', () => {
  render(<App />)
  const button = screen.getByRole('button', { name: 'Make Dolly bark' })
  const img = button.querySelector('img')!
  expect(button).not.toHaveClass('barking')
  fireEvent.load(img)
  expect(button).toHaveClass('barking')
  // jsdom has no AnimationEvent, so React listens for the prefixed name there.
  fireEvent(img, new Event('webkitAnimationEnd', { bubbles: true }))
  expect(button).not.toHaveClass('barking')
  fireEvent.click(button)
  expect(button).toHaveClass('barking')
})
