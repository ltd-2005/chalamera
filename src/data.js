// All copy, rooms and the 50-picture budget live here. Everything is invented.
export const HOTEL = {
  name: 'Chalamera',
  full: 'Hotel Chalamera',
  village: 'Chalamera',
  region: 'Engadin, Graubünden, Switzerland',
  altitude: '1,780 m',
  tz: 'Europe/Zurich',
  lead: 'A mountain post house from 1904, reopened as a hotel of 34 rooms above the Val Chalamera.',
  phone: '+41 81 555 01 04',
  mail: 'stay@chalamera.example',
  address: 'Via Dals Pins 4, 7500 Chalamera, Switzerland',
};

// The site uses exactly 50 different pictures: 44 photos, two layers of the footer view, its two shutters and two background textures.
// Batches set the order and therefore the numbers. To renumber, move a line; nothing else holds a number.
// Each entry: [key, ratio, caption]. The caption also gives the file its name. Prompt texts: scripts/photo-briefs.mjs.
export const BATCHES = [
  { name: 'The house after dark', photos: [
    ['house-blue', '16:9', 'The house at blue hour'],
    ['night-roof', '3:5', 'Night above the roof'],
    ['lantern', '3:5', 'The lantern on the path'],
    ['footer-far', '16:9', 'Footer valley at night'],
    ['footer-near', '16:9', 'Footer foreground cut out'] ] },
  { name: 'The house by day', photos: [
    ['house-day', '16:9', 'A guest comes home at noon'],
    ['bus-door', '16:9', 'The post bus at the door'],
    ['village', '16:9', 'The village under snow'],
    ['footprints', '16:9', 'Footprints to the snow line'],
    ['summer', '3:2', 'The meadow in July'] ] },
  { name: 'The winter valley', photos: [
    ['first-tracks', '3:5', 'First tracks'],
    ['lake', '3:5', 'The frozen lake'],
    ['snowshoes', '3:2', 'Two on snowshoes'],
    ['train', '3:2', 'The narrow-gauge train'] ] },
  { name: 'Old photographs', photos: [
    ['coach', '3:2', 'The post coach'],
    ['old-bus', '3:2', 'The first post bus'] ] },
  { name: 'Inside the old house', photos: [
    ['pine-door', '4:5', 'The pine door'],
    ['hallway', '3:2', 'The long hallway'],
    ['keys', '4:5', 'Brass keys'],
    ['lounge', '3:2', 'An hour by the window'],
    ['stove-fire', '3:5', 'The stove lit at six'],
    ['oil-beam', '4:5', 'Oil on an old beam'],
    ['tiles', '3:2', 'Stove tiles on the floor'] ] },
  { name: 'Stüva Alba', photos: [
    ['alba-room', '16:9', 'Stüva Alba'],
    ['alba-blanket', '4:5', 'Wool on pine'],
    ['alba-tub', '3:2', 'The copper tub'] ] },
  { name: 'Chesa Suite', photos: [
    ['chesa-room', '16:9', 'Chesa Suite'],
    ['chesa-stove', '4:5', 'The green stove'],
    ['chesa-desk', '3:2', 'The writing desk'] ] },
  { name: 'Stalla Loft', photos: [
    ['stalla-room', '16:9', 'Stalla Loft'],
    ['stalla-wall', '4:5', 'Barn wood'],
    ['stalla-basin', '3:2', 'Oak and concrete'] ] },
  { name: 'Lai Suite', photos: [
    ['lai-room', '16:9', 'Lai Suite'],
    ['lai-glass', '4:5', 'Water on stone'],
    ['lai-bath', '3:2', 'The stone bath'] ] },
  { name: 'Piz Suite', photos: [
    ['piz-room', '16:9', 'Piz Suite'],
    ['piz-chair', '4:5', 'Sheepskin by the fire'],
    ['piz-terrace', '3:2', 'Two cups outside'] ] },
  { name: 'The table', photos: [
    ['long-table', '3:2', 'The long table'],
    ['venison', '4:5', 'Venison and pickled berries'],
    ['breakfast', '3:2', 'A slow breakfast'],
    ['bread', '4:5', 'Bread at five'],
    ['cheese', '4:5', 'Alpine cheese'] ] },
  { name: 'The spa', photos: [
    ['pool', '16:9', 'The pool in the rock'],
    ['towels', '3:2', 'Towels and birch'],
    ['robes', '3:2', 'Down to the water'] ] },
  { name: 'Footer shutters and textures', photos: [
    ['door-left', '9:16', 'Left footer shutter'],
    ['door-right', '9:16', 'Right footer shutter'],
    ['tx-wool', '1:1', 'Wool texture'],
    ['tx-pine', '4:3', 'Stone pine texture'] ] },
];
const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const PHOTOS = BATCHES.flatMap((b) => b.photos.map(([key, ratio, title]) => ({ key, ratio, title, batch: b.name, slug: slug(title) }))).map((p, i) => ({ id: i + 1, ...p }));
// photos that hang on the site as pictures (the rest are footer layers, shutters and textures)
export const PICTURES = PHOTOS.filter((p) => !/^(tx|footer|door)-/.test(p.key));
const BY_KEY = Object.fromEntries(PHOTOS.map((p) => [p.key, p]));
export const photoOf = (key) => { const p = BY_KEY[key]; if (!p) throw new Error(`No photo called ${key}`); return p; };

