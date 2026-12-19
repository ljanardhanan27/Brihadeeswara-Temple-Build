export const ERA_ORDER = [
  'chola-1010',
  'pandya-1250',
  'nayak-1600',
  'maratha-1800',
  'modern-asi',
];

export const ERAS = [
  {
    id: 'chola-1010',
    index: 0,
    yearLabel: '1010 CE',
    shortLabel: 'Chola',
    title: '1010 CE · Imperial Chola Consecration',
    summary:
      'Rajaraja Chola I consecrates the 66 m granite Sri Vimana, inner cloister, and Keralantakan gateway amid open sacred groves.',
    visibleEras: ['chola-1010'],
    showRoads: false,
    showTownLawns: false,
    treeMode: 'chola',
    sun: {
      elevationDeg: 28,
      azimuthDeg: 118,
      color: '#ffdfad',
      intensity: 2.6,
      ambientIntensity: 0.62,
      hemiSky: '#ffe3b5',
      hemiGround: '#593c26',
    },
    sky: {
      top: '#2e4e7a',
      horizon: '#e6b27d',
      fogColor: '#d9a978',
      fogDensity: 0.0014,
    },
  },
  {
    id: 'pandya-1250',
    index: 1,
    yearLabel: '13th c.',
    shortLabel: 'Pandya',
    title: '13th Century · Pandya Goddess Shrine',
    summary:
      'The detached Brihanayaki Amman shrine joins the northwest courtyard, shifting temple layout toward paired Shiva-Goddess worship.',
    visibleEras: ['chola-1010', 'pandya-1250'],
    showRoads: false,
    showTownLawns: false,
    treeMode: 'pandya',
    sun: {
      elevationDeg: 38,
      azimuthDeg: 132,
      color: '#ffe5bd',
      intensity: 2.5,
      ambientIntensity: 0.68,
      hemiSky: '#a8c8e8',
      hemiGround: '#5a432e',
    },
    sky: {
      top: '#2f5e8c',
      horizon: '#e3c79e',
      fogColor: '#ccb693',
      fogDensity: 0.0013,
    },
  },
  {
    id: 'nayak-1600',
    index: 2,
    yearLabel: '16th–17th c.',
    shortLabel: 'Nayak',
    title: '16th–17th c. · Nayak Pavilions & Over-Painting',
    summary:
      'Monolithic Nandi Mandapam and Subrahmanya shrine rise. Fresh Nayak murals are painted directly over soot-darkened Chola frescoes.',
    visibleEras: ['chola-1010', 'pandya-1250', 'nayak-1600'],
    showRoads: false,
    showTownLawns: false,
    treeMode: 'nayak',
    sun: {
      elevationDeg: 44,
      azimuthDeg: 148,
      color: '#ffdfb0',
      intensity: 2.7,
      ambientIntensity: 0.65,
      hemiSky: '#98bce0',
      hemiGround: '#5e4028',
    },
    sky: {
      top: '#284a70',
      horizon: '#d8a679',
      fogColor: '#c29871',
      fogDensity: 0.0015,
    },
  },
  {
    id: 'maratha-1800',
    index: 3,
    yearLabel: '18th–19th c.',
    shortLabel: 'Maratha',
    title: '18th–19th c. · Maratha Fort Walls & Moat',
    summary:
      'Maratha rulers reinforce the outer eastern bastion, defensive moat perimeter, and festive mandapams for royal patronage.',
    visibleEras: ['chola-1010', 'pandya-1250', 'nayak-1600', 'maratha-1800'],
    showRoads: true,
    showTownLawns: false,
    treeMode: 'maratha',
    sun: {
      elevationDeg: 22,
      azimuthDeg: 245,
      color: '#ffcaa0',
      intensity: 2.45,
      ambientIntensity: 0.56,
      hemiSky: '#c7a495',
      hemiGround: '#4a3529',
    },
    sky: {
      top: '#323f63',
      horizon: '#d49a74',
      fogColor: '#bc8d6d',
      fogDensity: 0.0016,
    },
  },
  {
    id: 'modern-asi',
    index: 4,
    yearLabel: 'Today',
    shortLabel: 'Modern ASI',
    title: 'Modern ASI · UNESCO Living Monument',
    summary:
      'Surrounded by modern Thanjavur streets and conserved lawns. ASI peels back Nayak paint (1931) to reveal the hidden Chola frescoes.',
    visibleEras: ['chola-1010', 'pandya-1250', 'nayak-1600', 'maratha-1800', 'modern-asi'],
    showRoads: true,
    showTownLawns: true,
    treeMode: 'modern',
    sun: {
      elevationDeg: 34,
      azimuthDeg: 136,
      color: '#ffe9c6',
      intensity: 2.8,
      ambientIntensity: 0.72,
      hemiSky: '#b7d4ec',
      hemiGround: '#604b36',
    },
    sky: {
      top: '#356a9c',
      horizon: '#e8d7bd',
      fogColor: '#d7cab5',
      fogDensity: 0.0011,
    },
  },
];

export const ERAS_BY_ID = Object.fromEntries(ERAS.map((e) => [e.id, e]));

export function getEra(eraId) {
  return ERAS_BY_ID[eraId] || ERAS[ERAS.length - 1];
}
