# Faction service lairs

Status: idea, not built (2026-11-21). Builds on SpecialistMerchants' crew lairs (`Mods/SpecialistMerchants/depotLairs.mts`)
and on LairWars' capture/expansion (`Mods/LairWars`).

## Idea
A service NPC (technician, trader) lives in a small lair of his own. The lair can be captured, and whoever holds it staffs it:
if the Ward takes the Depot technician's lair, a Ward technician sits at the chair; if the bandits take it back, a bandit
technician returns. Services follow the front line, and with LairWars' expansion a camp's trader and technician change hands as
factions fight over it.

## Why it works (proven by vanilla data)
- A lair prototype's `Preset.PossibleInhabitantFactions` holds one block per faction, each with its own
  `SpawnSettingsPerPlayerRanks.<Rank>.SpawnSettingsPerArchetypes` (unit ObjPrototype SIDs). The lair spawns the archetypes of
  the faction that holds it. Vanilla example: the Flea Market lair (`2DAE0ACD44D046024B955083AE5945E0`, `SmallLivingSpace`)
  lists a Militaries block alongside its loners.
- A unit's services come from its NPC prototype (`NPCType` Technician/Trader/Guide, `NPCMarker`, technician
  `ThreshHoldItemCondition`) and its ObjPrototype's `TradePrototypeSID`. Tested in game on lair units (2026-11-21): a lair
  technician repairs and upgrades, a lair trader trades, both with map icons.

## What does not work
- **Guides.** A guide's travel topic comes only from a quest `SetDialog` aimed at a placed NPC's GUID (vanilla: 15 nodes, all
  GUID targets); `TravelTopicDialogChain` on an NPC prototype is not read by the game (absent from the retail exe). Lair units
  have no GUID, so a lair guide shows the icon but has no travel topic. The only GUID-free route is the global A-Life guide
  system (`FastTravelEconomyPrototypes.cfg` `ALifeGuideEconomy`, chain `General_PC_DefaultGuide`): a generic "I need a guide"
  topic with one shared destination list, offered by A-Life squad leaders; whether lair units qualify is unproven.
- **A guide table needs its own dialog chain.** The travel topic's `EDialogAction::GuideSelection` starts the dialog
  chain whose SID equals the guide's `FastTravelPrototypeSID` (vanilla `DialogChainPrototypes/FastTravel/<table>.cfg`
  and `DialogPrototypes/FastTravel/<table>.cfg`). Its root dialog lists one answer per table row (`FastTravelMoney`
  condition with `LocationIndex`, plus the destination's `<hub>_Guideway` variable), and each answer runs
  `EDialogAction::FastTravel` with the row index. A new table without that chain (SpecialistMerchants' Depot and Flea
  Market guides, 2026-11-21) showed the guide's reply and then hung: no answers, no exit (unstick: `XClearDialogQueue`).
  `FastTravelDestinationPrototypes` records alone did not help. Rows appended to a vanilla table also stay hidden until
  that guide's dialog gets an answer for them. Fix in `Mods/SpecialistMerchants/depotCrew.mts` (`transformGuideDialogs`), works in game
  (2026-11-22). Answer SIDs `sid_locations_<location Name>_name_<n>` show the location title: the game drops the `_<n>`.

## Design
- **Units, one per faction and role:** e.g. `SpecialistMerchants_Technician_<Faction>`, a copy of that faction's generic
  `GeneralNPC_<Faction>_*` ObjPrototype (look, loadout), `Faction` set, `TradePrototypeSID` = one of that faction's vanilla
  technician/trader stocks (`TradePrototypes.cfg`), `NPCPrototypeSID` = a role NPC prototype carrying the services
  (`transformNPCPrototypes.mts` `roleFields`). Full copies, not `{refkey=}` to a record this mod bpatches in the same file
  (that crashes: refkey next to a bpatch inherits the bpatch block, no AgentType; exe+0x8484b5, 2026-11-08).
- **Lair prototype:** one-unit blocks (every rank `MaxSpawnQuantity 1`, the role archetype `MinQuantityPerArchetype 1`), one
  block per staffing faction, as `depotLairPrototypes()` builds today for a single faction.
- **Spawner:** `CanBeCaptured = true`, `CanAttack = false` (the crew never goes out), `CanDefend` as vanilla, the spot's core
  volume as now (`src/lair-actors.mts` `lairSpawner`, `triggerVolume`). Bump its `NodePrototypeAppliedMods` version so saves
  respawn it.
- **Which factions:** the human factions that expand under LairWars (Ward, Militaries, Duty, Freedom, Neutrals, Bandits /
  DepoBandits, Mercenaries, Spark, Corpus, Scientists, Noon, Monolith) or a chosen subset. A faction without a block that
  captures the lair spawns nothing there; decide whether that is wanted (an abandoned stall) or every expanding faction gets a block.
- **Named look:** only the original faction's block can keep the named NPC's face (e.g. Bogdan for DepoBandits); others are
  generic faction NPCs.

## Open questions (in-game tests)
1. Does a one-unit, non-attacking lair get captured cleanly under LairWars (attackers kill the unit, the lair switches
   faction, the new faction's unit spawns at the spot)?
2. Capture churn: a one-unit lair is easy to take. Does the service change hands too often to be useful? Options: more units
   per block (guards with the service NPC), `CanDefend`, or keeping the lair out of `AttackLairRestrictions` for some factions.
3. Hostility: a service NPC of a faction hostile to the player is useless and dangerous; accept it, or limit blocks to factions
   that are not enemies of the player by default.
4. Does the lair unit take the contextual action (chair) inside its core volume once the lair changes owner?

## Related
- `Mods/SpecialistMerchants/depotLairs.mts`: crew lairs (single faction, not capturable) this would generalise.
- `.claude/skills/eng-world-actors/SKILL.md`: placed actors vs cfg spawn actors.
- DesignDocs/patchingExistignSpawnActorPrototypes.md: how a changed SpawnOnStart actor reaches existing saves.
