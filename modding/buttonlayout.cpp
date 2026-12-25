#include "buttonlayout.h"

#include <algorithm>
#include <functional>
#include <iostream>
#include <string>
#include <tuple>

#include "enums/tech_ids.h"
#include "helpers.h"

using namespace std;
using namespace genie;

namespace {

const int BUILDING_TYPE = 80;
const int TOWN_CENTER = 109;

// Effect command types
const int EC_SET = 0;
const int EC_ENABLE_UNIT = 2;
const int EC_UPGRADE_UNIT = 3;
const int EC_MULTIPLY = 5;
const int EC_MODIFY_TECH = 8;
const int EC_TECH_COST = 101;
const int EC_DISABLE_TECH = 102;

// Unit attributes
const int ATTR_TRAIN_LOCATION = 42;
const int ATTR_TRAIN_BUTTON = 43;
const int ATTR_TRAIN_INDEX = 158;

// Tech attributes
const int TECH_BUTTON = 5;
const int TECH_HOTKEY = 11;
const int TECH_STATE = 12;

const int FIRST_CHRONICLES_HOTKEY = 400000;
// The ships were rearranged at some point but kept their keys, for example the Galley on button 2 has R and the Fire Galley on button 4 has W
const int DOCK = 45;
// Barracks, Siege Workshop, Castle, Archery Range, Stable and Monastery. Other buildings borrow their hotkeys
const set<int> GRID_BUILDINGS = {12, 49, 82, 87, 101, 104};
// Nothing in the usual buildings is on button 10. This one is G in the game
const int BUTTON_10_HOTKEY = 16176;

const int ARROW_BUTTON = 15;

const vector<int> TOP_ROW = {1, 2, 3, 4};
const vector<int> MIDDLE_ROW = {6, 7, 8, 9};
const vector<int> BOTTOM_ROW = {11, 12, 13, 14};
const vector<int> SECOND_PAGE = {21, 22, 23, 24, 26, 27, 28, 29, 31, 32, 33, 34};

// The second page uses the same keys as the first one
int firstPageButton(int buttonID) {
    return buttonID > 20 ? buttonID - 20 : buttonID;
}

// Most techs enable a unit with 1. Flemish Revolution and the Flaming Camel do it with -1 and nothing in C
bool enablesUnit(const EffectCommand &ec) {
    return ec.B == 1 || (ec.B == -1 && ec.C == -1);
}

bool isFullTechTreeOnly(const Tech &tech) {
    // The game rearranges units with these if a civ has certain pairs of units
    return tech.Name.find("[FTT]") != string::npos;
}

bool hasButton(const Tech &tech) {
    return any_of(tech.ResearchLocations.begin(), tech.ResearchLocations.end(), [](const ResearchLocation &location) { return location.LocationID >= 0; });
}

bool hasCost(const Tech &tech) {
    return any_of(tech.ResourceCosts.begin(), tech.ResourceCosts.end(), [](const auto &cost) { return cost.Type >= 0 && cost.Amount > 0; });
}

}  // namespace

