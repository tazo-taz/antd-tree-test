import { useEffect, useState } from 'react'
import { Segmented } from 'antd'
import App from './App'
import About from './About'

type Page = 'tree' | 'about'

const fromHash = (): Page => (window.location.hash === '#/about' ? 'about' : 'tree')

export default function Root() {
  const [page, setPage] = useState<Page>(fromHash)

  useEffect(() => {
    const onHash = () => setPage(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <div style={{ maxWidth: 720, margin: '32px auto', padding: '0 16px' }}>
      <Segmented<Page>
        style={{ marginBottom: 16 }}
        value={page}
        onChange={(next) => {
          window.location.hash = next === 'about' ? '/about' : '/'
        }}
        options={[
          { label: 'Tree', value: 'tree' },
          { label: 'About', value: 'about' },
        ]}
      />
      {page === 'about' ? <About /> : <App />}
    </div>
  )
}
