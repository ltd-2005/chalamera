// All copy, rooms and the 30-photo budget live here. Everything is invented.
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

// 30 photo slots. Files: public/images/img-NN.jpg (NN = id). ratio = w/h.
export const PHOTOS = [
  { id: 1, ratio: '16:9', where: 'Home hero poster', desc: 'The hotel at blue hour, long wooden facade with lit windows, snow on the roof, larch forest behind, empty terrace.' },
  { id: 2, ratio: '4:5', where: 'Home welcome', desc: 'Detail of an old carved arvenholz (stone pine) door with a brass handle, soft side light.' },
  { id: 3, ratio: '3:2', where: 'Home welcome', desc: 'A long hallway with whitewashed vaulted ceiling and worn flagstone floor, one window at the end.' },
  // Rooms: 5 rooms x (hero 16:9, detail 4:5, detail 3:2) = ids 4-18
  { id: 4, ratio: '16:9', where: 'Stüva Alba hero', desc: 'Pale pine-panelled bedroom, linen bed, window with snowy slope, morning light.', room: 'stueva-alba' },
  { id: 5, ratio: '4:5', where: 'Stüva Alba detail', desc: 'Wool blanket folded on a wooden bench, grain visible.', room: 'stueva-alba' },
  { id: 6, ratio: '3:2', where: 'Stüva Alba detail', desc: 'Stone-pine bathroom with a round copper tub.', room: 'stueva-alba' },
  { id: 7, ratio: '16:9', where: 'Chesa Suite hero', desc: 'Two-storey suite living room with tiled stove, low sofa, tall window onto pines.', room: 'chesa-suite' },
  { id: 8, ratio: '4:5', where: 'Chesa Suite detail', desc: 'Green glazed tile stove close up, warm glow.', room: 'chesa-suite' },
  { id: 9, ratio: '3:2', where: 'Chesa Suite detail', desc: 'Writing desk by the window with a lamp and a pot of dried grasses.', room: 'chesa-suite' },
  { id: 10, ratio: '16:9', where: 'Stalla Loft hero', desc: 'Converted barn loft, exposed timber beams, double-height glass wall, minimal bed.', room: 'stalla-loft' },
  { id: 11, ratio: '4:5', where: 'Stalla Loft detail', desc: 'Weathered barn wood wall with a steel reading light.', room: 'stalla-loft' },
  { id: 12, ratio: '3:2', where: 'Stalla Loft detail', desc: 'Concrete and oak washbasin, small window with a view of the meadow.', room: 'stalla-loft' },
  { id: 13, ratio: '16:9', where: 'Lai Suite hero', desc: 'Corner suite facing a frozen mountain lake, pale curtains, low bed, mirror-like water.', room: 'lai-suite' },
  { id: 14, ratio: '4:5', where: 'Lai Suite detail', desc: 'A glass of water on a stone sill, lake blurred behind.', room: 'lai-suite' },
  { id: 15, ratio: '3:2', where: 'Lai Suite detail', desc: 'Freestanding stone bath beside the window, mist on the glass.', room: 'lai-suite' },
  { id: 16, ratio: '16:9', where: 'Piz Suite hero', desc: 'Top-floor penthouse with a wide terrace, snow peaks at sunrise, simple wooden furniture.', room: 'piz-suite' },
  { id: 17, ratio: '4:5', where: 'Piz Suite detail', desc: 'Sheepskin on a chair by a fireplace.', room: 'piz-suite' },
  { id: 18, ratio: '3:2', where: 'Piz Suite detail', desc: 'Terrace table set for two with steaming cups, snow on the railing.', room: 'piz-suite' },
  // Story, dining, spa
  { id: 19, ratio: '3:2', where: 'Story', desc: 'Black and white archive style photo of a horse-drawn post coach outside the original 1904 building. No faces visible.' },
  { id: 20, ratio: '4:5', where: 'Story', desc: 'Restoration detail: hands in gloves rubbing oil into an old beam. Hands only, no faces.' },
  { id: 21, ratio: '16:9', where: 'Story', desc: 'Village rooftops in snow with the church spire and the valley beyond.' },
  { id: 22, ratio: '3:2', where: 'Dining', desc: 'Cuschina dining room, long communal table, candles, low timber ceiling.' },
  { id: 23, ratio: '4:5', where: 'Dining', desc: 'Plated dish of venison with pickled berries, dark ceramic, overhead.' },
  { id: 24, ratio: '16:9', where: 'Spa', desc: 'Bogn spa pool in a stone cave, steam, one lamp, water still.' },
  { id: 25, ratio: '3:2', where: 'Spa', desc: 'Stack of folded towels and a wooden bucket beside a sauna door.' },
  // Strips (tall, 3:5)
  { id: 26, ratio: '3:5', where: 'Strip: arrival', desc: 'Snowy path to the front door lit by a single lantern at dusk.' },
  { id: 27, ratio: '3:5', where: 'Strip: slope', desc: 'Skier tracks fresh in powder on an empty slope, long shadows. No people.' },
  { id: 28, ratio: '3:5', where: 'Strip: stove', desc: 'Flames in a green tiled stove, a kettle on top.' },
  { id: 29, ratio: '3:5', where: 'Strip: lake', desc: 'Frozen lake with wind-swept snow patterns, distant peaks.' },
  { id: 30, ratio: '3:5', where: 'Strip: night', desc: 'Starry sky above the dark roofline of the hotel, a few lit windows.' },
];

