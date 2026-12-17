export const SITE_URL = 'https://smara.online'
export const OG_IMAGE = `${SITE_URL}/images/og-seaside-smara-v2.jpg`
export const OG_IMAGE_ALT = 'SMARA seaside watercolour — A little art. A moment of calm.'

export type PageHead = {
  title: string
  description: string
  canonical?: string
  noindex: boolean
  preloadHero: boolean
  image: string
  imageAlt: string
}

const pages: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'SMARA — Self-Gaze Meditation Augmented Reality Art',
    description:
      'Self-gaze meditation augmented reality art. Discover inner peace as art, music, and your own reflection guide you inward.',
  },
  '/gallery': {
    title: 'SMARA Art',
    description:
      'SMARA artworks do more than just promote mental wellbeing. They also function as affordable art pieces to beautify homes, offices, hospitals, and schools. Simply purchase any artwork from our webstore and you get a premium art print as well as a custom AR filter that you can use for practice anytime!',
  },
  '/events': {
    title: 'SMARA Events',
    description:
      'Join our community for workshops, retreats, and gatherings focused on self-gaze meditation and mindful living.',
  },
  '/buy-your-own': {
    title: 'Get Yours Now | SMARA',
    description: 'Explore SMARA filters to collect for your own mindful moments.',
  },
  '/ar-experience': {
    title: 'Augmented Reality (AR) Experience | SMARA',
    description: 'Explore SMARA’s interactive augmented reality camera filters as they become available.',
  },
  '/ar-camera': {
    title: 'AR Camera | SMARA',
    description: 'Experience SMARA artwork with your camera.',
  },
  '/hiddenpage': { title: 'hidden: working filters | SMARA', description: 'Owner working filters.' },
  '/hiddenpage/camera': { title: 'Working AR Camera | SMARA', description: 'Owner AR camera.' },
  '/gameproduction': { title: 'Game production | SMARA', description: 'Private browser game test space.' },
  '/account': { title: 'Your SMARA Account', description: 'Create your free SMARA account and unlock Moonlit Mandala, an exclusive free AR filter.' },
  '/cart': { title: 'Your cart | SMARA', description: 'Collect your SMARA art filters.' },
  '/my-filters': { title: 'My filters | SMARA', description: 'Your personal SMARA filter collection.' },
  '/my-filters/camera': { title: 'Your AR experience | SMARA', description: 'Your purchased SMARA experience.' },
  '/about': {
    title: 'About SMARA',
    description:
      "SMARA is a mindfulness practice that involves a deep and direct gaze at one's own reflection, for relaxation, self-awareness, and self-acceptance.",
  },
  '/art-cards': {
    title: 'SMARA Art Cards',
    description:
      'Discover SMARA Art Cards, where beautiful artwork meets mindful technology. Transform art into interactive meditation.',
  },
}

function normalizePath(pathname: string) {
  if (!pathname) return '/'
  const withSlash = pathname.startsWith('/') ? pathname : `/${pathname}`
  if (withSlash.length > 1 && withSlash.endsWith('/')) return withSlash.slice(0, -1)
  return withSlash
}

export function pageHead(pathname: string): PageHead {
  const path = normalizePath(pathname)
  const page = pages[path]
  if (!page) {
    return {
      title: 'Page Not Found | SMARA',
      description:
        'That address does not match a page on SMARA. Explore self-gaze meditation, artworks, events, and about the practice.',
      noindex: true,
      preloadHero: false,
      image: OG_IMAGE,
      imageAlt: OG_IMAGE_ALT,
    }
  }

  return {
    title: page.title,
    description: page.description,
    // Netlify serves directory indexes at a trailing slash (/gallery → 301 /gallery/).
    canonical: `${SITE_URL}${path === '/' ? '/' : `${path}/`}`,
    noindex: path === '/cart' || path === '/ar-camera' || path === '/account' || path === '/gameproduction' || path.startsWith('/my-filters') || path.startsWith('/hiddenpage'),
    preloadHero: path === '/',
    image: OG_IMAGE,
    imageAlt: OG_IMAGE_ALT,
  }
}

