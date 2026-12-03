// ============================================================
// MANSIONS & MIMICS — Room layouts
// Where each location's rooms sit on the hunt's floor plan (see RoomMap). Positions are
// [column, row] on a small grid. Connected rooms placed side by side get a door between
// them; a connection between rooms that aren't side by side is shown as stairs instead.
// ============================================================
import type { HuntLocation, LocationId, RoomName, RoomOf } from "./locationData";

type Cell = readonly [col: number, row: number];

/** Every room of every location needs a cell (checked by the type). */
const ROOM_LAYOUTS: { readonly [L in LocationId]: Readonly<Record<RoomOf<L>, Cell>> } = {
  manor: { "Grand Foyer": [0, 0], "Trophy Hall": [1, 0], "Drawing Room": [0, 1], "Master Bedroom": [1, 1], "Library": [0, 2], "Wine Cellar": [1, 2] },
  wizard_tower: { "Entrance Hall": [0, 0], "Observation Deck": [1, 0], "Alchemy Lab": [0, 1], "Arcane Library": [1, 1], "Vault": [0, 2], "Summoning Chamber": [1, 2] },
  haunted_inn: { "Guest Rooms": [0, 0], "Innkeeper's Quarters": [1, 0], "Common Room": [0, 1], "Kitchen": [1, 1], "Stable": [0, 2], "Cellar": [1, 2] },
  cursed_chapel: { "Cemetery": [0, 0], "Bell Tower": [1, 0], "Narthex": [0, 1], "Nave": [1, 1], "Crypt": [0, 2], "Vestry": [1, 2] },
  noble_estate: { "Dining Room": [0, 0], "Study": [1, 0], "Entrance Hall": [0, 1], "Armory": [1, 1], "Gardens": [0, 2], "Secret Passage": [1, 2] },
  hidden_grove: { "Ancient Altar": [0, 0], "Collapsed Shrine": [1, 0], "Grove Clearing": [0, 1], "Forest Path": [1, 1], "Streamside Bank": [0, 2], "Old Well": [1, 2] },
  country_road: { "Waystation Building": [1, 0], "Road West": [0, 1], "Milestone Stone": [1, 1], "Road East": [2, 1], "Side Path": [0, 2], "Ditch & Hedgerow": [1, 2] },
  crossroads: { "Hanging Tree": [0, 0], "North Road": [1, 0], "West Road": [0, 1], "Centre Stone": [1, 1], "East Road": [2, 1], "South Road": [1, 2] },
  ruined_mill: { "Millpond Bank": [0, 0], "River Crossing": [1, 0], "Mill House": [0, 1], "Grain Storage": [1, 1], "Overgrown Track": [0, 2], "Smuggler's Cellar": [1, 2] },
  border_guardhouse: { "Stable Yard": [0, 0], "Watch Tower": [1, 0], "Gate Arch": [0, 1], "Guard Room": [1, 1], "Storeroom": [0, 2], "Barracks": [1, 2] },
  ruined_city: { "Guard Tower Ruin": [0, 0], "Merchant Row": [1, 0], "City Gate": [0, 1], "Market Square": [1, 1], "Sewer Entrance": [0, 2], "Collapsed Temple": [1, 2] },
  abandoned_castle: { "Battlements": [0, 0], "Lord's Chamber": [1, 0], "Courtyard": [0, 1], "Great Hall": [1, 1], "Gatehouse": [0, 2], "Dungeon": [1, 2] },
  giants_castle: { "Cloud Battlement": [0, 0], "Goose Chamber": [1, 0], "Great Hall": [0, 1], "Giant's Kitchen": [1, 1], "Treasury Vault": [0, 2], "Sleeping Quarters": [1, 2] },
  cloud_kingdom: { "High Nest": [0, 0], "Giant's Larder": [1, 0], "Beanstalk Landing": [0, 1], "Storm Throne Room": [1, 1], "Storm Battery": [0, 2], "Cloud Forge": [1, 2] },
  lonely_moor: { "Moorland Path North": [0, 0], "Bothy Interior": [1, 0], "Standing Stones": [0, 1], "Peat Stack": [1, 1], "Moorland Path South": [0, 2], "Boggy Hollow": [1, 2] },
  hollow_reliquary: { "Pilgrims' Dormitory": [0, 0], "Bell Loft": [1, 0], "Nave": [0, 1], "Candle Gallery": [1, 1], "Reliquary Vault": [0, 2], "Ossuary": [1, 2] },
  mimic_nest: { "Rope Loft": [1, 0], "Loading Dock": [0, 1], "Crate Stacks": [1, 1], "Foreman's Office": [0, 2], "Cold Storage": [1, 2], "Bonded Vault": [0, 3] },
  // The Mimic King's court, plus-shaped: the Throne Hall at the top, the Gatehouse at the bottom
  // (the Long After is the same plan, thousands of years on)
  hollow_court: {
    "Throne Hall": [1, 0],
    "Treasury": [0, 1], "Great Hall": [1, 1], "Royal Chambers": [2, 1],
    "Barracks": [0, 2], "Courtyard": [1, 2], "Shrine": [2, 2],
    "Western Moat": [0, 3], "Gatehouse": [1, 3], "Eastern Moat": [2, 3],
  },
  // A ruined court, plus-shaped: the Throne Hall at the top, the Toppled Arch at the bottom (the
  // Hollow Court's own plan, thousands of years on)
  the_long_after: {
    "Throne Hall": [1, 0],
    "Treasury": [0, 1], "Old Hall": [1, 1], "Royal Chambers": [2, 1],
    "Barracks": [0, 2], "Jungle Camp": [1, 2], "Derelict Shrine": [2, 2],
    "Toppled Arch": [1, 3],
  },
  // A cloister: eight rooms around a courtyard
  old_academy: {
    "Great Library": [0, 0], "Lecture Hall": [1, 0], "Headmaster's Study": [2, 0],
    "Scriptorium": [0, 1], "Cloister Courtyard": [1, 1], "Alchemy Hall": [2, 1],
    "Dormitories": [0, 2], "Gatehouse": [1, 2], "Refectory": [2, 2],
  },
  // The waterfront runs down the right side; the town (office, tavern) sits on the left
  lonmouth: {
    "Wharf Warehouse": [1, 0],
    "Harbormaster's Office": [0, 1], "Fish Market": [1, 1],
    "The Salted Gull": [0, 2], "The Docks": [1, 2],
    "Smugglers' Cave": [1, 3],
  },
  tear_in_time: { "Smoking Slopes": [0, 0], "Cave Mouth": [1, 0], "Tar Pits": [0, 1], "Mammoth Trail": [1, 1], "Fern Thicket": [0, 2], "The Tear": [1, 2] },
  // The Endless Library's rooms move (see library on the location): this is its first pattern's first arrangement
  // Two cell blocks either side of the yard, a cell above and below each (the guardroom between
  // the top two, the warden's office between the bottom two: neither opens onto a cell). The
  // galleries joining those two to both blocks show as stairs: the guards' rounds run round them
  // The tavern: the bedrooms upstairs, the taproom in the middle, the two ways out along the bottom
  burning_gull: {
    "Guest Rooms": [0, 0], "Upper Landing": [1, 0], "Landlord's Rooms": [2, 0],
    "Kitchen": [0, 1], "Taproom": [1, 1], "Snug": [2, 1],
    "Cellar": [0, 2], "Street Door": [1, 2], "Stable Yard": [2, 2],
  },
  // Behind the bookcase at the top left; the Author writes in the middle, the specimens beyond
  authors_study: {
    "Behind the Bookcase": [0, 0], "Reading Nook": [1, 0],
    "Archive Stacks": [0, 1], "Writing Room": [1, 1],
    "Copying Room": [0, 2], "Specimen Cabinet": [1, 2],
  },
  prison_of_the_damned: {
    "Condemned Cell": [0, 0], "Guardroom": [1, 0], "Debtors' Cell": [2, 0],
    "West Block": [0, 1], "Yard": [1, 1], "East Block": [2, 1],
    "Beast Pit": [0, 2], "Warden's Office": [1, 2], "Oubliette": [2, 2],
  },
  endless_library: { "Map Room": [0, 0], "Spiral Stair": [1, 0], "Scroll Vault": [2, 0], "Reading Room": [0, 1], "Main Entrance": [1, 1], "Card Catalogue": [2, 1], "Forbidden Section": [0, 2], "Bestiary Stacks": [1, 2], "Warlock's Study": [2, 2] },
  feywild_market: { "Mushroom-Ring Gate": [0, 0], "Glimmer Stalls": [1, 0], "Moonlit Fountain": [0, 1], "Thornbriar Tent": [1, 1], "Hollow-Tree Stall": [0, 2], "Toadstool Tavern": [1, 2] },
  curio_shop: { "Display Window": [0, 0], "Shop Floor": [1, 0], "Back Room": [0, 1], "Appraiser's Desk": [1, 1], "Cellar Stock": [0, 2], "Upstairs Lodging": [1, 2] },
  goblin_market: { "Tunnel Mouth": [0, 0], "Haggler's Stall": [1, 0], "Fence's Den": [0, 1], "Fungus Bazaar": [1, 1], "Smugglers' Cistern": [0, 2], "Pit Ring": [1, 2] },
  // The wagons down the middle; each stop's side rooms in the cells either side of them (only one
  // stop's are ever open at once, so stops share cells)
  traveling_caravan: {
    "Lead Wagon": [1, 0], "Supply Wagon": [1, 1], "Handcart": [1, 2],
    "Stable Yard": [0, 0], "Loading Yard": [0, 1], "Well Square": [2, 0], "Trading Post": [2, 2],
    "Tents": [0, 0], "Creek Bank": [0, 2], "Hitching Line": [2, 0], "Fire Pit": [2, 1],
    "Market Stalls": [0, 0], "Town Square": [0, 1], "Smithy": [2, 1], "Tavern Yard": [2, 2],
    "Riverside Shrine": [0, 0], "Reed Beds": [0, 2], "Toll House": [2, 1], "Ferry Landing": [2, 2],
  },
  sinking_ship: { "Quarterdeck": [0, 0], "Captain's Cabin": [1, 0], "Main Deck": [0, 1], "Galley": [1, 1], "Cargo Hold": [0, 2], "Bilge": [1, 2] },
  // A loop of houses around the village green
  spell_or_sweet_street: {
    "Crooked House": [0, 0], "Empty Lot": [1, 0], "Baker's House": [2, 0],
    "Mayor's House": [0, 1], "Village Green": [1, 1], "Widow's Cottage": [2, 1],
    "Candlemaker's House": [0, 2], "Pumpkin Farmhouse": [1, 2], "Doctor's House": [2, 2],
  },
  founders_fair: { "Town Gate": [0, 0], "Ale Stall": [1, 0], "Village Green": [0, 1], "Bandstand": [1, 1], "Pie-Judging Tent": [0, 2], "Riverbank": [1, 2] },
  stargazers_hill: { "Observatory Dome": [0, 0], "Star-Chart Room": [1, 0], "Stair Hall": [0, 1], "Lens Workshop": [1, 1], "Hilltop Lawn": [0, 2], "Stone Circle": [1, 2] },
  snowbound_lodge: { "Bunk Loft": [0, 0], "Kitchen & Larder": [1, 0], "Great Hearth": [0, 1], "Boot Room": [1, 1], "Woodshed": [0, 2], "Snowed-In Courtyard": [1, 2] },
};

