import { useState } from 'react'
import { Button, Card, Typography } from 'antd'

const { Title, Paragraph } = Typography

type Cell = 'X' | 'O' | null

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

const findWinner = (board: Cell[]): { player: 'X' | 'O'; line: number[] } | null => {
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

  const winner = findWinner(board)
  const draw = !winner && board.every(Boolean)
  const status = winner
    ? `${winner.player} wins!`
    : draw
      ? "It's a draw."
      : `Next player: ${xNext ? 'X' : 'O'}`

  const play = (index: number) => {
    if (board[index] || winner) return
    const next = board.slice()
    next[index] = xNext ? 'X' : 'O'
    setBoard(next)
    setXNext(!xNext)
  }

  const reset = () => {
    setBoard(Array<Cell>(9).fill(null))
    setXNext(true)
  }

  return (
    <Card>
      <Title level={3} style={{ marginTop: 0 }}>
        X and O
      </Title>
      <Paragraph>{status}</Paragraph>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 80px)',
          gap: 8,
          marginBottom: 16,
        }}
      >
        {board.map((cell, i) => (
          <Button
            key={i}
            aria-label={`Cell ${i + 1}`}
            type={winner?.line.includes(i) ? 'primary' : 'default'}
            style={{ width: 80, height: 80, fontSize: 32, fontWeight: 600 }}
            onClick={() => play(i)}
          >
            {cell ?? ''}
          </Button>
        ))}
      </div>
      <Button onClick={reset}>New game</Button>
    </Card>
  )
}