GridHotkeys::GridHotkeys(const DatFile *df) {
    // The dat only has the ID of a hotkey, not its key. The key is only certain if the ID is always on the same position,
    // so the ones that are on several positions are left out
    map<pair<int, int>, set<int>> positionsInBuilding;
    map<int, set<int>> positions;
    // Several units can share a button with different hotkeys, so take the most common one
    map<pair<int, int>, map<int, int>> buildingVotes;
    map<int, map<int, int>> buttonVotes;
    auto vote = [&](const QueueLocation &location) {
        // Skip the build menus of the villagers, their hotkeys are not part of the command panels
        bool isBuilding = location.LocationID >= 0 && location.LocationID != DOCK && df->Civs[1].Units[location.LocationID].Type == BUILDING_TYPE;
        if (isBuilding && location.ButtonID > 0 && location.HotKeyID > 0) {
            buildingVotes[{location.LocationID, location.ButtonID}][location.HotKeyID]++;
            if (GRID_BUILDINGS.count(location.LocationID)) {
                buttonVotes[location.ButtonID][location.HotKeyID]++;
            }
            positionsInBuilding[{location.LocationID, location.HotKeyID}].insert(firstPageButton(location.ButtonID));
            positions[location.HotKeyID].insert(firstPageButton(location.ButtonID));
        }
    };
    // Every civ has its own copy of a unit, so count it only once. Otherwise units would always outvote techs
    set<tuple<int, int, int, int>> counted;
    for (const Civ &civ : df->Civs) {
        for (int i = 0; i < (int)civ.Units.size(); i++) {
            for (const auto &location : civ.Units[i].Creatable.TrainLocations) {
                if (counted.insert({i, location.LocationID, location.ButtonID, location.HotKeyID}).second) {
                    vote(location);
                }
            }
        }
    }
    for (const Tech &tech : df->Techs) {
        for_each(tech.ResearchLocations.begin(), tech.ResearchLocations.end(), vote);
    }

    auto addWinner = [](auto &hotkeys, const auto &key, const map<int, int> &votes, auto isCertain) {
        int best = 0;
        for (const auto &candidate : votes) {
            if (isCertain(candidate.first) && candidate.second > best) {
                best = candidate.second;
                hotkeys[key] = candidate.first;
            }
        }
    };
    auto isChronicles = [](int hotkey) { return hotkey >= FIRST_CHRONICLES_HOTKEY; };
    for (const auto &entry : buildingVotes) {
        int building = entry.first.first;
        addWinner(this->byBuilding, entry.first, entry.second,
                  [&](int hotkey) { return !isChronicles(hotkey) && positionsInBuilding.at({building, hotkey}).size() == 1; });
    }
    for (const auto &entry : buttonVotes) {
        auto isCertain = [&](int hotkey) { return positions.at(hotkey).size() == 1; };
        addWinner(this->byButton, entry.first, entry.second, [&](int hotkey) { return !isChronicles(hotkey) && isCertain(hotkey); });
        if (this->byButton.count(entry.first) == 0) {
            // Only the Chronicles civs have something on button 15
            addWinner(this->byButton, entry.first, entry.second, isCertain);
        }
    }
    this->byButton[10] = BUTTON_10_HOTKEY;
}

int GridHotkeys::get(int buildingID, int buttonID) const {
    if (buildingID < 0 || buttonID <= 0) {
        return -1;
    }
    int button = firstPageButton(buttonID);
    auto building = this->byBuilding.find({buildingID, button});
    if (building != this->byBuilding.end()) {
        return building->second;
    }
    auto any = this->byButton.find(button);
    return any != this->byButton.end() ? any->second : -1;
}

// Adds the other units of the lines
static void addLinked(set<int> &units, map<int, set<int>> &links) {
    vector<int> open(units.begin(), units.end());
    while (!open.empty()) {
        const int id = open.back();
        open.pop_back();
        for (int linked : links[id]) {
            if (units.insert(linked).second) {
                open.push_back(linked);
            }
        }
    }
}

ButtonLayout::ButtonLayout(DatFile *df, const GridHotkeys &hotkeys, int civID, const Json::Value &pins, set<int> uniqueUnits, vector<int> teamUnits,
                           int numOriginalUnits, int numOriginalTechs)
    : df(df),
      hotkeys(hotkeys),
      civID(civID),
      pins(pins),
      uniqueUnits(uniqueUnits),
      teamUnits(teamUnits),
      numOriginalUnits(numOriginalUnits),
      numOriginalTechs(numOriginalTechs) {}

void ButtonLayout::resolve() {
    this->findAvailable();
    this->findItems();
    this->addPins();
    for (auto &entry : this->buildings) {
        this->place(entry.first, entry.second);
    }
    this->apply();
}

set<int> ButtonLayout::findUnits() {
    this->findAvailable();
    return this->units;
}

const vector<EffectCommand> &ButtonLayout::commands(int effectID) const {
    static const vector<EffectCommand> none;
    return effectID >= 0 && effectID < (int)this->df->Effects.size() ? this->df->Effects[effectID].EffectCommands : none;
}

