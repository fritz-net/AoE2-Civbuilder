const { numBasicTechs, indexDictionary } = require("./constants.js");
const { normalizeDescription } = require("./civDataUtils.js");
const { loadVanillaPresets } = require("./vanillaGameFiles.js");
const { BONUS_INDEX } = require("../src/shared/bonusConstants.js");
const { upgradeTree } = require("../src/shared/civTree.js");
const { sanitizeButtonLayout } = require("../src/shared/buttonLayout.js");

module.exports = {
	extractBonusId,
	createModData,
	addVanillaCivs,
};

/**
 * Helper function to extract bonus ID from bonus data
 * Bonus data can be either a number (legacy) or [id, multiplier] (new UI)
 * @param {number|number[]} bonus - Either a number (legacy format) or [id, multiplier] array (new UI format)
 * @param {string} [context] - Optional context for error messages (e.g., "civ bonus", "unique unit")
 * @returns {number} - The bonus ID
 */
function extractBonusId(bonus, context) {
	const errorContext = context ? ` in ${context}` : '';
	if (Array.isArray(bonus)) {
		// Validate array has at least one element
		if (bonus.length === 0) {
			console.error(`Warning: Empty bonus array encountered${errorContext}`);
			return 0;
		}
		return bonus[0]; // Return the ID from [id, multiplier]
	}
	// Handle null/undefined
	if (bonus === null || bonus === undefined) {
		console.error(`Warning: Null or undefined bonus encountered${errorContext}`);
		return 0;
	}
	return bonus; // Return the number directly
}

