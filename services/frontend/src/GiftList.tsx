import { type FormEvent, useEffect, useRef, useState } from 'react'
import { type Gift, gifts, paymentLink } from './content'
import { claimGift, listGifts } from './lib/api'

const FUND = 'honeymoon'
const MIN = 10
const MAX = 10000
const STEP = 10

const tidy = (amount: string) => Math.min(MAX, Math.max(MIN, Number(amount) || MIN))

export function GiftList() {
  // Closed, with nothing reserved, until the backend says otherwise.
  const [open, setOpen] = useState(false)
  const [reserved, setReserved] = useState<string[]>([])
  const [amount, setAmount] = useState('50')
  const [claiming, setClaiming] = useState<Gift | null>(null)

  const load = () =>
    listGifts().then(
      (list) => {
        setOpen(list.open === true)
        setReserved(list.reserved ?? [])
      },
      () => setOpen(false),
    )
  useEffect(() => {
    void load()
  }, [])

  const claimButton = (gift: Gift, label: string) => (
    <button type="button" className="cta reserve" onClick={() => setClaiming(gift)}>
      {label}
    </button>
  )

  return (
    <>
      <p className="note">
        These are example ideas. Our list is still to be chosen.{!open && ' Reserving opens soon.'}
      </p>
      <ul className="registry">
        {/* Reserved gifts go to the bottom, so the ones still free are seen first. */}
        {[...gifts].sort((a, b) => Number(reserved.includes(a.id)) - Number(reserved.includes(b.id))).map((gift) => {
          const taken = reserved.includes(gift.id)
          return (
            <li key={gift.id} className={taken ? 'taken' : undefined}>
              <div className="what">
                <strong>{gift.name}</strong>
                <span>{gift.why}</span>
                {gift.url && !taken && (
                  <a href={gift.url} target="_blank" rel="noopener noreferrer">
                    See it in a shop
                  </a>
                )}
              </div>
              {taken && <span className="stamp">Reserved</span>}
              {open && !taken && gift.id !== FUND && claimButton(gift, 'Reserve')}
              {open && gift.id === FUND && (
                <div className="fund">
                  <button
                    type="button"
                    className="step"
                    aria-label="£10 less"
                    onClick={() => setAmount(String(tidy(String(Number(amount) - STEP))))}
                  >
                    &minus;
                  </button>
                  <label>
                    £
                    <input
                      aria-label="Amount in pounds"
                      inputMode="numeric"
                      maxLength={5}
                      value={amount}
                      onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                      onBlur={() => setAmount(String(tidy(amount)))}
                    />
                  </label>
                  <button
                    type="button"
                    className="step"
                    aria-label="£10 more"
                    onClick={() => setAmount(String(tidy(String(Number(amount) + STEP))))}
                  >
                    +
                  </button>
                  {claimButton(gift, 'Give')}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {claiming && (
        <ClaimDialog
          gift={claiming}
          amount={claiming.id === FUND ? tidy(amount) : undefined}
          onClose={() => {
            setClaiming(null)
            void load()
          }}
        />
      )}
    </>
  )
}

function ClaimDialog({ gift, amount, onClose }: { gift: Gift; amount?: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'taken' | 'failed'>('idle')
  // showModal gives the focus trap and Escape; jsdom has no showModal.
  useEffect(() => {
    const dialog = ref.current!
    if (dialog.showModal) dialog.showModal()
    else dialog.setAttribute('open', '')
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState('sending')
    try {
      const message = String(form.get('message') ?? '').trim() || undefined
      const claim = { name: String(form.get('name')), email: String(form.get('email')), amount, message }
      setState((await claimGift(gift.id, claim)) ? 'sent' : 'taken')
    } catch {
      setState('failed')
    }
  }

  const done = state === 'sent' || state === 'taken'
  return (
    <dialog ref={ref} className="claim" aria-labelledby="claim-title" onClose={onClose}>
      <h3 id="claim-title">{amount ? `£${amount} to the honeymoon` : gift.name}</h3>
      {done ? (
        <p role="status">
          {state === 'sent' ? "Thank you. We'll check and be in touch if anything looks wrong." : 'Someone has just reserved this one.'}
        </p>
      ) : (
        <form onSubmit={submit}>
          {amount ? (
            <p>
              <a href={paymentLink} target="_blank" rel="noopener noreferrer">
                Please pay here
              </a>{' '}
              and then feel free to leave us a message.
            </p>
          ) : (
            <p>Buy it from any shop you like. Once you have paid for it, tell us who you are.</p>
          )}
          <label>
            Your name
            <input name="name" required maxLength={100} autoComplete="name" pattern=".*\S.*" />
          </label>
          <label>
            Your email
            <input name="email" type="email" required maxLength={200} autoComplete="email" />
          </label>
          {amount && (
            <label>
              Your message (optional)
              <textarea name="message" rows={3} maxLength={500} />
            </label>
          )}
          <button type="submit" className="cta" disabled={state === 'sending'}>
            I have paid for this
          </button>
          {state === 'failed' && <p role="alert">That didn&apos;t send. Please try again.</p>}
        </form>
      )}
      <button type="button" className="link" onClick={onClose}>
        {done ? 'Close' : 'Cancel'}
      </button>
    </dialog>
  )
}
