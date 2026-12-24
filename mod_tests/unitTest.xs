// Plays through the ages for all players, creates and trains everything they have, and writes what the game says to
// an .xsdat file with the name of the scenario. makeScenario.ts puts the lists of IDs where the DATA line is, and
// compareResult.ts reads the file.
//
// Every line of the file is one string: the kind of the line, then its values with | in between. A name is always last.
// The comments are removed for the scenario, because its editor can't parse them in a script call.
//
// XS has no negative numbers in expressions, no "!" and no "+=", and an operation has the type of its first value.
// Variables are declared at the top of the functions, because their scope isn't documented for blocks.

/*DATA*/

// 0 Dark, 1 Feudal, 2 Castle, 3 Imperial Age
int age = 0;
int step = 0;
int ticks = 0;
int idle = 0;
// HP that the created units had a second ago
int createdHitpoints = 0;

// One entry per player and object in createIDs
int createdUnits = 0;
int createdObjects = 0;

// If a tech was researched, one entry per player and tech
int techsDone = 0;
int buildingTechsDone = 0;

void put(string line = "") {
	xsWriteString(line);
}

int ageTech(int index = 0) {
	if (index == 1) return (101);
	if (index == 2) return (102);
	if (index == 3) return (103);
	return (104);
}

int slot(int player = 1, int index = 0) {
	return ((player - 1) * numCreate + index);
}

// Researches a tech that is ready, or with force also one that still misses a requirement.
// The third value of xsResearchTechnology has to be false for that, otherwise the game refuses it.
int research(int player = 1, int tech = 0, bool force = false) {
	int state = 0;
	state = xsGetTechState(tech, player);
	if (state == cTechStateReady) {
		if (xsResearchTechnology(tech, false, true, player)) return (1);
	} else if (force && state == cTechStateNotReady) {
		if (xsResearchTechnology(tech, true, false, player)) return (1);
		put("refused|" + player + "|" + tech + "|" + state);
	}
	return (0);
}

// The game crashes if a tech is researched twice, so this remembers what was done
int researchOnce(int player = 1, int tech = 0, int done = 0, int index = 0, bool force = false) {
	int count = 0;
	if (xsArrayGetInt(done, index) == 0) {
		count = research(player, tech, force);
		xsArraySetInt(done, index, count);
	}
	return (count);
}

int researchAll() {
	int count = 0;
	for (player = 1; <= numPlayers) {
		for (i = 0; < numTechs) {
			count = count + researchOnce(player, xsArrayGetInt(techIDs, i), techsDone, (player - 1) * numTechs + i, false);
		}
		// These are normally researched when the building is finished
		for (i = 0; < numBuildingTechs) {
			if (xsIsObjectAvailable(xsArrayGetInt(buildingTechBuildings, i), player)) {
				count = count + researchOnce(player, xsArrayGetInt(buildingTechs, i), buildingTechsDone, (player - 1) * numBuildingTechs + i, true);
			}
		}
	}
	return (count);
}

// First tries it like the other techs, and a second later with an effect if the player is still in the old age
void ageUp() {
	int state = 0;
	int count = 0;
	for (player = 1; <= numPlayers) {
		state = xsGetTechState(ageTech(age), player);
		if (ticks == 1) count = count + research(player, ageTech(age), true);
		if (ticks == 2 && state != cTechStateDone) {
			put("ageByEffect|" + player + "|" + age + "|" + state);
			xsEffectAmount(cModifyTech, ageTech(age), cAttrSetState, cAttributeResearch, player);
		}
		if (ticks == 3) put("age|" + player + "|" + age + "|" + state + "|" + xsPlayerAttribute(player, cAttributeCurrentAge));
	}
	if (ticks == 1) put("ageUp|" + age + "|" + count);
}

string attributes(int player = 1, int object = 0) {
	string line = "" + xsGetObjectAttribute(player, object, cHitpoints, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cLineOfSight, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cMovementSpeed, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cAttack, 4);
	line = line + "|" + xsGetObjectAttribute(player, object, cAttack, 3);
	line = line + "|" + xsGetObjectAttribute(player, object, cArmor, 4);
	line = line + "|" + xsGetObjectAttribute(player, object, cArmor, 3);
	line = line + "|" + xsGetObjectAttribute(player, object, cAttackReloadTime, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cMaxRange, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cFoodCost, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cWoodCost, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cGoldCost, 0);
	line = line + "|" + xsGetObjectAttribute(player, object, cStoneCost, 0);
	return (line);
}

