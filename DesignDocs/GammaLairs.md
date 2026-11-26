# GAMMA lairs

Mutant lairs in the GAMMA modpack (Anomaly 1.5.3 + GAMMA Economy), for comparing with S2 lairs in LairWars.
A lair is a smart terrain whose `configs/misc/simulation_objects_props.ltx` section ends with `lair > 0`
(`default_lair`, `weak_lair`, or `lair = 1`). Mutant sim squads target lairs (weight 1); warfare counts them per level.
GAMMA Economy replaces that file but changes only faction flags: no lair added or removed vs Anomaly.

Map: Living Zone Tracker, A-Life page, "Map: Lairs S2 vs GAMMA" (toggles for S2 and GAMMA lairs).
"S2 region" = the S2 region marker a level is centred on; `~` = no S2 counterpart, placed roughly from the Anomaly PDA map.
S2 lairs = vanilla lairs inside that placed level rect (381 total on the S2 map).

| GAMMA level | Anomaly id | S2 region | GAMMA lairs | S2 lairs in rect |
|---|---|---|---:|---:|
| Zaton | `zaton` | Zaton | 26 | 18 |
| Jupiter | `jupiter` | Jupiter | 23 | 17 |
| Great Swamp | `k00_marsh` | Swamps | 19 | 11 |
| Truck Cemetery | `k02_trucks_cemetery` | ~Garbage | 18 | 11 |
| Cordon | `l01_escape` | Cordon | 15 | 16 |
| Garbage | `l02_garbage` | Garbage | 15 | 9 |
| Pripyat (SoC) | `l11_pripyat` | Pripyat | 14 | 45 |
| Agroprom | `l03_agroprom` | ~Lesser Zone | 12 | 10 |
| Dark Valley | `l04_darkvalley` | ~Wild Island | 12 | 8 |
| Pripyat (CoP) | `pripyat` | Pripyat | 12 | 44 |
| Darkscape | `k01_darkscape` | ~Wild Island | 11 | 26 |
| Yantar | `l08_yantar` | Yantar | 11 | 5 |
| Red Forest | `l10_red_forest` | Red Forest | 10 | 5 |
| Radar | `l10_radar` | Duga | 9 | 13 |
| Jupiter Underground | `jupiter_underground` | ~Jupiter | 8 | 15 |
| Dead City | `l09_deadcity` | ~Rostok | 8 | 10 |
| Lab X-18 | `l04u_labx18` | ~Wild Island | 6 | 0 |
| Army Warehouses | `l07_military` | ~Garbage | 6 | 9 |
| CNPP | `l12_stancia` | Chornobyl NPP | 6 | 0 |
| Generators | `l13_generators` | Generators | 6 | 0 |
| Wild Territory | `l06_rostok` | ~Garbage | 5 | 9 |
| CNPP north | `l12_stancia_2` | Chornobyl NPP | 5 | 0 |
| Agroprom Underground | `l03u_agr_underground` | ~Lesser Zone | 4 | 7 |
| Rostok (Bar) | `l05_bar` | Rostok | 4 | 14 |
| Lab X-16 | `l08u_brainlab` | ~Yantar | 4 | 1 |
| Sarcophagus | `l12u_sarcofag` | ~Generators | 4 | 0 |
| Limansk | `l10_limansk` | ~Rostok | 3 | 9 |
| Lab X-19 | `l10u_bunker` | ~Duga | 3 | 0 |
| Monolith Control Center | `l12u_control_monolith` | ~Generators | 2 | 0 |
| Lab X-8 | `labx8` | ~Pripyat | 1 | 0 |

Total: 282 GAMMA lairs on 30 levels.

## All lairs

Mutants are inferred from respawn/start squad names (`simulation_*` squads are undefined in 1.5.3 configs); partial.

