export type WorldMap = 'village' | 'lake' | 'forest';
export type PokemonId = 'dewott' | 'reshiram' | 'zekrom' | 'snivy';

export type MapExit = {
  x: number;
  z: number;
  to: WorldMap;
  spawn: [number, number];
};

export type MapDefinition = {
  name: string;
  groundColor: string;
  trees: [number, number][];
  houses: { x: number; z: number; tint: string; label: string }[];
  exits: MapExit[];
};

export const MAPS: Record<WorldMap, MapDefinition> = {
  village: {
    name: 'Snowberry Village',
    groundColor: '#ffffff',
    houses: [
      { x: -6, z: -5, tint: '#b96e55', label: 'BAKERY' },
      { x: 6, z: -6, tint: '#748d93', label: 'INN' },
      { x: -7, z: 5, tint: '#b5a478', label: 'POST' },
    ],
    trees: [
      [-12, -11], [-9, -9], [11, -11], [13, -7], [-13, 7],
      [12, 9], [-10, 12], [10, 12], [4, 10], [-3, 10],
    ],
    exits: [
      { x: 13, z: 0, to: 'lake', spawn: [-11, 0] },
      { x: -13, z: 0, to: 'forest', spawn: [11, 0] },
    ],
  },
  lake: {
    name: 'Frostglass Lake',
    groundColor: '#cfe8ff',
    houses: [],
    trees: [
      [-12, -11], [-8, -12], [4, -12], [10, -11],
      [13, -8], [-13, -4], [12, -3], [-12, 8],
    ],
    exits: [{ x: -13, z: 0, to: 'village', spawn: [11, 0] }],
  },
  forest: {
    name: 'Whisperpine Forest',
    groundColor: '#e4f0e8',
    houses: [],
    trees: [
      [-13, -11], [-9, -12], [-5, -12], [-1, -12], [3, -12], [8, -12], [12, -10], [13, -7],
      [-13, -5], [-11, -1], [11, -5], [13, -2], [-13, 2], [-11, 6], [10, 2], [13, 5],
      [-13, 9], [-10, 12], [-7, 11], [-1, 12], [3, 12], [8, 11], [12, 9], [13, 12],
      [-7, 0], [-2, 5], [7, 6], [8, -3],
    ],
    exits: [{ x: 13, z: 0, to: 'village', spawn: [-11, 0] }],
  },
};

export const POKEMON = [
  {
    id: 'dewott',
    name: 'Dewott',
    type: 'Water Pokémon',
    map: 'village',
    x: 0,
    z: -3,
    image: 'creatures/dewott.webp',
    catchRate: 0.64,
    hideLocation: { x: 8, z: 3 },
    scale: [2, 3.2] as [number, number],
  },
  {
    id: 'reshiram',
    name: 'Reshiram',
    type: 'Dragon / Fire Pokémon',
    map: 'lake',
    x: 2,
    z: 0,
    image: 'creatures/reshiram.png',
    catchRate: 0.42,
    hideLocation: { x: -8, z: 7 },
    scale: [4.2, 3.5] as [number, number],
  },
  {
    id: 'zekrom',
    name: 'Zekrom',
    type: 'Dragon / Electric Pokémon',
    map: 'forest',
    x: 0,
    z: 0,
    image: 'creatures/zekrom.png',
    catchRate: 0.36,
    hideLocation: { x: 8, z: 7 },
    scale: [3.8, 3.6] as [number, number],
  },
  {
    id: 'snivy',
    name: 'Snivy',
    type: 'Grass Pokémon',
    map: 'village',
    x: 4,
    z: 3,
    image: 'creatures/snivy.webp',
    catchRate: 0.68,
    hideLocation: { x: -9, z: 0 },
    scale: [2.6, 2.4] as [number, number],
  },
] as const;

export type SearchSpot = {
  id: string;
  map: WorldMap;
  x: number;
  z: number;
  pokemonId?: PokemonId;
};

export const SEARCH_SPOTS: SearchSpot[] = [
  ...POKEMON.flatMap((pokemon): SearchSpot[] => [
    { id: `${pokemon.id}-home`, map: pokemon.map, x: pokemon.x, z: pokemon.z, pokemonId: pokemon.id },
    { id: `${pokemon.id}-hide`, map: pokemon.map, x: pokemon.hideLocation.x, z: pokemon.hideLocation.z, pokemonId: pokemon.id },
  ]),
  { id: 'village-snow-pile', map: 'village', x: -8, z: 1 },
  { id: 'village-pine-brush', map: 'village', x: 11, z: 4 },
  { id: 'lake-snow-pile', map: 'lake', x: -8, z: -6 },
  { id: 'lake-pine-brush', map: 'lake', x: 9, z: 6 },
  { id: 'forest-snow-pile', map: 'forest', x: -9, z: -4 },
  { id: 'forest-pine-brush', map: 'forest', x: 10, z: -3 },
];
