import { useState } from 'react'
import { Card, Col, Image, Modal, Row, Typography } from 'antd'

const { Paragraph, Text } = Typography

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
    <Card title={title} style={{ background: '#ff4d4f' }}>
      <Row gutter={[16, 16]}>
        {items.map((dog) => (
          <Col key={dog.name} xs={12} sm={8}>
            <Card
              hoverable
              size="small"
              onClick={() => setOpen(dog)}
              cover={
                <img
                  alt={dog.name}
                  src={dog.src}
                  loading="lazy"
                  style={{ height: 160, objectFit: 'cover' }}
                />
              }
            >
              <Text strong>{dog.name}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal open={open !== null} title={open?.name} footer={null} onCancel={() => setOpen(null)}>
        {open && (
          <>
            <Image
              src={open.src}
              alt={open.name}
              width="100%"
              style={{ maxHeight: 420, objectFit: 'contain' }}
            />
            <Paragraph style={{ marginTop: 12, marginBottom: 0 }}>{open.description}</Paragraph>
          </>
        )}
      </Modal>
    </Card>
  )
}

export default function Gallery() {
  return <PhotoGallery title="Dog gallery" items={dogs} />
}
