const fs = require("fs");
const os = require("os");
const path = require("path");
const { deleteOldMods, parseRetentionHours } = require("../process_mod/modFiles.ts");
const { generateModFilename } = require("../process_mod/modFilename.js");

describe("Deleting finished mods", () => {
	let dir;
	beforeEach(() => (dir = fs.mkdtempSync(path.join(os.tmpdir(), "mod-retention-"))));
	afterEach(() => fs.rmSync(dir, { recursive: true }));

	function addFile(name, ageHours) {
		const file = path.join(dir, name);
		fs.writeFileSync(file, "x");
		const time = Date.now() / 1000 - ageHours * 3600;
		fs.utimesSync(file, time, time);
		return name;
	}

	test("deletes only finished mods that are too old", async () => {
		const old = addFile("2026-12-20T10-00-00Z_a3f2_v1.16.0.zip", 25);
		const recent = addFile(generateModFilename(path.join(__dirname, "..")), 23);
		const others = ["README.md", "cleanup.sh", "my-backup.zip"].map((name) => addFile(name, 1000));
		fs.mkdirSync(path.join(dir, "123456789012345")); // Mod that is being created

		expect(await deleteOldMods(24, dir)).toEqual([old]);
		expect(fs.readdirSync(dir).sort()).toEqual([recent, ...others, "123456789012345"].sort());
	});

	test("matches the names of new mods", async () => {
		const name = addFile(generateModFilename(path.join(__dirname, "..")), 2);
		expect(await deleteOldMods(1.5, dir)).toEqual([name]);
	});

	test("reads the setting", () => {
		const error = jest.spyOn(console, "error").mockImplementation(() => {});
		expect([undefined, "", " ", "48", "0.5", "0"].map(parseRetentionHours)).toEqual([24, 24, 24, 48, 0.5, 0]);
		expect(error).not.toHaveBeenCalled();
		// Rather keep the mods than delete them by mistake
		expect(["off", "-1", "24h", "Infinity"].map(parseRetentionHours)).toEqual([0, 0, 0, 0]);
		expect(error).toHaveBeenCalledTimes(4);
		error.mockRestore();
	});
});
