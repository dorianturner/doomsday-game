/** What the end of the world looks like from the office window, day by day. Data only: ui/scene.ts draws it. */
export interface World {
  /** How far out of the sea it has come, 0 to 1. */
  god: number;
  /** How much of the town is under water, 0 to 1. */
  flood: number;
  /** The last ship is in. */
  ship?: boolean;
  /** It has met somebody. */
  two?: boolean;
  wedding?: boolean;
  /** Oswin lives here now. */
  lodger?: boolean;
  packed?: boolean;
}
/** The morning everything was fine. */
export const BEFORE: World = { god: -0.3, flood: 0 };
export const WORLD: World[] = [
  { god: 0.24, flood: 0 },
  { god: 0.44, flood: 0.14 },
  { god: 0.48, flood: 0.26, ship: true },
  { god: 0.52, flood: 0.4, ship: true, lodger: true },
  { god: 0.6, flood: 0.52, ship: true, lodger: true, two: true },
  { god: 0.66, flood: 0.64, ship: true, lodger: true, two: true, wedding: true },
  { god: 0.74, flood: 1, ship: true, two: true, packed: true },
];
