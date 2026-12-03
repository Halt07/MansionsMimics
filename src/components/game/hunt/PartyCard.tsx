import { useRef } from "react";
import { FROST_WARNING, TREASURE_MAP_TAPS, distractedRooms, getRoomDistance, isTheRealThing, plural, stillInHunt, uneatenRemains, unburnedPlagueDead, type HuntLocation, type RoomName } from "@/data/gameData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import RoomMap from "../RoomMap";
import { FOCUS_RING } from "@/lib/asButton";
import { useHunt, type HuntState } from "./HuntContext";

/** The hunt, once there's a location and a room. */
type ViewProps = HuntState & { location: HuntLocation; mimicRoom: RoomName };

/**
 * The party as a list (where everyone is, how far, their state) or as the room map. Click anywhere
 * on the card to switch. For the keyboard and screen readers the switch is the small button in the
 * header (a click on it reaches the card's handler, so it switches once); the list and map stay
 * ordinary content, read out as such.
 */
export default function PartyCard({ onToggle, onTreasureTaps }: { onToggle: () => void; onTreasureTaps?: () => void }) {
  const hunt = useHunt();
  // A secret: tap at the room map TREASURE_MAP_TAPS.count times within TREASURE_MAP_TAPS.withinMs
  // (starting on the map; each tap still switches the view) and the Treasure Map is found
  const taps = useRef<{ at: number; onMap: boolean }[]>([]);
  const { location, mimicRoom, party, activeAdventurers, character } = hunt;
  if (!location || !mimicRoom) return null;
  const props: ViewProps = { ...hunt, location, mimicRoom };
  const showMap = character.sidebarView === "map";
  const consumed = party.filter(a => a.isConsumed).length;
  const counts = `(${activeAdventurers.length} active / ${consumed} consumed)`;
  return (
    <Card
      onClick={() => {
        const now = Date.now();
        const recent = [...taps.current, { at: now, onMap: showMap }].filter(t => now - t.at <= TREASURE_MAP_TAPS.withinMs);
        taps.current = recent;
        if (recent.length >= TREASURE_MAP_TAPS.count && recent[0].onMap) {
          taps.current = [];
          onTreasureTaps?.();
        }
        onToggle();
      }}
      className="sidebar-view-card bg-card border-border fx-shake"
    >
      <CardHeader className={`${showMap ? "pb-2" : "pb-1"} pt-3 px-4`}>
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-xs font-cinzel text-muted-foreground uppercase tracking-wide">
            {showMap ? <>{location.name} <span className="normal-case tracking-normal">{counts}</span></> : <>Party {counts}</>}
          </CardTitle>
          <button type="button" aria-label={showMap ? "Show the party list" : "Show the room map"} className={`view-toggle -m-1 p-1 rounded ${FOCUS_RING}`}>
            {showMap
              ? <span className="view-toggle-icon" aria-hidden>Aa</span>
              : <span className="view-toggle-icon view-toggle-map" aria-hidden><i /><i /><i /><i /><i /><i /></span>}
          </button>
        </div>
      </CardHeader>
      {showMap ? <MapView {...props} /> : <ListView {...props} />}
    </Card>
  );
}

function MapView({ location, mimicRoom, lureRange, activeAdventurers, creatures, rivals, party, starFragment, fireworksRoom, activeForm, minions, burning }: ViewProps) {
  return (
    <CardContent className="px-4 pb-4">
      <RoomMap
        location={location}
        mimicRoom={mimicRoom}
        lureRange={lureRange}
        adventurers={activeAdventurers}
        creatures={creatures.filter(c => !c.isConsumed)}
        rivals={rivals}
        remains={uneatenRemains(party)}
        distracted={location.fireworks && fireworksRoom ? distractedRooms(location, fireworksRoom) : []}
        markers={[
          ...(location.starfall && starFragment ? [{ room: starFragment, icon: "🌠", title: "A fallen star fragment" }] : []),
          ...(location.fireworks && fireworksRoom ? [{ room: fireworksRoom, icon: "🎆", title: "Fireworks overhead: everyone here and next door is looking up" }] : []),
          ...minions.filter(x => !x.destroyed).map(x => ({ room: x.room, icon: "🫥", title: `Your minion, waiting (${x.meals} eaten so far)` })),
        ]}
        formName={activeForm?.name}
        burning={burning}
        bodies={unburnedPlagueDead(party)}
      />
    </CardContent>
  );
}

