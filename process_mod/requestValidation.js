/**
 * Checks for values that come from requests or socket messages.
 */
const { nameArr, colours } = require("./constants.js");

const DEFAULT_FLAG_PALETTE = [3, 4, 5, 6, 7, 3, 3, 3];
const MAX_PLAYERS = 8;
const MAX_MULTIPLIER = 255; // Same as in BonusSelectorGrid.vue

/** Mod and draft ids are used as file names */
function isValidId(id) {
	return typeof id === "string" && /^[\w-]{1,64}$/.test(id);
}

/** The old UI sends the player number as string */
function isValidPlayerNumber(playerNumber) {
	return ["number", "string"].includes(typeof playerNumber) && /^\d$/.test(playerNumber) && playerNumber < MAX_PLAYERS;
}

/**
 * Returns the palette as numbers, or the default palette if it is missing or broken.
 * -1 as first value stands for a vanilla flag.
 */
function normalizeFlagPalette(palette, allowVanilla) {
	if (!Array.isArray(palette) || palette.length < 8) return DEFAULT_FLAG_PALETTE;
	const values = palette.slice(0, 8).map((value) => (typeof value === "string" ? parseInt(value, 10) : value));
	if (!values.every(Number.isInteger)) return DEFAULT_FLAG_PALETTE;
	if (allowVanilla && values[0] === -1) return values;
	return values.slice(0, 5).every((value) => colours[value]) ? values : DEFAULT_FLAG_PALETTE;
}

/** Returns an error message, or null if the civs can be processed */
function findCivsError(civs) {
	if (!Array.isArray(civs) || civs.length > nameArr.length) {
		return `presets must be an array of at most ${nameArr.length} civs`;
	}
	for (const civ of civs) {
		if (!civ || typeof civ !== "object") return "Invalid civ";
		for (const cards of Array.isArray(civ.bonuses) ? civ.bonuses : []) {
			for (const card of Array.isArray(cards) ? cards : []) {
				if (Array.isArray(card) && card[1] > MAX_MULTIPLIER) return `Bonuses can be used at most ${MAX_MULTIPLIER} times`;
			}
		}
	}
	return null;
}

/** Limits of the numeric draft settings, a bit wider than in the UIs */
const draftLimits = {
	num_players: [1, MAX_PLAYERS],
	rounds: [1, 20],
	timer_duration: [1, 3600],
	cards_per_roll: [1, 100],
	bonuses_per_page: [1, 400],
};

/** Returns an error message, or null if the draft can be created. Only the number of players and the rounds are required. */
function findDraftSettingsError(body) {
	if (typeof body.allowed_rarities !== "string") return "Missing allowed_rarities";
	for (const [name, [min, max]] of Object.entries(draftLimits)) {
		if (!body[name] && name !== "num_players" && name !== "rounds") continue;
		const value = parseInt(body[name], 10);
		if (!(value >= min && value <= max)) return `${name} must be between ${min} and ${max}`;
	}
	return null;
}

module.exports = { isValidId, isValidPlayerNumber, normalizeFlagPalette, findCivsError, findDraftSettingsError };
