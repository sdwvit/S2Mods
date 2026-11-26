# GAMMA quests (reference for an S2 recreation)

What quest content the GAMMA modpack (S.T.A.L.K.E.R. Anomaly 1.5.3 + Grokitach's addons) ships, with the minimum
detail needed to rebuild it as an S2 mod. Facts come from the Anomaly 1.5.3 gamedata and the GAMMA repo
(Sources at the end); anything not read in a primary file is marked *unconfirmed*. Durations are game time.

Content groups:

| Group | Kind | Section |
|---|---|---|
| Dynamic tasks | procedural, repeatable, any giver | [Task system](#task-system), [Task types](#task-types), [Givers](#givers) |
| Story Mode | fixed main chain | [Story Mode](#story-mode) |
| Lost to the Zone (`lttz_`): Living Legend, Mortal Sin, Operation Afterglow, Hollow Boundaries | fixed faction chains | [Faction storylines](#faction-storylines) |
| New Storylines DLTX (Demonized): Scientists, Hidden Threat, Last Dawn, Kuznetsov documents, Duty hunts | fixed chains | [New Storylines](#new-storylines-dltx) |
| New Tasks (iTheon): 2 questlines + unique NPC tasks | fixed / repeatable | [New Tasks](#new-tasks-itheon) |
| Vanilla unique NPC chains (Hip, Fanatic, Noah, Toppers) | fixed | [Unique NPC chains](#unique-npc-chains) |

Disabled in GAMMA's modlist, so out of scope: Mystery of the Zone, Duty Expansion, Weird Tasks Framework,
Warfare overhaul, Bounty Squads. Ashot and Yar Special Delivery is enabled but its content is *unconfirmed*.

## Task system

Applies to every repeatable task (`configs/misc/task/tm_*.ltx`).

- **Who offers.** Section name decides: `<npc>_task_N` = that named NPC; `simulation_task_N` = any generic NPC whose
  faction is in the task's `sim_communities`.
- **Offer flow.** Player asks "got any job?". A named NPC lists every eligible task (not active, not on cooldown,
  precondition passes) one at a time: Accept / Next / Exit. A generic NPC has a 30% chance of no job, otherwise one
  random matching task, cached on that NPC (asking again shows the same one).
- **Target is picked at offer time** and shown before accepting (name, faction, level). The pick is cached per giver,
  so re-asking does not reroll.
- **Limit.** Max 2 active tasks per giver (MCM `max_tasks`). No global cap.
- **No time limit** on dynamic tasks. Exceptions: night hunts fail at daybreak; Urgent Orders fails after 5 h.
- **Cooldown.** After completion or failure the task is not offered again for `repeat_timeout`: vanilla 4-24 h,
  GAMMA mostly 9-10.7 h, some 139 h.
- **Fail.** Giver dies (sim tasks move to the giver's squad commander instead), target area becomes unreachable,
  quest item or delivery target lost. A bounty target killed by someone else still completes.
  Cancelling is always allowed and costs nothing.
- **Rewards** (all scaled by difficulty economy factor):
  - Money: random in a range, in steps of 50. Distance variant adds `money × k × levels between giver and target`.
  - Fetch payout: item cost × condition² × mult, ±10%, min 50. Artefacts × 0.4-0.6.
  - Items: weapons at 70-90% condition; otherwise food, alcohol, cigarettes, meds.
  - Stash: 50% chance to reveal a random stash (itself 50% chance of a bonus item); some tasks always reveal one.
  - Goodwill with the giver's faction: +50 on success, −50 on failure (GAMMA; vanilla −25). Delivery failure also −50 reputation.
  - GAMMA: completing a task also costs goodwill with the giver's rival (Freedom task −30 Duty, Duty task −40 Freedom).
  - GAMMA lowered most money: bounty ~5000-6000, assault ~7000-7500.

## Task types

| Type | Objective | Target pick | Done when | Fails when |
|---|---|---|---|---|
| Fetch | Bring N of a random item from a category: supplies, weapons, artefacts, mutant meat, mutant parts (common / rare), medical, repair items, upgrade kits, faction patches, utility, food, junk | Category per task; weapons filtered by giver rank and faction preference; repair matches giver's weapon | Player holds N items, hands in by dialog. Some weapon fetches need ≥90% condition | Giver dies |
| Fixed fetch | Bring a fixed item: mechanics want toolkit tier 1/2/3, medics want a drug kit | Fixed | Same | Same |
| Multifetch | Several item types at once | Fixed list | Holds all | Giver dies |
| Bounty | Kill one named stalker; map marker on him | Random alive generic stalker, not on a base, ~90% enemy faction / ~10% neutral, same or nearby level | Target dead (any killer), return | Giver dies, target despawns |
| Assault / clear area | Clear enemy squads from a location | Location where a squad of the target faction sits with ≥ N members; range mode: same level / nearby / far / any; bases excluded | No target squad left there; faction location flips to the player's faction | Location unreachable, giver dies |
| Mutant hunt | Assault against mutant squads (rats excluded) | Same as assault | Same | Same |
| Night hunt | Mutant hunt at night, giver joins as companion | Same, only offered when dark | Same | Daybreak |
| Hostage rescue | Free a captive squad held at an enemy location | Enemy location | Hostages freed (completes even if giver died) | Hostages die |
| Stash recovery | Quest item placed in a random stash (+ a bonus item); bring it back | Random stash | Holds quest item, returns | Giver dies |
| Delivery | Package spawned in inventory; give it to a named NPC | Squad leader of a friendly faction on another level | Dialog with recipient; reward grows with distance | Package lost, recipient dies (−50 rep) |
| Measure anomaly | Carry a device to an anomaly field and scan it; a mutant squad spawns to attack | Random anomaly field from a list | Device returned | — |
| Missing squad | Get a radio detector, find a dead squad on a level, take their PDA | Level from a list | PDA returned | Detector lost |
| Spy extraction | Pull an undercover agent out of an enemy squad (identified by his weapon), escort him home | Enemy squad | Agent delivered | *unconfirmed* |
| Level dominance / hold locations | Clear N enemy squads on a level / capture listed locations | — | *unconfirmed* | — |
| RF package (GAMMA) | Radio receiver announces a location + MHz frequency; find the package | Random | Package picked up, gives goodwill | — |

Single-use special types: barrier defense vs Monolith/zombies, pump-station defense (Clear Sky), destroy vehicle
(Lukash), anomaly scanner (Jupiter), recover mutant data (Sakharov).

## Givers

| Giver | Tasks |
|---|---|
| Sidorovich (Cordon trader) | assault bandits at the nearby farm, bounty (fixed 7000), patches ×6-12 |
| Barkeep | artefact, mutant parts, bounty (bandit / Freedom / Clear Sky), mutant hunt, stash |
| Sakharov | artefact, rare mutant part "tissue sample", stash, mutant data |
| Nimble | weapon ≥90% condition, stash |
| Wolf | 2 mutant hunts, bandit assault |
| Fanatic | mutant hunt, battery artefact |
| Butcher (hunter trader) | mutant meat ×5-15, mutant hunt |
| Trapper | mutant parts, weapon, nearby bounty, mutant hunt |
| Beard | artefact, bounty on army, mutant hunt |
| Petrenko (Duty) | rare parts, bounty Freedom/bandit, defend Rostok, capture Freedom area |
| Voronin (Duty leader) | patches, spy extraction |
| Lukash (Freedom) | weapon, patches, bounty Duty/Monolith, 2 assaults, spy extraction, destroy vehicle |
| Freedom trader | medical, meat, stash, multifetch |
| Cold (Clear Sky) | patches, pump-station defense |
| Clear Sky doctor | artefact, medical, rare parts, drug kit, stash |
| Swamp barman | meat, mutant hunt, bandit assault |
| Sultan (bandits) | patches ×15-20, bounty, assault army / stalkers |
| Olivius (bandit trader) | bounty, mutant hunt, assault |
| Dushman (mercs) | assault, stash, contract kill |
| Merc barman | patches, rare parts, bounty |
| Kuznetsov (army) | patches, 2 assaults, bounty, stash |
| Monolith trader | artefact, meat, supplies, weapon, bounty, assault |
| Eidolon (Monolith) | artefact, rare parts, patches, stash |
| Griffith (mercs) | patches, Soul artefact, mutant hunt |
| Every mechanic | toolkit fetch tiers 1/2/3 |
| Every medic | drug kit |
| Generic faction traders / mechanics | fetch, bounty, assault vs that faction's enemies |
| Generic NPCs (any faction) | the `simulation_task` pool: fetches, bounties, assaults, mutant hunts, stash, delivery, measure, missing squad, hostage, night hunt. GAMMA disables the plain supply/weapon fetches and adds category fetches (mutant parts, hides, food, junk, utilities), extra bounties and mutant hunts |

## Story Mode

1. **Mysteries of the Zone**: find Doctor in the NW Swamps.
2. **Hotel Polissya**: Doctor gives a room key; find the matching room in the Pripyat hotel and search it for the decoder.
3. **7 evidence tasks** (parallel, from Doctor): find a conspiracy document in each lab: Agroprom Underground,
   X-18, X-16, X-19, X-8, Jupiter Underground, CNPP secret lab. Each completes on picking up its document.
4. When all 7 are done, two endgame tasks unlock (steps 8 and 10).
5. **Brain Scorcher** (Radar): switch it off. On completion all factions cease fire.
6. **Miracle Machine** (X-16): flip the primary switch. Reward +50 Ecologists and Loners.
7. Sakharov calibrates the psy-helmet; ready after ~2 days.
8. **Northern passage**: find the lab from the manuscript, get the door code from documents, open it with the decoder,
   defeat the guards.
9. **War Lab entity**: talk to it, then kill its 3 bodies (poltergeist, bloodsucker, controller) to open the door.
10. **A concrete tomb**: find the hidden Monolith base, destroy the Wish Granter by surviving 10 waves of projections,
    power down the C-Consciousness pods, deactivate the Generators. Ending.
11. Alternative ending, **Call from the North**: follow the voice into the Sarcophagus and make a wish.

## Faction storylines

Shared rules:
- Givers: Duty = Voronin, Mercs = Dushman, Loners = Sidorovich, Clear Sky = Cold, Freedom = Lukash, Ecologists = Sakharov.
- Order: Living Legend → Mortal Sin → Operation Afterglow. Living Legend unlocks after a "questlines" dialog with the
  faction trader or leader. Not available in faction-limited playthroughs or with Story Mode off.

### Living Legend

From step 14 most steps fail if Strelok dies.

1. Old Friend: reach Doctor (NW Swamps). +50 Loners.
2. Underground Hideout: Strelok's hideout in Agroprom Underground; take his notes.
3. Following the Trail: visit the Dead City merc barman (GAMMA change; vanilla used Barkeep). Reward psy-block pills.
4. Call of the North: get psy protection, meet Gatekeeper at the Barrier. Fails if Gatekeeper dies.
5. Breakthrough: repel a Monolith assault on the Barrier, talk to Gatekeeper. 5-6k, stash, radioprotector, +50 Loners/Freedom.
6. Over the Rainbow: switch off the Brain Scorcher. +100 Loners.
7. The Enclave: talk to Beard. 6000, stash.
8. Meet Rogue at the Skadovsk.
9. Experimental Weapon: fetch a prototype Gauss rifle from an abandoned military site for Rogue. 4-6k. Fails if Rogue dies.
10. Path to Pripyat: cross Jupiter Underground with Rogue, survive a Monolith ambush, reach Strelok's Pripyat hideout.
11. Medical Supplies: bring meds to Stitch. Stash.
12. Attack on Titan: kill a pseudogiant in Pripyat. 6000.
13. Top Secret: bring X-8 documents to Strelok. Upgraded artefact, stash.
14. First Strike / Champion of the Monolith: gather the team, raid the Palace of Culture, kill Eidolon.
15. Ambitious Objective: talk to Strelok. 10000, artefact, decoder, stash.
16. CNPP Raid: defeat the Monolith at the CNPP.
17. Crucible: reach the Monolith control centre, defeat the Phantom Guard, take the Shard of the Monolith.
18. Answers: give Strelok the shard, receive his flash drive. Unique artefact.
19. Report to your faction leader. 25-35k, stash, +100 faction.

### Mortal Sin

From step 9 steps fail if Rogue dies.

1. Mysterious Envoy: a Sin envoy appears at your faction hub; talk to or kill him. 5000. Fails if he dies before talking.
2. Talk to Forester (Red Forest).
3. Wipe the Sin camp in the Red Forest; loot the leader's PDA.
4. Runaway: search the western mines, find Stitch. 5000.
5. Needle in a Haystack: get Stitch's decoder from a wrecked bus at the Truck Cemetery.
6. Report to your leader. 5000.
7. Ambush: repel a Sin raid on your faction's base. 7-8k.
8. Dark Crusade / Preemptive Strike: stop Sin restarting the Miracle Machine (kill the sentry squad, then the lab squads)
   or the Brain Scorcher (clear Radar). Fails if too late.
9. Meet Rogue in Limansk.
10. Urban Warfare: kill the Sin Castigators. 9-10k.
11. Interrogate a captured Sinner.
12. Contact Lost: find the scout team, take their leader's PDA. 8000.
13. Clear the construction-site fort.
14. Northern Hospitality: take the Deserted Hospital; a telepathic call leads to a stalker.
15. Heart of the Zone: clear patrols, go to the Generators, meet an unknown PDA contact.
16. Decisive Blow: attack the War Lab entrance as a diversion for Strelok.
17. Confrontation / Endgame: chase the Sin leader Chernobog to the Wish Granter and kill him.
18. Optional: use the Wish Granter.
19. Hero of the Zone: report to your leader. 20-25k + a faction item (Duty PKM, Mercs SVD, Loners Moonlight artefact,
    Clear Sky artefacts, Freedom SVU, Ecologists stimpack).
20. Post-game, Unquenchable Flame: wipe the Sin survivors at the Zaton substation workshops.

### Operation Afterglow

1. Encrypted Transmission: intercept a radio message in the Zaton Iron Forest.
2. Rally Point: kill the UNISG squad at the ranger station, then their returning squad; bring the sergeant's PDA to
   Degtyarev. 6000, item, +250 Army.
3. Report to your leader.
4. Special Delivery: deliver a sealed case to an officer. Delivering late, the officer dying, or failing on purpose
   (helps UNISG) are separate outcomes.
5. Undercover Agent: meet the spy, get his flash drive. Acting suspicious alerts UNISG (alternate reward).
6. Guarded Secrets: kill the UNISG team at the Jupiter factory and take the documents, or stall so they escape.
7. Strelok side tasks: Sharpshooter (help Strelok vs Monolith, escort him to the laundromat; Gravi artefact),
   War Within (give Rogue a psy-block pill, escort him), Walking Dead (defend Stitch from zombies, escort him).
8. Loose Ends: confront Degtyarev. Branches: compromise (then repel a UNISG attack on Degtyarev), kill Strelok, or kill Degtyarev.

### Hollow Boundaries (ISG faction only)

1. Get Dushman's intel case.
2. Meet Major Hernandez at Jupiter.
3. Search the Jupiter factory, retrieve the briefcase.
4. Lead the way through Jupiter Underground; find documents.
5. Search Agroprom Underground, X-18, X-16, X-19, X-8.
6. Return the evidence to Hernandez.
7. Crossfire: kill the military chasing Strelok. Then escort him to the Red Forest and talk, or lure him to the ISG
   base, kill him and take his flash drive.

## New Storylines (DLTX)

### Scientists

Start: a Rookie Village NPC points to the researchers, or meet any of them. First meeting gives a simple detector.
Each professor gives jobs of 2-4 artefact samples; each sample is a custom artefact spawned at a named anomaly field.
Professor buys the samples at hand-in. Fails if the professor dies. Each finished professor sends you to the next:

| Order | Professor (location) | Jobs and sample sites |
|---|---|---|
| 1 | Kovalev (Swamps church) | 1: three Swamps fields. 2: laptop near an Agroprom anomaly, then three Agroprom fields |
| 2 | Markov (Yantar bunker) | 1: three Yantar fields. 2: three Wild Territory fields. 3: three X-16 area fields (needs psy protection from Sakharov) |
| 3 | Pirogov (Dark Valley) | 1: three fields, one inside the bandit base. 2: three Truck Cemetery fields. 3: missing assistant's PDA at Garbage, then two fields |
| 4 | Chernov (north of Army Warehouses) | 1: three fields. 2: *unconfirmed*. 3: stalker's PDA in Red Forest tunnels, then two fields. 4: artificial artefact at a colleague's house in Limansk. 5: X-19 documents, then 3 artificial samples. 6: Dead City administration and House of Culture |
| 5 | Zhuk (Yanov) | 1: three Jupiter fields. 2: train car roof hatch, a tunnel with controllers, a building complex. 3: three Pripyat sites + an unmarked electro field |
| 6 | Vorobushkin (Zaton ranger station) | 1: memory module under an antenna complex, then two fields. 2: three Zaton sites |
| 7 | Skabinsky (north CNPP) | Get the "Talking Stone" from the Meat Grinder anomaly (underground), bring it to him in Zaton |

Skabinsky ending: hand the stone over → certificate item; keep it → he and his squad turn hostile.

### Hidden Threat (Army only)

Start: Kuznetsov sends a PDA message once player rank ≥ 1000. Every task: stash + 40 Army goodwill.

1. Talk to Kuznetsov; visit a surviving stalker at the Cordon farm; search the Darkscape sawmill; report.
2. Switch off the Brain Scorcher. 25000. Next task arrives 2 h later.
3. Answer an SOS at the Jupiter plant; search the attackers' bodies (unknown insignia); report. 7500.
4. Take a radio to the X-18 guards; repel an ISG attack, take the leader's PDA; wait ~1 day for it to be unlocked; report. 7500.
5. Meet a sergeant at the Pripyat Outskirts hospital; kill the ISG sniper targeting Degtyarev; support the SBU squad;
   bring a case from the department store to Agroprom. Fails if Degtyarev's squad turns hostile. 7500.
6. Plant a recorder in a lone house SW of Dead City, wait 2 days, retrieve it; meet the support squad at the CNPP;
   kill the ISG team NW of the CNPP. Military exoskeleton.
7. Talk to the SBU agent; assault the ISG in Pripyat Underground; report. 7500.

Side tasks: deliver accounting reports to the Cordon checkpoint; find a lost courier and package in Agroprom. 2500.

### Last Dawn (Clear Sky)

1. Retrieve an anomaly scanner from the anomaly field NW of the base.
2. Find a missing scout north of the Swamp road (killed by bloodsuckers); bring his PDA back.
3. Three battles with Cold vs Renegades and Army: pump station, SE farmstead, machine yard.
4. Meet Cold.
5. Ask Sidorovich about Scar: steal military documents from the Cordon checkpoint at night, or pay 20000.
6. Find Scar at the Zaton merc base; help him against pseudodogs; take his PDA.
7. Talk to Strider at the Jupiter checkpoint.
8. Rescue a stalker group near the Pripyat dormitory.
9. Take the decoder from Monolith at the Pripyat river port; repel the counterattack.
10. Give the decoder to Strider, report to Cold. 12-14k, +150 Clear Sky.

### Kuznetsov documents (Army)

Bring Kuznetsov each of the 7 Story Mode lab documents: per document +75 to +200 Army, stash, 3k-22k.
After the X-10 document, Operation Monolith Revengeance: meet a Specnaz group at the CNPP field HQ, destroy
3 Monolith checkpoints with them, storm the Generators.

### Duty hunts (Voronin)

Five kill tasks in order, each spawns its target:

| # | Target | Location | Reward |
|---|---|---|---|
| 1 | Bloodsuckers | Garbage | 6.5-7.5k |
| 2 | Pseudogiant | Dark Valley | 7.5-8.5k |
| 3 | Burers | Truck Cemetery | 9.5-10.5k |
| 4 | Controller | Army Warehouses | 12-15k |
| 5 | Chimera | Red Forest | 18-25k |

## New Tasks (iTheon)

Questlines:
- **The Living Fire** (Snitch; needs Living Legend done and Miracle Machine off): track a fire-controlling stalker through
  Garbage, Swamps, Yantar, X-18, Cordon, X-16, Red Forest. Snitch betrays you. Final fight in the Outskirts with army support.
  Unique fire artefact.
- **Mystery of the Swamps** (Sakharov): guard ecologists taking swamp readings (odd anomaly readings, ghost sightings);
  a scientist is found dead at the Dark Valley farm; kill the creature with reinforcements. Fails if you leave.

Unique tasks (rewards 8,000-30,000 + 75-100 goodwill):

| Giver | Task | Objective |
|---|---|---|
| Petrenko | Hold the Ground | Survive spawned waves at the Flea Market (7 novice + 2 advanced squads) |
| Dushman | No Step Back | Survive spawned waves in Limansk |
| Lukash | Skyfall | Shoot down a helicopter |
| Trapper | Big Game | Kill pseudogiants |
| Sidorovich | Dead Night | Kill a spawned mutant pack in Darkscape |
| Sidorovich | Cold-blooded Betrayal | *unconfirmed* |
| Barkeep | Baba Yaga | Garbage at night, *details unconfirmed* |
| Sakharov | Brain Game | Kill a controller without damaging its head |
| Sakharov | Stolen Specimen | *unconfirmed* |
| Voronin / Kuznetsov | Urgent Orders | Escort a scientist; offered every 5 days, fails after 5 h |
| Kuznetsov | Enforce Embargo | *unconfirmed* |
| Cold | House of Horrors | *unconfirmed* |
| Beard | Mirage | *unconfirmed* |
| Olivius | Shakedown | *unconfirmed* |
| Random Freedom NPC | — | Kill a bloodsucker with a knife only |
| Random Bandit NPC | — | Kill a chimera with an axe only |

## Unique NPC chains

- **Hip** (Rookie Village): find a TOZ-34 + 20 buckshot for a client (the client dies; you get his stash) → optional
  tuna can → artefact run for Sidorovich (3 artefacts, 50/50 split) → branch: Barkeep (carry artefact containers to Beard;
  elite detector) or Lukash (2 medkits to a Freedom stalker; Freedom heavy suit) → she becomes a companion.
- **Fanatic, Training Day** (Rookie Village): boar hunt, put a Jellyfish in a lead container, find a stash, clear the
  bandits at the vehicle station with him.
- **Noah, Benefactor** (Zaton): bring him a Protecta shotgun; enter the hill teleporter and clear the snork lair.
- **Toppers** (Barkeep / Snitch): kill the top-10 ranked stalkers. 50000 + kits.

## S2 recreation notes

Every Anomaly mechanic above maps onto existing S2 quest node types (counts are uses in vanilla `QuestNodePrototypes`):

| Anomaly mechanic | S2 node types |
|---|---|
| Offer by dialog, Accept / Next | `SetDialog`, `SetQuestGiver`, `Random` (pick among task variants) |
| Journal entry, objectives | `SetJournal`, `OnJournalQuestEvent`, `ShowMarker` |
| Fetch / hand-in | `OnPlayerGetItemEvent`, `ItemRemove`, `ItemAdd` |
| Bounty / assault / hunt / waves | `Spawn`, `OnNPCDeathEvent`, `ToggleLairActivity`, `Despawn` |
| Escort, companion | `SetAIBehavior`, `AddOrRemoveFromSquad` |
| Rewards | `ItemAdd`, `GiveCache` (stash), `ChangeRelationships` (goodwill) |
| Cooldowns, timed tasks, waits | `SetTimer`, `SetGlobalVariable`, `Condition` |
| Hostile turn on refusal | `OnNPCBecomeEnemyEvent`, `ChangeRelationships` |

Open questions:
- Anomaly picks bounty and assault targets at runtime from live A-Life squads. S2 quests reference fixed spawn points
  and lairs, so a recreation needs a hand-picked pool of target locations per task type (see `LairTiers.md`).
- Each Anomaly level and named site needs an S2 location stand-in; levels missing from the S2 map need a substitute.
- The story chains name characters absent from S2 (Doctor, Rogue, Gatekeeper, Eidolon); each needs an S2 stand-in.
- Each repeatable task adds quest nodes to the save's name table; keep the node count low (see `SaveNameTableLimit.md`).

## Sources

- [Anomaly 1.5.3 gamedata](https://github.com/Tosox/STALKER-Anomaly-gamedata/tree/v1.5.3): `configs/misc/task/task_manager.ltx`,
  `tm_*.ltx`, `configs/items/settings/fetch_list.ltx`, `scripts/axr_task_manager.script`, `dialogs.script`,
  `dialog_manager.script`, `task_manager.script`, `xr_effects.script`, `tasks_*.script`, `st_quests_*` text.
- [Stalker_GAMMA](https://github.com/Grokitach/Stalker_GAMMA): `modpack_data/modlist.txt`; `modpack_addons/` "G.A.M.M.A. Dynamic
  Tasks Balance", "G.A.M.M.A. Quests Rebalance", "G.A.M.M.A. Additional Storylines fixes".
- [DLTX MiniMod Pack, STORYLINES_DLTX](https://github.com/themrdemonized/DLTX-MiniMod-Pack-STALKER-Anomaly).
- [iTheon New Tasks](https://github.com/Grokitach/iTheon-New-Tasks-Addon): README, `st_new_tasks_addon_tasks.xml`.