void writeAge() {
	int object = 0;
	int tech = 0;
	int state = 0;
	for (player = 1; <= numPlayers) {
		for (i = 0; < numUnits) {
			object = xsArrayGetInt(unitIDs, i);
			if (xsIsObjectAvailable(object, player)) {
				put("unit|" + player + "|" + age + "|" + object + "|" + attributes(player, object));
				if (age == 3) put("unitName|" + player + "|" + object + "|" + xsGetObjectName(object, player, false));
			}
		}
		for (i = 0; < numTechs) {
			tech = xsArrayGetInt(techIDs, i);
			state = xsGetTechState(tech, player);
			put("tech|" + player + "|" + age + "|" + tech + "|" + state);
			if (age == 3 && state == cTechStateDone) put("techName|" + player + "|" + tech + "|" + xsGetTechName(tech, player, false));
		}
	}
}

// Every player has 50x100 tiles: units, then buildings, then water with docks and ships
vector place(int player = 1, int kind = 0, int index = 0) {
	int left = ((player - 1) % 4) * 50;
	int top = ((player - 1) / 4) * 100;
	int x = left + 3 + (index % 15) * 3;
	int y = top + 3 + (index / 15) * 3;
	if (kind == 1) {
		x = left + 5 + (index % 6) * 8;
		y = top + 28 + ((index / 6) % 6) * 7;
	}
	if (kind == 2) {
		x = left + 5 + (index % 8) * 6;
		y = top + 75 + ((index / 8) % 5) * 5;
	}
	return (xsVectorSet(0.5 + x, 0.5 + y, 0.0));
}

void createAll(int player = 1) {
	int object = 0;
	int kind = 0;
	int index = 0;
	int unit = 0;
	int createdAs = 0;
	int land = 0;
	int buildings = 0;
	int water = 0;
	for (i = 0; < numCreate) {
		object = xsArrayGetInt(createIDs, i);
		kind = xsArrayGetInt(createKinds, i);
		if (xsIsObjectAvailable(object, player)) {
			index = land;
			if (kind == 1) index = buildings;
			if (kind == 2) index = water;
			unit = xsCreateUnit(object, player, place(player, kind, index), false, false, false);
			if (kind == 0) land = land + 1;
			if (kind == 1) buildings = buildings + 1;
			if (kind == 2) water = water + 1;
			xsArraySetInt(createdUnits, slot(player, i), unit);
			createdAs = object;
			if (unit >= 0) createdAs = xsGetUnitObjectId(unit);
			xsArraySetInt(createdObjects, slot(player, i), createdAs);
			if (unit >= 0) xsArraySetFloat(createdHitpoints, slot(player, i), xsGetUnitHitpoints(unit));
			put("created|" + player + "|" + object + "|" + unit + "|" + createdAs);
		}
	}
}

// Allies don't attack each other, so no unit is lost in a fight. This comes after the stats are
// written, so that it can't change them.
void makePeace() {
	for (player = 1; <= numPlayers) {
		for (other = 1; <= numPlayers) {
			if (other != player) {
				if (xsGetDiplomacy(player, other) != cDiplomacyAlly) xsSetDiplomacy(player, other, cDiplomacyAlly, false);
			}
		}
	}
}

// Runs every second, to know when a unit was lost and if it was hurt before
void watchCreated() {
	int unit = 0;
	for (player = 1; <= numPlayers) {
		for (i = 0; < numCreate) {
			unit = xsArrayGetInt(createdUnits, slot(player, i));
			if (unit >= 0) {
				if (xsDoesUnitExist(unit)) {
					xsArraySetFloat(createdHitpoints, slot(player, i), xsGetUnitHitpoints(unit));
				} else {
					put("gone|" + player + "|" + xsArrayGetInt(createIDs, i) + "|" + ticks + "|" + xsArrayGetFloat(createdHitpoints, slot(player, i)));
					xsArraySetInt(createdUnits, slot(player, i), 0 - 1);
				}
			}
		}
	}
}

// Makes room for the trained units, but keeps the buildings
void removeCreated() {
	int unit = 0;
	for (player = 1; <= numPlayers) {
		for (i = 0; < numCreate) {
			unit = xsArrayGetInt(createdUnits, slot(player, i));
			if (unit >= 0 && xsArrayGetInt(createIsBuilding, i) == 0) xsRemoveUnit(unit);
		}
	}
}

// How many units each player lost to others. More than 0 means that a missing unit can have died in a fight.
void writeKilled() {
	for (player = 1; <= numPlayers) {
		put("killed|" + player + "|" + xsPlayerAttribute(player, cAttributeKilledByOthers));
	}
}

