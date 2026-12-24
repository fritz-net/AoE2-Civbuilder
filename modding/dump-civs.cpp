/*
 * dump-civs.cpp
 *
 * Writes what mod_tests/ needs to check the civs of a dat file: techs, effects and the units of the given civs.
 * extract-dat-info lists names for people, this keeps the raw values so that the effects can be applied to them.
 *
 * Usage: ./dump-civs <input_dat_file> <output_json_file> <civ_id>...
 */

#include "genie/dat/DatFile.h"
#include <fstream>
#include <iostream>
#include <json/json.h>
#include <memory>
#include <string>

using namespace std;
using namespace Json;
using namespace genie;

template <typename T> Value getLocations(const vector<T> &locations) {
  Value list(arrayValue);
  for (const T &location : locations) {
    if (location.LocationID <= 0) continue; // Added techs have empty locations with 0
    Value value;
    value["building"] = location.LocationID;
    value["button"] = location.ButtonID;
    value["time"] = location.QueueTime;
    list.append(value);
  }
  return list;
}

template <typename T> Value getCosts(const vector<T> &costs) {
  Value list(arrayValue);
  for (const T &cost : costs) {
    if (cost.Type < 0) continue;
    Value value;
    value["resource"] = cost.Type;
    value["amount"] = cost.Amount;
    value["paid"] = cost.Flag != 0;
    list.append(value);
  }
  return list;
}

// {class: amount}
Value getClasses(const vector<unit::AttackOrArmor> &entries) {
  Value classes(objectValue);
  for (const unit::AttackOrArmor &entry : entries) {
    classes[to_string(entry.Class)] = entry.Amount;
  }
  return classes;
}

Value getUnit(const Unit &unit, const vector<TerrainRestriction> &restrictions) {
  Value value;
  value["id"] = unit.ID;
  value["name"] = unit.Name;
  value["type"] = unit.Type;
  value["class"] = unit.Class;
  value["enabled"] = unit.Enabled != 0;
  value["nameID"] = unit.LanguageDLLName;
  value["icon"] = unit.IconID;
  value["standingGraphic"] = unit.StandingGraphic.first;
  value["walkingGraphic"] = unit.DeadFish.WalkingGraphic;
  value["attackGraphic"] = unit.Type50.AttackGraphic;
  value["dyingGraphic"] = unit.DyingGraphic;
  value["deadUnit"] = unit.DeadUnitID;
  value["hp"] = unit.HitPoints;
  value["lineOfSight"] = unit.LineOfSight;
  value["speed"] = unit.Speed;
  value["workRate"] = unit.Bird.WorkRate;
  value["attacks"] = getClasses(unit.Type50.Attacks);
  value["armors"] = getClasses(unit.Type50.Armours);
  value["range"] = unit.Type50.MaxRange;
  value["minRange"] = unit.Type50.MinRange;
  value["reload"] = unit.Type50.ReloadTime;
  value["costs"] = getCosts(unit.Creatable.ResourceCosts);
  value["locations"] = getLocations(unit.Creatable.TrainLocations);
  if (unit.TerrainRestriction >= 0 && unit.TerrainRestriction < (int)restrictions.size()) {
    // Terrain 0 is grass, so this is false for ships and docks
    value["onLand"] = restrictions[unit.TerrainRestriction].PassableBuildableDmgMultiplier[0] > 0;
  }
  if (unit.Type == UT_Building) {
    // Researched when the building is finished
    value["tech"] = unit.Building.TechID;
  }
  return value;
}

int main(int argc, char **argv) {
  if (argc < 4) {
    cerr << "Usage: " << argv[0] << " <input_dat_file> <output_json_file> <civ_id>..." << endl;
    return 1;
  }

  auto df = make_unique<DatFile>();
  // GV_C2 makes genieutils pick the version from the file header (VER 7.1 to 8.9)
  df->setGameVersion(GV_C2);
  try {
    df->load(argv[1]);
  } catch (const exception &e) {
    cerr << "Error loading DAT file: " << e.what() << endl;
    return 1;
  }

  Value root;
  root["techs"] = Value(arrayValue);
  for (const Tech &tech : df->Techs) {
    Value value;
    value["name"] = tech.Name;
    value["civ"] = tech.Civ;
    value["requiredCount"] = tech.RequiredTechCount;
    value["required"] = Value(arrayValue);
    for (int16_t required : tech.RequiredTechs) {
      if (required >= 0) value["required"].append(required);
    }
    value["effect"] = tech.EffectID;
    value["nameID"] = tech.LanguageDLLName;
    value["icon"] = tech.IconID;
    value["costs"] = getCosts(tech.ResourceCosts);
    value["locations"] = getLocations(tech.ResearchLocations);
    root["techs"].append(value);
  }

  root["effects"] = Value(arrayValue);
  for (const Effect &effect : df->Effects) {
    Value commands(arrayValue);
    for (const EffectCommand &command : effect.EffectCommands) {
      Value value(arrayValue);
      value.append(command.Type);
      value.append(command.A);
      value.append(command.B);
      value.append(command.C);
      value.append(command.D);
      commands.append(value);
    }
    root["effects"].append(commands);
  }

  root["graphics"] = Value(arrayValue);
  for (size_t i = 0; i < df->GraphicPointers.size(); i++) {
    if (df->GraphicPointers[i]) root["graphics"].append((int)i);
  }

  root["civs"] = Value(objectValue);
  for (int arg = 3; arg < argc; arg++) {
    const size_t civID = stoul(argv[arg]);
    if (civID >= df->Civs.size()) {
      cerr << "Civ " << civID << " is not in the dat file" << endl;
      return 1;
    }
    const Civ &civ = df->Civs[civID];
    Value value;
    value["name"] = civ.Name;
    value["techTreeEffect"] = civ.TechTreeID;
    value["teamBonusEffect"] = civ.TeamBonusID;
    value["units"] = Value(arrayValue);
    // Everything else, like corpses and projectiles
    value["otherUnits"] = Value(arrayValue);
    for (size_t i = 0; i < civ.Units.size(); i++) {
      if (!civ.UnitPointers[i]) continue;
      const Unit &unit = civ.Units[i];
      if (unit.Type == UT_Creatable || unit.Type == UT_Building) {
        value["units"].append(getUnit(unit, df->TerrainRestrictions));
      } else {
        value["otherUnits"].append((int)i);
      }
    }
    root["civs"][to_string(civID)] = value;
  }

  ofstream output(argv[2]);
  if (!output.is_open()) {
    cerr << "Error: Could not open output file: " << argv[2] << endl;
    return 1;
  }
  StreamWriterBuilder builder;
  builder["indentation"] = "";
  builder["precision"] = 7; // The values are floats
  output << writeString(builder, root) << endl;
  return 0;
}
