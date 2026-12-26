import { type RefObject, useEffect } from 'react'
import { art } from './artwork'

const clamp = (v: number) => Math.min(1, Math.max(0, v))

// Below this width the margins are slim, so the prints shrink. Keep in step with App.css.
const NARROW = 880

// Lays paw prints down the side margins of `walk`: down the left to the cake, then swapping sides
// lower down. Each run turns off the edge of the page, and the next one walks back in.
function lay(walk: HTMLElement, box: HTMLElement) {
  const W = walk.clientWidth
  const H = walk.clientHeight
  const top = walk.getBoundingClientRect().top
  const cake = walk.querySelector('.cake')
  const cy = cake ? cake.getBoundingClientRect().top - top : H * 0.25
  const narrow = W <= NARROW
  const section = walk.querySelector('section')!
  const lane = section.offsetLeft + parseFloat(getComputedStyle(section).paddingLeft) // blank space beside the content
  const size = narrow ? 20 : 34
  const side = narrow ? 3 : 11
  const sway = Math.min(Math.max(0, lane / 2 - side - size / 2 - 2), 64)
  const mid = narrow ? lane / 2 : Math.max(lane / 2, lane - 200)
  const gap = narrow ? 92 : 104
  const edge = size / 2 + side + (narrow ? 0 : 8)
  const turn = narrow ? 130 : 220
  const prints: HTMLImageElement[] = []
  let n = 0

  function foot(x: number, y: number, vx: number, vy: number) {
    const len = Math.hypot(vx, vy) || 1
    const s = (n % 2 ? 1 : -1) * side
    const img = document.createElement('img')
    img.src = art(`paws/paw-${n % 4}`)
    img.alt = ''
    img.style.left = `${(x - (vy / len) * s).toFixed(0)}px`
    img.style.top = `${(y + (vx / len) * s).toFixed(0)}px`
    img.style.rotate = `${((Math.atan2(vx, -vy) * 180) / Math.PI).toFixed(0)}deg`
    prints.push(img)
    n++
  }

  // A quarter turn between walking down and heading off the side: dir 1 leaves, -1 comes back in.
  function bend(right: boolean, y: number, dir: number) {
    const reach = mid - edge
    const steps = Math.max(3, Math.min(7, Math.round((reach + turn) / 90)))
    for (let j = 1; j <= steps; j++) {
      const u = (((dir > 0 ? j : steps - j + 1) / steps) * Math.PI) / 2
      const d = mid - reach * (1 - Math.cos(u))
      let vx = -dir * reach * Math.sin(u)
      const vy = turn * Math.cos(u)
      if (Math.abs(vx) + vy < 1) vx = -dir
      foot(right ? W - d : d, y + dir * turn * Math.sin(u), right ? -vx : vx, vy)
    }
  }

  function stretch(right: boolean, from: number, to: number, enter: boolean, leave: boolean) {
    let start = from
    if (enter) {
      bend(right, from + turn, -1)
      start = from + turn + gap * 0.7
    }
    const end = leave ? to - turn : to
    for (let y = start, j = 0; y < end - gap * 0.4; y += gap, j++) {
      const d = mid + sway * Math.sin(j * 1.15)
      const dd = sway * 1.15 * Math.cos(j * 1.15)
      foot(right ? W - d : d, y, right ? -dd : dd, gap)
    }
    if (leave) bend(right, end, 1)
  }

  // Step off from the hero's trail into the left margin, above the first heading.
  const lead = narrow ? 2 : 4
  const drop = narrow ? 56 : 72
  for (let i = 0; i < lead; i++) {
    const f = i / lead
    foot(W / 2 + (mid - W / 2) * f, 18 + f * drop, mid - W / 2, drop)
  }
  stretch(false, drop + 48, cy - 30, false, true)
  const long = narrow ? 700 : 860
  for (let y = cy + 60, right = true; y < H - turn; right = !right) {
    const to = Math.min(y + long, H - 40)
    stretch(right, y, to, true, to + 90 < H - turn)
    y = to + 90
  }
  box.replaceChildren(...prints)
}

// Dolly and her prints fade in as you reach them; the prints fade out again as they leave the top.
// Without script, or with reduced motion, everything stays visible.
export function useWalk(walkRef: RefObject<HTMLElement | null>, printsRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const walk = walkRef.current
    const box = printsRef.current
    if (!walk || !box) return
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true
    const seen = new WeakMap<Element, number>()
    let frame = 0

    function paint() {
      frame = 0
      const vh = window.innerHeight
      const rest = document.documentElement.scrollHeight - window.scrollY - vh
      // Prints show once well up the screen; the line drops near the foot of the page so the last ones still arrive.
      const line = vh * (0.72 + 0.28 * clamp(1 - rest / (vh * 0.4)))
      const measure = (el: Element) => {
        const r = el.getBoundingClientRect()
        return { r, mid: r.top + r.height / 2 }
      }
      // The Dolly on the RSVP card never fades.
      document.querySelectorAll<HTMLElement>('.dolly:not(.reply .dolly)').forEach((el) => {
        const { r, mid } = measure(el)
        // At the cake she waits until that line is near the middle of the screen.
        let come = el.closest('.cake') ? clamp((vh * 0.56 - mid) / (vh * 0.08)) : clamp((vh - r.top) / (r.height + vh * 0.08))
        if (rest <= 4 && r.bottom <= vh) come = 1
        // She only fades in: once seen she stays.
        const shown = Math.max(seen.get(el) ?? 0, come)
        seen.set(el, shown)
        el.style.opacity = shown.toFixed(2)
      })
      document.querySelectorAll<HTMLElement>('.trail img, .prints img').forEach((el) => {
        const { mid } = measure(el)
        const come = clamp((line - mid) / (vh * 0.12))
        const go = window.scrollY < 4 ? 1 : clamp((mid - vh * 0.03) / (vh * 0.17))
        el.style.opacity = Math.min(come, go).toFixed(2)
      })
    }
    const fade = () => {
      if (!still && !frame) frame = requestAnimationFrame(paint)
    }

    let size = ''
    const relay = () => {
      const cake = walk.querySelector('.cake')?.getBoundingClientRect()
      const next = `${walk.clientWidth}x${walk.clientHeight}x${Math.round((cake?.top ?? 0) - walk.getBoundingClientRect().top)}`
      if (next === size) return
      size = next
      lay(walk, box)
      fade()
    }
    // No ResizeObserver means no layout to measure (tests).
    const observer = 'ResizeObserver' in window ? new ResizeObserver(relay) : null
    observer?.observe(walk)
    window.addEventListener('scroll', fade, { passive: true })
    window.addEventListener('resize', fade)
    window.addEventListener('load', fade)
    fade()
    return () => {
      observer?.disconnect()
      window.removeEventListener('scroll', fade)
      window.removeEventListener('resize', fade)
      window.removeEventListener('load', fade)
      cancelAnimationFrame(frame)
    }
  }, [walkRef, printsRef])
}
