import type { ReactNode } from "react";
import {
  ACTION_LIMIT, ACTION_WARNING, RIVAL_STATS, answersDoor, caravanStatus, caravanTimetable, distractedRooms, fireworksRummage, flammableMaterials, housesAway, plural, stillInHunt, turnsUntil, wallsToBreach,
  type HuntLocation, type RoomName,
} from "@/data/gameData";
import { Card, CardContent } from "@/components/ui/card";
import { useHunt, type HuntState } from "./HuntContext";

/** The small status strip each location twist shows: a title line and a note under it. */
function Banner({ tone, title, children }: { tone: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className={`px-3 py-2 rounded border text-xs ${tone}`}>
      <span className="font-cinzel">{title}</span>
      {children}
    </div>
  );
}
const Note = ({ children }: { children: ReactNode }) => <p className="text-[11px] mt-0.5 opacity-80">{children}</p>;
const turns = (n: number) => `${n} ${plural(n, "turn")}`;

/** Each banner reads the hunt, at a location known to be set. */
type BannerProps = HuntState & { location: HuntLocation };

/**
 * The left column's hunt status strips, one per thing going on at this location: rival mimics,
 * the sinking ship, the door-to-door procession, fireworks, falling stars, the cold, and the
 * party getting restless. Only shown during a hunt.
 */
export default function LocationBanners() {
  const hunt = useHunt();
  const { location, huntOver, actionCount } = hunt;
  if (!location) return null;
  const props: BannerProps = { ...hunt, location };
  const live = !huntOver;
  // Some places have their own, shorter limit (the Endless Library), and warn from halfway
  const limit = location.actionLimit ?? ACTION_LIMIT;
  const warnAt = Math.min(ACTION_WARNING, Math.floor(limit / 2));
  const actionsLeft = limit - actionCount;
  return (
    <>
      {live && props.rivals.some(r => !r.consumed) && <RivalStatus {...props} />}
      {live && location.sinkingTurns && <SinkingBanner total={location.sinkingTurns} turn={props.huntTurn} />}
      {live && location.procession && props.mimicRoom && <ProcessionBanner {...props} mimicRoom={props.mimicRoom} />}
      {live && location.fireworks && <FireworksBanner {...props} />}
      {live && location.starfall && <StarfallBanner {...props} />}
      {live && location.snowbound && <SnowboundBanner {...props} />}
      {live && location.eruption && props.eruptionTurn === props.huntTurn + 1 && <EruptionBanner {...props} />}
      {live && location.siege && props.wavesArrived < location.siege.waves && <SiegeBanner {...props} />}
      {live && location.breach && <BreachBanner {...props} />}
      {live && location.dig && props.sealedRooms.length > 0 && <DigBanner {...props} />}
      {live && location.tarPits && props.party.some(a => a.tarStuck !== undefined && stillInHunt(a)) && <TarBanner {...props} />}
      {live && location.caravan && <CaravanBanner {...props} />}
      {live && location.market && <MarketBanner {...props} />}
      {live && location.fire && <FireBanner {...props} />}
      {live && location.library && (
        <Banner tone="border-indigo-300/30 bg-indigo-300/5 text-indigo-200/90" title="📚 The rooms never stay put">
          <Note>Without warning, the library rearranges itself. Somewhere in it is the Warlock's study: watch the map.</Note>
        </Banner>
      )}
      {/* The party gets bored and leaves (not when snowed in, on the caravan or at the market: they have their own clocks) */}
      {!location.snowbound && !location.caravan && !location.market && actionsLeft <= warnAt && (
        <Banner
          tone={actionsLeft <= warnAt / 2 ? "border-destructive/40 bg-destructive/5 text-destructive/80" : "border-yellow-400/30 bg-yellow-400/5 text-yellow-400/80"}
          title={`⏳ ${actionsLeft} ${plural(actionsLeft, "action")} remaining`}
        >
          <p className="text-[11px] mt-0.5 opacity-70">The adventurers grow restless. Strike soon or they will leave.</p>
        </Banner>
      )}
    </>
  );
}

