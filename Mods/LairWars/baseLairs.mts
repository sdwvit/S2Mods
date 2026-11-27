/**
 * Faction bases: lairs that can't be captured, so every faction and mutant species keeps at least 4 such lairs
 * (counting the hub, rooftop and locked lairs of transformSpawnActorPrototypes.mts). Picked 2026-11-27 for each
 * group (Living Zone Tracker faction groups) short of 4: from its starting lairs that are active at game start or
 * switched on by LairWars, not toggled by a quest and outside the hubs, the ones closest to the map edge (the convex
 * hull of all lairs), at least 1.5 km from the group's other uncapturable lairs where possible.
 * Too few such lairs, so hand picks were added on top:
 * - Militaries (5): their vanilla Cordon lair 69F0639D (off in vanilla, no quest; switched on here) and a tushkan lair
 *   LairWars adds in Cordon, turned military (mutantLairs.mts hand edits).
 * - Spark (5): a zombie lair in Garbage and a snork lair near Rostok that LairWars adds, turned Spark.
 * - Rat (4): vanilla AAA35187, whose repeatable bounty RSQ07_C04_K_B switches it off and on again (vanilla already has
 *   it uncapturable), and a Red Forest snork lair LairWars adds, turned rat.
 */

/** Vanilla lair spawners (SpawnActorPrototypes SID). */
export const BASE_LAIRS = new Set([
  "7F398FD14232840B50B6489C045EF33C", // Mercenaries, Yantar (447 m)
  "BDA016D949E3258284283F936E9F92D3", // Militaries, Bunker (319 m)
  "AD113E5841C78979B8EA4AAB6E1CDD00", // Militaries, Rookie Village (545 m)
  "338676914DDAF0CB9957D0A868F4B8D9", // Monolith, Pripyat (65 m)
  "ACD5EDDE4CE6BFED58421092CF21C88C", // Monolith, Yaniv (322 m)
  "49D4E22644E13160FF314FAFAF3B83B9", // Monolith, Pripyat (361 m)
  "266EDDF744C1CE3D19AAB69CF7BE5066", // Monolith, Pripyat (289 m)
  "3EBEB3CA4B9B5B57A66D8FA03F3C1AE8", // Spark, Zaton (705 m)
  "87FC1B934573628360C6009716EEF975", // Tushkan, Swamps (155 m)
  "BF42A56E432A45E851A77687106D3286", // Zombie, Yaniv (228 m)
  "204A218A41BE2D2493ABE0BDC8B81CF5", // Bayun, Cooling Towers (685 m)
  "2DF5B2A34881DDA61012DCBF45C458A2", // BlindDog, Swamps (428 m)
  "AEF2E3DE4C4DF84ED6794A8049E21630", // BlindDog, Cooling Towers (477 m)
  "5C05F71F42E91CD7E5F692937F295CFF", // Boar, Duga (643 m)
  "FAC36EC741B4706ABBFDB9921C1A150A", // Flesh, Swamps (393 m)
  "65D7440243CF084C4F42908FB17F55CC", // Flesh, Yaniv (617 m)
  "F770B2AF49A567B38F68A1A89FC3A2C5", // Poltergeist, Pripyat (91 m)
  "7B90D95F481AADBF7B01AAB06D32AE4B", // Pseudogiant, Swamps (353 m)
  "A8581FE049D899D5979A5DB1406FAA98", // Pseudogiant, Pripyat (593 m)
  "B7E2FEF64563BA9AB9F30C9C5B2FD85D", // Rat, Duga (373 m)
  "926F6AE744EF2A4599807AA792F63B4C", // Rat, Pripyat (457 m)
  "AAA3518743688335F477918FF79FF669", // Rat, Cement Factory (519 m)
  "69F0639D49D8FEDF4165909852B0DBF1", // Militaries, Cordon (hand pick)
]);

