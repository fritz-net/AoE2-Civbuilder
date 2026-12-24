# DAT 8.9 notes

Notes on moving the main DAT from VER 8.8 (December 2025) to VER 8.9 (Steam build 26272505).

## Fixed: hardcoded techs that changed

`modding/civbuilder.cpp` refers to techs by ID, and 8.9 changed some of them. These bonuses match their card text again:

- Military food discount: -10/-15/-20/-25% (8.9 has -15/-20/-25/-30%).
- Gold miners: 20% faster (8.9 has 25%).
- Town Center and Dock work rate: 8.9 moved all steps into tech 409. The empty techs are no longer assigned.
- Regional units: tech 79 ("Disable Regionals") is new and switches off eagles, camels, battle elephants and others for every civ. The tech trees of created civs now enable the ones the civ has. The Genitour, Llama and Condottiero team bonuses do the same.
- Team bonuses for Town Center spearmen and Canoes were copied from the Condottiero tech, which lost its cost in 8.9. Without that cost every civ would get them. They now copy a tech that still has it.
- Careening and Dry Dock one age earlier: 8.9 removed the requirement techs, so the mod creates its own.
- Extra gold from stone, food from wood and wood from berries are now a share of the gathered amount. The techs that raised them for faster workers are gone, because they would count the speed twice.

## Open: bonus effects that look wrong

The card texts say what the mod does. In these cases the effect itself looks unintended and is unchanged.

| Bonus | In the mod |
|---|---|
| 65 all units -20% gold | Conquistadors and Arambai (class 23) are missing |
| 105 economic upgrades | Wheelbarrow and Hand Cart are missing |
| 297 Fishing Ships in Docks | no effect, all Docks can do this in 8.9 |
| 302 Galley-line and Dromon armor | Galleons and Dromons get +2/+2, the game's own tech (888) gives +1/+1 to all of them |
| 327 Blacksmith upgrades affect bonus damage | also gives bonus 358 (double melee attack upgrades), because `allocateRequirements()` hands out the required techs 998 to 1000 |
| Castle 40 Obsidian Arrows | `unitClasses["archerLine"]` has the Longbowman instead of the Crossbowman |
| Castle 58 Fortified Bastions | Kreposts are missing |
| Imperial 8 Rocketry | Rocket Carts and Lou Chuans get nothing, because the effect is rebuilt for Scorpions and unique units |
| Imperial 53 Shigeto Yumi | unique units get +6 against unique units, everything else +2 |

## Open: copied techs lose effect commands

When two civs share a bonus, `allocateTech` in `modding/helpers.cpp` copies the tech, and copies the effect commands that point at it without their type. The copied commands do nothing, so for example a discount on that tech is missing for the second civ.

## Changed: tech discounts include the original techs

On VER 8.8 DATs these discounts skipped the techs that come with the game, because the code read a research location field that 8.8 no longer fills. They now include them:

- dock and university techs
- blacksmith and siege workshop techs (food)
- stable techs
- barracks techs
- archery range techs
- eco upgrades (food)
- elite unique unit upgrades that get duplicated for a civ

Created civs with these bonuses are therefore stronger than in mods made before this change.

## The Last Chieftains and The Viking Sagas

Units, techs and bonuses of Muisca, Mapuche, Tupi, Saxons, Varangians and Danes.

- Older DATs don't have these IDs. `removeMissingContent()` in `modding/civbuilder.cpp` leaves out what is missing.
- Settlements replace Mills, Lumber Camps and Mining Camps. Bonuses 367, 371 and 374 change the Settlement and also give it, bonus 379 only gives it.
- With Settlements and Pastures together, the Pasture techs stay at the Mill.
- The Hulk line and the new Dock techs of the naval rework have no switches on the website, so every civ gets them.
- The six civs use the nearest existing voices.