// Plays through the techs to find everything the civ can train and research at some point
void ButtonLayout::findAvailable() {
    const Civ &civ = this->df->Civs[this->civID];
    set<int> disabled;
    set<int> enabled;
    set<int> freed;
    map<int, int> trainIndex;

    auto applyCommands = [&](const vector<EffectCommand> &ecs) {
        for (const EffectCommand &ec : ecs) {
            if (ec.Type == EC_ENABLE_UNIT && enablesUnit(ec)) {
                this->units.insert(ec.A);
            } else if (ec.Type == EC_UPGRADE_UNIT) {
                this->upgrades[ec.A].insert(ec.B);
                this->upgrades[ec.B].insert(ec.A);
            } else if (ec.Type == EC_TECH_COST) {
                freed.insert(ec.A);
            } else if (ec.Type == EC_DISABLE_TECH && !enabled.count((int)ec.D)) {
                disabled.insert((int)ec.D);
            } else if (ec.Type == EC_MODIFY_TECH && ec.B == TECH_STATE && ec.D == 1) {
                enabled.insert(ec.A);
                disabled.erase(ec.A);
            } else if (ec.C == ATTR_TRAIN_INDEX && ec.A >= 0 && ec.Type == EC_SET) {
                trainIndex[ec.A] = (int)ec.D;
            } else if (ec.C == ATTR_TRAIN_INDEX && ec.A >= 0 && ec.Type == EC_MULTIPLY) {
                // Inserts a new location that the dat does not have
                trainIndex[ec.A] = -1;
            } else if ((ec.C == ATTR_TRAIN_LOCATION || ec.C == ATTR_TRAIN_BUTTON) && ec.A >= 0 && ec.Type == EC_SET) {
                this->changedLocations.insert({ec.A, trainIndex[ec.A]});
            }
        }
    };

    for (int i = 0; i < (int)civ.Units.size(); i++) {
        if (civ.UnitPointers[i] != 0 && civ.Units[i].Enabled == 1) {
            this->units.insert(i);
        }
    }
    // Everything the tech tree enables has to be known first, because other techs disable it for everyone
    for (const EffectCommand &ec : this->commands(civ.TechTreeID)) {
        if (ec.Type == EC_MODIFY_TECH && ec.B == TECH_STATE && ec.D == 1) {
            enabled.insert(ec.A);
        }
    }
    for (const EffectCommand &ec : this->commands(civ.TeamBonusID)) {
        if (ec.Type == EC_MODIFY_TECH && ec.B == TECH_STATE && ec.D == 1) {
            enabled.insert(ec.A);
        }
    }
    applyCommands(this->commands(civ.TechTreeID));
    applyCommands(this->commands(civ.TeamBonusID));

    auto research = [&](int techID) {
        const Tech &tech = this->df->Techs[techID];
        if (this->techs.count(techID) || disabled.count(techID) || (tech.Civ != -1 && tech.Civ != this->civID)) {
            return false;
        }
        this->techs.insert(techID);
        applyCommands(this->commands(tech.EffectID));
        return true;
    };

    bool changed = true;
    while (changed) {
        changed = false;
        // Buildings trigger techs when they are built
        for (int unitID : set<int>(this->units)) {
            if (unitID < (int)civ.Units.size() && civ.Units[unitID].Type == BUILDING_TYPE) {
                int techID = civ.Units[unitID].Building.TechID;
                if (techID >= 0 && techID < (int)this->df->Techs.size()) {
                    changed |= research(techID);
                }
            }
        }
        for (int i = 0; i < (int)this->df->Techs.size(); i++) {
            const Tech &tech = this->df->Techs[i];
            if (isFullTechTreeOnly(tech)) {
                continue;
            }
            int met = count_if(tech.RequiredTechs.begin(), tech.RequiredTechs.end(), [&](int required) { return this->techs.count(required) > 0; });
            // Techs without a button but with a cost can never be paid, the game uses that to turn them off
            bool payable = hasButton(tech) || !hasCost(tech) || freed.count(i) || enabled.count(i);
            if (met >= tech.RequiredTechCount && payable) {
                changed |= research(i);
            }
        }
    }
}

