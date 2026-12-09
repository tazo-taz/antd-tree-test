import { useEffect, useReducer } from 'react'
import { Button, Card, Space, Tag, Typography } from 'antd'

const { Title, Paragraph } = Typography

const SIZE = 20
const CELL = 18
const TICK_MS = 120

type Point = { x: number; y: number }
type Dir = 'up' | 'down' | 'left' | 'right'
type Status = 'ready' | 'running' | 'paused' | 'over'

type State = {
  snake: Point[]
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
  return { snake, dir: 'right', queue: [], food: placeFood(snake, rand), score: 0, status: 'ready' }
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
      if (hitWall || hitSelf) return { ...state, dir, queue, status: 'over' }
      const snake = [next, ...body]
      if (!eats) return { ...state, snake, dir, queue }
      const food = placeFood(snake, action.rand)
      return {
        ...state,
        snake,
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
  const { snake, food, score, status } = state

  useEffect(() => {
    if (status !== 'running') return
    const id = window.setInterval(() => dispatch({ type: 'tick', rand: Math.random() }), TICK_MS)
    return () => window.clearInterval(id)
  }, [status])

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

  const reset = () => dispatch({ type: 'reset', rand: Math.random() })

  const message =
    status === 'ready'
      ? 'Press an arrow key (or WASD) to start.'
      : status === 'paused'
        ? 'Paused. Press space to continue.'
        : status === 'over'
          ? `Game over! Final score: ${score}.`
          : 'Eat the food, avoid the walls and your tail. Space pauses.'

  const cells = new Map<string, string>()
  snake.forEach((p, i) => cells.set(`${p.x},${p.y}`, i === 0 ? '#237804' : '#52c41a'))
  cells.set(`${food.x},${food.y}`, '#f5222d')

  return (
    <Card>
      <Title level={3} style={{ marginTop: 0 }}>
        Snake
      </Title>
      <Space style={{ marginBottom: 8 }}>
        <Tag color="green">Score: {score}</Tag>
        <Tag>Length: {snake.length}</Tag>
      </Space>
      <Paragraph>{message}</Paragraph>
      <div
        role="img"
        aria-label={`Snake board, score ${score}`}
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${SIZE}, ${CELL}px)`,
          gridAutoRows: CELL,
          width: SIZE * CELL,
          border: '2px solid #d9d9d9',
          background: '#fafafa',
          marginBottom: 16,
        }}
      >
        {Array.from({ length: SIZE * SIZE }, (_, i) => {
          const color = cells.get(`${i % SIZE},${Math.floor(i / SIZE)}`)
          return (
            <div
              key={i}
              style={{ background: color, borderRadius: color === '#f5222d' ? '50%' : 3 }}
            />
          )
        })}
      </div>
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
