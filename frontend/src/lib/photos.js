// Free photos from Unsplash (Unsplash License). Credited in the footer and the README.
const unsplash = (id, width = 1600) => `https://images.unsplash.com/${id}?w=${width}&auto=format&fit=crop&q=80`

export const photos = {
  corridor: {
    src: unsplash('photo-1777269749032-d8d458ae594d'),
    alt: 'A calm, empty hospital corridor',
    credit: 'Tasha Kostyuk',
    page: 'https://unsplash.com/photos/Pk-KuizxQv8',
  },
  waitingRoom: {
    src: unsplash('photo-1771574204208-b47e2d863bc5', 1200),
    alt: 'Empty chairs in a bright waiting room',
    credit: 'Adhitya Sibikumar',
    page: 'https://unsplash.com/photos/2d3cHa8RMSY',
  },
  stethoscope: {
    src: unsplash('photo-1763070282928-fe1135165d6d', 1200),
    alt: 'A stethoscope on a white surface',
    credit: 'anita shirmohamadi',
    page: 'https://unsplash.com/photos/ZUQINKxZPOg',
  },
  atHome: {
    src: unsplash('photo-1758598497259-b51e6ed6c73c', 1200),
    alt: 'A man relaxing on a sofa, checking his phone',
    credit: 'Vitaly Gariev',
    page: 'https://unsplash.com/photos/CRSf5dsbPbk',
  },
}

export const clinicPhotos = [photos.waitingRoom, photos.stethoscope, photos.corridor]
