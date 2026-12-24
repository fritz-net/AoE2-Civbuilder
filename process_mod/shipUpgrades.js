const { indexDictionary } = require("./constants.js");

// Medium and Heavy Warships upgrade three ships at once, but a civ may go without some of them. The game's text names all three.
const SHIP_UPGRADES = [
	{
		tech: 34,
		ships: [
			{ id: 21, name: "War Galley", from: "Galleys" },
			{ id: 529, name: "Fire Ship", from: "Fire Galleys" },
			{ id: 2627, name: "War Hulk", from: "Hulks" },
		],
	},
	{
		tech: 35,
		ships: [
			{ id: 442, name: "Galleon", from: "War Galleys" },
			{ id: 532, name: "Fast Fire Ship", from: "Fire Ships" },
			{ id: 2628, name: "Carrack", from: "War Hulks" },
		],
	},
];
const TECH_NAMES = { 34: "Medium Warships", 35: "Heavy Warships" };

// Every combination of ships has its own text. The game ignores strings of a mod with an ID it doesn't have itself, so these are IDs of
// campaign texts where the ID and the ID + 20000 (tooltip) exist. Has to match describeShipUpgrades in modding/civbuilder.cpp.
const FIRST_STRING_ID = 44419;
const getStringID = (tier, combination) => FIRST_STRING_ID + tier * 8 + combination;

/** Joins names like "Galleon, Fast Fire Ship and Carrack" */
function list(names) {
	return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function describe(tech, ships) {
	if (!ships.length) {
		return [`Research ${TECH_NAMES[tech]}`, `Research <b>${TECH_NAMES[tech]}<b> (<cost>) \\nRequired for other ships and techs.`];
	}
	const names = list(ships.map(({ name }) => name));
	const plural = list(ships.map(({ name }) => `${name}s`));
	return [
		`Upgrade to ${names}`,
		`Upgrade to <b>${names}<b> (<cost>) \\nUpgrades ${list(ships.map(({ from }) => from))}. Lets you build ${plural}, which are stronger and better armored.`,
	];
}

/** The lines of the string file for all combinations except the full one, which keeps the text of the game */
function shipUpgradeStrings() {
	return SHIP_UPGRADES.flatMap(({ tech, ships }, tier) =>
		Array.from({ length: 7 }, (_, combination) => {
			const [text, tooltip] = describe(tech, ships.filter((_, bit) => combination & (1 << bit)));
			const id = getStringID(tier, combination);
			return `${id} "${text}"\n${id + 20000} "${tooltip}"\n`;
		})
	).join("");
}

/**
 * What differs from the game for a civ: [{ tech, helpStringID }], or [{ tech, isUnused: true }] if the tech upgrades nothing.
 * Heavy Warships need the Medium Warships, and Dragon Ships need the Heavy Warships.
 */
function getShipUpgradeChanges(techtree, hasDragonShip) {
	const combinations = SHIP_UPGRADES.map(({ ships }) =>
		ships.reduce((sum, { id }, bit) => sum + (techtree[indexDictionary[0][id]] == 1 ? 1 << bit : 0), 0)
	);
	return SHIP_UPGRADES.flatMap(({ tech }, tier) => {
		if (!hasDragonShip && combinations.slice(tier).every((combination) => combination === 0)) {
			return [{ tech, isUnused: true }];
		}
		return combinations[tier] === 7 ? [] : [{ tech, helpStringID: getStringID(tier, combinations[tier]) + 99000 }];
	});
}

module.exports = { shipUpgradeStrings, getShipUpgradeChanges };