export const img = (n) => `${import.meta.env?.BASE_URL ?? './'}images/img-${String(n).padStart(2, '0')}.jpg`;

export const ROOMS = [
  {
    slug: 'stueva-alba', no: '01', name: ['Stüva', 'Alba'], size: '28 m²', guests: '2', bed: 'King bed', from: 'CHF 420',
    tag: 'Pine-panelled double with a slope view',
    lines: [
      'Our smallest room is panelled in <b>pale stone pine</b> that smells of <b class="hl">the forest after rain.</b>',
      'A deep window seat looks over the Val Chalamera, and the bathroom holds a round copper tub.',
    ],
    photos: [4, 5, 6],
    facts: ['Stone pine panelling', 'Copper bathtub', 'Window seat', 'Morning sun'],
  },
  {
    slug: 'chesa-suite', no: '02', name: ['Chesa', 'Suite'], size: '54 m²', guests: '2 to 3', bed: 'King bed and daybed', from: 'CHF 690',
    tag: 'Two floors, a tiled stove, a quiet desk',
    lines: [
      'The original post master\'s apartment, with <b class="hl">a green glazed stove</b> that heats the whole floor.',
      'Sleep upstairs under the beams, read downstairs by the window.',
    ],
    photos: [7, 8, 9],
    facts: ['Tiled stove', 'Two floors', 'Writing desk', 'Pine view'],
  },
  {
    slug: 'stalla-loft', no: '03', name: ['Stalla', 'Loft'], size: '62 m²', guests: '2', bed: 'Super-king bed', from: 'CHF 740',
    tag: 'The old barn, turned into glass and timber',
    lines: [
      'We kept the hand-hewn beams and the hay door, and added a wall of glass toward the meadow.',
      'It is the most open room in the house, <b class="hl">and the quietest.</b>',
    ],
    photos: [10, 11, 12],
    facts: ['Double-height glass', 'Original beams', 'Oak and concrete bath', 'Meadow view'],
  },
  {
    slug: 'lai-suite', no: '04', name: ['Lai', 'Suite'], size: '58 m²', guests: '2', bed: 'King bed', from: 'CHF 820',
    tag: 'Corner suite above the lake',
    lines: [
      'Two walls of windows face the Lai da Chalamera, which freezes from December to April.',
      'A stone bath sits beside the glass, so you can <b class="hl">watch the weather from the water.</b>',
    ],
    photos: [13, 14, 15],
    facts: ['Lake view', 'Stone bath', 'Corner windows', 'Breakfast in room'],
  },
  {
    slug: 'piz-suite', no: '05', name: ['Piz', 'Suite'], size: '96 m²', guests: '2 to 4', bed: 'Two king beds', from: 'CHF 1,350',
    tag: 'The top floor with a terrace to the peaks',
    lines: [
      'The whole top floor, with a fireplace, a long terrace and <b class="hl">sunrise on the three peaks.</b>',
      'Breakfast, a private sauna and a bottle of the village\'s own gentian spirit are included.',
    ],
    photos: [16, 17, 18],
    facts: ['Private terrace', 'Fireplace', 'Private sauna', 'Sunrise on the peaks'],
  },
];

export const STRIPS = [
  { n: 26, title: 'Arrival', line: 'A lantern on the path, a door that opens before you knock.' },
  { n: 27, title: 'First tracks', line: 'The lift opens at nine. The slope is yours until then.' },
  { n: 28, title: 'The stove', line: 'Lit at six, still warm at midnight.' },
  { n: 29, title: 'The lake', line: 'Frozen from December. You can walk across it by January.' },
  { n: 30, title: 'Night sky', line: 'No streetlights in the whole valley.' },
];

