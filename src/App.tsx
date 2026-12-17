import { lazy, Suspense, useEffect, useState } from 'react';
import { Camera, Link2, QrCode } from 'lucide-react';
import { Routes, Route, Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import FilterQrDialog from './components/FilterQrDialog';
import OptimizedImage from './components/OptimizedImage';
import { filterPath } from './ar/filterLinks';
import { ScrollToTop } from './utils/scrollToTop';
import Navigation from './components/Navigation';
import HeroSection from './components/HeroSection';
import WhatIsSmara from './components/WhatIsSmara';
import Experience from './components/Experience';
import Testimonials from './components/Testimonials';
import Community from './components/Community';
import EventsPage from './components/EventsPage';
import AboutPage from './components/AboutPage';
import GalleryPage from './components/GalleryPage';
import ArtCardsPage from './components/ArtCardsPage';
import NotFoundPage from './components/NotFoundPage';
import PageSeo from './components/PageSeo';
import Footer from './components/Footer';
import DayNightBackdrop from './components/DayNightBackdrop';
import CollectFilterButton from './components/CollectFilterButton';
import AuthProvider from './auth/AuthProvider';
import AccountPage from './components/AccountPage';
import MyFiltersPage, { MemberAccess } from './components/MyFiltersPage';
import { memberSamples } from './auth/filterCatalog';

function Home() {
  return (
    <>
      <DayNightBackdrop />
      <div className="over-landscape">
        <HeroSection />
        <WhatIsSmara />
        <Experience />
        <Testimonials />
        <Community />
        <Footer />
      </div>
    </>
  );
}

import type { ArSample } from './ar/types';

const publicArSamples: ArSample[] = [
  { name: 'Tropical Mandala', slug: 'tropical-mandala', image: '/images/ar-mandala-1h.jpg', video: '/images/ar-mandala-001h.mp4', embeddedLogo: true },
];
const workingArSamples: ArSample[] = [
  { name: 'Moonlit Mandala', slug: 'moonlit-mandala', image: '/images/ar-mandala-2g.jpg', video: '/hiddenpage/media/moonlit-mandala.mp4', embeddedLogo: true },
  { name: 'Mountain Mandala', slug: 'mountain-mandala', image: '/images/ar-mandala-3b.jpg', video: '/hiddenpage/media/mountain-mandala.mp4', embeddedLogo: true },
  { ...publicArSamples[0], slug: 'tropical-mandala-working', newRow: true },
  { name: 'Rainforest Mandala', slug: 'rainforest-mandala', image: '/images/ar-rainforest-mandala.jpg', video: '/hiddenpage/media/rainforest-mandala.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Beach Doorway', slug: 'beach-doorway', image: '/images/ar-beach-doorway.jpg', video: '/hiddenpage/media/beach-doorway.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Mountain Mist', slug: 'mountain-mist', image: '/images/ar-mountain-mist.jpg', video: '/hiddenpage/media/mountain-mist.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Sun and Sea', slug: 'sun-and-sea', image: '/images/ar-sun-and-sea.jpg', video: '/hiddenpage/media/sun-and-sea.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Waterfall Peace', slug: 'waterfall-peace', image: '/images/ar-waterfall-peace.jpg', video: '/hiddenpage/media/waterfall-peace.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Dancing Lights', slug: 'dancing-lights', image: '/images/ar-dancing-lights.jpg', video: '/hiddenpage/media/dancing-lights.mp4', embeddedLogo: true, embeddedNarration: true },
  { name: 'Snow Cones', slug: 'snow-cones', image: '/images/ar-snow-cones.jpg', video: '/hiddenpage/media/snow-cones.mp4', embeddedLogo: true, embeddedNarration: true },
];
const collectionSamples = [
  { name: 'Moonlit Mandala', slug: 'moonlit-mandala', image: '/images/ar-mandala-2g.jpg' },
  { name: 'Mountain Mandala', slug: 'mountain-mandala', image: '/images/ar-mandala-3b.jpg' },
  { name: 'Waterfall and Kingfisher', slug: 'waterfall-kingfisher', image: '/images/ar-waterfall-kingfisher.jpg', showBrand: true },
];
const overlayClass = 'flex min-h-11 max-w-full flex-col items-center justify-center gap-3 px-3 py-3 text-[22px] font-semibold leading-tight text-white [text-shadow:0_2px_3px_rgba(0,0,0,1),0_0_12px_rgba(0,0,0,0.95),0_0_3px_rgba(255,255,255,0.5)] [&>svg]:shrink-0 [&>svg]:[filter:drop-shadow(0_2px_3px_rgba(0,0,0,0.95))_drop-shadow(0_0_5px_rgba(255,255,255,0.65))]';

const arLogo = '/images/smara-ar-logo.png';
const CameraExperience = lazy(() => import('./components/CameraExperience'));

function ArFilterCard({ sample, onQr, number }: { sample: ArSample; onQr: (sample: ArSample) => void; number?: number }) {
  return <li className={`mx-auto w-full max-w-[22rem] min-w-0 ${sample.newRow ? 'min-[480px]:col-span-2 min-[480px]:max-w-[calc(50%_-_0.75rem)]' : ''}`}>
    <div className="relative">
      <OptimizedImage src={sample.image} alt={sample.name} width={1080} height={1920} sizes="(min-width: 768px) 280px, (min-width: 400px) 352px, calc(100vw - 48px)" className="block h-auto w-full rounded-2xl sm:rounded-3xl" />
      <div className="absolute inset-0 grid place-items-center p-3">
        <a href={filterPath(sample.slug)} target="_blank" rel="noopener noreferrer" aria-label={`click me to experience ${sample.name} (opens in a new tab)`} className={overlayClass}>
          <Camera size={60} strokeWidth={1.5} aria-hidden="true" /><span>click me to experience</span>
        </a>
      </div>
    </div>
    {number !== undefined && <p className="mt-3 text-center text-sm font-medium tabular-nums tracking-wide text-mute">{number}</p>}
    <div className="mt-3 flex items-center justify-center gap-5 text-base text-mute">
      <Link to={filterPath(sample.slug)} target="_blank" rel="noopener noreferrer" aria-label={`Share ${sample.name}`} className="inline-flex min-h-12 items-center gap-2 hover:text-ink"><Link2 size={18} strokeWidth={1.5} aria-hidden="true" />share</Link>
      <button type="button" onClick={() => onQr(sample)} aria-label={`QR code for ${sample.name}`} className="inline-flex min-h-12 items-center gap-2 hover:text-ink"><QrCode size={18} strokeWidth={1.5} aria-hidden="true" />QR code</button>
    </div>
    <p className="mt-1 text-center text-sm leading-relaxed text-mute">For best experience, use Google Chrome</p>
  </li>;
}

function ServerRedirect({ to }: { to: string }) {
  useEffect(() => { window.location.replace(to); }, [to]);
  return <p role="status">Opening your AR experience…</p>;
}

function useWorkingAccess(enabled: boolean, accessPath = '/hiddenpage/access.json') {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void fetch(accessPath, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => response.ok && response.headers.get('content-type')?.includes('application/json') ? response.json() : null)
      .then(result => { if (!controller.signal.aborted) setAllowed(result?.authorized === true); })
      .catch(() => {});
    return () => controller.abort();
  }, [enabled, accessPath]);
  return !enabled || allowed;
}

