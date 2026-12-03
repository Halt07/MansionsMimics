import {
  LOCATIONS,
  costumeIcon, creatureEmoji, fireFront, floorPlan, getRoomDistance, RIVAL_STATS,
  type HuntLocation, type PartyMember, type RivalMimic, type RoomName,
} from "@/data/gameData";

interface RoomMapProps {
  location: HuntLocation;
  /** Where the mimic is. Leave out (with everything below) for a bare floor plan, as in the Codex. */
  mimicRoom?: RoomName | null;
  /** How many rooms away the mimic's lure reaches. */
  lureRange?: number;
  /** Adventurers still in the hunt. */
  adventurers?: readonly PartyMember[];
  /** Small creatures still about. */
  creatures?: readonly { uid: string; name: string; location: RoomName }[];
  rivals?: readonly RivalMimic[];
  /** Remains still waiting to be eaten: frozen solid (snowbound locations), or roasted (an eruption). */
  remains?: readonly { id: string; name: string; location: RoomName; isRoasted?: boolean }[];
  /** Rooms where everyone is looking the other way (under the fireworks): they glow. */
  distracted?: readonly RoomName[];
  /** Things to mark in a room: a fallen star, fireworks overhead… */
  markers?: readonly { room: RoomName; icon: string; title: string }[];
  /** The mimic's current form, for its marker's tooltip. */
  formName?: string;
  /** Rooms on fire (the Burning Gull): flames at the fire's front, embers where it has gutted a room. */
  burning?: readonly RoomName[];
  /** The plague dead, until a plague doctor burns the body (see Turn.plague). */
  bodies?: readonly { id: string; name: string; location: RoomName }[];
}

