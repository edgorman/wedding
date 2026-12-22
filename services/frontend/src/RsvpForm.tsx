import { type FormEvent, useState } from 'react'
import { sendRsvp } from './lib/api'

export function RsvpForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState('sending')
    try {
      await sendRsvp({ name: String(form.get('name')), attending: form.get('attending') === 'yes' ? 'yes' : 'no' })
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  if (state === 'sent') {
    return (
      <div className="rsvp" role="status">
        <p>Thank you, we&apos;ve got your answer.</p>
        <button type="button" className="cta" onClick={() => setState('idle')}>
          Answer for someone else
        </button>
      </div>
    )
  }

  return (
    <form className="rsvp" onSubmit={submit}>
      <label>
        Your name
        <input name="name" required maxLength={100} autoComplete="name" pattern=".*\S.*" />
      </label>
      <fieldset>
        <legend>Are you coming?</legend>
        <label>
          <input type="radio" name="attending" value="yes" required /> Yes, I&apos;ll be there
        </label>
        <label>
          <input type="radio" name="attending" value="no" /> Sorry, I can&apos;t make it
        </label>
      </fieldset>
      <button type="submit" className="cta" disabled={state === 'sending'}>
        Send
      </button>
      {state === 'failed' && <p role="alert">That didn&apos;t send. Please try again.</p>}
    </form>
  )
}
