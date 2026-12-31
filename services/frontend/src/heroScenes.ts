// The tap-through hero, drawn on one canvas. Every painting is 1010 x 940 and all positions are in those units.
const W = 1010
const H = 940
const FLICKER = 700 // ms each painting is held
const STEP = FLICKER / 5 // ms between steps of anything that moves
const DOLLY = { w: 332, h: 355 } // a frame of dolly/sitting: three flicker frames across, mouth closed above, barking below
const RUNNER = { w: 690, h: 500, feet: 0.89 } // the dolly/up and dolly/run drawings, and how far down her feet are
const BELOW = 34 // px of canvas under the painting

type Place = [x: number, y: number]
type Scene = {
  art: string[]
  at: Place
  dolly?: [left: number, bottom: number, width: number]
  says: string
  couple?: Couple
}
/** The bride and groom: a sheet of frames across, and what to show `i` steps after the scene arrived (-1 until it has). `clock` never stops. */
type Couple = {
  frames: number
  at: [left: number, bottom: number, width: number]
  show: (i: number, flicker: number, clock: number) => { frame: number; nudge?: Place; size?: number }
}
const WALK = 18 // steps they take to come down from the church
const SPIN = 16 // steps the bride spins for, a quarter turn every two
const SETTLED = 18 // steps after which nobody is mid-move, shown with reduced motion

// Down from the church to the gate, then right to the bus, then right to Burrows Lea.
export const scenes: Scene[] = [
  {
    art: ['church'],
    at: [0, 0],
    dolly: [376.7, 953, 260.6],
    says: "Katie's watercolour of the church spire at Shere rising behind autumn trees, with Dolly sitting in front",
  },
  {
    art: ['gate'],
    at: [0, 1],
    dolly: [235, 781, 100],
    says: 'Dolly sitting in the church gate, with the bride and groom walking from the church',
    // Frames: three standing, then a step on each foot.
    couple: {
      frames: 5,
      at: [505, 625, 116],
      show: (i, flicker) => {
        const left = 1 - Math.min(Math.max(i + 1, 0) / WALK, 1)
        const walking = i >= 0 && left > 0
        return {
          frame: walking ? [3, 0, 4, 0][Math.floor(i / 2) % 4] : flicker,
          nudge: [30 * left, -24 * left],
          size: 1 - 0.3 * left,
        }
      },
    },
  },
  {
    art: ['road', 'bus'],
    at: [1, 1],
    says: 'Dolly driving a red double-decker bus past the trees, with the bride and groom holding on at the back',
    // Four frames of the dress and veil in the wind.
    couple: { frames: 4, at: [139, 751, 170], show: (_, __, clock) => ({ frame: Math.floor(clock / 2) % 4 }) },
  },
  {
    art: ['venue'],
    at: [2, 1],
    dolly: [478, 773, 78],
    says: 'Dolly on the lawn at Burrows Lea, beside a marquee, with the groom spinning the bride',
    // Frames: three with her hand held up, then a quarter turn each. She spins twice, then rests.
    couple: {
      frames: 7,
      at: [370, 720, 80],
      show: (i, flicker) => {
        const t = i % (SPIN + 16)
        return { frame: i >= 0 && t < SPIN ? 3 + (Math.floor(t / 2) % 4) : flicker }
      },
    },
  },
]

const three = (name: string) => [0, 1, 2].map((k) => `${name}-${k}`)
const FIRST = [...three('hero/church'), 'dolly/sitting']
const REST = ['hero/gate', 'dolly/up', 'dolly/run', 'hero/road', 'hero/bus', 'hero/venue'].flatMap(three).concat(
  scenes.flatMap(({ art, couple }) => (couple ? `hero/couple-${art.at(-1)}` : [])),
)
export const pictures = [...FIRST, ...REST]

// From sitting to running at the gate, a drawing a step.
type Pose = [drawing: string, x: number, y: number, width: number]
const gettingUp: Pose[] = [
  // turned side-on
  ['up-0', 215, 784, 146],
  ['up-0', 215, 784, 146],
  // on her feet
  ['up-1', 216, 786, 147],
  ['up-1', 216, 789, 147],
  // trotting down out of the gate to the lane
  ['run-2', 217, 796, 149],
  ['up-1', 218, 804, 150],
  ['run-2', 220, 813, 152],
  ['up-1', 222, 822, 153],
  ['run-2', 224, 831, 155],
  ['up-1', 226, 839, 157],
  ['up-1', 227, 846, 158],
  // pushing off to the right
  ['up-2', 240, 846, 158],
  ['up-2', 252, 844, 158],
]
const BARK = 5
const UP = BARK + gettingUp.length
const PAUSE = 8 // she sits on for a moment at Burrows Lea before the scene changes
const MOVE = 15 // steps a scene change takes