// Longest side of each size, in pixels. WebP has three of them, AVIF all five
export const LONG = { s: 640, k: 960, m: 1280, x: 1800, l: 2400 };
export const img = (key, size = 'l', ext = format) => `${import.meta.env?.BASE_URL ?? './'}images/img-${String(photoOf(key).id).padStart(2, '0')}-${size}.${ext}`;
// AVIF where the browser can show it (about a third lighter), WebP otherwise. Pages wait for formatReady, a few milliseconds.
export let format = 'webp';
export const formatReady = typeof Image === 'undefined' ? Promise.resolve() : new Promise((res) => { const t = new Image(); t.onload = () => { if (t.width) format = 'avif'; res(); }; t.onerror = res;
  t.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAIQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAAKW1kYXQSAAoIGAAGiAhoNCAyExlHh4Yhh5555oAAAJBAyRxhQr4='; });
export const SIZES = { webp: ['s', 'm', 'l'], avif: ['s', 'k', 'm', 'x', 'l'] };
// where a tight crop should look, for photos whose subject is not in the middle
const FOCUS = { 'night-roof': '50% 76%', lantern: '50% 46%', lake: '50% 34%', 'stove-fire': '50% 56%' };
export const focusOf = (key) => FOCUS[key] || '50% 50%';
export const ratioOf = (key) => { const [a, b] = photoOf(key).ratio.split(':'); return a / b; };

export const ROOMS = [
  {
    slug: 'stueva-alba', no: '01', name: ['Stüva', 'Alba'], size: '28 m²', guests: '2', bed: 'King bed', from: 'CHF 420',
    tag: 'Pine-panelled double with a slope view',
    lines: [
      'Our smallest room is panelled in <b>pale stone pine</b> that smells of <b class="hl">the forest after rain.</b>',
      'A deep window seat looks over the Val Chalamera, and the bathroom holds a round copper tub.',
    ],
    photos: ['alba-room', 'alba-blanket', 'alba-tub'],
    facts: ['Stone pine panelling', 'Copper bathtub', 'Window seat', 'Morning sun'],
  },
  {
    slug: 'chesa-suite', no: '02', name: ['Chesa', 'Suite'], size: '54 m²', guests: '2 to 3', bed: 'King bed and daybed', from: 'CHF 690',
    tag: 'Two floors, a tiled stove, a quiet desk',
    lines: [
      'The original post master\'s apartment, with <b class="hl">a green glazed stove</b> that heats the whole floor.',
      'Sleep upstairs under the beams, read downstairs by the window.',
    ],
    photos: ['chesa-room', 'chesa-stove', 'chesa-desk'],
    facts: ['Tiled stove', 'Two floors', 'Writing desk', 'Pine view'],
  },
  {
    slug: 'stalla-loft', no: '03', name: ['Stalla', 'Loft'], size: '62 m²', guests: '2', bed: 'Super-king bed', from: 'CHF 740',
    tag: 'The old barn, turned into glass and timber',
    lines: [
      'We kept the hand-hewn beams and the hay door, and added a wall of glass toward the meadow.',
      'It is the most open room in the house, <b class="hl">and the quietest.</b>',
    ],
    photos: ['stalla-room', 'stalla-wall', 'stalla-basin'],
    facts: ['Double-height glass', 'Original beams', 'Oak and concrete bath', 'Meadow view'],
  },
  {
    slug: 'lai-suite', no: '04', name: ['Lai', 'Suite'], size: '58 m²', guests: '2', bed: 'King bed', from: 'CHF 820',
    tag: 'Corner suite above the lake',
    lines: [
      'Two walls of windows face the Lai da Chalamera, which freezes from December to April.',
      'A stone bath sits beside the glass, so you can <b class="hl">watch the weather from the water.</b>',
    ],
    photos: ['lai-room', 'lai-glass', 'lai-bath'],
    facts: ['Lake view', 'Stone bath', 'Corner windows', 'Breakfast in room'],
  },
  {
    slug: 'piz-suite', no: '05', name: ['Piz', 'Suite'], size: '96 m²', guests: '2 to 4', bed: 'Two king beds', from: 'CHF 1,350',
    tag: 'The top floor with a terrace to the peaks',
    lines: [
      'The whole top floor, with a fireplace, a long terrace and <b class="hl">sunrise on the three peaks.</b>',
      'Breakfast, a private sauna and a bottle of the village\'s own gentian spirit are included.',
    ],
    photos: ['piz-room', 'piz-chair', 'piz-terrace'],
    facts: ['Private terrace', 'Fireplace', 'Private sauna', 'Sunrise on the peaks'],
  },
];

export const STRIPS = [
  { n: 'lantern', title: 'Arrival', line: 'A lantern on the path, a door that opens before you knock.' },
  { n: 'first-tracks', title: 'First tracks', line: 'The lift opens at nine. The slope is yours until then.' },
  { n: 'stove-fire', title: 'The stove', line: 'Lit at six, still warm at midnight.' },
  { n: 'lake', title: 'The lake', line: 'Frozen from December. You can walk across it by January.' },
  { n: 'night-roof', title: 'Night sky', line: 'No streetlights in the whole valley.' },
];

// Marquees by name: words, and the photos shown as small tiles between them (never people)
export const MARQUEES = {
  house: [['Stone pine', 'Tiled stoves', 'Slow breakfasts', 'Gentian spirit', 'Wool and linen', 'Copper baths'], ['alba-blanket', 'chesa-stove', 'cheese', 'pine-door', 'keys', 'alba-tub']],
  valley: [['Skiing', 'Snowshoes', 'Frozen lake', 'Post bus', 'Night sky', 'Sledding'], ['first-tracks', 'footprints', 'lake', 'lantern', 'night-roof', 'house-blue']],
  stay: [['Come up', 'Stay a while', 'Take the post bus', 'Bring wool socks', 'Leave the car'], ['lantern', 'stove-fire', 'train', 'alba-blanket', 'village']],
  rooms: [['Stüva Alba', 'Chesa Suite', 'Stalla Loft', 'Lai Suite', 'Piz Suite'], ['alba-room', 'chesa-room', 'stalla-room', 'lai-room', 'piz-room']],
  table: [['Venison', 'Alpine cheese', 'Bread at five', 'Pickled berries', 'Warm water', 'One lamp'], ['venison', 'cheese', 'breakfast', 'towels', 'pool', 'hallway']],
};


// Invented numbers for the stats and the map.
export const STATS = [
  { v: 1780, suffix: ' m', label: 'above the sea' },
  { v: 34, suffix: '', label: 'rooms and suites' },
  { v: 120, suffix: '', label: 'winters since 1904' },
  { v: 300, suffix: '', label: 'days with sun' },
];
export const ROUTE = [
  { name: 'Zürich', alt: 410, x: 150, y: 120, time: 'Start', note: 'Take the fast train south-east along the Walensee.' },
  { name: 'Chur', alt: 585, x: 300, y: 310, time: '1 h 15', note: 'Change to the narrow-gauge line at platform 9.' },
  { name: 'Tiefencastel', alt: 850, x: 520, y: 395, time: '2 h 00', note: 'The post bus waits across from the station.' },
  { name: 'Chalamera', alt: 1780, x: 800, y: 270, time: '3 h 10', note: 'The bus stops at the door at 10:12 and 15:12.' },
];
export const GALLERY = [
  { n: 'pool', title: 'Bogn', line: 'A pool kept at 34 degrees, one lamp.', v: 'iris', c: '1 / span 5', d: 0.06 },
  { n: 'long-table', title: 'Cuschina', line: 'One menu, one long table.', v: 'left', c: '7 / span 6', d: 0.12 },
  { n: 'lantern', title: 'The path', line: 'A lantern at dusk.', v: 'up', c: '2 / span 3', d: 0.2 },
  { n: 'stalla-basin', title: 'Stalla washbasin', line: 'Concrete, oak and a meadow.', v: 'diamond', c: '6 / span 4', d: 0.04 },
  { n: 'village', title: 'The village', line: 'Roofs under snow, the spire beyond.', v: 'slit', c: '1 / span 7', d: 0.1 },
  { n: 'chesa-stove', title: 'Green stove', line: 'Glazed tile, always warm.', v: 'up', c: '9 / span 4', d: 0.16 },
  { n: 'lake', title: 'Frozen lake', line: 'Wind patterns in the snow.', v: 'right', c: '3 / span 4', d: 0.08 },
  { n: 'piz-terrace', title: 'Terrace', line: 'Two cups, steam, snow on the rail.', v: 'iris', c: '8 / span 5', d: 0.14 },
  { n: 'keys', title: 'Brass keys', line: 'One for every door, none of them alike.', v: 'diamond', c: '2 / span 3', d: 0.1 },
  { n: 'snowshoes', title: 'The high path', line: 'Two hours up, forty minutes down.', v: 'left', c: '6 / span 6', d: 0.06 },
  { n: 'lounge', title: 'The front room', line: 'A chair, a window, no clock.', v: 'slit', c: '1 / span 6', d: 0.12 },
  { n: 'summer', title: 'July', line: 'The same slope, five months later.', v: 'right', c: '8 / span 5', d: 0.08 },
];

// Gallery page: [photo, group]. The caption comes from the photo list. Mixed on purpose, so neighbours differ.
export const WALL = [
  ['house-blue', 'House'], ['alba-room', 'Rooms'], ['lantern', 'Valley'], ['long-table', 'Table and spa'], ['pine-door', 'House'],
  ['lai-room', 'Rooms'], ['chesa-stove', 'Rooms'], ['snowshoes', 'Valley'], ['pool', 'Table and spa'], ['alba-blanket', 'Rooms'],
  ['hallway', 'House'], ['stalla-room', 'Rooms'], ['venison', 'Table and spa'], ['first-tracks', 'Valley'], ['piz-room', 'Rooms'],
  ['coach', 'House'], ['stalla-basin', 'Rooms'], ['night-roof', 'House'], ['bread', 'Table and spa'], ['chesa-room', 'Rooms'],
  ['lake', 'Valley'], ['keys', 'House'], ['alba-tub', 'Rooms'], ['breakfast', 'Table and spa'], ['oil-beam', 'House'],
  ['piz-terrace', 'Rooms'], ['village', 'Valley'], ['towels', 'Table and spa'], ['lai-glass', 'Rooms'], ['house-day', 'House'],
  ['stove-fire', 'House'], ['train', 'Valley'], ['chesa-desk', 'Rooms'], ['cheese', 'Table and spa'], ['summer', 'Valley'],
  ['lounge', 'House'], ['lai-bath', 'Rooms'], ['bus-door', 'House'], ['stalla-wall', 'Rooms'], ['robes', 'Table and spa'],
  ['tiles', 'House'], ['piz-chair', 'Rooms'], ['footprints', 'Valley'], ['old-bus', 'House'],
].map(([n, g]) => [n, photoOf(n).title, g]);
// Counted rows on the home page: two words that a photo pushes apart
export const INDEX = [
  { a: 'The', b: 'rooms', n: 5, photo: 'stalla-room', href: 'rooms.html' },
  { a: 'The', b: 'gallery', n: PICTURES.length, photo: 'hallway', href: 'gallery.html' },
  { a: 'Our', b: 'story', n: 5, photo: 'coach', href: 'story.html' },
  { a: 'Table', b: 'and spa', n: 2, photo: 'pool', href: 'dining.html' },
  { a: 'Coming', b: 'up', n: 4, photo: 'lantern', href: 'contact.html' },
];
