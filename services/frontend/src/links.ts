export const churchUrl = 'https://maps.app.goo.gl/LxyWMHvFjjvrS6j67'

// A guest's copy never updates, so it holds only the times they can't miss and a link to the rest. Also in public/wedding.ics.
const calendarEvent = new URLSearchParams({
  action: 'TEMPLATE',
  text: "Katie & Ed's Wedding",
  dates: '20271016T123000/20271016T230000',
  ctz: 'Europe/London',
  location: "St James' Church, Shere",
  details: [
    "We can't wait to see you!",
    "⛪ 12:30 pm: Guests arrive at St James' Church, Shere. Then it's the ceremony, followed by the confetti.",
    '🥂 2:45 pm: Arrive at Burrows Lea, where drinks and canapés are waiting.',
    '🎶 7:00 pm: Evening guests arrive at Burrows Lea. Did someone say open bar?',
    'Dolly is coming too, and she gets the first slice of cake.',
    'Everything else is at https://katieanded.com',
    'Love from Katie, Ed and Dolly 🐾',
  ].join('\n\n'),
})

const googleCalendar = {
  href: `https://calendar.google.com/calendar/render?${calendarEvent}`,
  target: '_blank',
  rel: 'noopener noreferrer',
}

// Google's link loses the event on a phone that isn't signed in to Google. An iPad says it's a Mac, but no Mac has touch.
export function calendarLink({ userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'> = navigator) {
  return /iPhone|iPad|Mac/.test(userAgent) && maxTouchPoints > 0 ? { href: '/wedding.ics' } : googleCalendar
}
