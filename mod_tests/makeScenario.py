"""Writes a test scenario for the game. Started by makeScenario.ts, needs `pip install AoE2ScenarioParser`.

Usage: python3 makeScenario.py <script.xs> <output.aoe2scenario> <civ of player 1> [civ of player 2] ...
The civs are the data_name of civilizations.json, like BRITON-CIV.
"""

import sys

from AoE2ScenarioParser import settings
from AoE2ScenarioParser.datasets.buildings import BuildingInfo
from AoE2ScenarioParser.datasets.object_support import StartingAge
from AoE2ScenarioParser.datasets.players import PlayerId
from AoE2ScenarioParser.datasets.terrains import TerrainId
from AoE2ScenarioParser.datasets.trigger_lists import DiplomacyState
from AoE2ScenarioParser.datasets.units import UnitInfo
from AoE2ScenarioParser.scenarios.aoe2_de_scenario import AoE2DEScenario

# Has to match place() in unitTest.xs
AREA_WIDTH = 50
AREA_HEIGHT = 100
WATER_TOP = 72
MAP_SIZE = 200


settings.PRINT_STATUS_UPDATES = False


def main(script: str, output: str, civs: list[str]) -> None:
    scenario = AoE2DEScenario.from_default()

    scenario.map_manager.map_size = MAP_SIZE
    for tile in scenario.map_manager.terrain:
        water = tile.y % AREA_HEIGHT >= WATER_TOP
        tile.terrain_id = TerrainId.WATER_MEDIUM if water else TerrainId.GRASS_1

    players = scenario.player_manager
    players.active_players = len(civs)
    for index, civ in enumerate(civs):
        player = players.players[index + 1]
        player.civilization = civ
        player.lock_civ = True
        player.starting_age = StartingAge.DARK_AGE
        player.population_cap = 500
        player.human = index == 0
        # Not allies, because they would share their team bonuses. The script allies them before it creates units.
        others = [other for other in PlayerId.all(exclude_gaia=True) if other != index + 1]
        player.set_player_diplomacy(others, DiplomacyState.NEUTRAL)
        if index > 0:
            player.set_immobile_ai()
        # A player without units loses at once
        x = index % 4 * AREA_WIDTH + 47.5
        y = index // 4 * AREA_HEIGHT + 24.5
        scenario.unit_manager.add_unit(PlayerId(index + 1), BuildingInfo.HOUSE.ID, x=x - 0.5, y=y - 0.5)
        scenario.unit_manager.add_unit(PlayerId(index + 1), UnitInfo.VILLAGER_MALE.ID, x=x, y=y + 3)

    # Stop if xs-check, which comes with the parser, finds an error in the script
    scenario.xs_manager.xs_check.raise_on_error = True
    with open(script, encoding="utf-8") as file:
        scenario.xs_manager.add_script(xs_string=file.read(), validate=True)
    scenario.write_to_file(output)


if __name__ == "__main__":
    if len(sys.argv) < 4:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
