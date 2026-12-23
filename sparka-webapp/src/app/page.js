import { preload } from 'react-dom';
import HomePage from '@/features/home/HomePage';

export default function Home() {
  // Same hero preload the Vite index.html had: the hero photo is the largest paint.
  preload('/images/hero-highway-1600.webp', {
    as: 'image',
    type: 'image/webp',
    imageSrcSet: '/images/hero-highway-960.webp 960w, /images/hero-highway-1600.webp 1600w',
    imageSizes: '(min-width: 1280px) 1200px, 100vw',
    fetchPriority: 'high',
  });
  return <HomePage />;
}
