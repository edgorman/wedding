export const churchUrl = 'https://maps.app.goo.gl/LxyWMHvFjjvrS6j67'

// A guest's copy never updates, so it holds only the times they can't miss and a link to the rest.
const calendarEvent = new URLSearchParams({
  action: 'TEMPLATE',
  text: "Katie & Ed's Wedding",
  dates: '20271016T123000/20271016T230000',
  ctz: 'Europe/London',
  location: "St James' Church, Shere",
  details: [
    "12:30 pm: Guests arrive at St James' Church, Shere",
    '2:45 pm: Arrive at Burrows Lea',
    '7:00 pm: Evening guests arrive at Burrows Lea',
    '',
    'https://katieanded.com',
  ].join('\n'),
})

export const calendarUrl = `https://calendar.google.com/calendar/render?${calendarEvent}`
