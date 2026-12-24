const fs = require("fs");
const path = require("path");

module.exports = {
	loadVanillaCivilizations,
	getModCivIDs,
	loadVanillaPresets,
	loadDatIds,
};

/** Entries of the game's civilizations.json, in the order of the civs in the dat (0 is Gaia) */
function loadVanillaCivilizations() {
	const file = path.join(__dirname, "../public/vanillaFiles/civilizations.json");
	return JSON.parse(fs.readFileSync(file, "utf8")).civilization_list;
}

/**
 * IDs in the dat of the civs that a mod can replace, in the order of the civs of the mod.
 * The game crashes if the Chronicles civs are changed or moved, so they are skipped.
 * Has to match getCivID in modding/helpers.cpp.
 */
function getModCivIDs() {
	return loadVanillaCivilizations().flatMap((civ, id) => (id === 0 || civ.era === "antiquity" ? [] : [id]));
}

/** Civ presets of the game's own civs, in the order of the civs of the mod */
function loadVanillaPresets() {
	const civilizations = loadVanillaCivilizations();
	return getModCivIDs().map((id) => {
		const name = civilizations[id].internal_name;
		const file = `${name === "Indians" ? "Hindustanis" : name}.json`;
		return JSON.parse(fs.readFileSync(path.join(__dirname, "../public/vanillaFiles/vanillaCivs/VanillaJson", file), "utf8"));
	});
}

/** IDs that create-data-mod gave the units and techs of each civ, written next to the data.json it got */
function loadDatIds(data_json) {
	const file = path.join(path.dirname(data_json), "techtree-ids.json");
	if (!fs.existsSync(file)) {
		throw new Error(`${file} is missing, create-data-mod has to run before the techtree is written`);
	}
	return JSON.parse(fs.readFileSync(file, "utf8")).civs ?? [];
}