// Collects what is on each button of the buildings that train units
void ButtonLayout::findItems() {
    const Civ &civ = this->df->Civs[this->civID];
    map<int, map<int, set<int>>> unitSlots;
    for (int i = 0; i < (int)civ.Units.size(); i++) {
        if (civ.UnitPointers[i] == 0) {
            continue;
        }
        for (const auto &location : civ.Units[i].Creatable.TrainLocations) {
            int building = location.LocationID;
            // Villagers build from several menus that use the same buttons, so leave them alone
            if (building >= 0 && building < (int)civ.Units.size() && location.ButtonID > 0 && civ.Units[building].Type == BUILDING_TYPE) {
                unitSlots[building][location.ButtonID].insert(i);
            }
        }
    }

    for (const auto &buildingSlots : unitSlots) {
        Building building;
        for (const auto &slot : buildingSlots.second) {
            set<int> remaining = slot.second;
            size_t firstItem = building.items.size();
            while (!remaining.empty()) {
                // The units of a line have to stay on the same button, otherwise the unit is gone after its upgrade
                Item item;
                item.isUnit = true;
                item.origin = slot.first;
                vector<int> open = {*remaining.begin()};
                remaining.erase(remaining.begin());
                while (!open.empty()) {
                    int unitID = open.back();
                    open.pop_back();
                    item.ids.insert(unitID);
                    auto linked = this->upgrades.find(unitID);
                    if (linked == this->upgrades.end()) {
                        continue;
                    }
                    for (int next : linked->second) {
                        if (remaining.erase(next)) {
                            open.push_back(next);
                        }
                    }
                }
                if (none_of(item.ids.begin(), item.ids.end(), [&](int id) { return this->units.count(id) > 0; })) {
                    continue;
                }
                item.unique = any_of(item.ids.begin(), item.ids.end(), [&](int id) { return this->uniqueUnits.count(id) > 0; });
                for (int id : item.ids) {
                    const auto &locations = civ.Units[id].Creatable.TrainLocations;
                    for (int i = 0; i < (int)locations.size(); i++) {
                        if (locations[i].LocationID == buildingSlots.first && this->changedLocations.count({id, i})) {
                            item.pinned = true;
                        }
                    }
                }
                // Copies of the same unit, for example the Konnik of the Krepost
                auto name = [&](const Item &other) { return civ.Units[*other.ids.begin()].LanguageDLLName; };
                auto copy = find_if(building.items.begin() + firstItem, building.items.end(), [&](const Item &other) { return name(other) == name(item); });
                if (copy != building.items.end()) {
                    copy->ids.insert(item.ids.begin(), item.ids.end());
                    copy->unique |= item.unique;
                    copy->pinned |= item.pinned;
                } else {
                    building.items.push_back(item);
                }
            }
            if (building.items.size() > firstItem + 1) {
                vector<int> conflict;
                for (size_t i = firstItem; i < building.items.size(); i++) {
                    conflict.push_back(i);
                }
                building.conflicts.push_back(conflict);
            }
        }
        if (!building.items.empty()) {
            this->buildings[buildingSlots.first] = building;
        }
    }

    for (int techID : this->techs) {
        const Tech &tech = this->df->Techs[techID];
        for (const ResearchLocation &location : tech.ResearchLocations) {
            auto found = this->buildings.find(location.LocationID);
            // Free techs without a research time are never shown (e.g. the one that makes the Champi Scout available)
            if (found == this->buildings.end() || location.ButtonID == 0 || (location.QueueTime == 0 && !hasCost(tech))) {
                continue;
            }
            vector<Item> &items = found->second.items;
            int line = -1;
            for (const EffectCommand &ec : this->commands(tech.EffectID)) {
                for (int i = 0; i < (int)items.size() && ec.Type == EC_UPGRADE_UNIT; i++) {
                    if (items[i].isUnit && items[i].ids.count(ec.B)) {
                        line = i;
                    }
                }
            }
            // Upgrades that follow each other share a button
            auto follows = [&](int techA, int techB) {
                const auto &required = this->df->Techs[techA].RequiredTechs;
                return find(required.begin(), required.end(), techB) != required.end();
            };
            auto item = find_if(items.begin(), items.end(), [&](const Item &other) {
                return !other.isUnit && other.origin == location.ButtonID &&
                       (other.line == line ||
                        any_of(other.ids.begin(), other.ids.end(), [&](int id) { return follows(techID, id) || follows(id, techID); }));
            });
            if (item == items.end()) {
                Item created;
                created.origin = location.ButtonID;
                created.line = line;
                items.push_back(created);
                item = items.end() - 1;
            }
            item->ids.insert(techID);
        }
    }
    for (auto &entry : this->buildings) {
        for (Item &item : entry.second.items) {
            item.button = item.origin;
        }
    }
}

// Techs that are copied for a civ keep their name and effect
int ButtonLayout::originalTech(int techID) const {
    const Tech &tech = this->df->Techs[techID];
    for (int i = 0; i < min(techID, this->numOriginalTechs); i++) {
        if (this->df->Techs[i].Name == tech.Name && this->df->Techs[i].EffectID == tech.EffectID) {
            return i;
        }
    }
    return techID;
}

