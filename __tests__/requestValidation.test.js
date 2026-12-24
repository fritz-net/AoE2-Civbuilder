const { isValidId, isValidPlayerNumber, normalizeFlagPalette, findCivsError, findDraftSettingsError } = require("../process_mod/requestValidation.js");
const { nameArr } = require("../process_mod/constants.js");
const { getModCivIDs, loadVanillaCivilizations } = require("../process_mod/vanillaGameFiles.js");
const { ModQueue } = require("../process_mod/modQueue.js");

describe("Request validation", () => {
	test("ids must be plain names", () => {
		for (const id of ["123456789012345", "1766530000000abc", "api-test-1766530000000"]) expect(isValidId(id)).toBe(true);
		for (const id of ["", ".", "a.b", "a/b", "a b", "a\n", "a".repeat(65), 5, null, undefined, ["a"], {}]) expect(isValidId(id)).toBe(false);
	});

	test("player numbers are 0 to 7, as number or string", () => {
		for (const player of [0, 7, "0", "7"]) expect(isValidPlayerNumber(player)).toBe(true);
		for (const player of [-1, 8, 1.5, "", "x", "10", null, undefined, [0], {}]) expect(isValidPlayerNumber(player)).toBe(false);
	});

	test("broken flag palettes are replaced by the default one", () => {
		const fallback = [3, 4, 5, 6, 7, 3, 3, 3];
		expect(normalizeFlagPalette([1, 2, "3", 4, 5, 6, 7, 8], false)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
		expect(normalizeFlagPalette([-1, 2, 3, 4, 5, 6, 7, 8], true)).toEqual([-1, 2, 3, 4, 5, 6, 7, 8]);
		expect(normalizeFlagPalette([-1, "x", 3, 4, 5, 6, 7, 8], true)).toEqual(fallback);
		expect(normalizeFlagPalette([-1, 2, 3, 4, 5, 6, 7, 8], false)).toEqual(fallback);
		expect(normalizeFlagPalette([999, 2, 3, 4, 5, 6, 7, 8], true)).toEqual(fallback);
		expect(normalizeFlagPalette(undefined, true)).toEqual(fallback);
	});

	test("a mod can replace every civ of the game", () => {
		const civs = loadVanillaCivilizations();
		expect(nameArr.map((name) => `/resources/civ_techtree/menu_techtree_${name}.png`)).toEqual(getModCivIDs().map((id) => civs[id].tech_tree_image_path));
		expect(findCivsError(Array(nameArr.length).fill({}))).toBeNull();
	});

	test("civs are limited in number and multipliers", () => {
		expect(findCivsError([{ bonuses: [[[1, 255], 2], [{ type: "custom" }]] }, {}])).toBeNull();
		expect(findCivsError([{ bonuses: [[[1, 256]]] }])).not.toBeNull();
		expect(findCivsError(Array(1000).fill({}))).not.toBeNull();
		expect(findCivsError([null])).not.toBeNull();
		expect(findCivsError({ length: 1 })).not.toBeNull();
	});

	test("draft settings are limited", () => {
		const settings = { num_players: "2", rounds: "4", allowed_rarities: "true,true,true,true,true" };
		expect(findDraftSettingsError(settings)).toBeNull();
		expect(findDraftSettingsError({ ...settings, num_players: "9" })).toMatch("num_players");
		expect(findDraftSettingsError({ ...settings, rounds: undefined })).toMatch("rounds");
		expect(findDraftSettingsError({ ...settings, bonuses_per_page: "100000" })).toMatch("bonuses_per_page");
	});
});

describe("Mod queue", () => {
	test("limits parallel tasks, runs all of them and refuses an id that is in use", async () => {
		const queue = new ModQueue(2, 1);
		const finish = [];
		const start = (id) => queue.run(id, () => new Promise((resolve) => finish.push(resolve)));

		const tasks = [start("a"), start("b"), start("c")];
		await expect(start("a")).rejects.toThrow("already being created");
		expect(finish.length).toBe(2);
		expect(queue.isFull()).toBe(true);

		finish[0]("first");
		expect(await tasks[0]).toBe("first");
		await new Promise(setImmediate);
		expect(finish.length).toBe(3);
		expect(queue.isFull()).toBe(false);

		finish.slice(1).forEach((resolve) => resolve());
		await Promise.all(tasks);
		expect(queue.running).toBe(0);
	});

	test("a failed task makes room for the next one", async () => {
		const queue = new ModQueue(1, 1);
		const failing = queue.run("a", async () => { throw new Error("broken"); });
		const waiting = queue.run("b", async () => "done");
		await expect(failing).rejects.toThrow("broken");
		expect(await waiting).toBe("done");
		expect(queue.running).toBe(0);
	});
});