// Turns civ presets into the config of create-data-mod
function createModData(civs, modifiers) {
	var mod_data = {};
	mod_data.name = [];
	mod_data.description = [];
	mod_data.techtree = [];
	mod_data.castletech = [];
	mod_data.imptech = [];
	mod_data.civ_bonus = [];
	mod_data.team_bonus = [];
	mod_data.architecture = [];
	mod_data.language = [];
	mod_data.wonder = [];
	mod_data.castle = [];
	mod_data.button_layout = [];
	// Custom unique unit per civ, null for civs with a regular one
	mod_data.custom_units = [];
	mod_data.modifiers = modifiers;
	mod_data.modifyDat = true;
	for (var i = 0; i < civs.length; i++) {
		// Name
		mod_data.name.push(civs[i]["alias"]);

		// Description - normalize to ensure it's always a string
		civs[i]["description"] = normalizeDescription(civs[i]["description"]);
		mod_data.description.push(civs[i]["description"]);

		// Wonder
		if (!civs[i]["wonder"]) {
			civs[i]["wonder"] = 0;
		}
		mod_data.wonder.push(civs[i]["wonder"]);

		// Castle
		if (!civs[i]["castle"]) {
			civs[i]["castle"] = 0;
		}
		mod_data.castle.push(civs[i]["castle"]);

		// Buttons the player has chosen
		mod_data.button_layout.push(sanitizeButtonLayout(civs[i]["button_layout"]));

		var player_techtree = [];
		for (var j = 0; j < numBasicTechs; j++) {
			player_techtree.push(0);
		}

		//Unique Unit
		const uniqueUnit = civs[i]["bonuses"]?.[BONUS_INDEX.UNIQUE_UNIT]?.[0];
		const customUnit = uniqueUnit?.type === "custom" ? uniqueUnit : null;
		mod_data.custom_units.push(customUnit);
		if (uniqueUnit !== undefined && !customUnit) {
			// Extract ID from bonus data (could be number or [id, multiplier])
			player_techtree[0] = extractBonusId(uniqueUnit, `unique unit for civ ${i}`);
		}

		//Castle Tech
		if (civs[i]["bonuses"] && civs[i]["bonuses"][BONUS_INDEX.CASTLE_TECH] && civs[i]["bonuses"][BONUS_INDEX.CASTLE_TECH].length != 0) {
			var castletechs = [];
			for (var j = 0; j < civs[i]["bonuses"][BONUS_INDEX.CASTLE_TECH].length; j++) {
				// Preserve the original entry so multipliers ([id, copies]) are kept for the C++ builder
				castletechs.push(civs[i]["bonuses"][BONUS_INDEX.CASTLE_TECH][j]);
			}
			mod_data.castletech.push(castletechs);
		} else {
			mod_data.castletech.push([0]);
		}

		//Imp Tech
		if (civs[i]["bonuses"] && civs[i]["bonuses"][BONUS_INDEX.IMPERIAL_TECH] && civs[i]["bonuses"][BONUS_INDEX.IMPERIAL_TECH].length != 0) {
			var imptechs = [];
			for (var j = 0; j < civs[i]["bonuses"][BONUS_INDEX.IMPERIAL_TECH].length; j++) {
				// Preserve [id, multiplier] tuples when provided
				imptechs.push(civs[i]["bonuses"][BONUS_INDEX.IMPERIAL_TECH][j]);
			}
			mod_data.imptech.push(imptechs);
		} else {
			mod_data.imptech.push([0]);
		}

		//Tech Tree
		const civTree = upgradeTree(civs[i]["tree"], civs[i]["bonuses"]?.[BONUS_INDEX.CIV]);
		if (civTree && Array.isArray(civTree)) {
			for (var j = 0; j < civTree.length; j++) {
				for (var k = 0; k < civTree[j].length; k++) {
					player_techtree[indexDictionary[j][civTree[j][k].toString()]] = 1;
				}
			}
		}
		mod_data.techtree.push(player_techtree);

		// Civ bonuses - these can be multiplier tuples too
		var civBonuses = [];
		if (civs[i]["bonuses"] && civs[i]["bonuses"][BONUS_INDEX.CIV] && Array.isArray(civs[i]["bonuses"][BONUS_INDEX.CIV])) {
			for (var j = 0; j < civs[i]["bonuses"][BONUS_INDEX.CIV].length; j++) {
				// Keep multiplier tuples intact (e.g. [id, copies]) so the C++ builder can multiply effects
				civBonuses.push(civs[i]["bonuses"][BONUS_INDEX.CIV][j]);
			}
		}
		mod_data.civ_bonus.push(civBonuses);
		
		if (civs[i]["bonuses"] && civs[i]["bonuses"][BONUS_INDEX.TEAM] && civs[i]["bonuses"][BONUS_INDEX.TEAM].length != 0) {
			var team_bonuses = [];
			for (var j = 0; j < civs[i]["bonuses"][BONUS_INDEX.TEAM].length; j++) {
				team_bonuses.push(civs[i]["bonuses"][BONUS_INDEX.TEAM][j]);
			}
			mod_data.team_bonus.push(team_bonuses);
		} else {
			mod_data.team_bonus.push([0]);
		}
		if (civs[i]["architecture"] === undefined) {
			mod_data.architecture.push(1);
		} else {
			mod_data.architecture.push(civs[i]["architecture"]);
		}
		if (civs[i]["language"] === undefined) {
			mod_data.language.push(0);
		} else {
			mod_data.language.push(civs[i]["language"]);
		}
	}
	return mod_data;
}

/**
 * Adds the game's own civs for the slots that the mod doesn't use. create-data-mod takes units, techs, bonuses and voices
 * away from every civ, so they need them back. Added civs have no name, their texts stay the game's.
 */
function addVanillaCivs(mod_data) {
	const used = mod_data.techtree.length;
	const vanilla = createModData(loadVanillaPresets(), mod_data.modifiers);
	// The game's own of a slot. Some presets have other voices, because there are no files for theirs.
	for (const key of ["language", "castle", "wonder"]) {
		vanilla[key] = vanilla.techtree.map((_, slot) => slot);
	}

	for (const key of ["techtree", "castletech", "imptech", "civ_bonus", "team_bonus", "architecture", "language", "castle", "wonder", "button_layout", "custom_units"]) {
		mod_data[key] ??= new Array(used).fill(null);
		mod_data[key].push(...vanilla[key].slice(used));
	}
}
