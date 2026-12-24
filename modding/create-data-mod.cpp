#include "civbuilder.h"
#include "genie/dat/DatFile.h"
#include <filesystem>
#include <fstream>
#include <iostream>
#include <json/json.h>
#include <string>

#define SLOBYTE(x) (*((int8_t *)&(x)))
#define HIBYTE(x) (*((uint8_t *)&(x) + 1))

using namespace std;
using namespace Json;
using namespace genie;

// create-data-mod <config.json> <input.dat> <output.dat> <aiconfig.json> [buttons.json]
// With buttons.json, only the button layout of the civs is written and no dat
int main(int argc, char **argv) {
  auto *df = new DatFile();
  // GV_C2 makes genieutils pick the version from the file header (VER 7.1 to 8.9)
  df->setGameVersion(GV_C2);

  df->load(argv[2]);

  Value cfg;
  // Reader reader;
  ifstream cfgfile(argv[1]);
  // reader.parse(cfgfile, cfg);
  cfgfile >> cfg;
  Civbuilder cb = Civbuilder(df, cfg, "logs.txt", argv[4]);

  cout << "[C++]: Modify dat = " << cfg["modifyDat"] << endl;

  if (cfg["modifyDat"].asBool()) {
    cb.configure();
    // Next to the json we were given: process_mod/createTechtreeJson.js reads it
    cb.writeTechtreeIDs((filesystem::path(argv[1]).parent_path() / "techtree-ids.json").string());
  } else {
    applyModifiers(df, cfg["modifiers"]["blind"].asBool(),
                   cfg["modifiers"]["building"].asDouble(),
                   cfg["modifiers"]["speed"].asDouble(),
                   cfg["modifiers"]["hp"].asDouble());
    if (cfg["modifiers"]["randomCosts"].asBool()) {
      randomizeCosts(df);
    }
  }

  if (argc > 5) {
    cb.writeButtonLayouts(argv[5]);
    return 0;
  }

  cout << "[C++]: Writing file to " << argv[3] << endl;
  df->saveAs(argv[3]);

  return 0;
}
