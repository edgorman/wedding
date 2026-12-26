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

// A question starts closed, so open it on the way there.
function openQuestion(hash: string) {
  document.querySelector(hash)?.setAttribute('open', '')
}

export function Timeline() {
  return (
    <ol className="days">
      {events.map((e) => (
        <li key={e.time}>
          <p className="time">{e.time}</p>
          <h3>{title(e.what)}</h3>
          <p>
            {e.where}
            {e.link && (
              <>
                {e.where && ' '}
                <a href={e.link.href} onClick={() => openQuestion(e.link!.href)}>
                  {e.link.text}
                </a>
              </>
            )}
          </p>
        </li>
      ))}
    </ol>
  )
}
