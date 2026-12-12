import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Button, Card, ConfigProvider, Progress, Space, Statistic, Tag, Typography, theme } from 'antd'
import snakeHeadUrl from './assets/snake-head.jpg'

const { Title, Text } = Typography

// photo drawn on the snake's head, loaded once for the canvas
const headImg = new Image()
headImg.src = snakeHeadUrl

// one colour per speed-bar step, green through yellow to red
const SPEED_COLORS = Array.from({ length: 20 }, (_, i) => `hsl(${165 - i * 8.5}, 90%, 58%)`)

const ARCADE_FONT = "'Courier New', ui-monospace, monospace"

const SIZE = 20
const CELL = 28
// the snake starts slow and speeds up a little with every bun,
// reaching full speed after TOP_SPEED_APPLES buns
const START_TICK_MS = 180
const TOP_TICK_MS = 60
const TOP_SPEED_APPLES = 40

// 0 at the start, 1 at full speed
const speedFor = (score: number) => Math.min(score / TOP_SPEED_APPLES, 1)
const tickMsFor = (score: number) =>
  Math.round(START_TICK_MS - (START_TICK_MS - TOP_TICK_MS) * speedFor(score))
const HIGH_SCORE_KEY = 'snake-high-score'

// localStorage can be missing or blocked (private mode), so fall back quietly
const loadHighScore = (): number => {
  try {
    const n = Number(localStorage.getItem(HIGH_SCORE_KEY))
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
  } catch {
    return 0
  }
}

const clearHighScore = () => {
  try {
    localStorage.removeItem(HIGH_SCORE_KEY)
  } catch {
    // ignore
  }
}

const saveHighScore = (n: number) => {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, String(n))
  } catch {
    // ignore
  }
}

type Point = { x: number; y: number }
type Dir = 'up' | 'down' | 'left' | 'right'
type Status = 'ready' | 'running' | 'paused' | 'over'

type State = {
  snake: Point[]
  // positions before the last tick, used to animate between cells
  prev: Point[]
  dir: Dir
  queue: Dir[]
  food: Point
  score: number
  status: Status
}

type Action =
  | { type: 'tick'; rand: number }
  | { type: 'turn'; dir: Dir }
  | { type: 'toggle' }
  | { type: 'reset'; rand: number }

const STEP: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}

const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
}

// rand is passed in from the action so the reducer stays pure
const placeFood = (snake: Point[], rand: number): Point => {
  const free: Point[] = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!snake.some((p) => p.x === x && p.y === y)) free.push({ x, y })
    }
  }
  return free[Math.floor(rand * free.length)] ?? { x: -1, y: -1 }
}

const initial = (rand: number): State => {
  const mid = Math.floor(SIZE / 2)
  const snake = [
    { x: mid, y: mid },
    { x: mid - 1, y: mid },
    { x: mid - 2, y: mid },
  ]
  return { snake, prev: snake, dir: 'right', queue: [], food: placeFood(snake, rand), score: 0, status: 'ready' }
}

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case 'reset':
      return initial(action.rand)
    case 'toggle':
      if (state.status === 'over') return state
      return { ...state, status: state.status === 'running' ? 'paused' : 'running' }
    case 'turn': {
      if (state.status === 'over') return state
      const last = state.queue[state.queue.length - 1] ?? state.dir
      if (action.dir === last || action.dir === OPPOSITE[last] || state.queue.length >= 3) {
        return state.status === 'ready' ? { ...state, status: 'running' } : state
      }
      return {
        ...state,
        queue: [...state.queue, action.dir],
        status: state.status === 'ready' ? 'running' : state.status,
      }
    }
    case 'tick': {
      if (state.status !== 'running') return state
      const [dir = state.dir, ...queue] = state.queue
      const head = state.snake[0]
      const next = { x: head.x + STEP[dir].x, y: head.y + STEP[dir].y }
      const eats = next.x === state.food.x && next.y === state.food.y
      // the tail moves away this tick unless the snake grows
      const body = eats ? state.snake : state.snake.slice(0, -1)
      const hitWall = next.x < 0 || next.y < 0 || next.x >= SIZE || next.y >= SIZE
      const hitSelf = body.some((p) => p.x === next.x && p.y === next.y)
      if (hitWall || hitSelf) return { ...state, prev: state.snake, dir, queue, status: 'over' }
      const snake = [next, ...body]
      if (!eats) return { ...state, snake, prev: state.snake, dir, queue }
      const food = placeFood(snake, action.rand)
      return {
        ...state,
        snake,
        prev: state.snake,
        dir,
        queue,
        food,
        score: state.score + 1,
        status: food.x < 0 ? 'over' : state.status,
      }
    }
  }
}