function RivalStatus({ location, rivals }: BannerProps) {
  const isNest = !!location.rivalNest;
  const remaining = rivals.filter(r => !r.consumed);
  const exposed = remaining.filter(r => r.revealed);
  const tracked = remaining.some(r => r.clueGiven && !r.revealed);
  const devoured = rivals.filter(r => r.consumed).length;
  const elder = remaining.find(r => r.kind === "elder");
  return (
    <Card className={`border ${exposed.length > 0 ? "border-orange-400/50 bg-orange-400/5" : "border-purple-400/20 bg-card"}`}>
      <CardContent className="p-3 space-y-1">
        <p className="font-cinzel text-xs text-orange-400/90">{isNest ? "🕸 The Nest" : "⚠ Rival Mimic"}</p>
        {isNest && (
          <p className="text-[11px] text-muted-foreground">
            Mimics devoured: {devoured}{elder && !elder.revealed ? " · The Elder still hides." : ""}
          </p>
        )}
        {exposed.map(r => (
          <p key={r.id} className="text-[11px] text-orange-400/80">
            {r.kind === "elder" ? "The Elder Mimic" : `A ${RIVAL_STATS[r.kind].name}`} is exposed in the <span className="font-bold">{r.room}</span>. Strike to devour it!
          </p>
        ))}
        {tracked && (
          <p className="text-[11px] text-muted-foreground italic">Something consumed one of the party. Track the predator — relocate to where they vanished.</p>
        )}
        {!tracked && exposed.length === 0 && (
          <p className="text-[11px] text-muted-foreground/60 italic">A presence lurks... Wait and observe.</p>
        )}
      </CardContent>
    </Card>
  );
}

function SinkingBanner({ total, turn }: { total: number; turn: number }) {
  const left = total - turn;
  const urgent = left <= 3;
  return (
    <Banner
      tone={urgent ? "border-destructive/40 bg-destructive/5 text-destructive/80" : "border-sky-400/30 bg-sky-400/5 text-sky-400/80"}
      title={`🌊 ${turns(left)} until she goes under`}
    >
      <div className="h-1 mt-1.5 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${urgent ? "bg-destructive/70" : "bg-sky-400/60"} transition-all duration-500`} style={{ width: `${(turn / total) * 100}%` }} />
      </div>
    </Banner>
  );
}

// The Feywild Market: how long until it closes at dawn, how buying works, and which visitors are
// about (and how long they'll stay)
function MarketBanner({ location, huntTurn, party, marketVisitors }: BannerProps) {
  const market = location.market;
  if (!market) return null;
  const left = market.closesAt - huntTurn;
  const here = marketVisitors.flatMap(v => {
    const member = party.find(a => a.name === v.name && stillInHunt(a));
    return member ? [{ ...v, room: member.location }] : [];
  });
  return (
    <Banner
      tone={left <= 3 ? "border-destructive/40 bg-destructive/5 text-destructive/80" : "border-violet-300/30 bg-violet-300/5 text-violet-200/90"}
      title={`🏮 The market closes at dawn, in ${turns(left)}`}
    >
      <Note>Nobody here is easy to impress ({market.allure} allure). The tiny folk are prey; lure anyone bigger into your room without being seen through, and they'll buy you.</Note>
      {here.map(v => <Note key={v.name}>🛒 The {v.name} is in the {v.room}, and leaves in {turns(v.leave - huntTurn)}.</Note>)}
    </Banner>
  );
}

// The Traveling Caravan: how long until it moves on (and whether you're aboard), or until it
// reaches the next stop; and how far along the road it is
function CaravanBanner({ location, huntTurn, mimicRoom }: BannerProps) {
  const caravan = location.caravan;
  if (!caravan) return null;
  const status = caravanStatus(caravan, huntTurn);
  const aboard = !!mimicRoom && (caravan.wagons as readonly string[]).includes(mimicRoom);
  const end = caravanTimetable(caravan).destination;
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const urgent = status.kind === "stopped" && status.leavesIn <= 2 && !aboard;
  return (
    <Banner
      tone={urgent ? "border-destructive/40 bg-destructive/5 text-destructive/80" : "border-amber-200/30 bg-amber-200/5 text-amber-200/90"}
      title={status.kind === "stopped"
        ? `🐴 ${cap(status.stop.name)}: the caravan leaves in ${turns(status.leavesIn)}`
        : `🛤️ On the road: ${status.to} in ${turns(status.arrivesIn)}`}
    >
      <Note>
        {status.kind === "stopped"
          ? aboard ? "You're aboard a wagon." : "Be aboard a wagon when it goes, or be left behind."
          : status.final ? `The end of the road: ride it all the way to ${status.to}.` : "Only the wagons until then."}
      </Note>
      <div className="h-1 mt-1.5 bg-muted rounded-full overflow-hidden" title={`${caravan.stops.length} stops, then ${caravan.destination.name}`}>
        <div className="h-full bg-amber-200/60 transition-all duration-500" style={{ width: `${Math.min(100, (huntTurn / end) * 100)}%` }} />
      </div>
    </Banner>
  );
}

