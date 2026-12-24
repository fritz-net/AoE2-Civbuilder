const fs = require("fs");
const { iconids } = require("./constants.js");
const { loadVanillaCivilizations, getModCivIDs, loadDatIds } = require("./vanillaGameFiles.js");

module.exports = {
	createCivilizationsJson,
};

// Same order as the architectures of the website, which start at 1
const hud_styles = ["CivWest", "CivWest", "CivAsia", "CivOrie", "CivMeso", "CivMedi", "CivOrie", "CivSlav", "CivAfri", "CivSeas", "CivNomad", "CivAnde", "CivNord"];

/** Patch the civs of the mod into the game's civilizations.json. Has to run after create-data-mod. */
function createCivilizationsJson(data_json, civilizations_json) {
	const civ = JSON.parse(fs.readFileSync(data_json, "utf8"));
	const datIds = loadDatIds(data_json);
	const civilizations = loadVanillaCivilizations();
	const civIDs = getModCivIDs();
	const unitLines = new Map(civilizations.map((civilization) => [civilization.unique_unit_id, civilization.unique_unit_line]));

	for (let i = 0; i < civ.techtree.length; i++) {
		const civilization = civilizations[civIDs[i]];
		const { uniqueUnit, castletech, imptech } = datIds[i] ?? {};

		// Civs without a name are the game's own
		if (i < civ.name.length) {
			civilization.hud_style = hud_styles[civ.architecture[i] - 1] ?? civilization.hud_style;
		}

		// A custom unique unit uses the icon of the unit it is based on
		const icon = civ.custom_units?.[i] ? uniqueUnit && String(uniqueUnit.base.icon).padStart(3, "0") : iconids[civ.techtree[i][0]];
		if (icon !== undefined) {
			civilization.unique_unit_image_paths = [`/resources/uniticons/${icon}_50730.png`];
		}
		if (uniqueUnit) {
			const name = uniqueUnit.base.nameStringID;
			civilization.unique_unit_id = uniqueUnit.base.id;
			civilization.elite_unique_unit_id = uniqueUnit.elite.id;
			civilization.unique_unit_upgrade_id = uniqueUnit.eliteTech;
			// Units that are created for the mod have no line in the game, so the civ keeps its old one
			civilization.unique_unit_line = unitLines.get(uniqueUnit.base.id) ?? civilization.unique_unit_line;
			civilization.unique_unit_string_ids = [{ name, description: name + 21000 }];
		}
		if (castletech?.length) {
			civilization.unique_tech_id_1 = castletech[0].id;
		}
		if (imptech?.length) {
			civilization.unique_tech_id_2 = imptech[0].id;
		}
	}

	fs.writeFileSync(civilizations_json, JSON.stringify({ civilization_list: civilizations }, null, 2));
}
