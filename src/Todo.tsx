import { useEffect, useState } from 'react'
import {
  Button,
  Card,
  Checkbox,
  ConfigProvider,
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

  const [today] = useState(() =>
    new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
  )

  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#6d5dfc', borderRadius: 10 } }}>
      <Card className="todo-card" styles={{ body: { padding: 0 } }}>
        <div className="todo-hero">
          <Flex justify="space-between" align="center" gap={16}>
            <div>
              <Text className="todo-hero-date">{today}</Text>
              <Title level={2} className="todo-hero-title">
                My tasks
              </Title>
              <Text className="todo-hero-sub">
                {todos.length === 0
                  ? 'Nothing planned yet'
                  : left === 0
                    ? 'All done, nice work! 🎉'
                    : `${left} ${left === 1 ? 'task' : 'tasks'} left`}
              </Text>
            </div>
            <Progress
              type="circle"
              percent={percent}
              size={72}
              strokeColor="#ffffff"
              railColor="rgba(255, 255, 255, 0.25)"
              format={(p) => <span style={{ color: '#fff', fontWeight: 600 }}>{p}%</span>}
            />
          </Flex>

          <Flex gap={8} className="todo-add">
            <Input
              size="large"
              variant="borderless"
              placeholder="What needs to be done?"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onPressEnter={add}
            />
            <Button
              size="large"
              type="primary"
              shape="round"
              onClick={add}
              disabled={!text.trim()}
            >
              + Add
            </Button>
          </Flex>
        </div>

        <div style={{ padding: 24 }}>
          <Flex justify="space-between" align="center" wrap gap={8} style={{ marginBottom: 16 }}>
            <Segmented<Filter>
              shape="round"
              value={filter}
              onChange={setFilter}
              options={[
                { label: `All · ${todos.length}`, value: 'all' },
                { label: `Active · ${left}`, value: 'active' },
                { label: `Done · ${doneCount}`, value: 'done' },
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
              style={{ padding: '32px 0' }}
            />
          ) : (
            <Flex vertical gap={10}>
              {visible.map((todo) => (
                <Flex
                  key={todo.id}
                  align="center"
                  gap={14}
                  className={`todo-item${todo.done ? ' todo-item-done' : ''}`}
                >
                  <Checkbox
                    className="todo-check"
                    checked={todo.done}
                    onChange={() => toggle(todo.id)}
                  />
                  <Text
                    delete={todo.done}
                    type={todo.done ? 'secondary' : undefined}
                    editable={{ onChange: (value) => rename(todo.id, value), tooltip: 'Edit' }}
                    style={{ flex: 1, margin: 0, fontSize: 15 }}
                  >
                    {todo.text}
                  </Text>
                  <Tooltip title="Delete">
                    <Button
                      className="todo-delete"
                      type="text"
                      danger
                      shape="circle"
                      size="small"
                      onClick={() => remove(todo.id)}
                    >
                      ✕
                    </Button>
                  </Tooltip>
                </Flex>
              ))}
            </Flex>
          )}
        </div>
      </Card>
    </ConfigProvider>
  )
}
