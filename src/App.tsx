import { useState } from 'react';
import About from './components/About/About';
import Hero from './components/Hero/Hero';
import Navbar from './components/Navbar/Navbar';
import PlaceModal from './components/PlaceModal/PlaceModal';
import { useRoute } from './lib/router';
import type { Place } from './types/place';

export default function App() {
  const path = useRoute();
  const [place, setPlace] = useState<Place | null>(null);
  const onAbout = path.replace(/\/$/, '') === '/about';

  return (
    <>
      <Navbar />
      {onAbout ? (
        <About />
      ) : (
        <>
          <Hero onSelect={setPlace} />
          <PlaceModal place={place} onClose={() => setPlace(null)} />
        </>
      )}
    </>
  );
}
