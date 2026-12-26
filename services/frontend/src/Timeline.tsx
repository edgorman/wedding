import { art } from './artwork'
import { events } from './timeline'

// Dolly bows at the word "cake", so that word gets her beside it.
function title(what: string) {
  const [before, after] = what.split('cake')
  if (after === undefined) return what
  return (
    <>
      {before}
      <span className="cake">
        cake
        <img className="dolly" src={art('dolly/bowing')} alt="Dolly bowing at the word cake, ready to play" />
      </span>
      {after}
    </>
  )
}

export function Timeline() {
  return (
    <ol className="days">
      {events.map((e) => (
        <li key={e.time}>
          <p className="time">{e.time}</p>
          <h3>{title(e.what)}</h3>
          <p>{e.where}</p>
        </li>
      ))}
    </ol>
  )
}
