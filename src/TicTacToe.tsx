import { useState } from 'react'
import { Button, Space, Statistic, Tag, Typography } from 'antd'
import { ArcadeCard, ArcadeTitle } from './Arcade'
import { ARCADE_FONT, NEON } from './arcadeTheme'

const { Text } = Typography

type Player = 'X' | 'O'
type Cell = Player | null

const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

const COLOR: Record<Player, string> = { X: NEON.pink, O: NEON.cyan }

const findWinner = (board: Cell[]): { player: Player; line: number[] } | null => {
  for (const line of LINES) {
    const [a, b, c] = line
    const player = board[a]
    if (player && player === board[b] && player === board[c]) return { player, line }
  }
  return null
}

export default function TicTacToe() {
  const [board, setBoard] = useState<Cell[]>(() => Array<Cell>(9).fill(null))
  const [xNext, setXNext] = useState(true)
  const [score, setScore] = useState({ X: 0, O: 0, draw: 0 })

  const winner = findWinner(board)
  const draw = !winner && board.every(Boolean)
  const next: Player = xNext ? 'X' : 'O'

  const play = (index: number) => {
    if (board[index] || winner) return
    const nextBoard = board.slice()
    nextBoard[index] = next
    setBoard(nextBoard)
    setXNext(!xNext)
    const won = findWinner(nextBoard)
    if (won) setScore((s) => ({ ...s, [won.player]: s[won.player] + 1 }))
    else if (nextBoard.every(Boolean)) setScore((s) => ({ ...s, draw: s.draw + 1 }))
  }

  const reset = () => {
    setBoard(Array<Cell>(9).fill(null))
    setXNext(true)
  }

  const statusTag = winner ? (
    <Tag color={winner.player === 'X' ? 'magenta' : 'cyan'}>{winner.player} WINS</Tag>
  ) : draw ? (
    <Tag color="gold">DRAW</Tag>
  ) : (
    <Tag color={next === 'X' ? 'magenta' : 'cyan'}>{next} TO MOVE</Tag>
  )

  const message = winner
    ? `Player ${winner.player} takes the round!`
    : draw
      ? 'Nobody wins this one.'
      : `Player ${next}, pick a square.`

  return (
    <ArcadeCard>
      <div style={{ textAlign: 'center' }}>
        <ArcadeTitle>X and O</ArcadeTitle>
        <Space size="small" align="center">
          {statusTag}
          <Text type="secondary">{message}</Text>
        </Space>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 12,
          width: '100%',
          maxWidth: 360,
        }}
      >
        {[
          { title: 'X WINS', value: score.X, color: NEON.pink },
          { title: 'DRAWS', value: score.draw, color: NEON.yellow },
          { title: 'O WINS', value: score.O, color: NEON.cyan },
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
              styles={{
                content: {
                  color: s.color,
                  fontFamily: ARCADE_FONT,
                  fontWeight: 800,
                  fontSize: 28,
                  textShadow: `0 0 10px ${s.color}aa`,
                },
              }}
            />
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 10,
          width: '100%',
          maxWidth: 360,
          padding: 12,
          borderRadius: 16,
          background: '#0f0b2b',
          border: `4px solid ${NEON.cyan}`,
          boxShadow:
            '0 0 18px rgba(60, 240, 192, 0.55), 0 0 60px rgba(77, 140, 255, 0.25), inset 0 0 20px rgba(0,0,0,0.6)',
        }}
      >
        {board.map((cell, i) => {
          const lit = winner?.line.includes(i)
          const color = cell ? COLOR[cell] : NEON.cyan
          return (
            <button
              key={i}
              type="button"
              aria-label={`Cell ${i + 1}${cell ? `, ${cell}` : ''}`}
              className="ttt-cell"
              disabled={Boolean(cell) || Boolean(winner)}
              onClick={() => play(i)}
              style={{
                aspectRatio: '1',
                borderRadius: 12,
                border: `2px solid ${lit ? color : 'rgba(60, 240, 192, 0.18)'}`,
                background: lit ? `${color}22` : '#120d33',
                boxShadow: lit ? `0 0 18px ${color}aa, inset 0 0 18px ${color}55` : 'none',
                color,
                fontFamily: ARCADE_FONT,
                fontSize: 'clamp(40px, 12vw, 64px)',
                fontWeight: 900,
                lineHeight: 1,
                textShadow: cell ? `0 0 12px ${color}, 0 0 24px ${color}88` : 'none',
                cursor: cell || winner ? 'default' : 'pointer',
              }}
            >
              {cell ?? ''}
            </button>
          )
        })}
      </div>

      <Space size="middle" wrap style={{ justifyContent: 'center' }}>
        <Button
          type="primary"
          size="large"
          shape="round"
          onClick={reset}
          style={{ fontWeight: 800, letterSpacing: 2, boxShadow: '0 0 14px rgba(19, 194, 194, 0.6)' }}
        >
          ↻ NEW ROUND
        </Button>
        <Button
          size="large"
          shape="round"
          disabled={score.X + score.O + score.draw === 0}
          onClick={() => setScore({ X: 0, O: 0, draw: 0 })}
          style={{ letterSpacing: 2 }}
        >
          RESET SCORE
        </Button>
      </Space>
    </ArcadeCard>
  )
}
