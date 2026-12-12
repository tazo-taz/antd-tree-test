import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { Button, Card, Progress, Space, Tag, Typography } from 'antd'

const { Title, Paragraph, Text } = Typography

const SIZE = 20
const CELL = 28
// the snake starts slow and speeds up a little with every apple,
// reaching full speed after TOP_SPEED_APPLES apples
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

      // dark blue checkerboard
      for (let y = 0; y < SIZE; y++) {
        for (let x = 0; x < SIZE; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#1d3f7f' : '#1a3a75'
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL)
        }
      }

      // apple with a soft pulse, shine, stem and leaf
      if (s.food.x >= 0) {
        const fx = (s.food.x + 0.5) * CELL
        const fy = (s.food.y + 0.5) * CELL
        const r = CELL * 0.4 * (1 + Math.sin(now / 200) * 0.06)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
        ctx.beginPath()
        ctx.ellipse(fx, fy + r * 0.85, r * 0.8, r * 0.3, 0, 0, Math.PI * 2)
        ctx.fill()
        const apple = ctx.createRadialGradient(fx - r * 0.3, fy - r * 0.3, r * 0.1, fx, fy, r)
        apple.addColorStop(0, '#ff3b3b')
        apple.addColorStop(1, '#e00000')
        ctx.fillStyle = apple
        ctx.beginPath()
        ctx.arc(fx, fy, r, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#5c3b1e'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(fx, fy - r * 0.7)
        ctx.lineTo(fx + 1, fy - r * 1.25)
        ctx.stroke()
        ctx.fillStyle = '#389e0d'
        ctx.beginPath()
        ctx.ellipse(fx + r * 0.45, fy - r * 1.05, r * 0.35, r * 0.17, -0.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
        ctx.beginPath()
        ctx.arc(fx - r * 0.35, fy - r * 0.35, r * 0.18, 0, Math.PI * 2)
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
        return `hsl(${(i * 28 + now / 15) % 360}, 90%, ${55 - k * 12}%)`
      }
      // pulsing neon glow strength
      const glow = CELL * (0.45 + 0.2 * Math.sin(now / 250))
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
      const hr = width(0) / 2 + 1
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
      ctx.beginPath()
      ctx.arc(head.x, head.y, hr, 0, Math.PI * 2)
      ctx.fill()
      for (const side of [-1, 1]) {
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

      // overlay for ready / paused / game over
      if (s.status !== 'running') {
        const label = s.status === 'ready' ? 'Press an arrow key' : s.status === 'paused' ? 'Paused' : 'Game over'
        ctx.fillStyle = s.status === 'ready' ? 'rgba(0, 0, 0, 0.12)' : 'rgba(0, 0, 0, 0.4)'
        ctx.fillRect(0, 0, W, W)
        ctx.font = `bold ${s.status === 'ready' ? 20 : 30}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = 4
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'
        ctx.strokeText(label, W / 2, W / 2)
        ctx.fillStyle = '#fff'
        ctx.fillText(label, W / 2, W / 2)
        if (s.status === 'over') {
          ctx.font = '16px system-ui, sans-serif'
          ctx.fillText(`Score: ${s.score}`, W / 2, W / 2 + 30)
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
          : 'Eat the food, avoid the walls and your tail. Space pauses.'

  return (
    <Card>
      <Title level={3} style={{ marginTop: 0 }}>
        Snake
      </Title>
      <Paragraph>{message}</Paragraph>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          maxWidth: SIZE * CELL + 8,
          marginBottom: 8,
        }}
      >
        <Space size="large" align="center" wrap>
          <Text strong style={{ fontSize: 24, whiteSpace: 'nowrap' }} aria-live="polite">
            Score: {score}
          </Text>
          <Text type="secondary" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>
            High score: {best}
          </Text>
          <Space size="small" align="center">
            <Text type="secondary" style={{ whiteSpace: 'nowrap' }}>
              Speed
            </Text>
            <Progress
              percent={Math.round(speed * 100)}
              strokeColor="#52c41a"
              size={{ width: 160 }}
              format={(p) => (p === 100 ? 'max' : `${p}%`)}
              aria-label="Speed"
            />
          </Space>
          <Button size="small" disabled={best === 0} onClick={resetHighScore}>
            Reset high score
          </Button>
        </Space>
        <Tag>Length: {snake.length}</Tag>
      </div>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Snake board, score ${score}`}
        style={{
          display: 'block',
          width: '100%',
          maxWidth: SIZE * CELL,
          height: 'auto',
          aspectRatio: '1',
          boxSizing: 'content-box',
          borderRadius: 12,
          border: '4px solid #12295a',
          boxShadow: '0 6px 20px rgba(0, 0, 0, 0.18)',
          marginBottom: 16,
        }}
      />
      <Space wrap>
        <Button
          type="primary"
          disabled={status === 'over'}
          onClick={() => dispatch({ type: 'toggle' })}
        >
          {status === 'running' ? 'Pause' : status === 'paused' ? 'Resume' : 'Start'}
        </Button>
        <Button onClick={reset}>New game</Button>
        <Space.Compact>
          <Button aria-label="Left" onClick={() => dispatch({ type: 'turn', dir: 'left' })}>
            ←
          </Button>
          <Button aria-label="Up" onClick={() => dispatch({ type: 'turn', dir: 'up' })}>
            ↑
          </Button>
          <Button aria-label="Down" onClick={() => dispatch({ type: 'turn', dir: 'down' })}>
            ↓
          </Button>
          <Button aria-label="Right" onClick={() => dispatch({ type: 'turn', dir: 'right' })}>
            →
          </Button>
        </Space.Compact>
      </Space>
    </Card>
  )
}