void prepareTraining() {
	int object = 0;
	for (player = 1; <= numPlayers) {
		for (resource = 0; <= 3) {
			xsSetPlayerAttribute(player, resource, 900000.0);
		}
		// Room for population and the limit of the game
		xsSetPlayerAttribute(player, 4, 500.0);
		xsSetPlayerAttribute(player, 32, 500.0);
		for (i = 0; < numTrain) {
			object = xsArrayGetInt(trainUnits, i);
			if (xsIsObjectAvailable(object, player)) {
				xsEffectAmount(cSetAttribute, object, cTrainTime, 1.0, player);
				// Also what it was upgraded to
				object = xsArrayGetInt(createdObjects, slot(player, xsArrayGetInt(trainUnitIndexes, i)));
				if (object >= 0) xsEffectAmount(cSetAttribute, object, cTrainTime, 1.0, player);
			}
		}
	}
}

// The unit of a train entry has the ID that it had before its upgrades, but it is counted by its new one
int countTrained(int player = 1, int index = 0) {
	int object = xsArrayGetInt(createdObjects, slot(player, xsArrayGetInt(trainUnitIndexes, index)));
	if (object < 0) return (0);
	return (xsGetObjectCount(player, object));
}

// One unit per building at a time, because computer players lose what waits in a queue.
// It is also tried for units that are not available, in case the game says that wrongly.
void trainRound(int turn = 0) {
	int object = 0;
	int building = 0;
	int before = 0;
	int queued = 0;
	for (player = 1; <= numPlayers) {
		for (i = 0; < numTrain) {
			object = xsArrayGetInt(trainUnits, i);
			building = xsArrayGetInt(createdUnits, slot(player, xsArrayGetInt(trainBuildingIndexes, i)));
			if (building >= 0 && xsArrayGetInt(trainRounds, i) == turn) {
				before = countTrained(player, i);
				queued = 0;
				if (xsTrainObject(building, object, 1)) queued = 1;
				put("queued|" + player + "|" + i + "|" + queued + "|" + before);
			}
		}
	}
}

void countAll(int pass = 0) {
	for (player = 1; <= numPlayers) {
		for (i = 0; < numTrain) {
			if (xsIsObjectAvailable(xsArrayGetInt(trainUnits, i), player)) {
				put("count|" + player + "|" + i + "|" + pass + "|" + countTrained(player, i));
			}
		}
	}
}

void next() {
	step = step + 1;
	ticks = 0;
	idle = 0;
}

// Runs once per second. Closing the file every time keeps what is there if the game crashes.
rule civbuilderUnitTest
	active
	minInterval 1
	maxInterval 1
{
	int count = 0;
	ticks = ticks + 1;
	if (step == 0) {
		fillData();
		createdUnits = xsArrayCreateInt(numPlayers * numCreate, 0 - 1, "civbuilderUnits");
		createdObjects = xsArrayCreateInt(numPlayers * numCreate, 0 - 1, "civbuilderObjects");
		techsDone = xsArrayCreateInt(numPlayers * numTechs, 0, "civbuilderTechsDone");
		buildingTechsDone = xsArrayCreateInt(numPlayers * numBuildingTechs, 0, "civbuilderBuildingTechsDone");
		createdHitpoints = xsArrayCreateFloat(numPlayers * numCreate, 0.0, "civbuilderHitpoints");
		xsCreateFile(false);
		put("test|" + testID());
		for (player = 1; <= numPlayers) {
			put("civ|" + player + "|" + xsGetPlayerCivilization(player) + "|" + xsGetPlayerCivName(player, true));
		}
		next();
	} else {
		xsCreateFile(true);
		if (step == 1) {
			if (age > 0 && ticks <= 3) {
				ageUp();
			} else {
				count = researchAll();
				put("researched|" + age + "|" + count);
				idle = idle + 1;
				if (count > 0) idle = 0;
				// Researching a tech can make others ready a moment later
				if (idle == 3 || ticks > 30) next();
			}
		} else if (step == 2) {
			writeAge();
			if (age < 3) {
				age = age + 1;
				step = 1;
				ticks = 0;
			} else {
				xsSendChat("Civbuilder test: all techs done, creating units");
				next();
			}
		} else if (step == 3) {
			if (ticks == 1) makePeace();
			createAll(ticks);
			if (ticks == numPlayers) next();
		} else if (step == 4) {
			watchCreated();
			if (ticks == 10) {
				removeCreated();
				prepareTraining();
				next();
			}
		} else if (step == 5) {
			if (ticks % 4 == 0) {
				trainRound(ticks / 4 - 1);
				if (ticks / 4 == numTrainRounds) next();
			}
		} else if (step == 6) {
			if (ticks == 30) countAll(1);
			if (ticks == 50) {
				countAll(2);
				writeKilled();
				put("done");
				xsSendChat("Civbuilder test: finished");
				next();
			}
		}
	}
	xsCloseFile();
	if (step == 7) xsDisableSelf();
}