// The first unit of a line
int ButtonLayout::baseUnit(const Item &item) const {
    for (int id : item.ids) {
        if (this->units.count(id)) {
            return id;
        }
    }
    return *item.ids.begin();
}

// Puts the buttons the player has chosen on the items
void ButtonLayout::addPins() {
    if (!this->pins.isArray()) {
        return;
    }
    for (const Json::Value &pin : this->pins) {
        if (!pin.isObject() || !pin["building"].isInt() || !pin["button"].isInt()) {
            continue;
        }
        int buildingID = pin["building"].asInt();
        int button = pin["button"].asInt();
        bool usable = count(TOP_ROW.begin(), TOP_ROW.end(), button) || count(MIDDLE_ROW.begin(), MIDDLE_ROW.end(), button) ||
                      count(BOTTOM_ROW.begin(), BOTTOM_ROW.end(), button) || count(SECOND_PAGE.begin(), SECOND_PAGE.end(), button);
        auto building = this->buildings.find(buildingID);
        if (!usable || building == this->buildings.end()) {
            cerr << "[C++]: WARNING - Ignoring button " << button << " in building " << buildingID << " for civ " << this->civID << endl;
            continue;
        }
        vector<Item> &items = building->second.items;
        if (any_of(items.begin(), items.end(), [&](const Item &item) { return item.pinned && item.button == button; })) {
            cerr << "[C++]: WARNING - Button " << button << " in building " << buildingID << " is taken twice for civ " << this->civID << endl;
            continue;
        }
        for (Item &item : items) {
            bool matches = false;
            if (item.isUnit && pin["unit"].isString()) {
                matches = pin["unit"].asString() == "unique" && item.unique;
            } else if (item.isUnit && pin["unit"].isInt()) {
                matches = item.ids.count(pin["unit"].asInt()) > 0;
            } else if (!item.isUnit && pin["tech"].isInt()) {
                matches = any_of(item.ids.begin(), item.ids.end(), [&](int id) { return this->originalTech(id) == pin["tech"].asInt(); });
            }
            if (matches && !item.pinned) {
                item.pinned = true;
                item.button = button;
                break;
            }
        }
    }
}

set<int> ButtonLayout::reservedButtons(int buildingID, const Building &building) const {
    set<int> reserved;
    const Civ &civ = this->df->Civs[this->civID];
    for (int unitID : this->teamUnits) {
        bool own = any_of(building.items.begin(), building.items.end(), [&](const Item &item) { return item.isUnit && item.ids.count(unitID); });
        for (const auto &location : civ.Units[unitID].Creatable.TrainLocations) {
            if (!own && location.LocationID == buildingID) {
                reserved.insert(location.ButtonID);
            }
        }
    }
    return reserved;
}

void ButtonLayout::place(int buildingID, Building &building) {
    bool pinned = any_of(building.items.begin(), building.items.end(), [](const Item &item) { return item.pinned && item.button != item.origin; });
    if (building.conflicts.empty() && !pinned) {
        return;
    }

    const set<int> reserved = this->reservedButtons(buildingID, building);
    bool secondPage = any_of(building.items.begin(), building.items.end(), [](const Item &item) { return item.pinned && item.button > 20; });
    if (!this->tryPlace(building, reserved, secondPage) && !this->tryPlace(building, reserved, true)) {
        cerr << "[C++]: WARNING - Building " << buildingID << " of civ " << this->civID << " has more units and techs than buttons" << endl;
    }
}

