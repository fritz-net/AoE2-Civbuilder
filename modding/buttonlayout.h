#ifndef BUTTONLAYOUT_H
#define BUTTONLAYOUT_H

#include <json/json.h>

#include <map>
#include <set>
#include <utility>
#include <vector>

#include "genie/dat/DatFile.h"

// A command panel is a grid of 5 columns and 3 rows, numbered row by row.
//    1  2  3  4 |  5      units
//    6  7  8  9 | 10      upgrades of the unit above
//   11 12 13 14 | 15      other research
// The last column is special: 5 is the gather point, 15 becomes the page arrow as soon as a second page (21-35) is used.

// The hotkeys that belong to the buttons of each building, taken from the original dat
class GridHotkeys {
   private:
    std::map<std::pair<int, int>, int> byBuilding;
    std::map<int, int> byButton;

   public:
    GridHotkeys() = default;
    explicit GridHotkeys(const genie::DatFile *df);
    // Returns -1 (no hotkey) if there is no such button
    int get(int buildingID, int buttonID) const;
};

// Gives every unit line and tech of a created civ its own button.
//
// Everything stays where the game puts it unless two unit lines share a button. Then units move to free buttons at the top, and
// research makes room for them and moves down. A second page is only used if the first one is full.
class ButtonLayout {
   private:
    struct Item {
        bool isUnit = false;
        // Tech or unit IDs that share the button because only one of them can show at a time
        std::set<int> ids;
        // For techs: the unit line they upgrade (index in items), -1 for other research
        int line = -1;
        int origin = 0;
        int button = 0;
        // Set by the player or by the game, may not be moved
        bool pinned = false;
        bool unique = false;
    };
    struct Building {
        std::vector<Item> items;
        std::vector<std::vector<int>> conflicts;
    };

    genie::DatFile *df;
    const GridHotkeys &hotkeys;
    int civID;
    // {"building": id, "unit": id or "unique", "button": id} or {"building": id, "tech": id, "button": id}
    const Json::Value &pins;
    std::set<int> uniqueUnits;
    // Units that allies can bring along, their buttons are kept free
    std::vector<int> teamUnits;
    int numOriginalUnits;
    int numOriginalTechs;

    std::set<int> techs;
    std::set<int> units;
    std::map<int, std::set<int>> upgrades;
    // Train locations that a tech of the civ changes in the game, {unit, index}
    std::set<std::pair<int, int>> changedLocations;
    std::map<int, Building> buildings;

    const std::vector<genie::EffectCommand> &commands(int effectID) const;
    void findAvailable();
    void findItems();
    void addPins();
    // Buttons of units that an ally can bring
    std::set<int> reservedButtons(int buildingID, const Building &building) const;
    // src/shared/buttonPlacement.js has the same rules for the builder
    void place(int buildingID, Building &building);
    bool tryPlace(Building &building, const std::set<int> &reserved, bool secondPage);
    bool needsHotkey(int buildingID, const Item &item) const;
    void apply();
    int originalTech(int techID) const;
    int baseUnit(const Item &item) const;
    // The units that the first unit of a line turns into, in the order of the upgrades
    std::vector<int> upgradesOf(const Item &item) const;
    Json::Value unitName(int unitID) const;

   public:
    ButtonLayout(genie::DatFile *df, const GridHotkeys &hotkeys, int civID, const Json::Value &pins, std::set<int> uniqueUnits, std::vector<int> teamUnits,
                 int numOriginalUnits, int numOriginalTechs);
    void resolve();
    // Everything the civ can train and build at some point, without upgrades
    std::set<int> findUnits();
    // Takes units the civ can't train, and their upgrades, out of their buildings. The game shows the units of the replaced civ as dark buttons otherwise
    void hideUnits(const std::set<int> &unitIDs);
    // The buttons of all buildings that train units, for the preview in the builder
    Json::Value toJson() const;
};

#endif
