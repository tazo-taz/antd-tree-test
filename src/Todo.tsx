import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Checkbox,
  Empty,
  Flex,
  Input,
  Progress,
  Segmented,
  Tooltip,
  Typography,
} from 'antd'

const { Title, Text } = Typography

type Todo = { id: number; text: string; done: boolean }
type Filter = 'all' | 'active' | 'done'

const STORAGE_KEY = 'todo-items'

const load = (): Todo[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Todo[]) : []
  } catch {
    return []
  }
}

export default function TodoPage() {
  const [todos, setTodos] = useState<Todo[]>(load)
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos))
  }, [todos])

  const add = () => {
    const value = text.trim()
    if (!value) return
    setTodos((prev) => [{ id: Date.now(), text: value, done: false }, ...prev])
    setText('')
  }

  const toggle = (id: number) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))
  const remove = (id: number) => setTodos((prev) => prev.filter((t) => t.id !== id))
  const rename = (id: number, value: string) => {
    const next = value.trim()
    if (!next) return
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, text: next } : t)))
  }
  const clearDone = () => setTodos((prev) => prev.filter((t) => !t.done))

  const doneCount = todos.filter((t) => t.done).length
  const left = todos.length - doneCount
  const percent = todos.length ? Math.round((doneCount / todos.length) * 100) : 0
  const visible = todos.filter((t) =>
    filter === 'active' ? !t.done : filter === 'done' ? t.done : true,
  )

  return (
    <Card
      style={{
        borderRadius: 16,
        boxShadow: '0 8px 30px rgba(22, 119, 255, 0.12)',
        overflow: 'hidden',
      }}
      styles={{ body: { padding: 24 } }}
    >
      <Flex justify="space-between" align="center" style={{ marginBottom: 16 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>
            My tasks
          </Title>
          <Text type="secondary">
            {todos.length === 0
              ? 'Nothing planned yet'
              : left === 0
                ? 'All done, nice work!'
                : `${left} ${left === 1 ? 'task' : 'tasks'} left`}
          </Text>
        </div>
        <Progress type="circle" percent={percent} size={56} />
      </Flex>

      <Flex gap={8} style={{ marginBottom: 16 }}>
        <Input
          size="large"
          placeholder="What needs to be done?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onPressEnter={add}
          allowClear
        />
        <Button size="large" type="primary" onClick={add} disabled={!text.trim()}>
          Add
        </Button>
      </Flex>

      <Flex justify="space-between" align="center" wrap gap={8} style={{ marginBottom: 12 }}>
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[
            { label: `All (${todos.length})`, value: 'all' },
            { label: `Active (${left})`, value: 'active' },
            { label: `Done (${doneCount})`, value: 'done' },
          ]}
        />
        <Button type="text" danger onClick={clearDone} disabled={doneCount === 0}>
          Clear completed
        </Button>
      </Flex>

      {visible.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={todos.length === 0 ? 'Add your first task above' : 'No tasks here'}
          style={{ padding: '24px 0' }}
        />
      ) : (
        <Flex vertical gap={8}>
          {visible.map((todo) => (
            <Flex
              key={todo.id}
              align="center"
              gap={12}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                background: todo.done ? 'rgba(0, 0, 0, 0.02)' : 'rgba(22, 119, 255, 0.04)',
                border: '1px solid rgba(5, 5, 5, 0.06)',
                transition: 'background 0.2s',
              }}
            >
              <Checkbox checked={todo.done} onChange={() => toggle(todo.id)} />
              <Text
                delete={todo.done}
                type={todo.done ? 'secondary' : undefined}
                editable={{ onChange: (value) => rename(todo.id, value), tooltip: 'Edit' }}
                style={{ flex: 1, margin: 0, fontSize: 15 }}
              >
                {todo.text}
              </Text>
              <Tooltip title="Delete">
                <Button type="text" danger size="small" onClick={() => remove(todo.id)}>
                  ✕
                </Button>
              </Tooltip>
            </Flex>
          ))}
        </Flex>
      )}
    </Card>
  )
}
