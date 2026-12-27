import { useEffect, useState } from 'react'
import { art } from './artwork'

// bark.webp is a strip of frames, the first being Dolly at rest, so still and bark are one file and never swap.
export function BarkingDolly() {
  const [barking, setBarking] = useState(false)
  const [loaded, setLoaded] = useState(false)

  // One bark once both the strip and the rest of the page are in.
  useEffect(() => {
    if (!loaded) return
    const bark = () => setBarking(true)
    if (document.readyState === 'complete') {
      bark()
      return
    }
    window.addEventListener('load', bark, { once: true })
    return () => window.removeEventListener('load', bark)
  }, [loaded])

  return (
    <button
      type="button"
      className={barking ? 'dolly barking' : 'dolly'}
      aria-label="Make Dolly bark"
      onClick={() => setBarking(true)}
    >
      <img
        src={art('dolly/bark')}
        alt="Dolly sitting outside the church, looking at you"
        fetchPriority="high"
        onLoad={() => setLoaded(true)}
        onAnimationEnd={() => setBarking(false)}
      />
    </button>
  )
}
