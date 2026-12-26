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

type GiftList = components['schemas']['GiftListResponse']
type GiftClaim = components['schemas']['GiftClaimRequest']

export async function listGifts(): Promise<GiftList> {
  const response = await fetch('/api/gifts')
  if (!response.ok) throw new Error(`GET /api/gifts answered ${response.status}`)
  return response.json()
}

// false means another guest got there first.
export async function claimGift(gift: string, claim: GiftClaim): Promise<boolean> {
  const response = await fetch(`/api/gifts/${gift}/claims`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(claim),
  })
  if (response.status === 409) return false
  if (!response.ok) throw new Error(`POST /api/gifts/${gift}/claims answered ${response.status}`)
  return true
}
