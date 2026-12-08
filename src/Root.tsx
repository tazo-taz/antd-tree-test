import { useEffect, useState } from 'react'
import { Segmented } from 'antd'
import App from './App'
import About from './About'
import Gallery from './Gallery'
import Cats from './Cats'

type Page = 'tree' | 'about' | 'gallery' | 'cats'

const fromHash = (): Page => {
  if (window.location.hash === '#/about') return 'about'
  if (window.location.hash === '#/gallery') return 'gallery'
  if (window.location.hash === '#/cats') return 'cats'
  return 'tree'
}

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
          window.location.hash = next === 'tree' ? '/' : `/${next}`
        }}
        options={[
          { label: 'Tree', value: 'tree' },
          { label: 'About', value: 'about' },
          { label: 'Gallery', value: 'gallery' },
          { label: 'Cats', value: 'cats' },
        ]}
      />
      {page === 'about' ? <About /> : page === 'gallery' ? (
        <Gallery />
      ) : page === 'cats' ? (
        <Cats />
      ) : (
        <App />
      )}
    </div>
  )
}