// Returns false if there are not enough buttons
bool ButtonLayout::tryPlace(Building &building, const set<int> &reserved, bool secondPage) {
    vector<Item> &items = building.items;
    map<int, int> taken;
    for (int button : reserved) {
        taken[button] = -1;
    }
    // A pinned item always wins, also against an ally's unit
    for (int i = 0; i < (int)items.size(); i++) {
        if (items[i].pinned) {
            taken[items[i].button] = i;
        } else {
            items[i].button = 0;
        }
    }

    auto put = [&](int item, int button) {
        items[item].button = button;
        taken[button] = item;
    };
    auto firstFree = [&](const vector<int> &buttons) {
        auto button = find_if(buttons.begin(), buttons.end(), [&](int candidate) { return !taken.count(candidate); });
        return button == buttons.end() ? 0 : *button;
    };
    auto canKeep = [&](const Item &item) { return !taken.count(item.origin) && !(secondPage && item.origin == ARROW_BUTTON); };

    // The unique unit keeps its button first, then the units that were in the game first, which are the common ones
    vector<int> units;
    vector<int> techs;
    for (int i = 0; i < (int)items.size(); i++) {
        if (!items[i].pinned) {
            (items[i].isUnit ? units : techs).push_back(i);
        }
    }
    sort(units.begin(), units.end(),
         [&](int a, int b) { return make_pair(!items[a].unique, *items[a].ids.begin()) < make_pair(!items[b].unique, *items[b].ids.begin()); });
    vector<int> movingUnits;
    for (int unit : units) {
        if (canKeep(items[unit])) {
            put(unit, items[unit].origin);
        } else {
            movingUnits.push_back(unit);
        }
    }

    // The upgrades of units that have to move are the first ones to give way
    auto lineMoves = [&](int tech) { return items[tech].line >= 0 && find(movingUnits.begin(), movingUnits.end(), items[tech].line) != movingUnits.end(); };
    sort(techs.begin(), techs.end(), [&](int a, int b) { return make_pair(lineMoves(a), *items[a].ids.begin()) < make_pair(lineMoves(b), *items[b].ids.begin()); });
    for (int tech : techs) {
        if (canKeep(items[tech])) {
            put(tech, items[tech].origin);
        }
    }

    bool complete = true;
    for (int unit : movingUnits) {
        int button = firstFree(TOP_ROW);
        // Research moves down to make room for units
        for (const vector<int> &row : {MIDDLE_ROW, BOTTOM_ROW}) {
            if (button == 0) {
                button = firstFree(row);
            }
            for (auto candidate = row.rbegin(); candidate != row.rend() && button == 0; candidate++) {
                int other = taken.at(*candidate);
                if (other >= 0 && !items[other].isUnit && !items[other].pinned) {
                    items[other].button = 0;
                    button = *candidate;
                }
            }
        }
        if (button == 0 && secondPage) {
            button = firstFree(SECOND_PAGE);
        }
        if (button == 0) {
            complete = false;
            items[unit].button = items[unit].origin;
        } else {
            put(unit, button);
        }
    }

    for (int tech : techs) {
        if (items[tech].button != 0) {
            continue;
        }
        vector<int> buttons;
        if (items[tech].line >= 0) {
            // Upgrades belong below their unit
            int below = items[items[tech].line].button + 5;
            if (count(MIDDLE_ROW.begin(), MIDDLE_ROW.end(), below) || count(BOTTOM_ROW.begin(), BOTTOM_ROW.end(), below)) {
                buttons.push_back(below);
            }
        }
        buttons.insert(buttons.end(), BOTTOM_ROW.begin(), BOTTOM_ROW.end());
        buttons.insert(buttons.end(), MIDDLE_ROW.begin(), MIDDLE_ROW.end());
        buttons.push_back(10);
        buttons.insert(buttons.end(), TOP_ROW.begin(), TOP_ROW.end());
        if (secondPage) {
            buttons.insert(buttons.end(), SECOND_PAGE.begin(), SECOND_PAGE.end());
        } else {
            buttons.push_back(ARROW_BUTTON);
        }
        int button = firstFree(buttons);
        if (button == 0) {
            complete = false;
            items[tech].button = items[tech].origin;
        } else {
            put(tech, button);
        }
    }
    return complete;
}

bool ButtonLayout::needsHotkey(int buildingID, const Item &item) const {
    if (item.button != item.origin) {
        return true;
    }
    // The keys of the Dock don't match its buttons, so one moved item would share its key with another one
    const vector<Item> &items = this->buildings.at(buildingID).items;
    return buildingID == DOCK && any_of(items.begin(), items.end(), [](const Item &other) { return other.button != other.origin; });
}

