import { useCallback, useEffect, useRef, useState } from 'react'
import { art } from './artwork'

// bark.webp is a grid of frames, five across, the first being Dolly at rest.
const W = 332
const H = 355
const FRAMES = 13
const FRAME_MS = 100

// Frames are painted on a canvas: sliding a large image behind a window blinks on phones.
export function BarkingDolly() {
  const [barking, setBarking] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sheetRef = useRef<HTMLImageElement>(null)

  const draw = useCallback((i: number) => {
    const context = canvasRef.current?.getContext('2d')
    if (!context || !sheetRef.current) return
    context.clearRect(0, 0, W, H)
    context.drawImage(sheetRef.current, (i % 5) * W, Math.floor(i / 5) * H, W, H, 0, 0, W, H)
  }, [])

  // One bark once both the frames and the rest of the page are in.
  useEffect(() => {
    if (!loaded) return
    draw(0)
    const bark = () => setBarking(true)
    if (document.readyState === 'complete') {
      bark()
      return
    }
    window.addEventListener('load', bark, { once: true })
    return () => window.removeEventListener('load', bark)
  }, [loaded, draw])

  useEffect(() => {
    if (!barking) return
    let start: number | undefined
    let frame = requestAnimationFrame(function step(now) {
      start ??= now
      const i = Math.floor((now - start) / FRAME_MS)
      if (i >= FRAMES) {
        draw(0)
        setBarking(false)
        return
      }
      draw(i)
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [barking, draw])

  return (
    <button
      type="button"
      className={barking ? 'dolly barking' : 'dolly'}
      aria-label="Make Dolly bark"
      onClick={() => setBarking(true)}
    >
      <canvas ref={canvasRef} width={W} height={H} role="img" aria-label="Dolly sitting outside the church, looking at you" />
      <img ref={sheetRef} src={art('dolly/bark')} alt="" hidden fetchPriority="high" onLoad={() => setLoaded(true)} />
    </button>
  )
}
