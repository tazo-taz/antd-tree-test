import { useMemo, useState } from 'react'
import type { Key } from 'react'
import { Button, Card, Empty, Input, Space, Tag, Tree, Typography } from 'antd'
import { buildTree, filterTree } from './treeData'

export default function App() {
  const { treeData, keys, perLevel, total } = useMemo(() => buildTree(), [])
  const [expandedKeys, setExpandedKeys] = useState<Key[]>([])
  const [checkedKeys, setCheckedKeys] = useState<Key[]>([])
  const [query, setQuery] = useState('')
  const [found, setFound] = useState<ReturnType<typeof filterTree> | null>(null)

  const onSearch = (value: string) => {
    setQuery(value)
    if (!value.trim()) {
      setFound(null)
      setExpandedKeys([])
      return
    }
    const result = filterTree(treeData, value)
    setFound(result)
    setExpandedKeys(result.expandKeys)
  }

  const needle = query.trim().toLowerCase()
  const renderTitle = (node: { title?: unknown }) => {
    const text = String(node.title)
    const at = needle ? text.toLowerCase().indexOf(needle) : -1
    if (at < 0) return text
    return (
      <>
        {text.slice(0, at)}
        <mark>{text.slice(at, at + needle.length)}</mark>
        {text.slice(at + needle.length)}
      </>
    )
  }

  return (
    <div style={{ maxWidth: 720, margin: '32px auto', padding: '0 16px' }}>
      <Card title="Ant Design Tree">
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Space wrap>
            <Tag color="blue">{total} nodes</Tag>
            {perLevel.map((count, level) => (
              <Tag key={level}>
                level {level + 1}: {count}
              </Tag>
            ))}
          </Space>

          <Input.Search
            allowClear
            placeholder="Search nodes, e.g. 2-5-11"
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            onSearch={onSearch}
          />

          <Space wrap>
            <Button type="primary" onClick={() => setExpandedKeys(keys)}>
              Expand all
            </Button>
            <Button onClick={() => setExpandedKeys([])}>Collapse all</Button>
            <Button onClick={() => setCheckedKeys([])}>Clear checked</Button>
            <Typography.Text type="secondary">
              expanded {expandedKeys.length}, checked {checkedKeys.length}
              {found && `, matches ${found.matches}`}
            </Typography.Text>
          </Space>

          {/* height turns on virtual scrolling, so only visible rows are rendered */}
          {found && found.matches === 0 && <Empty description="No nodes match" />}
          <Tree
            checkable
            titleRender={renderTitle}
            showLine
            height={600}
            treeData={found ? found.treeData : treeData}
            expandedKeys={expandedKeys}
            onExpand={(next) => setExpandedKeys(next)}
            checkedKeys={checkedKeys}
            onCheck={(next) => setCheckedKeys(Array.isArray(next) ? next : next.checked)}
          />
        </Space>
      </Card>
    </div>
  )
}