function CollectionCards() {
  return (<ul aria-label="Collect filters" className="mx-auto mt-12 grid max-w-3xl grid-cols-1 gap-6 min-[480px]:grid-cols-2 md:grid-cols-3">
          {collectionSamples.map(sample => <li key={sample.name} className="relative mx-auto w-full max-w-[22rem] [container-type:inline-size]">
            <OptimizedImage src={sample.image} alt={sample.name} width={1080} height={1920} sizes="(min-width: 768px) 240px, (min-width: 480px) 50vw, calc(100vw - 48px)" className="block h-auto w-full rounded-2xl sm:rounded-3xl" />
            {'showBrand' in sample && sample.showBrand && <div aria-label="SMARA" className="pointer-events-none absolute bottom-[3%] right-[5%] flex w-[16%] flex-col items-center gap-[1.8cqw] drop-shadow-[0_0_3px_rgba(255,255,255,0.6)]">
              <img src={arLogo} alt="" width={76} height={144} className="block h-auto w-[42%]" />
              <span className="text-[3.1cqw] font-normal leading-none tracking-[0.27em] text-white">SMARA</span>
            </div>}
            <div className="absolute inset-0 grid place-items-center p-3">
              <CollectFilterButton slug={sample.slug} className={overlayClass} />
            </div>
          </li>)}
        </ul>);
}

