import About from './components/About/About';
import Hero from './components/Hero/Hero';
import MobileNotice from './components/MobileNotice/MobileNotice';
import Navbar from './components/Navbar/Navbar';
import { useRoute } from './lib/router';
import { useSeo } from './lib/seo';
import { useMobile } from './lib/useMobile';

export default function App() {
  const path = useRoute();
  const mobile = useMobile();
  const onAbout = path.replace(/\/$/, '') === '/about';

  useSeo(
    onAbout
      ? {
          title: 'About Dot Safari | A globe for people who love geography',
          description:
            'Dot Safari is a personal project by a software engineer who loves geography and exploring. Learn why it exists and who is behind it.',
          path: '/about',
        }
      : {
          title: 'Dot Safari | Explore the world one dot at a time',
          description:
            'Spin a 3D globe made of dots and click any orange one to land in a city. Dot Safari is a geography explorer with hundreds of cities and more added all the time.',
          path: '/',
        },
  );

  if (mobile) return <MobileNotice />;

  return (
    <>
      <Navbar />
      {onAbout ? <About /> : <Hero />}
    </>
  );
}
