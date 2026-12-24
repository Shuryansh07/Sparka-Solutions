// Banner images under the home page headline. They cross-fade in this order; add more
// by adding entries here (a 21:9-friendly landscape photo, at least 1600px wide is best).
// The first slide is preloaded in src/app/page.js, so keep the two in step.
export const HERO_SLIDES = [
  {
    src: '/images/hero-highway-1600.webp',
    srcSet: '/images/hero-highway-960.webp 960w, /images/hero-highway-1600.webp 1600w, /images/hero-highway-2000.webp 2000w',
    alt: 'A semi truck with its headlights on, driving toward the camera on an open highway at dusk',
    width: 1600,
    height: 1066,
    position: '60% 55%',
  },
  {
    src: '/images/fleet-vans.jpg',
    alt: 'A long row of white delivery vans parked along a tree-lined lot',
    width: 1300,
    height: 867,
    position: '50% 62%',
  },
  {
    src: '/images/fleet-semis.webp',
    alt: 'A row of semi-trucks parked side by side in a lot',
    width: 1200,
    height: 675,
    position: '50% 50%',
  },
];

// How long each image stays before the next one fades in.
export const HERO_SLIDE_MS = 6000;
