export type TimelineEvent = { time: string; what: string; where: string; link?: { href: string; text: string } }

export const events: TimelineEvent[] = [
  { time: '12:20 pm', what: 'Day begins', where: 'There is parking in Shere or at the venue.', link: { href: '#parking', text: 'More on parking' } },
  { time: '1:00 pm', what: 'Ceremony', where: "St James' Church, Shere." },
  { time: '2:30 pm', what: 'Off to Burrows Lea', where: 'About 10 minutes by bus or car.' },
  { time: '2:45 pm', what: 'Drinks and canapés', where: 'In the marquee at Burrows Lea.' },
  { time: '4:00 pm', what: 'Wedding breakfast', where: 'Come and find your table.' },
  { time: '6:30 pm', what: 'Cutting the cake', where: 'Dolly gets first slice.' },
  { time: '7:00 pm', what: 'Evening guests arrive', where: 'Did someone say open bar?' },
  { time: '7:30 pm', what: 'First dance', where: 'Then the band takes over.' },
  { time: '11:00 pm', what: "Katie and Ed's send-off", where: 'Come and wave us off.' },
]