function ProcessionBanner({ location, mimicRoom, activeForm, activeAdventurers }: BannerProps & { mimicRoom: RoomName }) {
  const sweet = answersDoor(location, activeForm);
  const onGreen = !(location.procession?.order as readonly string[] | undefined)?.includes(mimicRoom);
  const coming = activeAdventurers
    .map(a => ({ a, away: housesAway(location, a.location, mimicRoom) }))
    .filter(x => x.away > 0)
    .sort((x, y) => x.away - y.away);
  const nextUp = coming.length ? coming.filter(x => x.away === coming[0].away) : [];
  return (
    <Banner tone="border-orange-400/30 bg-orange-400/5 text-orange-200/90" title="🎃 Spell or sweet! The costumed crowd goes door to door, one house each time you wait.">
      <Note>
        {onGreen
          ? `You're out on the ${mimicRoom}: nobody knocks here, so lure them over.`
          : sweet
          ? `As a ${activeForm?.name}, you've got sweets: whoever knocks comes right up to you.`
          : "Nobody's answering at your house: whoever knocks will prank it (+1 suspicion). A Door, Goblet, Chest, Jack-o'-Lantern, Gargoyle or Haunted Mansion hands out sweets."}
        {nextUp.length > 0 && ` Next at your door: ${nextUp.map(x => x.a.name).join(" and ")}, ${nextUp[0].away === 1 ? "next turn" : `in ${nextUp[0].away} houses`}.`}
      </Note>
    </Banner>
  );
}

function FireworksBanner({ location, huntTurn, fireworksRoom, activeForm, skyward }: BannerProps) {
  const every = location.fireworks?.every ?? 1;
  const crate = fireworksRummage(location, activeForm) !== null;
  return (
    <Banner tone="border-rose-300/30 bg-rose-400/5 text-rose-200/90" title={`🎆 Fireworks every ${every} turns, over a different part of the fair.`}>
      <Note>
        {fireworksRoom
          ? `Everyone in the ${distractedRooms(location, fireworksRoom).join(", ")} is looking up: a meal there now has no witnesses${skyward ? ", and you can Strike anyone in your room without luring them first" : ""}.`
          : `The next volley goes up in ${turns(turnsUntil(every, huntTurn))}.`}
        {crate ? " The crew is short of rockets: a crate under the fireworks will get opened." : ""}
      </Note>
    </Banner>
  );
}

// The Hollow Court: how many waves are still to come, when the next arrives, and who leads the last
function SiegeBanner({ location, huntTurn, wavesArrived }: BannerProps) {
  const siege = location.siege;
  if (!siege) return null;
  const next = wavesArrived + 1;
  const last = next === siege.waves;
  return (
    <Banner tone="border-amber-500/40 bg-amber-500/5 text-amber-300/90" title={`⚔️ The siege: wave ${next} of ${siege.waves} ${last ? "(the last)" : ""}`.trim()}>
      <Note>
        It storms the {siege.entry} in {turns(turnsUntil(siege.every, huntTurn))}.
        {last ? ` ${siege.champion} leads it.` : ""}
      </Note>
    </Banner>
  );
}

// The Hollow Court's walls: the Serpents battering them (and how long they'll hold), or the
// walls already down
function BreachBanner({ location, huntTurn, party, breached }: BannerProps) {
  const breach = location.breach;
  if (!breach) return null;
  if (breached.length > 0) {
    return (
      <Banner tone="border-emerald-500/30 bg-emerald-500/5 text-emerald-300/90" title={`🐍 The wall into the ${breached.map(m => breach.walls[m]).join(" and the ")} is down`}>
        <Note>Every wave now comes through the moat too.</Note>
      </Banner>
    );
  }
  const battering = wallsToBreach(location, party);
  if (battering.length === 0 || huntTurn >= breach.turn) return null;
  return (
    <Banner tone="border-emerald-500/30 bg-emerald-500/5 text-emerald-300/90" title={`🐍 The ${breach.by} is battering the wall into the ${battering.map(m => breach.walls[m]).join(" and the ")}`}>
      <Note>It breaks through in {turns(breach.turn - huntTurn)}, and crusaders enter there as well. Eat it first, and the wall holds.</Note>
    </Banner>
  );
}