| Level | Name | Smart terrain | Mutants | Notes |
|---|---|---|---|---|
| Agroprom | Agroprom. Bonfire near Boulders | `agr_smart_terrain_2_2` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Agroprom | Agroprom. Camp near Underground | `agr_smart_terrain_5_7` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Agroprom | Agroprom. Dangerous Bonfire | `agr_smart_terrain_7_5` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Agroprom | Agroprom. Fork in the Road | `agr_smart_terrain_5_4` | psy dog, poltergeist, karlik, burer, controller |  |
| Agroprom | Agroprom. Fortified Train Wagon | `agr_smart_terrain_5_3` | pseudodog, blind dog / pseudodog mix, blind dog, cat |  |
| Agroprom | Agroprom. Hilltop Encampment | `agr_smart_terrain_5_2` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Agroprom | Agroprom. Makeshift Camp | `agr_smart_terrain_6_6` | snork |  |
| Agroprom | Agroprom. Radio Outpost | `agr_smart_terrain_1_3` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar | also human squads: ecolog |
| Agroprom | Agroprom. Research Institute | `agr_smart_terrain_1_6` | — | also human squads: army |
| Agroprom | Agroprom. Road Checkpoint | `agr_smart_terrain_4_6` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Agroprom | Agroprom. Road to the Garbage | `agr_smart_terrain_7_4` | — | also human squads: stalker |
| Agroprom | Agroprom. Swamp Camp | `agr_smart_terrain_1_2` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Agroprom Underground | Agroprom undeground | `agr_u_bandits` | — |  |
| Agroprom Underground | Agroprom undeground | `agr_u_bloodsucker` | bloodsucker, snork, zombie |  |
| Agroprom Underground | Agroprom undeground | `agr_u_bloodsucker_2` | bloodsucker, snork, zombie |  |
| Agroprom Underground | Agroprom undeground | `agr_u_monsters` | controller, snork, zombie, burer, rat, poltergeist |  |
| Army Warehouses | Army Warehouses. Fallen Helicopter | `mil_smart_terrain_2_6` | chimera | also human squads: monolith |
| Army Warehouses | Army Warehouses. Hidden Shelter | `mil_smart_terrain_8_3` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Army Warehouses | Army Warehouses. Hideout | `mil_smart_terrain_2_1` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Army Warehouses | Army Warehouses. Roadside Encampment | `mil_smart_terrain_4_7` | fracture, lurker, snork, bloodsucker, psysucker, zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Army Warehouses | Army Warehouses. Town Watchtower | `mil_smart_terrain_4_3` | psy dog, poltergeist, karlik, burer, controller |  |
| Army Warehouses | Army Warehouses. Village Basic Services | `mil_smart_terrain_4_2` | fracture, lurker, snork, bloodsucker, psysucker |  |
| CNPP | South CNPP. Distant Camp | `aes_smart_terrain_monsters2` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP | South CNPP. Lonely Camp | `aes_smart_terrain_monsters4` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP | South CNPP. Main Road | `aes_smart_terrain_monsters1` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP | South CNPP. Oil Tankers | `aes_smart_terrain_monolit_blockpost2` | — | also human squads: monolith |
| CNPP | South CNPP. Transmission Towers | `aes_smart_terrain_monsters3` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP | aes_smart_terran_soldier2 | `aes_smart_terran_soldier2` | — | also human squads: army, monolith |
| CNPP north | North CNPP. Backdoor Exit | `aes2_monsters1` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP north | North CNPP. Inner Camp | `aes2_monolith_snipers_2` | — | also human squads: monolith |
| CNPP north | North CNPP. Landing Zone | `aes2_monsters2` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| CNPP north | North CNPP. Power Plant Depot | `aes2_monolith_snipers_3` | — | also human squads: monolith |
| CNPP north | North CNPP. Rooftops | `aes2_monolith_snipers_1` | — | also human squads: monolith |
| Cordon | Cordon. Abandoned Houses | `esc_smart_terrain_6_6` | bloodsucker, snork, psysucker, lurker, psy dog, karlik, poltergeist, controller, burer |  |
| Cordon | Cordon. Bonfire in the Forest | `esc_smart_terrain_5_6` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Cordon | Cordon. Bonfire in the Forest | `esc_smart_terrain_8_9` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Bonfire near rocks | `esc_smart_terrain_3_7` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Bonfire near the Tunnel | `esc_smart_terrain_9_10` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Cordon | Cordon. Bonfire under a Tree | `esc_smart_terrain_2_14` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Campfire near the Road | `esc_smart_terrain_5_4` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Grain Elevator | `esc_smart_terrain_5_9` | — | also human squads: bandit |
| Cordon | Cordon. Hill Encampment | `esc_smart_terrain_8_10` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Rookie Village | `esc_smart_terrain_2_12` | — | also human squads: stalker |
| Cordon | Cordon. Solitary Tent | `esc_smart_terrain_5_12` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Tent Camp | `esc_smart_terrain_4_13` | — | no own respawn squads: only roaming mutants |
| Cordon | Cordon. Trackside Camp | `esc_smart_terrain_9_7` | flesh, boar |  |
| Cordon | Cordon. Trailer Camp | `esc_smart_terrain_4_11` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Cordon | Cordon. Underpass | `esc_smart_terrain_4_9` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dark Valley | Dark Valley. Bonfire in a Slope | `val_smart_terrain_9_10` | fracture, lurker, snork, bloodsucker, psysucker, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Dark Valley | Dark Valley. Camp in Ravine | `val_smart_terrain_6_5` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dark Valley | Dark Valley. Darkscape Passage | `val_smart_terrain_7_11` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dark Valley | Dark Valley. End Outpost | `val_smart_terrain_5_7` | — | also human squads: bandit |
| Dark Valley | Dark Valley. Field Camp | `val_smart_terrain_5_8` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dark Valley | Dark Valley. Hill Outpost | `val_smart_terrain_6_4` | blind dog, flesh, boar |  |
| Dark Valley | Dark Valley. Improvised Camp | `val_smart_terrain_3_0` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker, tushkano, blind dog |  |
| Dark Valley | Dark Valley. Lonesome Island | `val_smart_terrain_8_9` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dark Valley | Dark Valley. Northern Factory | `val_smart_terrain_7_4` | — | also human squads: bandit |
| Dark Valley | Dark Valley. Rally Point | `val_smart_terrain_5_10` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Dark Valley | Dark Valley. Trailer Camp | `val_smart_terrain_8_7` | flesh, boar |  |
| Dark Valley | Dark Valley. Uprooted Tree | `val_smart_terrain_9_2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Darkscape | Darkscape. Ambush Site | `ds2_st_hoofs` | boar, flesh |  |
| Darkscape | Darkscape. Cliffside Rally Point | `ds_boars_nest` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Darkscape | Darkscape. Dark Valley Passing | `ds_kem1` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Darkscape | Darkscape. Derelict Truck | `ds_ptr4` | blind dog / pseudodog mix, blind dog, pseudodog, cat, tushkano | also human squads: merc, stalker |
| Darkscape | Darkscape. Forest Rally Point | `ds2_st_dogs` | blind dog, pseudodog, cat, boar, bloodsucker, controller, tushkano |  |
| Darkscape | Darkscape. Radioactive Truck Stop | `ds_ptr3` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Darkscape | Darkscape. Resting Area | `ds_ptr2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Darkscape | Darkscape. Road Block | `ds_deb1` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Darkscape | Darkscape. Roadside Rally Point | `ds_grverfer2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Darkscape | Darkscape. Small Bridge | `ds_kem3` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Darkscape | Darkscape. Wrecked Railway Bridge | `ds_ptr` | blind dog, cat, pseudodog, blind dog / pseudodog mix, snork, tushkano, bloodsucker |  |
| Dead City | Dead City. Abandoned School | `cit_bandits` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Dead City | Dead City. Apartments | `zombie_smart_ds_mlr_2` | zombified stalker, zombie |  |
| Dead City | Dead City. City Vantage Point | `cit_kanaliz1` | chimera, pseudogiant, psy dog, poltergeist, karlik, burer, controller |  |
| Dead City | Dead City. Dead Yard | `zombie_smart_ds_mlr_1` | zombified stalker, zombie |  |
| Dead City | Dead City. Derelict Monoblock | `cit_killers_vs_bandits` | — | also human squads: merc |
| Dead City | Dead City. Destroyed Houses | `cit_killers_2` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker | also human squads: merc |
| Dead City | Dead City. Isolated Houses | `cit_bandits_2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Dead City | Dead City. Terrain Depression | `cit_kanaliz2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Garbage | Garbage. Backwood Camp | `gar_smart_terrain_8_5` | fracture, lurker, snork, bloodsucker, psysucker, psy dog, poltergeist, karlik, burer, controller, chimera, pseudogiant |  |
| Garbage | Garbage. Bus Stop | `gar_smart_terrain_4_5` | flesh, boar |  |
| Garbage | Garbage. Crossing Point | `gar_smart_terrain_5_8` | — | also human squads: bandit, stalker |
| Garbage | Garbage. Fallen Crane | `gar_smart_terrain_5_6` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Forest Hideout | `gar_smart_terrain_6_6` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Garbage Encampment | `gar_smart_terrain_5_5` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Garbage | Garbage. Gravel Pit | `gar_smart_terrain_4_2` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Hidden Camp | `gar_smart_terrain_6_1` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Hideout behind Pipes | `gar_smart_terrain_2_4` | zombie, fracture |  |
| Garbage | Garbage. Makeshift Outpost | `gar_smart_terrain_1_7` | — | also human squads: stalker |
| Garbage | Garbage. Road Blockade | `gar_smart_terrain_1_5` | — | also human squads: bandit |
| Garbage | Garbage. Roadside Post | `gar_smart_terrain_5_4` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Garbage | Garbage. Small Outpost | `gar_smart_terrain_7_4` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Vantage Point | `gar_smart_terrain_6_7` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Garbage | Garbage. Western Outpost | `gar_smart_terrain_8_3` | — | also human squads: bandit |
| Generators | Generators. Abandoned Checkpoint | `gen_smart_terrain_military` | pseudogiant | also human squads: monolith |
| Generators | Generators. Abandoned Substation | `gen_smart_terrain_lab_entrance_2` | snork, psy dog, tushkano, pseudodog, bloodsucker, psysucker, controller |  |
| Generators | Generators. Collapsed Crane | `gen_smart_terrain_junk` | snork, psy dog, tushkano, pseudodog, bloodsucker, psysucker | also human squads: greh |
| Generators | Generators. Eery Forest Hideout | `gen_smart_terrain_forest` | controller, chimera, pseudogiant, tushkano, rat, zombie, bloodsucker | also human squads: greh |
| Generators | Generators. Graveyard | `gen_smart_terrain_cemetery` | chimera, pseudogiant | also human squads: greh |
| Generators | Generators. Lookout | `gen_smart_terrain_urod` | — | no own respawn squads: only roaming mutants |
| Great Swamp | Great Swamp. Boat Cementery | `mar_smart_terrain_6_8` | flesh, boar, blind dog, tushkano, cat |  |
| Great Swamp | Great Swamp. Bonfire near Road | `mar_smart_terrain_10_7` | blind dog, flesh, tushkano, boar, cat |  |
| Great Swamp | Great Swamp. Burned Hamlet | `mar_smart_terrain_8_8` | flesh, cat, blind dog, pseudodog, bloodsucker |  |
| Great Swamp | Great Swamp. Campfire in the Open | `mar_smart_terrain_7_7` | blind dog, blind dog / pseudodog mix, boar, flesh, cat, tushkano |  |
| Great Swamp | Great Swamp. Campfire near Pond | `mar_smart_terrain_10_10` | blind dog, pseudodog, tushkano, boar, cat |  |
| Great Swamp | Great Swamp. Campsite | `mar_smart_terrain_3_7` | boar, flesh, blind dog, pseudodog, bloodsucker |  |
| Great Swamp | Great Swamp. Eery Bonfire | `mar_smart_terrain_4_7` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Great Swamp | Great Swamp. Encampment near Trainwreck | `mar_smart_terrain_7_3` | bloodsucker |  |
| Great Swamp | Great Swamp. Fire near Truck | `mar_smart_terrain_11_3` | blind dog, blind dog / pseudodog mix, cat, tushkano |  |
| Great Swamp | Great Swamp. Fishing Hamlet | `mar_smart_terrain_5_12` | — | also human squads: csky |
| Great Swamp | Great Swamp. Forward Post | `mar_smart_terrain_3_10` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Great Swamp | Great Swamp. Lookout Tower | `mar_smart_terrain_6_11` | — | also human squads: csky |
| Great Swamp | Great Swamp. Makeshift Camp | `mar_smart_terrain_6_4` | pseudodog, blind dog / pseudodog mix, blind dog, psy dog |  |
| Great Swamp | Great Swamp. Northern Village | `mar_smart_terrain_12_2` | — | also human squads: csky, stalker |
| Great Swamp | Great Swamp. Pipe Barricades | `mar_smart_terrain_6_7` | blind dog, blind dog / pseudodog mix, boar, flesh, pseudodog, tushkano |  |
| Great Swamp | Great Swamp. Road Edge Camp | `mar_smart_terrain_8_9` | — | no own respawn squads: only roaming mutants |
| Great Swamp | Great Swamp. Roadside Campfire | `mar_smart_terrain_8_4` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Great Swamp | Great Swamp. Small Pond | `mar_smart_terrain_6_10` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Great Swamp | Great Swamp. Village Ruins | `mar_smart_terrain_4_5` | tushkano |  |
| Jupiter | Jupiter. Abandoned Engine | `jup_sim_4` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Backwoods | `jup_sim_11` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Camp infront of Complex | `jup_sim_12` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Jupiter | Jupiter. Camp near Lake | `jup_sim_16` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Jupiter | Jupiter. Camp near tracks | `jup_sim_1` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Cement Factory | `jup_b200_tushkan_smart_terrain` | tushkano |  |
| Jupiter | Jupiter. Dangerous Camp | `jup_sim_13` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Dry Canal | `jup_sim_17` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Factory Entrance | `jup_a9` | blind dog |  |
| Jupiter | Jupiter. Factory Junkyard | `jup_sim_19` | psy dog |  |
| Jupiter | Jupiter. Hilltop | `jup_sim_15` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Jupiter Factory Depot | `jup_sim_18` | bloodsucker |  |
| Jupiter | Jupiter. Lair | `jup_sim_10` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Lonesome Hideout | `jup_sim_21` | — | also human squads: duty |
| Jupiter | Jupiter. Marsh | `jup_sim_8` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Mutant Lair | `jup_sim_14` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Qurary Lookout | `jup_sim_7` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Jupiter | Jupiter. Road Fork | `jup_sim_5` | zombified stalker, zombie | also human squads: freedom |
| Jupiter | Jupiter. Shallow Swamp | `jup_sim_3` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Jupiter | Jupiter. Volkhov AA Complex | `jup_b205_smart_terrain` | zombified stalker, zombie, burer, mixed mutants |  |
| Jupiter | Jupiter. Western Tunnel | `jup_sim_2` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Jupiter | Jupiter. Wrecked Bridge | `jup_sim_20` | bloodsucker, zombified stalker, zombie |  |
| Jupiter | Jupiter. Zombie Territory | `jup_sim_9` | zombified stalker, zombie | also human squads: duty |
| Jupiter Underground | Jupiter Underground | `pas_b400_canalisation` | snork, bloodsucker, zombie, zombified stalker, tushkano |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_downstairs` | tushkano |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_elevator` | snork, bloodsucker, zombie, tushkano |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_fake` | burer, rat, controller, psysucker, karlik |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_hall` | chimera, lurker, tushkano, snork |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_track` | tushkano, snork |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_tunnel` | snork, bloodsucker, zombie, tushkano |  |
| Jupiter Underground | Jupiter Underground | `pas_b400_way` | zombified stalker, zombie |  |
| Lab X-16 | Lab X-16 | `x162_st_burer` | psysucker, karlik, burer, rat, controller, zombie |  |
| Lab X-16 | Lab X-16 | `x162_st_gigant` | pseudogiant, tushkano, zombie, snork |  |
| Lab X-16 | Lab X-16 | `x162_st_poltergeist` | controller, psysucker, karlik, burer, rat, zombie |  |
| Lab X-16 | Lab X-16 | `x162_st_snork` | snork, fracture, zombie |  |
| Lab X-18 | Lab X-18 | `dar_angar` | tushkano, fracture, pseudogiant |  |
| Lab X-18 | Lab X-18 | `dar_control_poltergeist` | controller, psysucker, karlik, burer, rat, zombie |  |
| Lab X-18 | Lab X-18 | `dar_poltergeist_ring` | — | no own respawn squads: only roaming mutants |
| Lab X-18 | Lab X-18 | `dar_poltergeist_tele` | — | no own respawn squads: only roaming mutants |
| Lab X-18 | Lab X-18 | `dar_poltergeist_tele_round` | — | no own respawn squads: only roaming mutants |
| Lab X-18 | Lab X-18 | `dar_smart_snork` | bloodsucker, snork, zombie |  |
| Lab X-19 | Lab X-19 | `bun2_st_bloodsucker` | snork, bloodsucker, zombie |  |
| Lab X-19 | Lab X-19 | `bun2_tushkano_lair` | tushkano |  |
| Lab X-19 | Lab X-19 | `bun_krovosos_nest` | bloodsucker |  |
| Lab X-8 | Lab X-8 | `lx8_smart_terrain` | burer, tushkano, snork, bloodsucker, zombie, poltergeist, karlik, controller, psysucker |  |
| Limansk | Limansk. Camp near destroyed house | `lim_smart_terrain_1` | — | also human squads: stalker |
| Limansk | Limansk. Destroyed Bridge | `lim_smart_terrain_7` | — | also human squads: greh |
| Limansk | Limansk. Substation near sheds | `lim_smart_terrain_8` | bloodsucker | also human squads: greh |
| Monolith Control Center | Sarcophagus | `sar_monolith_guard` | poltergeist |  |
| Monolith Control Center | Sarcophagus | `sar_monolith_zombies` | zombified stalker, zombie |  |
| Pripyat (CoP) | Outskirts. Bus Station | `pri_sim_4` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Camp near Substation | `pri_sim_9` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Dead End Road | `pri_sim_2` | zombified stalker, zombie |  |
| Pripyat (CoP) | Outskirts. Devilish Road | `pri_sim_10` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Dog Lair | `pri_sim_8` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Hospital back alley | `pri_sim_6` | zombified stalker, zombie | also human squads: merc |
| Pripyat (CoP) | Outskirts. Kindergarten Gate | `pri_sim_3` | controller |  |
| Pripyat (CoP) | Outskirts. Lonely Corner | `pri_sim_7` | zombified stalker, zombie | also human squads: stalker |
| Pripyat (CoP) | Outskirts. Monoblock Passage | `pri_sim_5` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Mutant Lair | `pri_sim_12` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Pripyat (CoP) | Outskirts. Open Camp | `pri_sim_11` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (CoP) | Outskirts. Prometheus Movie Theater | `pri_sim_1` | — | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Camp near Radioactive Ruins | `pri_smart_snork_lair1` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (SoC) | Pripyat. Camp near rusted buses | `pri_smart_controler_lair2` | psy dog, poltergeist, karlik, burer, controller |  |
| Pripyat (SoC) | Pripyat. Collapsed Lenin Statue | `pri_smart_snork_lair2` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (SoC) | Pripyat. Damnation Alley | `monolith_snipers_smart_1_mlr` | — | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Deserted Building | `pri_smart_controler_lair1` | psy dog, poltergeist, karlik, burer, controller |  |
| Pripyat (SoC) | Pripyat. Encampment near Monoblocks | `pri_smart_monolith_stalker2` | — | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Guard Post near trailer | `pri_smart_monster_lair1` | chimera |  |
| Pripyat (SoC) | Pripyat. Hotel Backyard | `hotel_poless_smart_alife` | — | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Lonesome Camp | `pri_smart_pseudodog_lair1` | blind dog, pseudodog, blind dog / pseudodog mix |  |
| Pripyat (SoC) | Pripyat. Main Road | `pri_smart_monolith_stalker3` | — | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Old Market | `pri_smart_bloodsucker_lair1` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Pripyat (SoC) | Pripyat. Outpost near Statue | `pri_smart_monolith_stalker4` | blind dog, pseudodog, blind dog / pseudodog mix | also human squads: monolith |
| Pripyat (SoC) | Pripyat. Pripyat Hotel | `pri_smart_tushkano_lair1` | tushkano |  |
| Pripyat (SoC) | Pripyat. Stadium Arena | `pri_smart_giant_lair1` | pseudogiant |  |
| Radar | Radar. Abandoned Tank | `rad_valley` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Radar | Radar. Eery Hideout | `rad_snork1` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Radar | Radar. Hideout near Helicopter | `rad_pseudodogs` | psy dog, poltergeist, karlik, burer, controller, chimera, pseudogiant |  |
| Radar | Radar. Lonesome Spot | `rad_zombied2` | zombified stalker, zombie |  |
| Radar | Radar. Mutant Lair | `rad_zombied1` | chimera |  |
| Radar | Radar. Passage | `rad_snork2` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Radar | Radar. Rally Point by the Fence | `rad_bloodsucker` | fracture, lurker, snork, bloodsucker, psysucker, pseudogiant |  |
| Radar | Radar. Ruined Checkpoint | `rad_entrance` | — | also human squads: monolith |
| Radar | Radar. Vehicles Left Behind | `rad_after_valley` | psy dog, poltergeist, karlik, burer, controller |  |
| Red Forest | Red Forest. Abandoned Tank | `red_smart_terrain_monsters` | zombified stalker, zombie, burer |  |
| Red Forest | Red Forest. Bonfire in the forest | `red_smart_terrain_6_6` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Red Forest | Red Forest. Clearing | `red_smart_terrain_4_3` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Red Forest | Red Forest. Devilish Encampment | `red_smart_terrain_6_3` | pseudogiant | also human squads: ecolog |
| Red Forest | Red Forest. Forest Glade | `red_smart_terrain_5_6` | chimera, cat, psy dog, boar |  |
| Red Forest | Red Forest. Gathering Spot | `red_smart_terrain_3_3` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Red Forest | Red Forest. Hiding place near rocks | `red_smart_terrain_5_5` | psy dog, poltergeist, karlik, burer, controller |  |
| Red Forest | Red Forest. Known Den | `red_smart_terrain_monsters_3` | flesh, boar, controller, chimera, bloodsucker, pseudodog, psy dog, blind dog / pseudodog mix, cat |  |
| Red Forest | Red Forest. Mining Shaft | `red_smart_terrain_monsters_2` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Red Forest | Red Forest. Old Forest Camp | `red_smart_terrain_4_5` | pseudodog, psy dog |  |
| Rostok (Bar) | Rostok. Mutant Lair | `bar_zastava_dogs_lair_2` | pseudodog, blind dog, blind dog / pseudodog mix, zombified stalker, zombie, snork |  |
| Rostok (Bar) | Rostok. Rostok Moat | `bar_zastava_dogs_lair` | pseudodog, blind dog, blind dog / pseudodog mix, flesh, snork, chimera |  |
| Rostok (Bar) | Rostok. Southern Outpost | `bar_zastava` | — |  |
| Rostok (Bar) | Rostok. Western Outpost | `bar_zastava_2` | — |  |
| Sarcophagus | Sarcophagus | `sar_monolith_bloodsuckers` | bloodsucker |  |
| Sarcophagus | Sarcophagus | `sar_monolith_general` | tushkano |  |
| Sarcophagus | Sarcophagus | `sar_monolith_poltergeists` | poltergeist |  |
| Sarcophagus | Sarcophagus | `sar_monolith_sklad` | rat |  |
| Truck Cemetery | Truck Cemetery. Backwoods | `trc_sim_21` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Truck Cemetery | Truck Cemetery. Camp behind Debris | `trc_sim_17` | — | also human squads: freedom |
| Truck Cemetery | Truck Cemetery. Crossroad | `trc_sim_5` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Fire Engine Scrapyard | `trc_sim_14` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Forest Hideout | `trc_sim_12` | — | also human squads: bandit |
| Truck Cemetery | Truck Cemetery. Forest Nook | `trc_sim_10` | — | also human squads: duty |
| Truck Cemetery | Truck Cemetery. Forest Vantage Point | `trc_sim_7` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Gathering Spot near Ravine | `trc_sim_13` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Helicopter Scrapyard | `trc_sim_15` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Hilltop | `trc_sim_9` | chimera, pseudogiant |  |
| Truck Cemetery | Truck Cemetery. Hilltop near burned house | `trc_sim_4` | — | also human squads: army |
| Truck Cemetery | Truck Cemetery. Lookout Tower | `trc_sim_6` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Military Vehicles Scrapyard | `trc_sim_11` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Observation Post | `trc_sim_1` | — | also human squads: bandit, renegade |
| Truck Cemetery | Truck Cemetery. Road Fork | `trc_sim_3` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Truck Cemetery | Truck Cemetery. Scrapyard Outskirts | `trc_sim_16` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Tanker Truck Scrapyard | `trc_sim_8` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Truck Cemetery | Truck Cemetery. Truck Scrapyard | `trc_sim_19` | psy dog, poltergeist, karlik, burer, controller |  |
| Wild Territory | Wild Territory. Coal Train | `ros_smart_monster4` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Wild Territory | Wild Territory. Collapsed Tunnel | `ros_smart_monster5` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Wild Territory | Wild Territory. Radioactive Shed | `ros_smart_snork1` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Wild Territory | Wild Territory. Rundown Train Station | `ros_smart_poltergeist2` | poltergeist, snork |  |
| Wild Territory | Wild Territory. Underpass | `ros_smart_monster7` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Yantar | Yantar. Anomaly Camp | `yan_smart_terrain_1_6` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Yantar | Yantar. Bonfire Anomaly Camp | `yan_smart_terrain_4_2` | snork |  |
| Yantar | Yantar. Collapsed Factory Crane | `yan_smart_terrain_zombi_spawn` | zombified stalker, zombie, psy dog, poltergeist, karlik, burer, controller, snork |  |
| Yantar | Yantar. Factory Entrance | `yan_smart_terrain_2_5` | psy dog, blind dog, snork, tushkano, zombified stalker, zombie |  |
| Yantar | Yantar. Factory Shed | `yan_smart_terrain_3_4` | zombified stalker, zombie, snork, tushkano |  |
| Yantar | Yantar. Hilltop | `yan_smart_terrain_4_4` | snork |  |
| Yantar | Yantar. Lake Yantar | `yan_smart_terrain_5_3` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Yantar | Yantar. Mysterious Factory | `yan_smart_terrain_2_4` | zombified stalker, zombie |  |
| Yantar | Yantar. Substation | `yan_smart_terrain_4_5` | snork, zombified stalker, zombie, psy dog |  |
| Yantar | Yantar. Vantage Point | `yan_smart_terrain_6_2` | blind dog, blind dog / pseudodog mix, pseudodog, tushkano, cat, snork, fracture, zombified stalker, zombie, bloodsucker, psy dog, poltergeist |  |
| Yantar | Yantar. Yantar, Snork's Lair | `yan_smart_terrain_snork_u` | snork |  |
| Zaton | Zaton. Abandoned Sawmill | `zat_b104_zombied` | zombified stalker, zombie | also human squads: greh |
| Zaton | Zaton. Central Vantage Point | `zat_sim_21` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Complex Backwoods | `zat_sim_7` | bloodsucker, psysucker |  |
| Zaton | Zaton. Devilish Backwoods | `zat_sim_10` | zombified stalker, zombie | also human squads: bandit, merc |
| Zaton | Zaton. Fueling Station | `zat_sim_25` | psy dog, poltergeist, karlik, burer, controller |  |
| Zaton | Zaton. Hideout behind Boulders | `zat_sim_5` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Zaton | Zaton. Hill | `zat_sim_22` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Zaton | Zaton. Iron Forest Backwoods | `zat_sim_9` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Izumrudnoye | `zat_b106_smart_terrain` | — | no own respawn squads: only roaming mutants |
| Zaton | Zaton. Lair in the Hills | `zat_sim_1` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Zaton | Zaton. Lonesome Hills | `zat_sim_18` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Zaton | Zaton. Mutant Den | `zat_sim_8` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Mutant Lair | `zat_sim_16` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. North River Vantage Point | `zat_sim_3` | zombified stalker, zombie, tushkano, blind dog, blind dog / pseudodog mix, pseudodog, cat, flesh, boar |  |
| Zaton | Zaton. Northeastern River Vantage Point | `zat_sim_15` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Northern Road | `zat_sim_4` | boar, flesh |  |
| Zaton | Zaton. Oakpine Anomaly Camp | `zat_b39` | blind dog |  |
| Zaton | Zaton. Old Forest Camp | `zat_sim_26` | fracture, lurker, snork, bloodsucker, psysucker, chimera, psy dog, poltergeist, karlik, burer, controller, pseudogiant |  |
| Zaton | Zaton. Preobrazhensky Bridge | `zat_b12` | zombified stalker, zombie | also human squads: ecolog, freedom, stalker |
| Zaton | Zaton. River Crossing | `zat_sim_24` | pseudogiant, burer |  |
| Zaton | Zaton. Secret Cave | `zat_b28` | snork |  |
| Zaton | Zaton. Snork Den | `zat_b33` | snork |  |
| Zaton | Zaton. Southern Plateau | `zat_sim_14` | fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Swampy River | `zat_sim_23` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |
| Zaton | Zaton. Underground Entrance | `zat_sim_20` | zombified stalker, zombie |  |
| Zaton | Zaton. Underground Secret Entrance | `zat_sim_17` | zombified stalker, zombie, blind dog / pseudodog mix, pseudodog, cat, flesh, boar, fracture, lurker, snork, bloodsucker, psysucker |  |

## Sources

- Lair flags: Anomaly 1.5.3 gamedata (github.com/Tosox/STALKER-Anomaly-gamedata), `simulation_objects_props.ltx`; GAMMA Economy copy (github.com/Grokitach/Stalker_GAMMA). ModDB-downloaded GAMMA addons not checked.
- Positions: decompiled all.spawn (github.com/zorius-stalker/STALKER-Anomaly-all.spawn, Anomaly 1.5.2; all 282 smarts found).
- Level rects: `game_maps_single.ltx` (global_rect); level bound_rect from github.com/simonwdev/stalker-anomaly-gamma-db (l12_stancia_2 inferred there).
- Builder: `Living Zone Tracker/tools/build_lair_compare.py` (source data `tools/gamma_lairs.json`).