function ListView({ location, mimicRoom, party, lureRange }: ViewProps) {
  return (
    <CardContent className="px-4 pb-3 space-y-2">
      {party.map(adv => {
        const dist = stillInHunt(adv) ? getRoomDistance(location, mimicRoom, adv.location) : null;
        const inRange = dist !== null && dist <= lureRange;
        const fled = adv.fled && !adv.isConsumed;
        const disappeared = adv.isDisappeared && !adv.isConsumed;
        const frozen = adv.isFrozen && !adv.isConsumed;
        const roasted = adv.isRoasted && !adv.isConsumed;
        const burned = adv.isBurned;
        const sunk = adv.isSunk;
        const stuck = adv.tarStuck !== undefined && stillInHunt(adv);
        // The plague: sick (and how long they have left), or dead of it (and burned, once a doctor's seen to it)
        const plagueDead = adv.diedOfPlague && !adv.isConsumed;
        const sick = adv.sick !== undefined && stillInHunt(adv);
        const maxHits = adv.constitution || 3;
        return (
          <div key={adv.id} className={`text-xs flex items-center justify-between ${adv.isConsumed || fled || disappeared || burned || sunk || plagueDead ? "opacity-40" : ""}`}>
            <span className={
              adv.isConsumed ? "line-through text-muted-foreground" :
              fled ? "text-muted-foreground italic" :
              disappeared ? "text-purple-400/60 italic" :
              frozen ? "text-sky-300/80 italic" :
              roasted ? "text-orange-300/80 italic" :
              burned || sunk || plagueDead ? "text-muted-foreground line-through" :
              sick ? "text-lime-400/90" :
              stuck ? "text-amber-700 dark:text-amber-500" :
              adv.isAttracted ? "text-yellow-400" : "text-foreground"
            }>
              {adv.isConsumed && isTheRealThing(adv) ? `${adv.name} (a real one!)`
                : adv.isConsumed && adv.trueName ? `${adv.trueName} (the ${adv.costume})` : adv.name}
            </span>
            <div className="flex items-center gap-1">
              {fled && <span className="text-[10px] text-muted-foreground">Fled</span>}
              {disappeared && <span className="text-[10px] text-purple-400/60">Disappeared</span>}
              {frozen && <span title={adv.location} className="text-[10px] text-sky-300/80">🧊 Frozen · {adv.location}</span>}
              {roasted && <span title={adv.location} className="text-[10px] text-orange-300/80">🍖 Roasted · {adv.location}</span>}
              {adv.byMinion && <span className="text-[10px] text-violet-300/80">🫥 Eaten by your minion</span>}
              {burned && <span className="text-[10px] text-muted-foreground">🔥 Lost to the eruption</span>}
              {sunk && <span className="text-[10px] text-muted-foreground">🕳️ Sank in the tar</span>}
              {plagueDead && <span className="text-[10px] text-muted-foreground">{adv.cremated ? "🔥 Burned by the doctors" : "☠️ Died of the plague"}</span>}
              {sick && (
                <span title={`Sick with the plague: ${adv.sick} ${plural(adv.sick ?? 0, "turn", "turns")} left (−1 Discipline)`} className="text-[10px] text-lime-400/90 whitespace-nowrap">
                  🤢 {adv.sick}
                </span>
              )}
              {stuck && <span className="text-[10px] text-amber-500/90">🕳️ Stuck in the tar</span>}
              {adv.warmth !== undefined && stillInHunt(adv) && (
                <span
                  title={`Warmth ${adv.warmth}/${adv.maxWarmth ?? adv.warmth}: freezes at 0`}
                  className={`text-[10px] whitespace-nowrap ${adv.warmth <= FROST_WARNING ? "text-sky-300" : "text-muted-foreground"}`}
                >
                  ❄️ {adv.warmth}
                </span>
              )}
              {adv.isConsumed && !adv.byMinion && <span className="text-[10px] text-muted-foreground">Consumed</span>}
              {adv.isAttracted && !adv.isConsumed && (
                <Badge className="text-[10px] bg-yellow-400/10 text-yellow-400 border-yellow-400/20 border px-1 py-0">Attracted</Badge>
              )}
              {(adv.hitsTaken ?? 0) > 0 && !adv.isConsumed && !fled && (
                <span className="text-[10px] text-destructive/70">{maxHits - (adv.hitsTaken ?? 0)}/{maxHits}hp</span>
              )}
              {dist !== null && (
                <span title={adv.location} className={`text-[10px] whitespace-nowrap ${inRange ? "text-green-400/80" : "text-muted-foreground"}`}>
                  <span className="inline-block max-w-[6.5rem] truncate align-bottom">{adv.location}</span> ({dist})
                </span>
              )}
            </div>
          </div>
        );
      })}
    </CardContent>
  );
}