// Marquees by name: words, and the photos shown as small tiles between them (never people)
export const MARQUEES = {
  house: [['Stone pine', 'Tiled stoves', 'Slow breakfasts', 'Gentian spirit', 'Wool and linen', 'Copper baths'], [2, 8, 22, 3, 5, 6]],
  valley: [['Skiing', 'Snowshoes', 'Frozen lake', 'Post bus', 'Night sky', 'Sledding'], [27, 21, 29, 26, 30, 1]],
  stay: [['Come up', 'Stay a while', 'Take the post bus', 'Bring wool socks', 'Leave the car'], [26, 28, 21, 5, 27]],
  rooms: [['Stüva Alba', 'Chesa Suite', 'Stalla Loft', 'Lai Suite', 'Piz Suite'], [4, 7, 10, 13, 16]],
  table: [['Venison', 'Alpine cheese', 'Bread at five', 'Pickled berries', 'Warm water', 'One lamp'], [23, 22, 12, 28, 24, 25]],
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
  { n: 24, title: 'Bogn', line: 'A pool kept at 34 degrees, one lamp.', v: 'iris', c: '1 / span 5', d: 0.06 },
  { n: 22, title: 'Cuschina', line: 'One menu, one long table.', v: 'left', c: '7 / span 6', d: 0.12 },
  { n: 26, title: 'The path', line: 'A lantern at dusk.', v: 'up', c: '2 / span 3', d: 0.2 },
  { n: 12, title: 'Stalla washbasin', line: 'Concrete, oak and a meadow.', v: 'diamond', c: '6 / span 4', d: 0.04 },
  { n: 21, title: 'The village', line: 'Roofs under snow, the spire beyond.', v: 'slit', c: '1 / span 7', d: 0.1 },
  { n: 8, title: 'Green stove', line: 'Glazed tile, always warm.', v: 'up', c: '9 / span 4', d: 0.16 },
  { n: 29, title: 'Frozen lake', line: 'Wind patterns in the snow.', v: 'right', c: '3 / span 4', d: 0.08 },
  { n: 18, title: 'Terrace', line: 'Two cups, steam, snow on the rail.', v: 'iris', c: '8 / span 5', d: 0.14 },
];

// Gallery page: [photo, caption, group]
export const WALL = [
  [1, 'The house at blue hour', 'House'], [4, 'Stüva Alba', 'Rooms'], [26, 'The lantern', 'Valley'], [22, 'The long table', 'Table and spa'], [2, 'The pine door', 'House'],
  [13, 'Lai Suite', 'Rooms'], [8, 'The green stove', 'Rooms'], [29, 'The frozen lake', 'Valley'], [24, 'Bogn', 'Table and spa'], [5, 'Wool on pine', 'Rooms'],
  [3, 'The long hallway', 'House'], [10, 'Stalla Loft', 'Rooms'], [23, 'Venison, pickled berries', 'Table and spa'], [27, 'First tracks', 'Valley'], [16, 'Piz Suite', 'Rooms'],
  [19, 'The post coach', 'House'], [12, 'Oak and concrete', 'Rooms'], [30, 'Night above the roof', 'Valley'], [7, 'Chesa Suite', 'Rooms'], [25, 'Towels and birch', 'Table and spa'],
  [6, 'The copper tub', 'Rooms'], [20, 'Oil on an old beam', 'House'], [18, 'Two cups outside', 'Rooms'], [21, 'The village', 'Valley'], [14, 'Water on stone', 'Rooms'],
  [28, 'Lit at six', 'House'], [9, 'The writing desk', 'Rooms'], [15, 'The stone bath', 'Rooms'], [11, 'Barn wood', 'Rooms'], [17, 'Sheepskin', 'Rooms'],
];
// Counted rows on the home page: two words that a photo pushes apart
export const INDEX = [
  { a: 'The', b: 'rooms', n: 5, photo: 10, href: 'rooms.html' },
  { a: 'The', b: 'gallery', n: 30, photo: 3, href: 'gallery.html' },
  { a: 'Our', b: 'story', n: 5, photo: 19, href: 'story.html' },
  { a: 'Table', b: 'and spa', n: 2, photo: 24, href: 'dining.html' },
  { a: 'Coming', b: 'up', n: 4, photo: 26, href: 'contact.html' },
];
