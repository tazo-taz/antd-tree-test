import { Card, Flex, Table, Tag, Tree, Typography } from 'antd'
import type { TreeDataNode } from 'antd'
import { BRANCHING } from './treeData'

const { Title, Paragraph, Text } = Typography

// A tiny tree used to point at each term below.
const sample: TreeDataNode[] = [
  {
    key: '0',
    title: 'Node 0 (root)',
    children: [
      {
        key: '0-0',
        title: 'Node 0-0 (child of 0, parent of 0-0-0 and 0-0-1)',
        children: [
          { key: '0-0-0', title: 'Node 0-0-0 (leaf)', isLeaf: true },
          { key: '0-0-1', title: 'Node 0-0-1 (leaf, sibling of 0-0-0)', isLeaf: true },
        ],
      },
      { key: '0-1', title: 'Node 0-1 (leaf, sibling of 0-0)', isLeaf: true },
    ],
  },
  { key: '1', title: 'Node 1 (another root)', children: [{ key: '1-0', title: 'Node 1-0 (leaf)', isLeaf: true }] },
]

const glossary = [
  { term: 'Tree', meaning: 'A hierarchy of items where every item has at most one parent. Think of folders on a disk or an org chart.' },
  { term: 'Node', meaning: 'One item in the tree. Every row you see in the Tree component is a node.' },
  { term: 'Root', meaning: 'A node with no parent, the top of the hierarchy. antd Tree allows several roots (a "forest").' },
  { term: 'Parent / child', meaning: 'A node directly above another is its parent; the node directly below is its child.' },
  { term: 'Sibling', meaning: 'Nodes that share the same parent.' },
  { term: 'Leaf', meaning: 'A node with no children. It has no expand arrow.' },
  { term: 'Ancestor / descendant', meaning: 'Any node on the path up to the root is an ancestor; anything below a node, at any depth, is a descendant.' },
  { term: 'Subtree', meaning: 'A node together with all of its descendants.' },
  { term: 'Level (depth)', meaning: 'How far a node is from the root. Roots are level 1, their children level 2, and so on.' },
  { term: 'Branching factor', meaning: 'How many children each node at a level has.' },
  { term: 'Key', meaning: 'A unique id for each node. antd uses keys to track which nodes are expanded, checked or selected.' },
]

const features = [
  { term: 'treeData', meaning: 'The nodes, as an array of { key, title, children?, isLeaf? } objects.' },
  { term: 'Expand', meaning: 'Opening a node to show its children. Controlled here with expandedKeys / onExpand.' },
  { term: 'Check', meaning: 'With checkable, each node gets a checkbox. Checking a parent checks its whole subtree.' },
  { term: 'Half-checked', meaning: 'A parent shows a partial state when only some of its descendants are checked.' },
  { term: 'Virtual scroll', meaning: 'Setting height makes the Tree render only the rows in view, so thousands of nodes stay fast.' },
  { term: 'showLine', meaning: 'Draws connector lines that make parent/child structure easier to follow.' },
]

const columns = [
  { title: 'Term', dataIndex: 'term', width: 180, render: (t: string) => <Text strong>{t}</Text> },
  { title: 'Meaning', dataIndex: 'meaning' },
]

export default function About() {
  const total = BRANCHING.reduce(
    (acc, n) => {
      const level = acc.prev * n
      return { prev: level, sum: acc.sum + level, levels: [...acc.levels, level] }
    },
    { prev: 1, sum: 0, levels: [] as number[] },
  )

  return (
    <Flex vertical gap="middle">
      <Card>
        <Title level={3} style={{ marginTop: 0 }}>
          What is a node tree?
        </Title>
        <Paragraph>
          A node tree is a way to store items that belong inside other items. Each item is a <Text strong>node</Text>.
          A node can hold other nodes (its <Text strong>children</Text>), and those can hold more, as deep as you like.
          File explorers, menus, categories and comment threads are all trees.
        </Paragraph>
        <Paragraph>Here is a small one. Expand it and compare it with the terms below:</Paragraph>
        <Tree showLine defaultExpandAll treeData={sample} />
      </Card>

      <Card title="Terms">
        <Table rowKey="term" size="small" pagination={false} columns={columns} dataSource={glossary} />
      </Card>

      <Card title="The antd Tree component">
        <Paragraph>
          <Text code>Tree</Text> from Ant Design draws a node tree and handles expanding, selecting and checking nodes.
        </Paragraph>
        <Table rowKey="term" size="small" pagination={false} columns={columns} dataSource={features} />
      </Card>

      <Card title="About this demo">
        <Paragraph>
          The Tree page generates a large tree to test how the component copes with many nodes. Each level has a fixed
          branching factor:
        </Paragraph>
        <Flex wrap gap="small" style={{ marginBottom: 16 }}>
          {BRANCHING.map((n, i) => (
            <Tag key={i}>
              level {i + 1}: {n} per parent = {total.levels[i]} nodes
            </Tag>
          ))}
          <Tag color="blue">{total.sum} nodes in total</Tag>
        </Flex>
        <Paragraph>
          Keys describe the path from the root. <Text code>2-5-11</Text> means: root number 2, its child number 5, and
          that node's child number 11 (all counting from 0).
        </Paragraph>
        <Paragraph style={{ marginBottom: 0 }}>
          Search keeps every node whose title contains the text, plus its ancestors so you can see where it sits, and
          expands the path to each match.
        </Paragraph>
      </Card>
    </Flex>
  )
}