// How far through a move that starts at step `from`.
const part = (i: number, from: number) => Math.min(Math.max((i - from + 1) / MOVE, 0), 1)
const ease = (p: number) => p * p * (3 - 2 * p)

// `home` hangs the church above Burrows Lea, ready to slide down.
type Shown = { bark: boolean; sit: boolean; busX: number; run: Pose | null; home: boolean }
const REST_POSE: Shown = { bark: false, sit: true, busX: 0, run: null, home: false }

type Hero = {
  canvas: HTMLCanvasElement
  /** The box the painting sits in; the canvas must be positioned against it. */
  box: HTMLElement
  url: (picture: string) => string
  onScene: (scene: number) => void
  onMoving: (moving: boolean) => void
  /** Every picture is in, so a tap changes the scene. */
  onReady: () => void
}

/** Starts the hero. `tap` moves to the next scene, or does nothing while one is still changing. */
export function startHero({ canvas, box, url, onScene, onMoving, onReady }: Hero) {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const ctx = canvas.getContext('2d')
  const img: Record<string, HTMLImageElement> = {}
  const shown = { scene: 0, cam: [0, 0] as Place, ...REST_POSE }
  let dirty = true
  let stopped = false
  let ready = false

  const load = (name: string) =>
    new Promise<void>((resolve, reject) => {
      const i = new Image()
      i.onload = () => {
        img[name] = i
        dirty = true
        resolve()
      }
      i.onerror = reject
      i.src = url(name)
    })

  // The canvas covers the page from its top to just under the painting, so things leave by the edge of the screen.
  let k = 1 // px per unit
  let left = 0
  let top = 0
  let width = 0
  let height = 0
  let dpr = 1
  const measure = () => {
    const b = box.getBoundingClientRect()
    const next = [b.left, b.top + window.scrollY, document.documentElement.clientWidth, b.width, window.devicePixelRatio]
    if (!b.width || next.join() === [left, top, width, k * W, dpr].join()) return
    ;[left, top, width, , dpr] = next
    k = b.width / W
    height = top + b.height + BELOW
    const density = Math.min(dpr, 2)
    Object.assign(canvas.style, { left: `${-left}px`, top: `${-top}px`, width: `${width}px`, height: `${height}px` })
    canvas.width = Math.round(width * density)
    canvas.height = Math.round(height * density)
    draw() // now, because resizing cleared it
  }
  const rightEdge = () => (width - left) / k

  // The couple move on their own once their scene has arrived, without holding up a tap.
  const pose = (n: number, frame: number) =>
    scenes[n].couple?.show(still ? SETTLED : n === shown.scene ? count - arrived : -1, frame, count)

  const drawScene = (n: number, frame: number, x: number, y: number) => {
    if (!ctx || x > rightEdge() || x + W < -left / k || y > (height - top) / k || y + H < -top / k) return
    const { art, dolly, couple } = scenes[n]
    const here = n === shown.scene
    for (const name of art) {
      const picture = img[`hero/${name}-${frame}`]
      if (picture) ctx.drawImage(picture, x + (name === 'bus' ? shown.busX : 0), y, W, H)
    }
    const pair = img[`hero/couple-${art.at(-1)}`]
    if (couple && pair) {
      const { frame: f, nudge = [0, 0], size = 1 } = pose(n, frame)!
      const [dx, dy, full] = couple.at
      const fw = pair.width / couple.frames
      const w = full * size
      const h = (w * pair.height) / fw
      const px = x + dx + (full - w) / 2 + nudge[0] + (art.includes('bus') ? shown.busX : 0)
      ctx.drawImage(pair, f * fw, 0, fw, pair.height, px, y + dy + nudge[1] - h, w, h)
    }
    const sitting = img['dolly/sitting']
    if (dolly && sitting && (!here || shown.sit)) {
      const [dx, dy, w] = dolly
      const h = (w * DOLLY.h) / DOLLY.w
      const row = here && shown.bark ? DOLLY.h : 0
      ctx.drawImage(sitting, frame * DOLLY.w, row, DOLLY.w, DOLLY.h, x + dx, y + dy - h, w, h)
    }
    if (here && shown.run) {
      const [pose, dx, dy, w] = shown.run
      const h = (w * RUNNER.h) / RUNNER.w
      ctx.drawImage(img[`dolly/${pose}`], x + dx, y + dy - h * RUNNER.feet, w, h)
    }
  }

  let count = 0 // steps since the start
  let arrived = 0 // the step this scene arrived on
  let posed = '' // the couple as last drawn
  const flicker = () => Math.floor(count / 5) % 3
  const draw = () => {
    if (!ctx) return
    dirty = false
    const frame = flicker()
    posed = JSON.stringify(pose(shown.scene, frame))
    const scale = canvas.width / (width || 1)
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(k * scale, 0, 0, k * scale, left * scale, top * scale)
    // Far enough apart that no scene shows at the edge of another.
    const gapX = Math.max(width / k, W) + 40
    const gapY = height / k + 40
    scenes.forEach(({ at }, n) => {
      const [x, y] = n === 0 && shown.home ? [2, 0] : at
      drawScene(n, frame, (x - shown.cam[0]) * gapX, (y - shown.cam[1]) * gapY)
    })
  }

  // Leaving each scene: how many steps it takes, and what is on show at step i.
  type Move = { steps: number; at: (i: number) => void }
  const across = (from: number, p: number) => from + (rightEdge() - from) * p
  const leave: Move[] = [
    // Church: a bark, then the picture and Dolly go up together and the gate comes up from below.
    {
      steps: BARK + MOVE,
      at: (i) => {
        shown.bark = i < BARK
        shown.cam = [0, ease(part(i, BARK))]
      },
    },
    // Gate: a bark, down to the lane and off to the right; the view follows as she reaches the edge.
    {
      steps: UP + 27,
      at: (i) => {
        const p = part(i, UP)
        shown.bark = i < BARK
        shown.sit = i < BARK
        if (shown.sit || p === 1) shown.run = null
        else if (p === 0) shown.run = gettingUp[i - BARK]
        else shown.run = [`run-${i % 3}`, across(265, p ** 1.3), i % 3 === 1 ? 841 : 846, 158]
        shown.cam = [ease(part(i, UP + 12)), 1]
      },
    },
    // Bus: off to the right, gathering speed, then Burrows Lea comes in behind it.
    {
      steps: 28,
      at: (i) => {
        const p = part(i, 0)
        shown.busX = p < 1 ? across(170, p ** 1.7) - 170 : 1e5
        shown.cam = [1 + ease(part(i, 13)), 1]
      },
    },
    // Burrows Lea: a bark and a pause, then it slides down and the church comes in from above.
    {
      steps: BARK + PAUSE + MOVE,
      at: (i) => {
        shown.bark = i < BARK
        shown.home = true
        shown.cam = [2, 1 - ease(part(i, BARK + PAUSE))]
      },
    },
  ]
  const hello: Move = {
    steps: BARK,
    at: () => {
      shown.bark = true
    },
  }
  const shush = () => {
    shown.bark = false
  }
  const arrive = (n: number) => {
    Object.assign(shown, REST_POSE, { scene: n, cam: scenes[n].at })
    arrived = count
    dirty = true
    onScene(n)
  }

  let move: Move | null = null
  let done = () => {}
  let i = 0
  let started = performance.now()
  let last = -1
  // Restarts the clock, so the first step is immediate.
  const play = (next: Move, then: () => void) => {
    measure()
    move = next
    done = then
    i = 0
    started = performance.now()
    last = -1
    onMoving(true)
  }
  const tick = (now: number) => {
    const n = Math.max(0, Math.floor((now - started) / STEP))
    if (n !== last) {
      const due = last < 0 ? 1 : n - last // a slow phone skips steps rather than falling behind
      last = n
      const before = Math.floor(count / 5)
      if (!still) count += due
      if (move) {
        i += due
        if (i > move.steps) {
          move = null
          done()
          onMoving(false)
        } else move.at(i - 1)
        dirty = true
      } else if (Math.floor(count / 5) !== before || JSON.stringify(pose(shown.scene, flicker())) !== posed) dirty = true
    }
    if (dirty && window.scrollY < height) draw()
    request = requestAnimationFrame(tick)
  }

  measure()
  let request = requestAnimationFrame(tick)
  const resize = window.ResizeObserver && new ResizeObserver(measure)
  resize?.observe(box)
  window.addEventListener('resize', measure)

  // The church first, then the rest behind it. Dolly says hello once.
  void Promise.all(FIRST.map(load))
    .then(() => {
      if (stopped) return
      if (!still) play(hello, shush)
      return Promise.all(REST.map(load))
    })
    .then(() => {
      if (stopped) return
      ready = true
      onReady()
    })
    .catch(() => {}) // without every picture a tap only makes her bark

  return {
    tap() {
      if (move) return
      const next = (shown.scene + 1) % scenes.length
      if (!ready) play(hello, shush)
      else if (still) arrive(next)
      else play(leave[shown.scene], () => arrive(next))
    },
    stop() {
      stopped = true
      cancelAnimationFrame(request)
      resize?.disconnect()
      window.removeEventListener('resize', measure)
    },
  }
}
