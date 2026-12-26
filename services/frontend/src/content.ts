// The honeymoon fund's payment page. A placeholder until there is a real one.
export const paymentLink = 'https://example.com/pay-the-honeymoon-fund'

// Example ideas until the list is chosen. The ids are the backend's (entity/gift.go); url is a shop, if there is one.
export type Gift = { id: string; name: string; why: string; url?: string }

export const gifts: Gift[] = [
  { id: 'honeymoon', name: 'Honeymoon fund', why: 'Towards a trip somewhere far away' },
  { id: 'casserole', name: 'A very good casserole dish', why: 'For Sunday dinners' },
  { id: 'plates', name: 'Dinner plates', why: 'A set of eight that match' },
  { id: 'tree', name: 'A tree for the garden', why: 'Something to watch grow' },
  { id: 'blanket', name: 'Picnic blanket', why: 'Big enough for two and a dog' },
  { id: 'treats', name: 'Treats for Dolly', why: 'She insisted' },
]

export const questions: [string, string][] = [
  ['When and where is it?', "Saturday 16 October 2027. The ceremony is at 1:00 pm at St James' Church, Shere, and the reception is at Burrows Lea Country House."],
  ['How do I get from the church to Burrows Lea?', 'It is about 10 minutes by bus or car. We plan to run a bus.'],
  ['How do I get home?', 'We plan a late bus at about 11:00 pm. You can also get an Uber or a taxi. Taxi company to be confirmed.'],
  ['Where can I park?', 'There is parking in Shere or at the venue.'],
  ['Where should I stay?', 'To be confirmed.'],
  ['What should I wear?', 'To be confirmed.'],
  ['What about +1s?', 'We have invited everyone by name.'],
  ['I have a dietary need. What do I do?', 'Tell us on the RSVP form above.'],
  ['When do I need to reply by?', 'The RSVP deadline is still to be agreed.'],
  ['Will Dolly be there?', 'Yes. Dolly is the only pet allowed, so please leave other pets at home.'],
]