function BuyYourOwnPage() {
  return <div className="min-h-screen bg-white">
    <main className="mx-auto min-h-[60vh] max-w-5xl px-6 pb-24 pt-24 text-center md:pt-32">
      <h1 className="display">Collect yours now!</h1>
      <p className="lede mx-auto mt-8 max-w-2xl">Collect a SMARA filter of your own.</p>
      <CollectionCards />
    </main>
    <Footer />
  </div>;
}

function ArExperiencePage({ working = false }: { working?: boolean }) {
  const [searchParams] = useSearchParams();
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => { setClientReady(true); }, []);
  const allowed = useWorkingAccess(working);
  const selectedSample = clientReady ? [...publicArSamples, ...workingArSamples].find(sample => sample.slug === searchParams.get('filter')) : null;
  const [qrSample, setQrSample] = useState<ArSample | null>(null);
  if (selectedSample) return <ServerRedirect to={filterPath(selectedSample.slug)} />;
  return <div className="min-h-screen bg-white">
    <main className="mx-auto min-h-[60vh] max-w-5xl px-6 pb-24 pt-24 text-center md:pt-32">
      <h1 className="display">{working ? 'hidden: working filters' : 'Augmented Reality (AR) Experience'}</h1>
      {allowed ? <>
        <ul aria-label={working ? 'Working AR filters' : 'AR filter samples'} className={working ? 'mx-auto mt-10 grid max-w-xl grid-cols-1 gap-6 min-[480px]:grid-cols-2' : 'mx-auto mt-10 w-full max-w-[22rem] md:max-w-[15rem]'}>
          {(working ? workingArSamples : publicArSamples).map((sample, index) => <ArFilterCard key={sample.slug} sample={sample} number={working ? 260001 + index : undefined} onQr={setQrSample} />)}
        </ul>
        {!working && <CollectionCards />}
      </> : <p role="status" className="mt-10">Owner access required. <a href="/hiddenpage/" className="underline">Sign in</a></p>}
      {qrSample && <FilterQrDialog name={qrSample.name} slug={qrSample.slug} onClose={() => setQrSample(null)} />}
    </main><Footer />
  </div>;
}

function StandaloneCameraPage({ working = false }: { working?: boolean }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [clientReady, setClientReady] = useState(false);
  useEffect(() => { setClientReady(true); }, []);
  const allowed = useWorkingAccess(working);
  const sample = (working ? workingArSamples : publicArSamples).find(value => value.slug === searchParams.get('filter'));
  const legacyPrivate = !working && workingArSamples.find(value => value.slug === searchParams.get('filter'));
  if (clientReady && legacyPrivate) return <ServerRedirect to={filterPath(legacyPrivate.slug)} />;
  if (clientReady && !sample) return <Navigate to={working ? '/hiddenpage/' : '/ar-experience/'} replace />;
  return <main className="min-h-[100dvh] bg-black text-white">
    <h1 className="sr-only">SMARA AR camera</h1>
    {clientReady && allowed && sample
      ? <Suspense fallback={<p role="status" className="p-6 text-center">Opening your AR experience…</p>}><CameraExperience key={sample.slug} sample={sample} onClose={() => navigate(working ? '/hiddenpage/' : '/ar-experience/')} /></Suspense>
      : <p role="status" className="p-6 text-center">{working && !allowed ? 'Owner access required.' : 'Opening your AR experience…'}</p>}
  </main>;
}

