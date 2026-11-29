import type { ObjPrototype, SpawnActorPrototype } from "s2cfgtojson";
import { Struct } from "s2cfgtojson";
import { lairGuid, lairSpawner, triggerVolume } from "./lair-actors.mts";

/**
 * One-unit lairs that keep a quest NPC copy at a spot (MoreTraders' Depot and Flea Market crew, MoreGuidesDestinations'
 * guides): the unit persists, respawns and goes back to its spot with no quest logic. The lairs can't be captured and
 * never attack, so LairWars' expansion leaves them alone. Shaped like vanilla's SultanBandits lair: one faction, one
 * archetype, every rank.
 *
 * Each unit has its own NPC prototype (`npc`, {refkey=<npcSource>}: same name, face and voice) holding the services,
 * so the real quest NPCs, which the main quest and the camp quest still spawn, stay vanilla (2026-11-21: with the
 * services on the shared prototype there were three technicians and two guides).
 *
 * Units are full copies of the vanilla quest NPCs, not `{refkey=<quest NPC>}`: a refkey next to a bpatch of its
 * target inherits the bpatch block, which has no AgentType (crash at exe+0x8484b5, LairWars Bayun, 2026-11-08). The
 * copy keeps the vanilla refkey (QuestNPCBase).
 */
export type OneUnitLair = {
  lair: string;
  unit: string;
  /** The vanilla quest NPC (QuestObjPrototypes) the unit copies. */
  source: string;
  npc: string;
  /** The vanilla NPC prototype the unit's own NPC prototype copies. */
  npcSource: string;
  faction: string;
  pos: { x: number; y: number; z: number };
  /** No lair any more: the unit and NPC prototypes stay defined (saves may hold the unit), without services. */
  retired?: boolean;
  /**
   * A fixed NPC of this unit replaces the lair (a guide's travel topic comes only from a quest SetDialog aimed at a
   * GUID, which a lair unit lacks). The unit keeps its services and quest protection.
   */
  placed?: boolean;
  /** Off until a quest switches it on (MoreTraders' Depot trader, once Chernozem is dead). */
  inactive?: boolean;
};

/** Spawner just above the floor; a core volume about one person wide around the spot; a small territory. */
const SPAWNER_ABOVE_FLOOR = 100;
const CORE = { above: 100, scale: [150, 150, 200] };
const TERRITORY = { above: 200, scale: [1500, 1500, 400] };
/** A guard post's leash (vanilla guard lairs: 12-80 m): with an A-Life lair's 600 m the unit roams off and the lair respawns him. */
const RESTRICTION_RADIUS = 3000;

/**
 * `guidMod` seeds the spawner and volume GUIDs and marks the spawners' version: keep it fixed once shipped or played,
 * saves resolve the lairs by it. Bump `version` when a spawner changes: saves respawn it from the new prototype.
 */
export function oneUnitLairs(guidMod: string, version: number, lairs: OneUnitLair[]) {
  return {
    lairs,
    /**
     * Retired and placed lairs: switched off with a force-despawn on every load. Taking a spawner out of the cfg
     * leaves the save's lair and its unit in the world (2026-11-21: the retired technician still stood at the market),
     * so every lair keeps its spawner and prototype.
     */
    offSpawners: lairs.filter((l) => l.retired || l.placed).map((l) => lairGuid(guidMod, l.lair)),

    /**
     * The lair unit for a vanilla quest NPC: a full copy of `struct` named `unit`, with the lair's faction and
     * `fields` (services; ignored for a retired lair). Undefined for other records.
     */
    unitFor(struct: ObjPrototype, fields: Record<string, unknown> = {}): ObjPrototype | undefined {
      const lair = lairs.find((l) => l.source === struct.__internal__.rawName);
      if (!lair) return undefined;
      const unit = struct.clone() as ObjPrototype;
      unit.__internal__.rawName = lair.unit;
      unit.__internal__.isRoot = true;
      unit.__internal__.bpatch = false;
      unit.SID = lair.unit;
      unit.Faction = lair.faction;
      // Immortal (user, 2026-11-28): a unit killed or lost off his spot made the lair spawn another, which left two
      // technicians and two traders. UnkillableByALife covers offline fights, IgnoreDamageType online damage (as
      // the Invulnerable flag quest Spawn nodes set).
      unit.UnkillableByALife = true;
      unit.IgnoreDamageType = "EIgnoreDamageType::Invulnerable";
      // Stays on his spot through emissions (user, 2026-11-29: the Depot guide ran into a nearby tunnel and stayed
      // there). He can't be hurt anyway; vanilla sets this on Richter.
      unit.IgnoreEmission = true;
      unit.NPCPrototypeSID = lair.npc;
      if (!lair.retired) Object.assign(unit, fields);
      return unit;
    },

    /** The lair prototypes, for GenericLairPrototypes.cfg. */
    prototypes(): Struct[] {
      return lairs.map(({ lair, unit, faction }) => {
        const ranks = new Struct();
        for (const rank of ["Newbie", "Experienced", "Veteran", "Master"])
          ranks.addNode(
            new Struct({
              MaxSpawnQuantity: 1,
              InitialSpawnQuantityPercent: 1.0,
              InitialSpawnQuantityRespawnTimeSeconds: 180.0,
              MaxSpawnQuantityRespawnTimeSeconds: 480.0,
              WipeRespawnTimeoutSeconds: 480.0,
              SpawnSettingsPerArchetypes: new Struct({ [unit]: new Struct({ MinQuantityPerArchetype: 1, SpawnWeight: 1.0 }) }),
            }),
            rank,
          );
        const proto = new Struct({
          SID: lair,
          Preset: new Struct({
            InitialInhabitantFaction: faction,
            IsALifePoint: false,
            PossibleInhabitantFactions: new Struct({
              [faction]: new Struct({ Faction: faction, FactionPriority: 3, SpawnSettingsPerPlayerRanks: ranks }),
            }),
          }),
        });
        Object.assign(proto.__internal__, { rawName: lair, isRoot: true });
        return proto;
      });
    },

    /** Spawner, core volume and territory volume of each lair, for a spawn file. */
    actors(): SpawnActorPrototype[] {
      return lairs.flatMap((l) => {
        const { x, y, z } = l.pos;
        const core = lairGuid(guidMod, `${l.lair}_Core`);
        const territory = lairGuid(guidMod, `${l.lair}_Territory`);
        return [
          lairSpawner(lairGuid(guidMod, l.lair), x, y, z + SPAWNER_ABOVE_FLOOR, {
            prototype: l.lair,
            faction: l.faction,
            core,
            territory,
            mod: guidMod,
            version,
            canBeCaptured: false,
            canAttack: false,
            restrictionRadius: RESTRICTION_RADIUS,
            active: !l.inactive,
          }),
          triggerVolume(core, x, y, z + CORE.above, CORE.scale),
          triggerVolume(territory, x, y, z + TERRITORY.above, TERRITORY.scale),
        ];
      });
    },
  };
}