export default function Snake() {
  const [state, dispatch] = useReducer(reducer, undefined, () => initial(Math.random()))
  const { snake, score, status } = state
  const [highScore, setHighScore] = useState(loadHighScore)
  const best = Math.max(highScore, score)

  // save the high score as soon as it is beaten
  useEffect(() => {
    if (score > highScore) saveHighScore(score)
  }, [score, highScore])

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(state)
  const tickAt = useRef(0)

  // remember when the board last changed so the drawing can glide from prev to snake
  useLayoutEffect(() => {
    stateRef.current = state
    tickAt.current = performance.now()
  }, [state])

  const speed = speedFor(score)
  const tickMs = tickMsFor(score)

  // game ticks, driven by animation frames so they line up with the screen
  useEffect(() => {
    if (status !== 'running') return
    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      if (now - last >= tickMs) {
        // skip ahead if the tab was in the background instead of replaying many ticks
        last = now - last > tickMs * 3 ? now : last + tickMs
        dispatch({ type: 'tick', rand: Math.random() })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [status, tickMs])

  // drawing, every frame at the display refresh rate
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = SIZE * CELL * dpr
    canvas.height = SIZE * CELL * dpr
    ctx.scale(dpr, dpr)
    let raf = 0
    const draw = (now: number) => {
      const s = stateRef.current
      const t = s.status === 'running' ? Math.min((now - tickAt.current) / tickMsFor(s.score), 1) : 1
      const W = SIZE * CELL

      // deep arcade checkerboard with a faint neon grid
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#120d33' : '#0f0b2b'
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL)
        }
      }
      ctx.strokeStyle = 'rgba(60, 240, 192, 0.07)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let i = 1; i < SIZE; i++) {
        ctx.moveTo(i * CELL + 0.5, 0)
        ctx.lineTo(i * CELL + 0.5, W)
        ctx.moveTo(0, i * CELL + 0.5)
        ctx.lineTo(W, i * CELL + 0.5)
      }
      ctx.stroke()

      // golden bun with a soft pulse, sesame seeds and a shine
      if (s.food.x >= 0) {
        const fx = (s.food.x + 0.5) * CELL
        const fy = (s.food.y + 0.5) * CELL
        const r = CELL * 0.42 * (1 + Math.sin(now / 200) * 0.06)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
        ctx.beginPath()
        ctx.ellipse(fx, fy + r * 0.7, r * 0.95, r * 0.28, 0, 0, Math.PI * 2)
        ctx.fill()
        // flat pale bottom
        ctx.fillStyle = '#e8b56a'
        ctx.beginPath()
        ctx.ellipse(fx, fy + r * 0.3, r, r * 0.35, 0, 0, Math.PI * 2)
        ctx.fill()
        // domed baked top
        const bun = ctx.createRadialGradient(fx - r * 0.3, fy - r * 0.4, r * 0.1, fx, fy, r * 1.1)
        bun.addColorStop(0, '#f7c46c')
        bun.addColorStop(0.6, '#d98a2b')
        bun.addColorStop(1, '#a85a14')
        ctx.fillStyle = bun
        ctx.beginPath()
        ctx.ellipse(fx, fy + r * 0.2, r, r * 0.85, 0, Math.PI, 0)
        ctx.ellipse(fx, fy + r * 0.2, r, r * 0.25, 0, 0, Math.PI)
        ctx.fill()
        // sesame seeds
        ctx.fillStyle = '#fff4dc'
        for (const [sx, sy, rot] of [
          [-0.45, -0.2, 0.6],
          [0, -0.45, 0],
          [0.45, -0.2, -0.6],
          [-0.2, 0.05, 0.3],
          [0.25, 0.05, -0.3],
        ]) {
          ctx.beginPath()
          ctx.ellipse(fx + sx * r, fy + sy * r, r * 0.11, r * 0.06, rot, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)'
        ctx.beginPath()
        ctx.ellipse(fx - r * 0.35, fy - r * 0.35, r * 0.2, r * 0.1, -0.5, 0, Math.PI * 2)
        ctx.fill()
      }

      // snake: interpolated centres, drawn as a smooth tapering tube
      const pts = s.snake.map((to, i) => {
        const from = s.prev[i] ?? to
        return {
          x: (from.x + (to.x - from.x) * t + 0.5) * CELL,
          y: (from.y + (to.y - from.y) * t + 0.5) * CELL,
        }
      })
      const n = pts.length
      const width = (i: number) => CELL * (0.94 - 0.28 * (n > 1 ? i / (n - 1) : 0))
      const color = (i: number) => {
        const k = n > 1 ? i / (n - 1) : 0
        // colourful rainbow skin: hue shifts each segment and slowly flows along the body
        return `hsl(${(i * 28 + now / 15) % 360}, 100%, ${60 - k * 10}%)`
      }
      const halo = (i: number, a: number) => `hsla(${(i * 28 + now / 15) % 360}, 100%, 60%, ${a})`
      // pulsing neon glow strength
      const glow = CELL * (0.9 + 0.35 * Math.sin(now / 250))
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      // drop shadow under the whole body
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)'
      for (let i = n - 1; i > 0; i--) {
        ctx.lineWidth = width(i)
        ctx.beginPath()
        ctx.moveTo(pts[i].x + 2, pts[i].y + 3)
        ctx.lineTo(pts[i - 1].x + 2, pts[i - 1].y + 3)
        ctx.stroke()
      }
      // rainbow glow halo: wide soft strokes added on top of each other so the colours shine
      ctx.globalCompositeOperation = 'lighter'
      for (const [scale, alpha] of [
        [2.2, 0.08],
        [1.6, 0.14],
      ] as const) {
        for (let i = n - 1; i >= 0; i--) {
          ctx.fillStyle = halo(i, alpha)
          ctx.beginPath()
          ctx.arc(pts[i].x, pts[i].y, (width(i) * scale) / 2, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalCompositeOperation = 'source-over'
      ctx.shadowBlur = glow
      for (let i = n - 1; i >= 0; i--) {
        ctx.shadowColor = color(i)
        ctx.fillStyle = color(i)
        ctx.beginPath()
        ctx.arc(pts[i].x, pts[i].y, width(i) / 2, 0, Math.PI * 2)
        ctx.fill()
        if (i > 0) {
          ctx.strokeStyle = color(i)
          ctx.lineWidth = width(i)
          ctx.beginPath()
          ctx.moveTo(pts[i].x, pts[i].y)
          ctx.lineTo(pts[i - 1].x, pts[i - 1].y)
          ctx.stroke()
        }
      }
      ctx.shadowBlur = 0
      ctx.shadowColor = 'transparent'

      // glossy highlight running along the body
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)'
      for (let i = n - 1; i > 0; i--) {
        ctx.lineWidth = width(i) * 0.25
        ctx.beginPath()
        ctx.moveTo(pts[i].x - 1, pts[i].y - width(i) * 0.2)
        ctx.lineTo(pts[i - 1].x - 1, pts[i - 1].y - width(i - 1) * 0.2)
        ctx.stroke()
      }

      // dark scale markings along the back
      ctx.fillStyle = 'rgba(20, 0, 0, 0.45)'
      for (let i = 1; i < n; i++) {
        const w = width(i)
        ctx.beginPath()
        ctx.moveTo(pts[i].x, pts[i].y - w * 0.28)
        ctx.lineTo(pts[i].x + w * 0.22, pts[i].y)
        ctx.lineTo(pts[i].x, pts[i].y + w * 0.28)
        ctx.lineTo(pts[i].x - w * 0.22, pts[i].y)
        ctx.closePath()
        ctx.fill()
      }

      // head: fangs, a flicking forked tongue and glowing slit eyes
      const head = pts[0]
      const d = STEP[s.dir]
      // a little bigger than the body so the face on it is easy to see
      const hr = CELL * 0.7
      const hasPhoto = headImg.complete && headImg.naturalWidth > 0
      const over = s.status === 'over'
      // perpendicular to the direction of travel
      const px = -d.y
      const py = d.x
      if (!over && Math.sin(now / 120) > 0.3) {
        const tx = head.x + d.x * hr * 0.9
        const ty = head.y + d.y * hr * 0.9
        const len = hr * 1.1
        const ex = tx + d.x * len
        const ey = ty + d.y * len
        ctx.strokeStyle = '#7a0010'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.moveTo(tx, ty)
        ctx.lineTo(ex, ey)
        ctx.moveTo(ex, ey)
        ctx.lineTo(ex + d.x * hr * 0.35 + px * hr * 0.25, ey + d.y * hr * 0.35 + py * hr * 0.25)
        ctx.moveTo(ex, ey)
        ctx.lineTo(ex + d.x * hr * 0.35 - px * hr * 0.25, ey + d.y * hr * 0.35 - py * hr * 0.25)
        ctx.stroke()
      }
      ctx.fillStyle = '#f5f0e6'
      for (const side of [-1, 1]) {
        const bx = head.x + d.x * hr * 0.75 + px * side * hr * 0.35
        const by = head.y + d.y * hr * 0.75 + py * side * hr * 0.35
        ctx.beginPath()
        ctx.moveTo(bx - px * hr * 0.12, by - py * hr * 0.12)
        ctx.lineTo(bx + px * hr * 0.12, by + py * hr * 0.12)
        ctx.lineTo(bx + d.x * hr * 0.45, by + d.y * hr * 0.45)
        ctx.closePath()
        ctx.fill()
      }
      ctx.fillStyle = color(0)
      if (hasPhoto) {
        // the photo as the face: an upright portrait rectangle in a glowing frame
        const hw = hr * 0.85
        const hh = hr * 1.02
        const corner = 4
        ctx.save()
        ctx.shadowColor = color(0)
        ctx.shadowBlur = glow * 0.6
        ctx.fillStyle = color(0)
        ctx.beginPath()
        ctx.roundRect(head.x - hw - 2, head.y - hh - 2, (hw + 2) * 2, (hh + 2) * 2, corner + 2)
        ctx.fill()
        ctx.restore()
        ctx.save()
        ctx.beginPath()
        ctx.roundRect(head.x - hw, head.y - hh, hw * 2, hh * 2, corner)
        ctx.clip()
        if (over) ctx.filter = 'grayscale(1)'
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(headImg, head.x - hw, head.y - hh, hw * 2, hh * 2)
        ctx.restore()
      } else {
        ctx.beginPath()
        ctx.arc(head.x, head.y, hr, 0, Math.PI * 2)
        ctx.fill()
      }
      if (!hasPhoto) for (const side of [-1, 1]) {
        const ex = head.x + d.x * hr * 0.3 + px * side * hr * 0.45
        const ey = head.y + d.y * hr * 0.3 + py * side * hr * 0.45
        // angry brow slanting down towards the middle
        ctx.strokeStyle = '#1a0000'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(ex - d.x * hr * 0.35 + px * side * hr * 0.3, ey - d.y * hr * 0.35 + py * side * hr * 0.3)
        ctx.lineTo(ex + d.x * hr * 0.2 - px * side * hr * 0.3, ey + d.y * hr * 0.2 - py * side * hr * 0.3)
        ctx.stroke()
        ctx.save()
        ctx.shadowColor = '#ffd400'
        ctx.shadowBlur = over ? 0 : 8
        ctx.fillStyle = over ? '#8c8c8c' : '#ffd400'
        ctx.beginPath()
        ctx.arc(ex, ey, hr * 0.3, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        if (over) {
          ctx.strokeStyle = '#1f1f1f'
          ctx.lineWidth = 1.2
          const k = hr * 0.18
          ctx.beginPath()
          ctx.moveTo(ex - k, ey - k)
          ctx.lineTo(ex + k, ey + k)
          ctx.moveTo(ex + k, ey - k)
          ctx.lineTo(ex - k, ey + k)
          ctx.stroke()
        } else {
          // vertical slit pupil, across the direction of travel
          ctx.fillStyle = '#0a0000'
          ctx.beginPath()
          ctx.ellipse(
            ex + d.x * hr * 0.08,
            ey + d.y * hr * 0.08,
            hr * 0.07,
            hr * 0.26,
            Math.atan2(py, px) + Math.PI / 2,
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }

      // arcade overlay for ready / paused / game over
      if (s.status !== 'running') {
        const label = s.status === 'ready' ? 'READY?' : s.status === 'paused' ? 'PAUSED' : 'GAME OVER'
        const accent = s.status === 'over' ? '#ff4d6d' : s.status === 'paused' ? '#ffd400' : '#3cf0c0'
        ctx.fillStyle = s.status === 'ready' ? 'rgba(7, 4, 26, 0.35)' : 'rgba(7, 4, 26, 0.65)'
        ctx.fillRect(0, 0, W, W)
        // scanlines
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)'
        for (let y = 0; y < W; y += 4) ctx.fillRect(0, y, W, 2)
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = `900 ${s.status === 'over' ? 52 : 46}px ${ARCADE_FONT}`
        ctx.save()
        ctx.shadowColor = accent
        ctx.shadowBlur = 24
        ctx.fillStyle = accent
        ctx.fillText(label, W / 2, W / 2 - 20)
        ctx.restore()
        ctx.fillStyle = '#fff'
        ctx.fillText(label, W / 2, W / 2 - 22)
        // blinking hint
        if (Math.floor(now / 550) % 2 === 0) {
          ctx.font = `bold 16px ${ARCADE_FONT}`
          ctx.fillStyle = '#e6e6ff'
          const hint =
            s.status === 'ready' ? 'PRESS AN ARROW KEY' : s.status === 'paused' ? 'PRESS SPACE' : 'PRESS NEW GAME'
          ctx.fillText(hint, W / 2, W / 2 + 34)
        }
        if (s.status === 'over') {
          ctx.font = `bold 20px ${ARCADE_FONT}`
          ctx.fillStyle = '#ffd400'
          ctx.fillText(`SCORE ${s.score}`, W / 2, W / 2 + 70)
        }
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key] ?? KEYS[e.key.toLowerCase()]
      if (dir) {
        e.preventDefault()
        dispatch({ type: 'turn', dir })
      } else if (e.key === ' ') {
        e.preventDefault()
        dispatch({ type: 'toggle' })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const reset = () => {
    // carry the best score of the finished game over before the score goes back to 0
    setHighScore(best)
    dispatch({ type: 'reset', rand: Math.random() })
  }

  const resetHighScore = () => {
    clearHighScore()
    setHighScore(0)
  }

  const message =
    status === 'ready'
      ? 'Press an arrow key (or WASD) to start.'
      : status === 'paused'
        ? 'Paused. Press space to continue.'
        : status === 'over'
          ? `Game over! Final score: ${score}.`
          : 'Eat the buns, avoid the walls and your tail. Space pauses.'

  const statusTag =
    status === 'running' ? (
      <Tag color="green">LIVE</Tag>
    ) : status === 'paused' ? (
      <Tag color="gold">PAUSED</Tag>
    ) : status === 'over' ? (
      <Tag color="red">GAME OVER</Tag>
    ) : (
      <Tag color="blue">READY</Tag>
    )

  const turn = (dir: Dir) => () => dispatch({ type: 'turn', dir })
  const padButton = {
    width: 52,
    height: 52,
    fontSize: 20,
    borderRadius: '50%',
    background: 'radial-gradient(circle at 35% 30%, #ff7ab6, #d6246e 70%)',
    border: '2px solid #5a0a2e',
    boxShadow: '0 4px 0 #5a0a2e, 0 0 12px rgba(255, 77, 157, 0.5)',
    color: '#fff',
  }

  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm, token: { colorPrimary: '#13c2c2', fontFamily: ARCADE_FONT } }}>
      <Card
        variant="borderless"
        style={{
          background: 'radial-gradient(circle at 50% 0%, #2a1a5e 0%, #120a2e 55%, #07041a 100%)',
          boxShadow: '0 0 0 2px #3b2a7a, 0 12px 40px rgba(20, 0, 60, 0.5)',
          borderRadius: 20,
        }}
        styles={{ body: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 } }}
      >
        <div style={{ textAlign: 'center' }}>
          <Title
            level={1}
            style={{
              margin: 0,
              fontFamily: ARCADE_FONT,
              fontWeight: 900,
              letterSpacing: 8,
              background: 'linear-gradient(90deg, #ff4d9d, #ffd400, #3cf0c0, #4d8cff)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              filter: 'drop-shadow(0 0 10px rgba(60, 240, 192, 0.45))',
            }}
          >
            Snake 1bwat
          </Title>
          <Space size="small" align="center">
            {statusTag}
            <Text type="secondary">{message}</Text>
          </Space>
          <div className="snake-blink" style={{ visibility: status === 'running' ? 'hidden' : 'visible' }}>
            {status === 'over' ? 'INSERT COIN · PRESS NEW GAME' : status === 'paused' ? 'PRESS SPACE TO CONTINUE' : 'PRESS START'}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 12,
            width: '100%',
            maxWidth: SIZE * CELL + 8,
          }}
        >
          {[
            { title: '1UP', value: score, color: '#3cf0c0' },
            { title: 'HI-SCORE', value: best, color: '#ffd400', prefix: '🏆' },
            { title: 'LENGTH', value: snake.length, color: '#ff4d9d' },
          ].map((s) => (
            <div
              key={s.title}
              style={{
                padding: '8px 12px',
                borderRadius: 12,
                background: 'rgba(255, 255, 255, 0.04)',
                border: `1px solid ${s.color}55`,
                boxShadow: `inset 0 0 12px ${s.color}22`,
                textAlign: 'center',
              }}
            >
              <Statistic
                title={<span style={{ letterSpacing: 2, fontSize: 12 }}>{s.title}</span>}
                value={s.value}
                formatter={(v) => String(v).padStart(s.title === 'LENGTH' ? 3 : 6, '0')}
                prefix={s.prefix}
                styles={{ content: {
                  color: s.color,
                  fontFamily: ARCADE_FONT,
                  fontWeight: 800,
                  fontSize: 28,
                  textShadow: `0 0 10px ${s.color}aa`,
                } }}
              />
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            width: '100%',
            maxWidth: SIZE * CELL + 8,
          }}
        >
          <span style={{ fontSize: 18 }}>⚡</span>
          <Text strong style={{ letterSpacing: 2, whiteSpace: 'nowrap' }}>
            SPEED
          </Text>
          <Progress
            percent={Math.round(speed * 100)}
            strokeColor={SPEED_COLORS}
            steps={20}
            size={[10, 14]}
            format={(p) => (p === 100 ? 'MAX' : `${p}%`)}
            aria-label="Speed"
            style={{ margin: 0 }}
          />
        </div>

        <div className="snake-screen" style={{ maxWidth: SIZE * CELL + 8 }}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={`Snake board, score ${score}`}
            aria-live="polite"
            style={{
              display: 'block',
              width: '100%',
              maxWidth: SIZE * CELL,
              height: 'auto',
              aspectRatio: '1',
              boxSizing: 'content-box',
              borderRadius: 14,
              border: '4px solid #3cf0c0',
              boxShadow: '0 0 18px rgba(60, 240, 192, 0.55), 0 0 60px rgba(77, 140, 255, 0.25), inset 0 0 20px rgba(0,0,0,0.6)',
            }}
          />
        </div>

        <Space orientation="vertical" size={0} style={{ width: '100%', alignItems: 'center', textAlign: 'center' }}>
          <Text strong style={{ fontFamily: ARCADE_FONT, letterSpacing: 2 }}>
            Snake dwdm9
          </Text>
          <Text type="secondary">arrows to move</Text>
          <Text type="secondary">space to pause</Text>
        </Space>

        <div className="snake-panel">
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 52px)', gridTemplateRows: 'repeat(2, 52px)', gap: 6 }}
          >
            <span />
            <Button aria-label="Up" style={padButton} onClick={turn('up')}>
              ▲
            </Button>
            <span />
            <Button aria-label="Left" style={padButton} onClick={turn('left')}>
              ◀
            </Button>
            <Button aria-label="Down" style={padButton} onClick={turn('down')}>
              ▼
            </Button>
            <Button aria-label="Right" style={padButton} onClick={turn('right')}>
              ▶
            </Button>
          </div>
          <Space orientation="vertical" size="middle">
            <Button
              type="primary"
              size="large"
              shape="round"
              block
              disabled={status === 'over'}
              
              onClick={() => dispatch({ type: 'toggle' })}
              style={{ fontWeight: 800, letterSpacing: 2, boxShadow: '0 0 14px rgba(19, 194, 194, 0.6)' }}
            >
              {status === 'running' ? '❚❚ PAUSE' : status === 'paused' ? '▶ RESUME' : '▶ START'}
            </Button>
            <Button size="large" shape="round" block  onClick={reset} style={{ letterSpacing: 2 }}>
              ↻ NEW GAME
            </Button>
            <Button size="small" type="text" block disabled={best === 0} onClick={resetHighScore}>
              Reset high score
            </Button>
          </Space>
        </div>
      </Card>
    </ConfigProvider>
  )
}