void ButtonLayout::apply() {
    Civ &civ = this->df->Civs[this->civID];
    Effect effect;
    effect.Name = "Button Layout " + to_string(this->civID);
    for (const auto &entry : this->buildings) {
        for (const Item &item : entry.second.items) {
            if (!this->needsHotkey(entry.first, item)) {
                continue;
            }
            int hotkey = this->hotkeys.get(entry.first, item.button);
            for (int id : item.ids) {
                if (item.isUnit) {
                    for (auto &location : civ.Units[id].Creatable.TrainLocations) {
                        if (location.LocationID == entry.first && location.ButtonID == item.origin) {
                            location.ButtonID = item.button;
                            location.HotKeyID = hotkey;
                        }
                    }
                    continue;
                }
                Tech &tech = this->df->Techs[id];
                for (int i = 0; i < (int)tech.ResearchLocations.size(); i++) {
                    if (tech.ResearchLocations[i].LocationID != entry.first || tech.ResearchLocations[i].ButtonID != item.origin) {
                        continue;
                    }
                    if (tech.Civ == this->civID) {
                        tech.ResearchLocations[i].ButtonID = item.button;
                        tech.ResearchLocations[i].HotKeyID = hotkey;
                    } else {
                        // Other civs use the tech too, so move it for this civ only
                        int index = i == 0 ? -1 : i;
                        effect.EffectCommands.push_back(createEC(EC_MODIFY_TECH, id, TECH_BUTTON, index, item.button));
                        effect.EffectCommands.push_back(createEC(EC_MODIFY_TECH, id, TECH_HOTKEY, index, hotkey));
                    }
                }
            }
        }
    }
    for (int i = 0; i < (int)this->df->Techs.size(); i++) {
        const Tech &tech = this->df->Techs[i];
        if (isFullTechTreeOnly(tech) && tech.RequiredTechCount > 0) {
            effect.EffectCommands.push_back(createEC(EC_DISABLE_TECH, -1, -1, -1, i));
        }
    }

    this->df->Effects.push_back(effect);
    Tech tech = Tech();
    tech.Name = effect.Name;
    tech.Civ = this->civID;
    tech.EffectID = (int)(this->df->Effects.size() - 1);
    tech.ResearchLocations.emplace_back();
    this->df->Techs.push_back(tech);
}

void ButtonLayout::hideUnits(const set<int> &unitIDs) {
    // Effect commands for the whole team have the same types plus 10, the ones for other players plus 20 to 40
    map<int, set<int>> links;
    set<int> needed = this->units;
    needed.insert(this->uniqueUnits.begin(), this->uniqueUnits.end());

    // Units of the civ's own techs stay even if their requirements don't seem to be met
    set<int> ownTechs;
    auto addTurnedOn = [&](int effectID) {
        for (const EffectCommand &ec : this->commands(effectID)) {
            if (ec.Type == EC_MODIFY_TECH && ec.B == TECH_STATE && ec.D == 1) {
                ownTechs.insert(ec.A);
            }
        }
    };
    addTurnedOn(this->df->Civs[this->civID].TechTreeID);
    addTurnedOn(this->df->Civs[this->civID].TeamBonusID);
    for (int i = 0; i < (int)this->df->Techs.size(); i++) {
        if (this->df->Techs[i].Civ == this->civID) {
            ownTechs.insert(i);
            addTurnedOn(this->df->Techs[i].EffectID);
        }
    }
    for (int techID : ownTechs) {
        if (techID < 0 || techID >= (int)this->df->Techs.size()) {
            continue;
        }
        for (const EffectCommand &ec : this->commands(this->df->Techs[techID].EffectID)) {
            if (ec.Type == EC_ENABLE_UNIT && enablesUnit(ec)) {
                needed.insert(ec.A);
            }
        }
    }

    for (const Effect &effect : this->df->Effects) {
        for (const EffectCommand &ec : effect.EffectCommands) {
            if (ec.Type >= 50) {
                continue;
            }
            if (ec.Type % 10 == EC_UPGRADE_UNIT) {
                links[ec.A].insert(ec.B);
                links[ec.B].insert(ec.A);
            } else if (ec.Type > 10 && ec.Type % 10 == EC_ENABLE_UNIT && enablesUnit(ec)) {
                // An ally can bring this unit
                needed.insert(ec.A);
            }
        }
    }
    // An upgrade has to stay as long as the civ has any unit of the line, no matter where the upgrade comes from
    addLinked(needed, links);
    set<int> hidden = unitIDs;
    addLinked(hidden, links);

    for (int id : hidden) {
        if (needed.count(id)) {
            continue;
        }
        // Every civ has its own copy of the unit, so the others can still train it
        for (auto &location : this->df->Civs[this->civID].Units[id].Creatable.TrainLocations) {
            location.LocationID = -1;
        }
    }
}