/** Up to two letters for an adventurer's marker: "Mimic Hunter" → "MH", "Monk" → "Mo". */
function initials(name: string): string {
  const words = name.replace(/'s\b/g, "").split(/[\s-]+/).filter(w => /^[A-Z]/.test(w));
  if (words.length >= 2) return words[0][0] + words[1][0];
  return (words[0] ?? name).slice(0, 2);
}

/**
 * The hunt's floor plan: each room, with you, the adventurers, small creatures and any exposed
 * rival in it. Rooms within lure range are tinted. Layout comes from roomLayouts; all the
 * styling is under ROOM MAP in index.css, driven by the data attributes set here.
 */
export default function RoomMap({
  location, mimicRoom = null, lureRange = 0, adventurers = [], creatures = [], rivals = [], remains = [], distracted = [], markers = [], formName, burning = [], bodies = [],
}: RoomMapProps) {
  const front = burning.length ? fireFront(location, burning) : [];
  const plan = floorPlan(location);
  // Rooms still sealed in this hunt (the Long After's dig): in their places, but not yet named. The
  // caravan's closed side rooms just aren't there (its stops share cells), but the map keeps its width.
  const whole = LOCATIONS.find(l => l.id === location.id) ?? location;
  const sealed = whole === location || whole.caravan ? [] : floorPlan(whole).cells.filter(c => !location.rooms.includes(c.room));
  const cols = Math.max(plan.cols, ...sealed.map(c => c.col + 1), whole.caravan ? floorPlan(whole).cols : 0);
  const wagons: readonly string[] = whole.caravan?.wagons ?? [];
  return (
    <div className="room-map" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {sealed.map(cell => {
        const buried = whole.dig?.buried.includes(cell.room);
        return (
          <div key={cell.room} className="room-cell room-sealed" style={{ gridColumn: cell.col + 1, gridRow: cell.row + 1 }}
            title={buried ? "Still buried: the diggers haven't reached it" : "Still overgrown: the vines haven't been cut back"}>
            <p className="room-name">{buried ? "⛏️ Buried" : "🌿 Overgrown"}</p>
          </div>
        );
      })}
      {plan.cells.map(cell => {
        const here = cell.room === mimicRoom;
        const dist = mimicRoom ? getRoomDistance(location, mimicRoom, cell.room) : Infinity;
        const advs = adventurers.filter(a => a.location === cell.room);
        const crits = creatures.filter(c => c.location === cell.room);
        const rivalsHere = rivals.filter(r => r.room === cell.room && r.revealed && !r.consumed);
        // Someone here is sick with the plague: a haze hangs over the room (anyone well here may catch it)
        const plague = advs.some(a => a.sick !== undefined);
        return (
          <div
            key={cell.room}
            className="room-cell"
            style={{ gridColumn: cell.col + 1, gridRow: cell.row + 1 }}
            data-here={here || undefined}
            data-in-range={(!here && dist <= lureRange) || undefined}
            data-distracted={distracted.includes(cell.room) || undefined}
            data-door-right={cell.doorRight || undefined}
            data-door-down={cell.doorDown || undefined}
            data-wagon={wagons.includes(cell.room) || undefined}
            data-fire={burning.includes(cell.room) ? (front.includes(cell.room) ? "front" : "gutted") : undefined}
            data-plague={plague || undefined}
            title={wagons.includes(cell.room) ? "One of the caravan's wagons: it moves on with the caravan"
              : burning.includes(cell.room) ? (front.includes(cell.room) ? "On fire: anyone caught here can still be eaten" : "Gutted by the fire: nothing left here but ash")
              : plague ? "The plague hangs in the air here: anyone well in this room may catch it" : undefined}
          >
            {burning.includes(cell.room) && <span className="room-fire" aria-hidden><i /><i /><i /></span>}
            {plague && <span className="room-plague" aria-hidden />}
            <p className="room-name">{cell.room}</p>
            <div className="room-occupants">
              {here && <span className="occupant occupant-you" title={formName ? `You (${formName})` : "You"}>You</span>}
              {rivalsHere.map(r => (
                <span key={r.id} className="occupant occupant-rival" title={`${r.kind === "elder" ? "The Elder Mimic" : `A ${RIVAL_STATS[r.kind].name}`}, posing as a ${r.disguise.name}`}>
                  {r.disguise.icon}
                </span>
              ))}
              {advs.map(a => (
                <span
                  key={a.id}
                  className="occupant occupant-adventurer"
                  data-type={a.costume ? undefined : a.type}
                  data-attracted={a.isAttracted || undefined}
                  data-sick={a.sick !== undefined || undefined}
                  title={`${a.costume ? `Someone dressed as a ${a.costume}` : `${a.name} (${a.type})`}${a.isAttracted ? " — attracted" : ""}${a.tarStuck !== undefined ? " — stuck in the tar" : ""}${a.sick !== undefined ? ` — sick with the plague (${a.sick} ${a.sick === 1 ? "turn" : "turns"} left)` : ""}`}
                >
                  {(() => {
                    // In costume, the costume's icon (all anyone knows them by); otherwise their own marker, if any
                    const icon = a.costume ? costumeIcon(a.costume) : a.marker;
                    return icon ? <span className="occupant-icon" aria-hidden>{icon}</span> : initials(a.name);
                  })()}
                </span>
              ))}
              {markers.filter(m => m.room === cell.room).map(m => (
                <span key={m.icon} className="occupant occupant-marker" title={m.title}>{m.icon}</span>
              ))}
              {bodies.filter(b => b.location === cell.room).map(b => (
                <span key={b.id} className="occupant occupant-marker" title={`${b.name}, dead of the plague. Nothing you'd eat: a plague doctor will come to burn the body`}>☠️</span>
              ))}
              {remains.filter(f => f.location === cell.room).map(f => f.isRoasted
                ? <span key={f.id} className="occupant occupant-frozen" title={`${f.name}, ${location.fire ? "caught by the flames" : "roasted in the eruption"}`}>🍖</span>
                : <span key={f.id} className="occupant occupant-frozen" title={`${f.name}, frozen solid`}>🧊</span>)}
              {crits.map(c => (
                <span key={c.uid} className="occupant occupant-creature" title={c.name}>{creatureEmoji(c.name)}</span>
              ))}
            </div>
            {cell.stairsTo.length > 0 && (
              <p className="room-stairs" title={`Connects to ${cell.stairsTo.join(", ")}`}>⇅ {cell.stairsTo.join(", ")}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

// A made-up floor plan for a place nobody has mapped: [col, row, door right, door down]
const MYSTERY_CELLS: readonly (readonly [number, number, boolean, boolean])[] = [
  [0, 0, true, false], [1, 0, false, true], [0, 1, false, true], [1, 1, false, false], [0, 2, true, false], [1, 2, false, false],
];

/** A fogged, unlabelled floor plan for a location the mimic hasn't hunted in yet. */
export function MysteryMap({ label = "Unmapped. Hunt here to learn its rooms." }: { label?: string }) {
  return (
    <div className="room-map room-map-mystery" role="img" aria-label={label} style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
      {MYSTERY_CELLS.map(([col, row, right, down]) => (
        <div
          key={`${col}-${row}`}
          className="room-cell"
          style={{ gridColumn: col + 1, gridRow: row + 1 }}
          data-door-right={right || undefined}
          data-door-down={down || undefined}
        >
          <p className="room-name">?</p>
        </div>
      ))}
      <p className="room-map-mystery-label">{label}</p>
    </div>
  );
}
