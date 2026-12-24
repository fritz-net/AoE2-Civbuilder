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

## Restored: parts that the DAT no longer has

These are in the card texts, so `reconfigureEffects()` adds them again:

- Villagers +5 attack vs. boar (bonus 7, last in the 3K DAT), Fishing Ships +2 pierce armor (bonus 16, last in the December 2025 DAT).
- Gold from kills for Chieftains (last in the December 2025 DAT). It sets resources 274 and 33. In the game that gave 5 gold for a Villager and 20 for a Monk, but nothing for a Trade Cart, so all infantry also gets a task for Trade Carts. With that task, the game gives 20 for a Trade Cart as well.
- Docks can garrison Fishing Ships for every civ, so bonus 297 gives +10 garrison space.
- Scorpions cost -50% gold in 8.9, bonus 306 keeps -60%.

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
- Settlements take over everything that other bonuses place at the Mill: the Pasture techs (356) and the cows (222).
- Livestock garrisoned in a Settlement produces no food, tested in the game. The DAT doesn't show why, a Mill and a Folwark work. Civs with Settlements and bonus 295 therefore keep the Mill. With bonus 374 livestock can still enter the Settlement, although its garrison type only has the bit for Villagers, but it gives food only in the Mill or Folwark. Limiting the garrison task of the livestock to the IDs of Mills and Folwarks doesn't help: it can't be sent into the Mill by hand then, and still enters the Settlement through its gather point.
- With Settlements and the Folwark (280) together, the civ can build both. The Folwark (or the Mill for bonus 295) gets the button of the Mining Camp, because the Settlement has the one of the Mill.
- The Folwark collects resource 237. The mod sets it to 10% of resource 288, the food of a Pasture, for civs with Folwark and Pastures. The engine counts Pastures as fields, tested in the game.
- The Hulk line and the new Dock techs of the naval rework have no switches on the website, so every civ gets them.
- The six civs use the nearest existing voices.
