import { type FormEvent, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { sendRsvp } from './lib/api'

const MOST_GUESTS = 10

type Guest = { id: number; name: string; attending: '' | 'yes' | 'no'; dietary: string }

const newGuest = (id: number): Guest => ({ id, name: '', attending: '', dietary: '' })

export function RsvpForm() {
  const [guests, setGuests] = useState([newGuest(0)])
  const [active, setActive] = useState(0)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const nextId = useRef(1)
  const several = guests.length > 1
  const sending = state === 'sending'

  function add() {
    const guest = newGuest(nextId.current++)
    setGuests([...guests, guest])
    setActive(guest.id)
  }

  function remove(id: number) {
    const at = guests.findIndex((g) => g.id === id)
    const left = guests.filter((g) => g.id !== id)
    setGuests(left)
    if (id === active) setActive(left[Math.max(at - 1, 0)].id)
  }

  function change(id: number, part: Partial<Guest>) {
    setGuests((all) => all.map((g) => (g.id === id ? { ...g, ...part } : g)))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // An unfinished answer may be on a hidden tab, so show it before saying what is missing.
    const missing = [...event.currentTarget.querySelectorAll('input')].find((input) => !input.validity.valid)
    if (missing) {
      flushSync(() => setActive(Number(missing.closest<HTMLElement>('[data-guest]')!.dataset.guest)))
      missing.reportValidity()
      return
    }
    setState('sending')
    let unsent = guests
    try {
      for (const { name, attending, dietary } of guests) {
        await sendRsvp({ name, attending: attending === 'yes' ? 'yes' : 'no', dietary })
        unsent = unsent.slice(1)
      }
      setState('sent')
    } catch {
      // Keep only the answers still to send, so trying again doesn't record anyone twice.
      setGuests(unsent)
      setActive(unsent[0].id)
      setState('failed')
    }
  }

  function again() {
    const guest = newGuest(nextId.current++)
    setGuests([guest])
    setActive(guest.id)
    setState('idle')
  }

  if (state === 'sent') {
    return (
      <div className="rsvp" role="status">
        <p>Thank you, we&apos;ve got your {several ? 'answers' : 'answer'}.</p>
        <button type="button" className="cta" onClick={again}>
          Answer for someone else
        </button>
      </div>
    )
  }

  return (
    <form className="rsvp" onSubmit={submit} noValidate>
      <p className="hint">Each RSVP is for one person.</p>
      {several && (
        <ul className="guests" aria-label="People you're answering for">
          {guests.map((guest, i) => {
            const label = guest.name.trim().split(/\s+/)[0] || `Person ${i + 1}`
            return (
              <li key={guest.id} className={guest.id === active ? 'on' : undefined}>
                <button type="button" aria-pressed={guest.id === active} onClick={() => setActive(guest.id)}>
                  {label}
                </button>
                <button type="button" aria-label={`Remove ${label}`} disabled={sending} onClick={() => remove(guest.id)}>
                  &times;
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {guests.map((guest) => (
        <div className="guest" key={guest.id} data-guest={guest.id} hidden={guest.id !== active}>
          <label>
            {several ? 'Their name' : 'Your name'}
            <input
              value={guest.name}
              onChange={(e) => change(guest.id, { name: e.target.value })}
              required
              maxLength={100}
              autoComplete={guest.id === 0 ? 'name' : 'off'}
              pattern=".*\S.*"
            />
          </label>
          <fieldset>
            <legend>{several ? 'Will they be there?' : 'Will you be there?'}</legend>
            {(['yes', 'no'] as const).map((answer) => (
              <label key={answer}>
                <input
                  type="radio"
                  name={`attending-${guest.id}`}
                  required
                  checked={guest.attending === answer}
                  onChange={() => change(guest.id, { attending: answer })}
                />{' '}
                {answer === 'no' ? 'No, sorry' : several ? "Yes, they'll be there" : "Yes, I'll be there"}
              </label>
            ))}
          </fieldset>
          <label>
            Anything we should know about food?
            <input
              className="food"
              value={guest.dietary}
              onChange={(e) => change(guest.id, { dietary: e.target.value })}
              maxLength={500}
              placeholder="Allergies or dietary needs"
            />
          </label>
        </div>
      ))}
      <div className="send">
        <button type="submit" className="cta" disabled={sending}>
          {several ? 'Send RSVPs' : 'Send RSVP'}
        </button>
        {guests.length < MOST_GUESTS && (
          <button type="button" className="cta add" disabled={sending} onClick={add}>
            Add another person
          </button>
        )}
      </div>
      {state === 'failed' && (
        <p role="alert">{several ? "Those shown didn't send." : "That didn't send."} Please try again.</p>
      )}
    </form>
  )
}
