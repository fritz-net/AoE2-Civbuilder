# Mod tests

Scripts that check a finished mod, so that nobody has to read units, costs and buttons off the screen.
Icons, looks and texts of buttons still need a look at the game.

`civ.ts` plays through the techs of a civ in the DAT, like the game does. It is written independently of
`create-data-mod`, and gives the same units and techs as the tech trees of the unmodded game, apart from a few errors in those trees.

## Without the game

```bash
cd modding && ./scripts/build.sh && cd ..   # builds dump-civs
node mod_tests/checkMod.ts <mod.zip>        # the zip that /create returns
```

| Check | Finds |
|---|---|
| tree | units, buildings and techs that the tech tree shows but the civ can't get, and the other way round |
| button | two things on the same button of a building, after all upgrades |
| graphic | units without a graphic (invisible) or with a corpse that doesn't exist |
| value | no HP, negative costs or train times |
| custom unit | values that differ from what the player entered |

`__tests__/modTests.test.js` runs this in CI for all civs of the game as one mod. Faults that are not fixed yet are
listed in `__tests__/fixtures/knownModProblems.txt`. Remove a line when its fault is fixed.

## In the game

A scenario has up to eight civs of the mod. Its XS script researches everything age by age, creates every unit and
building, trains every unit once, and writes what the game says to a file. That takes about three minutes of game time.

1. Make the scenarios. This needs Python and `pip install AoE2ScenarioParser`
   (on Linux also `chmod +x` for its `dependencies/xs-check/xs-check`):
   ```bash
   node mod_tests/makeScenario.ts <mod.zip> <folder>
   ```
2. Copy `civbuilder-test-*.aoe2scenario` to `resources/_common/scenario` in the game's profile folder.
3. Enable the UI mod. In Single Player > Skirmish, set the Game Mode to "Custom Scenario", select the file, click Load Scenario,
   and choose the Data Mod in the same lobby. Start, and wait until the chat says "Civbuilder test: finished". The game may run in the background.
4. Compare the `civbuilder-test-*.xsdat` files, which the game writes to `profile` in the profile folder:
   ```bash
   node mod_tests/compareResult.ts <folder>/expected.json <result.xsdat>
   ```

It compares, for each civ:

- which units and techs are available in each age
- HP, attack, armor, range, speed and costs in each age, with all techs up to then
- names of units and techs that the mod changes
- that a created unit still exists after 10 seconds. If not, when it was lost and its HP before
- that a trained unit appears and doesn't vanish

No unit should die: there are no animals or Gaia units, and all players become allies before units are created.
If units are still killed by others, the comparison says so.

Not covered: units of the Town Center, walls and gates, techs that are a setting (like the wood share of the Market), Spies, effects of bonuses on gathering or research time.

CI only plays the script in a simulated game (`__tests__/helpers/fakeGame.js`). In the real game it was used for seven civs.
All ages, techs, stats and names came out as expected there. What to know about its answers:

- **"was trained, but never appeared" is only certain for the first civ of a scenario**, which is the human player. The others are
  computer players, and they lost units that waited in a queue. Training one unit per building at a time fixed that for all but one unit, the Bolas Rider
  of the Mapuche, for an unknown reason. It can be trained by hand. Check such a unit by hand, or make a mod with its civ first.
- The game calls the Knight unavailable after Cavalier if the civ has no Feudal Knights. The button still works, so this isn't reported.
  Knights and Cavaliers of such a civ are therefore not created or trained in the Imperial Age.
