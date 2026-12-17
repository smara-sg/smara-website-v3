// Stable collection IDs match the owner gallery; card order never defines a purchase ID.
export const filters = [
  { number: '260001', name: 'Moonlit Mandala', slug: 'moonlit-mandala', image: '/images/ar-mandala-2g.jpg', video: '/images/ar-mandala-2g.mp4', embeddedLogo: true, free: true, shop: true },
  { number: '260002', name: 'Mountain Mandala', slug: 'mountain-mandala', image: '/images/ar-mandala-3b.jpg', video: '/images/ar-mandala-3b.mp4', embeddedLogo: true, shop: true },
  { number: '260003', name: 'Tropical Mandala', slug: 'tropical-mandala-working', image: '/images/ar-mandala-1h.jpg', video: '/images/ar-mandala-001h.mp4', embeddedLogo: true, newRow: true, shop: true },
  { number: '260004', name: 'Rainforest Mandala', slug: 'rainforest-mandala', image: '/images/ar-rainforest-mandala.jpg', video: '/hiddenpage/media/rainforest-mandala.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
  { number: '260005', name: 'Beach Doorway', slug: 'beach-doorway', image: '/images/ar-beach-doorway.jpg', video: '/hiddenpage/media/beach-doorway.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
  { number: '260006', name: 'Mountain Mist', slug: 'mountain-mist', image: '/images/ar-mountain-mist.jpg', video: '/hiddenpage/media/mountain-mist.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
  { number: '260007', name: 'Sun and Sea', slug: 'sun-and-sea', image: '/images/ar-sun-and-sea.jpg', video: '/hiddenpage/media/sun-and-sea.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
  { number: '260008', name: 'Waterfall Peace', slug: 'waterfall-peace', image: '/images/ar-waterfall-peace.jpg', video: '/hiddenpage/media/waterfall-peace.mp4', embeddedLogo: true, embeddedNarration: true, shop: false },
  { number: '260009', name: 'Dancing Lights', slug: 'dancing-lights', image: '/images/ar-dancing-lights.jpg', video: '/hiddenpage/media/dancing-lights.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
  { number: '260010', name: 'Snow Cones', slug: 'snow-cones', image: '/images/ar-snow-cones.jpg', video: '/hiddenpage/media/snow-cones.mp4', embeddedLogo: true, embeddedNarration: true, shop: true },
];
export const shopFilters = filters.filter(filter => filter.shop);
export const paidFilters = shopFilters.filter(filter => !filter.free);