function GameProductionPage() {
  const allowed = useWorkingAccess(true, '/gameproduction/access.json');
  return <main className="mx-auto max-w-5xl px-3 py-3">
    <p className="text-sm font-medium tracking-wide text-mute">Private test space</p>
    <h1 className="mt-1 text-lg font-medium text-ink">Game production</h1>
    {allowed ? <div className="space-y-12 pb-10">
      <section aria-labelledby="explorer-heading">
        <h2 id="explorer-heading" className="mt-5 text-xl font-semibold text-ink">Gameboy SG Explorer</h2>
        <p className="mt-1 text-base text-mute">Explore Punggol, cook local favourites, and race mini 4WD cars.</p>
        <iframe title="gameboy SG explorer" src="/gameproduction/explorer.html" sandbox="allow-scripts" className="mt-3 block h-[calc(100dvh-9rem)] min-h-[360px] w-full rounded-2xl border-0" />
      </section>
      <section id="punggol-hop" aria-labelledby="hop-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="hop-heading" className="text-xl font-semibold text-ink">Kaya’s Punggol Hop</h2>
          <a href="/gameproduction/punggol-hop.html" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-black/15 px-4 py-2 text-sm font-medium text-ink hover:bg-black/5">Open game in its own tab</a>
        </div>
        <p className="mt-1 text-base text-mute">A Singapore platform adventure. Hop through 12 little neighbourhoods and bring your breakfast buddies home.</p>
        <iframe title="Kaya’s Punggol Hop" src="/gameproduction/punggol-hop.html" sandbox="allow-scripts" loading="lazy" className="mt-3 block h-[min(85dvh,780px)] min-h-[440px] w-full rounded-2xl border-0" />
      </section>
      <section id="pocket-4wd" aria-labelledby="racer-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="racer-heading" className="text-xl font-semibold text-ink">Pocket 4WD: Punggol Dash</h2>
          <a href="/gameproduction/pocket-4wd.html" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-black/15 px-4 py-2 text-sm font-medium text-ink hover:bg-black/5">Open game in its own tab</a>
        </div>
        <p className="mt-1 text-base text-mute">A retro mini 4WD sprint through Punggol. Chase checkpoints, dodge rivals and beat the clock. Use arrows/WASD or the touch controls.</p>
        <iframe title="Pocket 4WD: Punggol Dash" src="/gameproduction/pocket-4wd.html" sandbox="allow-scripts" loading="lazy" className="mt-3 block h-[min(85dvh,780px)] min-h-[480px] w-full rounded-2xl border-0" />
      </section>
    </div> : <p role="status" className="mt-10 text-mute">Owner access required. <a href="/gameproduction/" className="underline">Sign in</a></p>}
  </main>;
}

function App() {
  const { pathname } = useLocation();
  const cameraPage = ['/ar-camera', '/hiddenpage/camera', '/my-filters/camera'].includes(pathname.replace(/\/$/, ''));
  return (
    <AuthProvider>
    <div className="min-h-screen">
      <PageSeo />
      {!cameraPage && <Navigation />}
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/ar-experience" element={<ArExperiencePage />} />
        <Route path="/buy-your-own" element={<BuyYourOwnPage />} />
        <Route path="/ar-camera" element={<StandaloneCameraPage />} />
        <Route path="/hiddenpage" element={<ArExperiencePage key="working" working />} />
        <Route path="/hiddenpage/camera" element={<StandaloneCameraPage key="working-camera" working />} />
        <Route path="/gameproduction" element={<GameProductionPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/my-filters" element={<MyFiltersPage />} />
        <Route path="/my-filters/camera" element={<MemberCameraPage />} />
        <Route path="/art-cards" element={<ArtCardsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
    </AuthProvider>
  );
}

export default App;

function MemberCameraPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const sample = memberSamples.find(value => value.slug === params.get('filter'));
  return <main className="min-h-[100dvh] bg-white text-ink">
    <h1 className="sr-only">SMARA AR camera</h1>
    <MemberAccess filter={sample?.slug ?? 'unknown'}>
      {sample && <Suspense fallback={<p role="status" className="p-8 text-center">Opening your AR experience…</p>}><CameraExperience sample={sample} onClose={() => navigate('/my-filters/')} /></Suspense>}
    </MemberAccess>
  </main>;
}





