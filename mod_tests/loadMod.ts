/** Reads the zip of a finished mod, like /create returns it */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { inflateRawSync } from "node:zlib";
import type { Dump } from "./civ.ts";

export type TreeNode = {
	Name: string;
	"Node ID": number;
	"Use Type": "Unit" | "Tech" | "Building";
	"Node Status": "ResearchedCompleted" | "ResearchRequired" | "NotAvailable";
	"Building ID"?: number;
	"Trigger Tech ID"?: number;
};

export type CustomUnit = {
	name: string;
	health: number;
	attack: number;
	meleeArmor: number;
	pierceArmor: number;
	attackSpeed: number;
	speed: number;
	range: number;
	minRange?: number;
	lineOfSight?: number;
	unitType?: "infantry" | "cavalry" | "archer" | "siege";
	attackBonuses?: { class: number; amount: number }[];
	cost: { food: number; wood: number; stone: number; gold: number };
	trainTime: number;
};

export type ModCiv = {
	/** Index in the dat */
	id: number;
	/** Name in the game's files, like BRITONS */
	slot: string;
	/** Name that the player gave it */
	name: string;
	tree: TreeNode[];
	uniqueUnit?: number;
	eliteUnit?: number;
	customUnit?: CustomUnit;
};

export type Mod = { civs: ModCiv[]; dump: Dump; strings: Map<number, string> };

const DAT_FOLDER = "resources/_common/dat";
const STRINGS = "resources/en/strings/key-value/key-value-modded-strings-utf8.txt";

/** All files of a zip. Only what our mods use: no encryption and no ZIP64. */
export function readZip(zip: Buffer): Map<string, () => Buffer> {
	const files = new Map<string, () => Buffer>();
	const end = zip.lastIndexOf(Buffer.from("PK\x05\x06", "latin1"));
	if (end < 0) throw new Error("This is not a zip file");
	let entry = zip.readUInt32LE(end + 16);
	for (let left = zip.readUInt16LE(end + 10); left > 0; left--) {
		const method = zip.readUInt16LE(entry + 10);
		const size = zip.readUInt32LE(entry + 20);
		const nameLength = zip.readUInt16LE(entry + 28);
		const header = zip.readUInt32LE(entry + 42);
		files.set(zip.toString("utf8", entry + 46, entry + 46 + nameLength), () => {
			const start = header + 30 + zip.readUInt16LE(header + 26) + zip.readUInt16LE(header + 28);
			const data = zip.subarray(start, start + size);
			return method === 0 ? data : inflateRawSync(data);
		});
		entry += 46 + nameLength + zip.readUInt16LE(entry + 30) + zip.readUInt16LE(entry + 32);
	}
	return files;
}

/** Runs dump-civs, which has to be built first (modding/scripts/build.sh) */
export function dumpDat(dat: Buffer, civIDs: number[]): Dump {
	const tool = path.join(import.meta.dirname, "..", "modding", "build", "dump-civs");
	const folder = fs.mkdtempSync(path.join(os.tmpdir(), "civbuilder-dump-"));
	try {
		fs.writeFileSync(path.join(folder, "mod.dat"), dat);
		execFileSync(tool, [path.join(folder, "mod.dat"), path.join(folder, "dump.json"), ...civIDs.map(String)], { stdio: ["ignore", "ignore", "inherit"] });
		return JSON.parse(fs.readFileSync(path.join(folder, "dump.json"), "utf8"));
	} finally {
		fs.rmSync(folder, { recursive: true, force: true });
	}
}

export function loadMod(file: string): Mod {
	const mod = readZip(fs.readFileSync(file));
	const inner = (suffix: string) => {
		const name = [...mod.keys()].find((name) => name.endsWith(suffix));
		if (!name) throw new Error(`${file} has no *${suffix}`);
		return readZip(mod.get(name)!());
	};
	const data = inner("-data.zip");
	const read = (files: Map<string, () => Buffer>, name: string) => {
		const get = files.get(name);
		if (!get) throw new Error(`${file} has no ${name}`);
		return get();
	};
	const json = (files: Map<string, () => Buffer>, name: string) => JSON.parse(read(files, name).toString("utf8"));

	const input = json(mod, "data.json");
	const { civs: datIDs } = json(mod, "techtree-ids.json");
	const slots: { tech_tree_name: string }[] = json(data, `${DAT_FOLDER}/civilizations.json`).civilization_list;
	// In the order of the dat. After the civs of the mod come the game's own, which have no name in data.json.
	const trees = slots.flatMap(({ tech_tree_name: slot }, id) => (data.has(`${DAT_FOLDER}/CivTechTrees/${slot}.json`) ? [{ id, slot }] : []));
	if (trees.length < input.name.length) throw new Error(`${file} has ${input.name.length} civs, but only ${trees.length} tech trees`);
	const civs = trees.slice(0, input.name.length);

	const strings = read(inner("-ui.zip"), STRINGS).toString("utf8");
	return {
		civs: civs.map(({ id, slot }, i) => {
			const tree = json(data, `${DAT_FOLDER}/CivTechTrees/${slot}.json`);
			return {
				id,
				slot,
				name: input.name[i],
				tree: [...tree.civ_techs_buildings, ...tree.civ_techs_units],
				uniqueUnit: datIDs[i]?.uniqueUnit?.base.id,
				eliteUnit: datIDs[i]?.uniqueUnit?.elite.id,
				customUnit: input.custom_units?.[i] ?? undefined,
			};
		}),
		dump: dumpDat(read(data, `${DAT_FOLDER}/empires2_x2_p1.dat`), civs.map(({ id }) => id)),
		strings: new Map([...strings.matchAll(/^(\d+) +"(.*)"\r?$/gm)].map(([, id, text]) => [Number(id), text])),
	};
}