export interface RoomCell {
  room: RoomName;
  col: number;
  row: number;
  /** A door to the room on the right / below. */
  doorRight: boolean;
  doorDown: boolean;
  /** Connected rooms that aren't next to this one on the grid. */
  stairsTo: RoomName[];
}

export interface FloorPlan {
  cols: number;
  rows: number;
  cells: RoomCell[];
}

/** The floor plan for a location: each room's cell, its doors, and any stairs. */
export function floorPlan(location: HuntLocation): FloorPlan {
  // The Endless Library's rooms move: a view of it carries its own layout
  const layout = (location.layout ?? ROOM_LAYOUTS[location.id]) as Readonly<Partial<Record<RoomName, Cell>>>;
  const at = (room: RoomName) => layout[room] ?? ([0, 0] as const);
  const connected = (a: RoomName, b: RoomName) => location.roomGraph[a]?.includes(b) ?? false;
  const roomAt = (col: number, row: number) => location.rooms.find(r => at(r)[0] === col && at(r)[1] === row);
  const cells = location.rooms.map((room): RoomCell => {
    const [col, row] = at(room);
    const right = roomAt(col + 1, row);
    const below = roomAt(col, row + 1);
    const stairsTo = (location.roomGraph[room] ?? []).filter(other => {
      const [c, r] = at(other);
      return Math.abs(c - col) + Math.abs(r - row) !== 1;
    });
    return {
      room, col, row,
      doorRight: !!right && connected(room, right),
      doorDown: !!below && connected(room, below),
      stairsTo,
    };
  });
  return {
    cols: Math.max(...cells.map(c => c.col)) + 1,
    rows: Math.max(...cells.map(c => c.row)) + 1,
    cells,
  };
}
