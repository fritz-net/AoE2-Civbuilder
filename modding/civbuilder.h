#ifndef CIVBUILDER_H
#define CIVBUILDER_H

#include <json/json.h>
#include <math.h>
#include <time.h>

#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <map>
#include <set>
#include <string>
#include <typeinfo>

#include "genie/dat/DatFile.h"
#include "buttonlayout.h"
#include "helpers.h"
#include "enums/unit_ids.h"
#include "enums/tech_ids.h"
#include "enums/uu_ids.h"
#include "enums/effect_ids.h"
#include "CivBonusEnum.h"

using namespace std;
using namespace genie;
using namespace Json;

// Name string IDs of a unique unit, its elite version and the elite upgrade
struct UniqueUnitStrings {
    int base;
    int elite;
    int eliteTech;
};

class Civbuilder {
   private:
    map<int, vector<int>> civBonuses;
    map<int, pair<int, int>> uuTechIDs;
    // The units each civ has in the game, and its unique and regional buildings
    map<int, set<int>> vanillaUnits;
    map<int, int> castleUniqueTechIDs;
    map<int, int> impUniqueTechIDs;
    map<int, int> teamBonuses;
    map<string, vector<int>> unitClasses;

    int ahosiID = -1;
    int ehosiID = -1;
    vector<int> warriorMonkIDs;
    int vilspear = -1;
    int vilpike = -1;
    int vilhalb = -1;
    int imperialPaladinID = -1;

    int numPlayerCivs;

    vector<int> doubledMeleeBonusDamage;
    vector<vector<int>> duplicationUnits;
    vector<vector<int>> multipliedEffects;

    vector<Unit> castleGraphics;
    vector<Unit> wonderGraphics;

    Value config;
    DatFile *df;
    GridHotkeys hotkeys;
    Value buttonLayouts;
    int numOriginalUnits;
    int numOriginalTechs;
    ofstream logfile;
    Value ai;
    string aipath;
    // Unit and tech IDs per civ that the tech tree files have to refer to
    Value techtreeIDs;

    // Helper methods for TrainLocation manipulation
    void ensureTrainLocation(unit::Creatable& creatable);
    void setTrainLocationID(unit::Creatable& creatable, int16_t unitID);
    void setTrainButtonID(unit::Creatable& creatable, uint8_t buttonID);
    void setTrainLocation(unit::Creatable& creatable, int16_t unitID, uint8_t buttonID);
    void addTrainLocation(unit::Creatable& creatable, int16_t unitID, uint8_t buttonID);
    void setTrainTime(unit::Creatable& creatable, int16_t trainTime);

    // Helper methods for ResearchLocation manipulation
    void ensureResearchLocation(Tech& tech);
    void setResearchLocation(Tech& tech, int16_t locationID, int16_t researchTime, uint8_t buttonID);

    // Helper methods for the string IDs of created units and techs
    void setUnitStrings(Unit &unit, int nameStringID);
    void setTechStrings(Tech &tech, int nameStringID);

    void removeMissingContent();
    void restoreUniqueTechRequirements();

   public:
    Civbuilder(DatFile *df, Value config, string logpath, string aipath);
    ~Civbuilder();
    void initialize();
    void configure();
    void writeTechtreeIDs(const string &path);
    void createUT(int civbuilderID, int type, Effect utEffect, string name, vector<int> techCosts, int techTime, int nameStringID);
    void createCivBonus(int civbuilderID, Effect e, string name, vector<int> requirements);
    void createTeamBonus(int civbuilderID, Effect e, string name);
    void createUU(int civbuilderID, int baseID, string name, vector<int> techCosts, int techTime, UniqueUnitStrings strings);
    void createCustomUU(int civIndex, Value customData);
    bool hasCustomUnit(int civIndex);
    int getCustomUnitIndex(int civIndex);
    int getUniqueUnitIndex(int civIndex);
    void findVanillaUnits();
    void setupData();
    void createData();
    void assignData();
    void createNewUnits();
    void createUniqueTechs();
    void createCivBonuses();
    void createTeamBonuses();
    void reconfigureEffects();
    void assignArchitectures();
    void assignLanguages();
    void assignWonders();
    void assignCastles();
    void recordUniqueUnitIDs(int civIndex, int eliteTech);
    void recordUniqueTechID(int civIndex, const string &type, int sourceTech, int allocatedTech);
    void assignUniqueUnits();
    void sortEliteUpgrades();
    map<int, int> separateShipUpgrades();
    void describeShipUpgrades(int civ);
    void assignBasicTechs();
    void assignUniqueTechs();
    void assignCivBonuses();
    void disableTechs(int civIndex, const vector<int> &techs);
    void assignTeamBonuses();
    void duplicateUnitEffects();
    void assignButtons();
    void writeButtonLayouts(const string &path);
    void cleanup();
};

#endif
