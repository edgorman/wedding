import { useEffect, useRef, useState } from 'react'
import { art } from './artwork'
import { scenes, startHero } from './heroScenes'

// Katie's church painting and the scenes behind it: each tap plays one change, and the last leads back to the church.
export function HeroScene() {
  const [scene, setScene] = useState(0)
  const [tapped, setTapped] = useState(false)
  const [moving, setMoving] = useState(false)
  const [ready, setReady] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<ReturnType<typeof startHero>>(null)

  useEffect(() => {
    const hero = startHero({
      canvas: canvasRef.current!,
      box: boxRef.current!,
      url: art,
      onScene: setScene,
      onMoving: setMoving,
      onReady: () => setReady(true),
    })
    heroRef.current = hero
    return () => hero.stop()
  }, [])

  return (
    <div className={`scene${ready ? ' ready' : ''}${moving ? ' moving' : ''}`} data-scene={scene} ref={boxRef}>
      <canvas ref={canvasRef} role="img" aria-label={scenes[scene].says} />
      <button
        type="button"
        className="tap"
        aria-label="Make Dolly bark and show the next scene"
        onClick={() => {
          setTapped(true)
          heroRef.current?.tap()
        }}
      />
      <span className="sr" aria-live="polite">
        {tapped && scenes[scene].says}
      </span>
      <span className="hint" aria-hidden="true">
        <span className="caption">{scenes[scene].caption}</span>
        <img src={art('paws/paw-0')} alt="" />
        tap
      </span>
    </div>
  )
}
