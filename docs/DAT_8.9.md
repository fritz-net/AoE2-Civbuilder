# DAT 8.9 notes

Notes on moving the main DAT from VER 8.8 (December 2025) to VER 8.9 (Steam build 26272505).

## Open: hardcoded techs that changed

`modding/civbuilder.cpp` refers to these techs by ID, and 8.9 uses them for something else. The bonuses built on them give the wrong value or nothing. The list compares tech names only. Techs that changed under the same name are not in it.

| Tech IDs | December 2025 | 8.9 |
|---|---|---|
| 152 to 155 | military cost -10/-15/-20/-25% | military cost -15/-20/-25/-30% |
| 300 | mining +15% | mining +25% |
| 410, 411 | town center work rate +15%, +20% | empty |
| 412 | dock work rate +10% | empty |
| 560 | ships +10% faster | ships +10% HP |
| 806, 807 | stone mining gold generation | empty |
| 1077, 1078 | Careening and Dry Dock requirement | empty |
| 1079 | early Careening, Dry Dock | free Careening, Dry Dock |

Tech 79 is new in 8.9 ("Disable Regionals"). It switches off regional units such as eagles, camels and battle elephants for every civ. Vanilla civs switch theirs back on in their tech tree effect, which `civbuilder.cpp` clears.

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