vector<int> ButtonLayout::upgradesOf(const Item &item) const {
    set<pair<int, int>> steps;
    for (int techID : this->techs) {
        for (const EffectCommand &ec : this->commands(this->df->Techs[techID].EffectID)) {
            if (ec.Type == EC_UPGRADE_UNIT && ec.A != ec.B && item.ids.count(ec.A) && item.ids.count(ec.B)) {
                steps.insert({ec.A, ec.B});
            }
        }
    }
    const int base = this->baseUnit(item);
    vector<int> line = {base};
    for (size_t i = 0; i < line.size(); i++) {
        for (const auto &step : steps) {
            if (step.first == line[i] && find(line.begin(), line.end(), step.second) == line.end()) {
                line.push_back(step.second);
            }
        }
    }
    line.erase(line.begin());
    // Later techs upgrade all earlier units of the line directly
    auto earlierUnits = [&](int unitID) { return count_if(steps.begin(), steps.end(), [&](const auto &step) { return step.second == unitID; }); };
    stable_sort(line.begin(), line.end(), [&](int unitA, int unitB) { return earlierUnits(unitA) < earlierUnits(unitB); });
    return line;
}

Json::Value ButtonLayout::unitName(int unitID) const {
    const Unit &unit = this->df->Civs[this->civID].Units[unitID];
    Json::Value value;
    value["id"] = unitID;
    value["name"] = unit.LanguageDLLName;
    value["internal_name"] = unit.Name;
    return value;
}

Json::Value ButtonLayout::toJson() const {
    const Civ &civ = this->df->Civs[this->civID];
    Json::Value result(Json::arrayValue);
    for (const auto &entry : this->buildings) {
        Json::Value building;
        building["id"] = entry.first;
        building["name"] = civ.Units[entry.first].LanguageDLLName;
        // The civ starts with a town center, no tech enables it
        building["available"] = entry.first == TOWN_CENTER || this->units.count(entry.first) > 0;
        building["conflicts"] = Json::arrayValue;
        building["items"] = Json::arrayValue;
        building["reserved"] = Json::arrayValue;
        for (int button : this->reservedButtons(entry.first, entry.second)) {
            building["reserved"].append(button);
        }
        const vector<Item> &items = entry.second.items;
        for (const Item &item : items) {
            Json::Value value;
            if (item.isUnit) {
                int id = this->baseUnit(item);
                value = this->unitName(id);
                value["type"] = "unit";
                value["upgrades"] = Json::arrayValue;
                for (int upgrade : this->upgradesOf(item)) {
                    value["upgrades"].append(this->unitName(upgrade));
                }
                // Units that are created for the mod have no fixed ID, so they can't be saved in a civ
                if (item.unique) {
                    value["key"] = "unique";
                } else if (id < this->numOriginalUnits) {
                    value["key"] = id;
                }
            } else {
                int id = this->originalTech(*item.ids.begin());
                value["type"] = "tech";
                value["id"] = id;
                value["name"] = this->df->Techs[id].LanguageDLLName;
                value["internal_name"] = this->df->Techs[id].Name;
                // The units that the tech, and the ones that follow it on the same button, upgrade to
                value["upgrades"] = Json::arrayValue;
                for (int upgrade : item.line >= 0 ? this->upgradesOf(items[item.line]) : vector<int>()) {
                    if (any_of(item.ids.begin(), item.ids.end(), [&](int techID) {
                            const auto &ecs = this->commands(this->df->Techs[techID].EffectID);
                            return any_of(ecs.begin(), ecs.end(), [&](const EffectCommand &ec) { return ec.Type == EC_UPGRADE_UNIT && ec.B == upgrade; });
                        })) {
                        value["upgrades"].append(this->unitName(upgrade));
                    }
                }
                if (id < this->numOriginalTechs) {
                    value["key"] = id;
                }
            }
            value["button"] = item.button;
            value["origin"] = item.origin;
            value["pinned"] = item.pinned;
            value["line"] = item.line;
            // The builder needs the rest to place the items itself
            value["order"] = *item.ids.begin();
            value["keys"] = Json::arrayValue;
            for (int id : item.ids) {
                value["keys"].append(item.isUnit ? id : this->originalTech(id));
            }
            if (this->needsHotkey(entry.first, item)) {
                value["hotkey"] = this->hotkeys.get(entry.first, item.button);
            }
            building["items"].append(value);
        }
        for (const vector<int> &conflict : entry.second.conflicts) {
            Json::Value value(Json::arrayValue);
            for (int item : conflict) {
                value.append(item);
            }
            building["conflicts"].append(value);
        }
        result.append(building);
    }
    return result;
}
