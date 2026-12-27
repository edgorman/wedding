import { art } from './artwork'
import { events } from './timeline'

// Dolly gazes up at the word "cake", so that word gets her beside it.
function title(what: string) {
  const [before, after] = what.split('cake')
  if (after === undefined) return what
  return (
    <>
      {before}
      <span className="cake">
        cake
        <img className="dolly" src={art('dolly/bowing')} alt="Dolly gazing up at the word cake" />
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
