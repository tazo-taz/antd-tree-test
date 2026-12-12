import { PhotoGallery } from './Gallery'
import type { Animal } from './Gallery'
import Snowfall from './Snowfall'

// Photos from The Cat API image collection (https://thecatapi.com).
const cats: Animal[] = [
  {
    name: 'Persian',
    src: 'https://cdn2.thecatapi.com/images/MTY0MDgwOA.jpg',
    description: 'Long silky coat and a flat face. Calm, quiet and happiest lounging indoors.',
  },
  {
    name: 'Siamese',
    src: 'https://cdn2.thecatapi.com/images/S-1YzA7-_.jpg',
    description: 'Blue eyes and dark points on the ears, face and tail. Very vocal and social.',
  },
  {
    name: 'Maine Coon',
    src: 'https://cdn2.thecatapi.com/images/MTk4MTAxOQ.jpg',
    description: 'One of the largest domestic breeds. A gentle giant with tufted ears and a bushy tail.',
  },
  {
    name: 'Bengal',
    src: 'https://cdn2.thecatapi.com/images/7i1.jpg',
    description: 'A spotted, wild-looking coat like a small leopard. Active, curious and loves to climb.',
  },
  {
    name: 'Ragdoll',
    src: 'https://cdn2.thecatapi.com/images/MTc4NzYzMg.jpg',
    description: 'Goes limp when picked up, which gave it its name. Relaxed, affectionate and blue-eyed.',
  },
  {
    name: 'Scottish Fold',
    src: 'https://cdn2.thecatapi.com/images/a80.jpg',
    description: 'Known for its folded ears and round, owl-like face. Sweet and easygoing.',
  },
  {
    name: 'British Shorthair',
    src: 'https://cdn2.thecatapi.com/images/MTk2OTMyNw.jpg',
    description: 'A dense, plush coat and chubby cheeks. Calm, independent and easy to live with.',
  },
  {
    name: 'Sphynx',
    src: 'https://cdn2.thecatapi.com/images/9uo.jpg',
    description: 'Almost hairless and warm to the touch. Playful, attention-loving and very friendly.',
  },
  {
    name: 'Abyssinian',
    src: 'https://cdn2.thecatapi.com/images/MTk0MTcyOQ.jpg',
    description: 'A ticked, warm-colored coat and big ears. One of the oldest and most active breeds.',
  },
  {
    name: 'Russian Blue',
    src: 'https://cdn2.thecatapi.com/images/d9p.jpg',
    description: 'A shimmering silver-blue coat and green eyes. Gentle, quiet and a bit shy with strangers.',
  },
]

export default function Cats() {
  return (
    <>
      <PhotoGallery title="Cats" items={cats} />
      <Snowfall images={cats.map((c) => c.src)} />
    </>
  )
}