/** Lairs added by LairWars (mutantLairs.json `seed`). */
export const BASE_ADDED_LAIRS = new Set([
  "Tushkan_164951_333650_Rat", // Rat, Red Forest (hand pick)
  "Tushkan_416107_652396_Militaries", // Militaries, Cordon (hand pick)
  "NeutralZombies_442089_488343_Spark", // Spark, Garbage (hand pick)
  "Snork_285807_436298_Spark", // Spark, Rostok (hand pick)
  "Bloodsucker_787948_773540", // Bloodsucker, Swamps (570 m)
  "Bloodsucker_57000_447000", // Bloodsucker, Malachite (563 m)
  "Bloodsucker_291000_137000", // Bloodsucker, Pripyat (586 m)
  "Chimera_477000_659000_Mercenaries", // Mercenaries, Cordon (215 m)
  "Bayun_370604_577940_Mercenaries", // Mercenaries, Lesser Zone (318 m)
  "Snork_273000_149000", // Tushkan, Pripyat (370 m)
  "Snork_83332_440719", // Tushkan, Malachite (393 m)
  "NeutralZombies_354737_633877", // Zombie, Lesser Zone (727 m)
  "Bayun_518902_427074", // Zombie, Cement Factory (101 m)
  "Bayun_170417_660721", // Bayun, Duga (584 m)
  "Pseudodog_225000_143000", // Bayun, Pripyat (182 m)
  "Bayun_772983_768480", // Bayun, Swamps (460 m)
  "Boar_730378_527845", // BlindDog, SIRCAA (886 m)
  "WildField_351000_199000", // BlindDog, Generators (427 m)
  "Boar_731587_567509", // Boar, Zaton (718 m)
  "Pseudodog_387426_646215", // Boar, Rookie Village (597 m)
  "Boar_532165_460114", // Boar, Cement Factory (448 m)
  "Burer_186043_673711", // Burer, Duga (767 m)
  "Flesh_569573_339506", // Burer, Cooling Towers (508 m)
  "Burer_280456_142096", // Burer, Pripyat (472 m)
  "Burer_755000_759000", // Burer, Swamps (341 m)
  "Chimera_765000_601000", // Chimera, Zaton (923 m)
  "Chimera_525000_323000", // Chimera, Cooling Towers (218 m)
  "Chimera_82061_511617", // Chimera, Malachite (474 m)
  "Chimera_345000_197000", // Chimera, Generators (490 m)
  "Controller_373000_185000", // Controller, Generators (341 m)
  "Controller_757000_571000", // Controller, Zaton (922 m)
  "Controller_175000_241000", // Controller, Jupiter (225 m)
  "Controller_106989_575886", // Controller, Duga (525 m)
  "Flesh_253000_127000", // Deer, Pripyat (389 m)
  "Blinddog_746518_766871", // Deer, Swamps (434 m)
  "NeutralZombies_171258_647818", // Deer, Duga (469 m)
  "Boar_164434_286505", // Deer, Yaniv (496 m)
  "Pseudodog_261000_137000", // Flesh, Pripyat (368 m)
  "Pseudodog_133260_587824", // Flesh, Duga (247 m)
  "Poltergeist_725000_767000", // Poltergeist, Swamps (534 m)
  "Poltergeist_77000_433000", // Poltergeist, Malachite (493 m)
  "Poltergeist_498662_307446", // Poltergeist, Cooling Towers (418 m)
  "Blinddog_753000_537000", // Pseudodog, Zaton (1076 m)
  "Pseudodog_787954_726218", // Pseudodog, Swamps (300 m)
  "Snork_275000_137000", // Pseudodog, Pripyat (468 m)
  "Pseudodog_173000_247000", // Pseudodog, Jupiter (269 m)
  "Pseudogiant_634431_496102", // Pseudogiant, SIRCAA (338 m)
  "Pseudogiant_157274_435500", // Pseudogiant, Malachite (550 m)
  "Snork_792197_771036", // Snork, Swamps (574 m)
  "Snork_48287_502272", // Snork, Malachite (667 m)
  "Flesh_227789_133446", // Snork, Pripyat (267 m)
  "Snork_559000_333000", // Snork, Cooling Towers (415 m)
]);
