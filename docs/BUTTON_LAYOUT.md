# Button layout

Each building shows its units and techs on a grid of 5 columns and 3 rows. Several units have the same button in the game's data, because no civ of the game has both. Created civs can have them, so `modding/buttonlayout.cpp` gives every unit line and tech its own button. It runs last, when it is known what a civ can train and research.

## Grid

```
 1  2  3  4 |  5     5: gather point
 6  7  8  9 | 10
11 12 13 14 | 15     15: arrow to the second page, if there is one
```

Buttons 21 to 35 are the second page. The game adds the arrow by itself.

## Rules

1. Buildings without a collision keep the buttons of the game.
2. Buttons chosen by the player win.
3. If units collide, the unique unit keeps the button, then the unit with the lowest ID.
4. The other units go to a free button in the two upper rows. If there is none, research moves down to make room.
5. Research goes to the bottom row, then the middle row, button 10, the top row and button 15.
6. The second page is only used if the first one is full.
7. The hotkey always follows the button. The dat only has the ID of a hotkey, not its key, so only IDs that the game always uses on the same position are taken. If a building has none for a button, the one of another building is used. The keys of the Dock don't match its buttons in the game, so if anything in it moves, all of its items get the key of their button.

All units of an upgrade line stay on one button, otherwise the unit is gone after the upgrade. The buttons of the Condottiero and the Genitour stay free, because allies can bring them.

## How buttons are changed

- Units belong to a civ in the dat, so they are changed there.
- Techs are shared by all civs. They are moved for one civ with effect commands (type 8, attribute 5 for the button and 11 for the hotkey), the same way the game does it for the Mapuche.
- The game's own "[FTT] Move ..." techs are disabled for created civs, because they would move units again.
- The game shows units that the replaced civ has and the created one doesn't as dark buttons, for example the Teutonic Knight in the Teutons' slot, the Fire Lancer in the Chinese one, or the Hulk if it is switched off. These units and special buildings are taken out for that civ, unless it can train them, has another unit of the line, or an ally can bring them.

## Choosing buttons

The Buttons step of the builder saves the choices as `button_layout` in the civ's JSON file. It asks `POST /button-layout` once for the content of the buildings, which runs the same code as the mod and takes seconds. After that `src/shared/buttonPlacement.js` places the items in the browser, so that a change shows right away. It has the same rules as `ButtonLayout::place`, so change both together. `__tests__/buttonLayout.test.js` compares them.

A unit shows the later units of its line as small pictures, because they stay on its button. Techs that upgrade a unit are marked as upgrades.

Drafts have no such step and use the automatic layout. `/create` refuses a civ with two entries for one button.

In the fifth column buttons can't be chosen.

`button_layout` in `data.json` has one list per civ. Units and techs use the IDs of the dat, `"unique"` is the unique unit:

```json
[
  { "building": 12, "unit": 1901, "button": 4 },
  { "building": 82, "unit": "unique", "button": 3 },
  { "building": 101, "tech": 435, "button": 22 }
]
```

`create-data-mod <config> <dat> <output> <ai config> <buttons.json>` only writes the resulting layout to `buttons.json` and no dat.
