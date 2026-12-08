import type { TreeDataNode } from 'antd'

// Children per level: 4 roots, each with 8 children, each of those with 15, then 20.
// Totals: 4 + 32 + 480 + 9600 = 10116 nodes.
export const BRANCHING = [4, 8, 15, 20]

export function buildTree(branching: number[] = BRANCHING) {
  const keys: string[] = []
  const perLevel: number[] = branching.map(() => 0)

  const build = (level: number, parentKey: string): TreeDataNode[] => {
    const nodes: TreeDataNode[] = []
    for (let i = 0; i < branching[level]; i++) {
      const key = parentKey ? `${parentKey}-${i}` : `${i}`
      const isLeaf = level === branching.length - 1
      keys.push(key)
      perLevel[level]++
      nodes.push({
        key,
        title: `Node ${key}`,
        isLeaf,
        children: isLeaf ? undefined : build(level + 1, key),
      })
    }
    return nodes
  }

  const treeData = build(0, '')
  return { treeData, keys, perLevel, total: keys.length }
}

// Keeps nodes whose title contains the query, plus their ancestors.
// A matching node keeps its whole subtree. expandKeys opens the path to every match.
export function filterTree(nodes: TreeDataNode[], query: string) {
  const q = query.trim().toLowerCase()
  const expandKeys: string[] = []
  let matches = 0

  const walk = (list: TreeDataNode[]): TreeDataNode[] => {
    const out: TreeDataNode[] = []
    for (const node of list) {
      const selfMatch = String(node.title).toLowerCase().includes(q)
      const kids = node.children ? walk(node.children) : []
      if (selfMatch) matches++
      if (kids.length) expandKeys.push(String(node.key))
      if (selfMatch) out.push(node)
      else if (kids.length) out.push({ ...node, children: kids })
    }
    return out
  }

  return { treeData: walk(nodes), expandKeys, matches }
}
