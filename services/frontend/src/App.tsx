import { useEffect, useRef, useState } from 'react'
import { art } from './artwork'
import { gifts, questions } from './content'
import { calendarUrl, churchUrl } from './links'
import { RsvpForm } from './RsvpForm'
import { ScrollChevron } from './ScrollChevron'
import { Timeline } from './Timeline'
import { useWalk } from './useWalk'
// Only the latin subset: every character on the page is in it.
import '@fontsource/sorts-mill-goudy/latin-400.css'
import '@fontsource/sorts-mill-goudy/latin-400-italic.css'
import '@fontsource/pinyon-script/latin-400.css'
import './App.css'

const REAL_SITE = 'https://katieanded.com'

// The deploy writes config.json next to the bundle (see docs/decisions/0004-frontend.md): on staging it names the
// environment and the real site's address. Missing (local dev, tests), the page just carries on as the real site.
async function realSiteUrl(): Promise<string | null> {
  try {
    const response = await fetch('/config.json')
    const config = await response.json()
    const other = typeof config.siteUrl === 'string' && new URL(config.siteUrl).hostname !== window.location.hostname
    return config.environment === 'staging' || other ? config.siteUrl || REAL_SITE : null
  } catch {
    return null
  }
}

function App() {
  const [bannerOpen, setBannerOpen] = useState(true)
  // Set on the dev (staging) site: the address of the real one.
  const [realSite, setRealSite] = useState<string | null>(null)
  useEffect(() => {
    void realSiteUrl().then(setRealSite)
  }, [])
  const heroRef = useRef<HTMLElement>(null)
  const walkRef = useRef<HTMLDivElement>(null)
  const printsRef = useRef<HTMLDivElement>(null)
  useWalk(walkRef, printsRef)

  // Close the work-in-progress banner for good once the hero has scrolled out of view.
  useEffect(() => {
    if (!bannerOpen) return
    const onScroll = () => {
      const hero = heroRef.current
      if (!hero || hero.getBoundingClientRect().bottom > 0) return
      setBannerOpen(false)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [bannerOpen])

  return (
    <main className="page">
      {bannerOpen && (
        <div className="wip" role="status">
          {realSite ? (
            <span>
              <strong>This isn&apos;t the real site.</strong>
              <br />
              It&apos;s a test copy.{' '}
              <a href={realSite}>Go to the real site</a>
            </span>
          ) : (
            <span>
              <strong>Work in progress.</strong>
              <br />
              Thanks for visiting, but it&apos;s not ready yet.
            </span>
          )}
          <button type="button" className="wip-x" aria-label="Close banner" onClick={() => setBannerOpen(false)}>
            &times;
          </button>
        </div>
      )}

      <header className="hero" data-section ref={heroRef}>
        <div className="scene">
          <img
            className="church"
            src={art('hero/church')}
            alt="Katie's watercolour of the church spire at Shere rising behind autumn trees"
            fetchPriority="high"
          />
          <img className="dolly" src={art('dolly/sitting')} alt="Dolly sitting outside the church, looking at you" />
        </div>
        <h1 className="names">Edward &amp; Katie</h1>
        <p className="when">
          <a className="datelink" href={calendarUrl} target="_blank" rel="noopener noreferrer">
            Saturday 16th October 2027
          </a>
        </p>
        <p className="where">
          <a className="churchlink" href={churchUrl} target="_blank" rel="noopener noreferrer">
            St James&apos; Church, Shere
          </a>
        </p>
        <div className="trail" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <img key={i} src={art(`paws/paw-${i}`)} alt="" />
          ))}
        </div>
      </header>

      {/* Dolly's paw prints walk down the margins of everything below the hero. */}
      <div className="walk" ref={walkRef}>
        <div className="prints" ref={printsRef} aria-hidden="true" />

        <section className="day" data-section>
          <h2 className="sky">The day</h2>
          <Timeline />
        </section>

        <section data-section>
          <h2 className="peach letters" aria-label="RSVP">
            <span aria-hidden="true">
              <i>R</i>
              <i>S</i>
              <i>V</i>
              <i>P</i>
            </span>
          </h2>
          <div className="reply">
            <img className="dolly" src={art('dolly/peeking')} alt="Dolly peeking over the RSVP card" />
            <RsvpForm />
          </div>
        </section>

        <section data-section>
          <h2 className="sage">Gift list</h2>
          <p className="note">These are example ideas. Our list is still to be chosen.</p>
          <ul className="registry">
            {gifts.map(([name, why]) => (
              <li key={name}>
                <strong>{name}</strong>
                <span>{why}</span>
              </li>
            ))}
          </ul>
          <img className="dolly bowed" src={art('dolly/gift-bow')} alt="Dolly wearing a gift bow" />
        </section>

        <section data-section>
          <h2 className="ochre">Questions</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>

        <footer className="end" data-section>
          <h2 className="peach">We can&apos;t wait to see you.</h2>
          <div className="woods">
            <img className="trees" src={art('footer/trees')} alt="" />
            <img className="dolly" src={art('dolly/looking')} alt="Dolly looking up" />
          </div>
        </footer>
      </div>

      <ScrollChevron />
    </main>
  )
}

export default App
