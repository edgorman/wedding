import type { components } from '../gen/schema'

type RsvpRequest = components['schemas']['RsvpRequest']

export async function sendRsvp(rsvp: RsvpRequest): Promise<void> {
  const response = await fetch('/api/rsvps', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(rsvp),
  })
  if (!response.ok) throw new Error(`POST /api/rsvps answered ${response.status}`)
}
