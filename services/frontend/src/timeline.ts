export type TimelineEvent = { time: string; what: string; where: string; link?: { href: string; text: string } }

export const events: TimelineEvent[] = [
  { time: '12:30 pm', what: 'Guests arrive', where: '', link: { href: '#parking', text: 'See FAQ for how to get there' } },
  { time: '1:00 pm', what: 'Ceremony', where: 'Followed by the confetti.' },
  { time: '2:30 pm', what: 'Off to Burrows Lea', where: 'Vintage buses will be provided.' },
  { time: '2:45 pm', what: 'Drinks and canapés', where: 'Amongst the house, grounds or marquee.' },
  { time: '4:00 pm', what: 'Wedding breakfast', where: 'Come and find your table.' },
  { time: '6:30 pm', what: 'Cutting the cake', where: 'Dolly gets the first slice.' },
  { time: '7:00 pm', what: 'Evening guests arrive', where: 'Did someone say open bar?' },
  { time: '7:30 pm', what: 'First dance', where: '🎶 Shake your groove thing 🎶' },
  { time: '11:00 pm', what: 'Send-off', where: 'Come and wave us off.' },
]
