import { useState } from 'react'
import { Col, Image, Modal, Row, Typography } from 'antd'
import { ArcadeCard, ArcadeTitle } from './Arcade'
import { NEON } from './arcadeTheme'

const { Paragraph, Text } = Typography

const GLOW = [NEON.cyan, NEON.pink, NEON.yellow, NEON.blue]

export type Animal = { name: string; src: string; description: string }

// Photos from the Dog CEO open image collection (https://dog.ceo).
const dogs: Animal[] = [
  {
    name: 'Golden Retriever',
    src: 'https://images.dog.ceo/breeds/retriever-golden/mori_1.jpg',
    description: 'Friendly, gentle and eager to please. A classic family dog that loves to fetch and swim.',
  },
  {
    name: 'Labrador',
    src: 'https://images.dog.ceo/breeds/labrador/n02099712_384.jpg',
    description: 'Outgoing and energetic. Labradors are one of the most popular breeds and often work as guide dogs.',
  },
  {
    name: 'German Shepherd',
    src: 'https://images.dog.ceo/breeds/german-shepherd/n02106662_9226.jpg',
    description: 'Smart, loyal and brave. Common as police, rescue and herding dogs.',
  },
  {
    name: 'Husky',
    src: 'https://images.dog.ceo/breeds/husky/n02110185_6850.jpg',
    description: 'Bred to pull sleds in the cold. Known for blue eyes, lots of energy and a talkative howl.',
  },
  {
    name: 'Beagle',
    src: 'https://images.dog.ceo/breeds/beagle/n02088364_10354.jpg',
    description: 'A small scent hound with a great nose. Curious, merry and always following a smell.',
  },
  {
    name: 'Cardigan Corgi',
    src: 'https://images.dog.ceo/breeds/corgi-cardigan/n02113186_10077.jpg',
    description: 'Short legs, long body and a big personality. Originally a cattle herder from Wales.',
  },
  {
    name: 'Pug',
    src: 'https://images.dog.ceo/breeds/pug/n02110958_1975.jpg',
    description: 'A small, wrinkly-faced companion. Charming, playful and happiest next to its people.',
  },
  {
    name: 'Samoyed',
    src: 'https://images.dog.ceo/breeds/samoyed/n02111889_4634.jpg',
    description: 'A fluffy white dog from Siberia, famous for its "Samoyed smile". Gentle and social.',
  },
  {
    name: 'Dalmatian',
    src: 'https://images.dog.ceo/breeds/dalmatian/cooper1.jpg',
    description: 'Known for its black spots. Historically ran alongside horse-drawn carriages and fire wagons.',
  },
  {
    name: 'Shiba Inu',
    src: 'https://images.dog.ceo/breeds/shiba/shiba-10.jpg',
    description: 'An ancient Japanese breed. Alert, independent and fox-like, with a curled tail.',
  },
]

export function PhotoGallery({ title, items }: { title: string; items: Animal[] }) {
  const [open, setOpen] = useState<Animal | null>(null)

  return (
    <ArcadeCard>
      <div style={{ textAlign: 'center' }}>
        <ArcadeTitle>{title}</ArcadeTitle>
        <Text type="secondary">
          {items.length} entries · tap a card to see more
        </Text>
      </div>

      <Row gutter={[16, 16]} style={{ width: '100%' }}>
        {items.map((item, i) => {
          const color = GLOW[i % GLOW.length]
          return (
            <Col key={item.name} xs={12} sm={8}>
              <button
                type="button"
                className="arcade-tile"
                onClick={() => setOpen(item)}
                style={{ ['--glow' as string]: color }}
              >
                <img alt={item.name} src={item.src} loading="lazy" />
                <span className="arcade-tile-label">
                  <span style={{ color, opacity: 0.8 }}>{String(i + 1).padStart(2, '0')}</span>{' '}
                  {item.name}
                </span>
              </button>
            </Col>
          )
        })}
      </Row>

      <Modal
        open={open !== null}
        title={<span style={{ letterSpacing: 2, textTransform: 'uppercase' }}>{open?.name}</span>}
        footer={null}
        onCancel={() => setOpen(null)}
      >
        {open && (
          <>
            <Image
              src={open.src}
              alt={open.name}
              width="100%"
              style={{ maxHeight: 420, objectFit: 'contain', borderRadius: 12 }}
            />
            <Paragraph style={{ marginTop: 12, marginBottom: 0 }}>{open.description}</Paragraph>
          </>
        )}
      </Modal>
    </ArcadeCard>
  )
}

export default function Gallery() {
  return <PhotoGallery title="Dogs" items={dogs} />
}