// The Long After: how much is still sealed, when the next room opens, and whether the Curator is
// still about (they leave once the last room is open)
function DigBanner({ location, huntTurn, sealedRooms, party }: BannerProps) {
  const dig = location.dig;
  if (!dig) return null;
  const overseer = dig.leaves && party.some(a => a.name === dig.leaves?.name && stillInHunt(a));
  return (
    <Banner tone="border-lime-500/30 bg-lime-500/5 text-lime-300/90" title={`⛏️ The dig: ${sealedRooms.length} ${plural(sealedRooms.length, "room")} still sealed`}>
      <Note>
        The next one opens in {turns(turnsUntil(dig.every, huntTurn))}.
        {overseer ? ` ${dig.leaves?.name} is overseeing it, and will leave once the last room is open.` : ""}
      </Note>
    </Banner>
  );
}

// The Tear in Time: who's stuck in the tar, and how long before they're gone
function TarBanner({ location, party, mimicRoom }: BannerProps) {
  const pits = location.tarPits;
  if (!pits) return null;
  const stuck = party.filter(a => a.tarStuck !== undefined && stillInHunt(a));
  return (
    <Banner tone="border-amber-600/40 bg-amber-900/10 text-amber-400/90" title={`🕳️ Stuck in the ${pits.room}`}>
      <Note>
        {stuck.map(a => `${a.name} (${turns(pits.sinkTurns - (a.tarStuck ?? 0))} until they sink)`).join(", ")}.{" "}
        {mimicRoom === pits.room ? "They can't get away: Strike while they're still there." : "They can't move. Get there before the tar takes them."}
      </Note>
    </Banner>
  );
}

// The Burning Gull: how far the fire has gotten, what it means, and whether the mimic will burn in it
function FireBanner({ location, burning, burns, character }: BannerProps) {
  const total = location.rooms.length;
  const flammable = flammableMaterials(character.currentAppearance);
  return (
    <Banner tone="border-orange-500/40 bg-orange-500/10 text-orange-300" title={`🔥 ${burning.length} of ${total} rooms burning`}>
      <div className="h-1 mt-1.5 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-orange-500/70 transition-all duration-500" style={{ width: `${(burning.length / total) * 100}%` }} />
      </div>
      <Note>
        Everyone's busy with the fire: Strike anyone in your room. The fallen can be eaten until the fire moves past them.
        Rescuers keep coming in from the street. Lure someone, and they might carry you out.{" "}
        {flammable.length > 0
          ? `Your ${flammable.join(" and ")} will burn in the flames${burns ? ` (burned ${burns} ${burns === 1 ? "time" : "times"}: −${burns} Patience)` : ""}.`
          : "Nothing you're made of will burn."}
      </Note>
    </Banner>
  );
}

// The Tear in Time: only the turn before it blows (the rumbling); it's otherwise a surprise
function EruptionBanner({ location }: BannerProps) {
  const crater = location.eruption?.crater;
  return (
    <Banner tone="border-orange-500/40 bg-orange-500/10 text-orange-300" title={`🌋 The ${crater} are about to erupt!`}>
      <Note>Next turn, fire pours down the {crater}: anyone there dies, and the rooms next to it are roasted. Get clear, or don't.</Note>
    </Banner>
  );
}

function StarfallBanner({ location, huntTurn, starFragment }: BannerProps) {
  const every = location.starfall?.every ?? 1;
  return (
    <Banner tone="border-indigo-300/30 bg-indigo-400/5 text-indigo-200/90" title="🌠 Stars are falling. When one lands, the whole party runs for it.">
      <Note>
        {starFragment
          ? `A fragment glows in the ${starFragment}. Each time you wait, they all move a room closer to it.`
          : `The next one should fall in ${turns(turnsUntil(every, huntTurn))}.`}
      </Note>
    </Banner>
  );
}

function SnowboundBanner({ location, party }: BannerProps) {
  const frozenCount = party.filter(a => a.isFrozen).length;
  const snow = location.snowbound;
  if (!snow) return null;
  return (
    <Banner tone="border-sky-400/30 bg-sky-400/5 text-sky-300/90" title="❄️ Snowed in. Nobody can leave, and the cold is getting to them.">
      <Note>
        {frozenCount > 0 ? `${frozenCount} frozen solid so far. ` : ""}The {snow.hearth} warms whoever walks in; the {snow.cold.join(" and ")} chill them.
      </Note>
    </Banner>
  );
}
