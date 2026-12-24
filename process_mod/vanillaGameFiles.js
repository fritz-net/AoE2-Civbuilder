const fs = require("fs");
const path = require("path");

module.exports = {
	loadVanillaCivilizations,
	loadDatIds,
};

/** Entries of the game's civilizations.json, in the order of the civs in the dat (0 is Gaia) */
function loadVanillaCivilizations() {
	const file = path.join(__dirname, "../public/vanillaFiles/civilizations.json");
	return JSON.parse(fs.readFileSync(file, "utf8")).civilization_list;
}

/** IDs that create-data-mod gave the units and techs of each civ, written next to the data.json it got */
function loadDatIds(data_json) {
	const file = path.join(path.dirname(data_json), "techtree-ids.json");
	if (!fs.existsSync(file)) {
		throw new Error(`${file} is missing, create-data-mod has to run before the techtree is written`);
	}
	return JSON.parse(fs.readFileSync(file, "utf8")).civs ?? [];
}
