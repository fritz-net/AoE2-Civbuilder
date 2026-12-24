/**
 * Makes scenarios that test the civs of a mod in the game, eight at a time, and writes down what should happen.
 *
 * Usage: node mod_tests/makeScenario.ts <mod.zip> <output folder>
 */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as path from "node:path";
import { AGES, BUILDING_TYPE, Civ, isSetting } from "./civ.ts";
import type { Unit } from "./civ.ts";
import { trainable } from "./checkMod.ts";
import { loadMod } from "./loadMod.ts";
import type { Mod, ModCiv } from "./loadMod.ts";

/** Same order as attributes() in unitTest.xs */
export const ATTRIBUTES = ["HP", "line of sight", "speed", "melee attack", "pierce attack", "melee armor", "pierce armor", "reload time", "range", "food cost", "wood cost", "gold cost", "stone cost"];

export type ExpectedAge = {
	/** Unit ID to its attributes, null if the unit doesn't have the attribute */
	units: Record<string, (number | null)[]>;
	/** The techs that are researched, out of the ones with a button */
	techs: number[];
};
export type ExpectedPlayer = { civ: number; name: string; ages: ExpectedAge[] };
export type ExpectedScenario = { file: string; testID: string; players: ExpectedPlayer[]; train: { building: number; unit: number }[] };
export type Expected = {
	scenarios: ExpectedScenario[];
	unitNames: Record<string, string>;
	techNames: Record<string, string>;
	/** Names that the mod changes, by string ID */
	strings: Record<string, string>;
	/** String ID of the name of every unit that can be trained, per civ */
	unitStrings: Record<string, Record<string, number>>;
	techStrings: Record<string, number>;
};

const PLAYERS = 8;
/** Walls and gates are not placed like other buildings */
const NOT_CREATED_CLASSES = [27, 39];
/** The foundation of the Town Center, it turns into other units when it is finished */
const NOT_CREATED_UNITS = [621];
/** The Trade Workshop of Chronicles. No other civ can build it, but the techs for its units and techs are researched for all of them. */
const TRADE_WORKSHOP = 2172;
/** Spies depend on the game mode */
const IGNORED_TECHS = [408];

function getAttributes(unit: Unit): (number | null)[] {
	const cost = (id: number) => unit.costs.find(({ resource, paid }) => paid && resource === id)?.amount ?? null;
	const values = [unit.hp, unit.lineOfSight, unit.speed, unit.attacks["4"], unit.attacks["3"], unit.armors["4"], unit.armors["3"], unit.reload, unit.range, cost(0), cost(1), cost(3), cost(2)];
	return values.map((value) => value ?? null);
}

/** An XS function that fills the arrays, because XS can't write them as literals */
function writeData(testID: string, numPlayers: number, numbers: Record<string, number>, arrays: Record<string, number[]>): string {
	const names = Object.keys(arrays);
	return [
		`string testID() {\n\treturn ("${testID}");\n}`,
		`const int numPlayers = ${numPlayers};`,
		...Object.entries(numbers).map(([name, value]) => `const int ${name} = ${value};`),
		...names.map((name) => `int ${name} = 0;`),
		...names.map((name) => `void fill_${name}() {\n${arrays[name].map((value, i) => `\txsArraySetInt(${name}, ${i}, ${value});`).join("\n")}\n}`),
		"void fillData() {",
		// An array can't be empty
		...names.map((name) => `\t${name} = xsArrayCreateInt(${Math.max(arrays[name].length, 1)}, 0, "civbuilder_${name}");\n\tfill_${name}();`),
		"}",
	].join("\n");
}

const isTradeWorkshop = ({ building }: { building: number }) => building === TRADE_WORKSHOP;
const unique = (ids: number[]) => [...new Set(ids)].sort((a, b) => a - b);

export function makeTest({ dump }: Mod, civs: ModCiv[], file: string, template: string, testID: string): { script: string; expected: ExpectedScenario } {
	const players = civs.map(({ id, name }) => {
		const ages = Object.values(AGES).map((age) => new Civ(dump, id).play(age));
		const buttons = new Set(ages.flatMap((age) => trainable(age)));
		const ids = unique(ages.flatMap((age) => [...age.available].filter((id) => {
			const unit = age.units.get(id);
			return unit && buttons.has(unit) && !unit.locations.every(isTradeWorkshop);
		})));
		return { id, name, ages, ids };
	});
	const civIDs = new Set(civs.map(({ id }) => id));
	// Also units and techs that only one of the players should have, to notice if another one has them
	const units = unique(players.flatMap(({ ids }) => ids));
	const techs = [...dump.techs.entries()].flatMap(([id, { civ, locations, name }]) =>
		!locations.every(isTradeWorkshop) && !isSetting(dump, id) && !IGNORED_TECHS.includes(id) && !Object.values(AGES).includes(id) && (civ === -1 || civIDs.has(civ)) && !name.includes("[FTT]") ? [id] : []
	);

	const all = new Map(dump.civs[civs[0].id].units.map((unit) => [unit.id, unit]));
	const isBuilding = (id: number) => all.get(id)?.type === BUILDING_TYPE;
	const created = units.filter((id) => all.has(id) && !NOT_CREATED_CLASSES.includes(all.get(id)!.class) && !NOT_CREATED_UNITS.includes(id));
	const train = [...new Set(players.flatMap(({ ages }) => ages.flatMap((age) => units.flatMap((unit) => (age.available.has(unit) ? (age.units.get(unit)?.locations ?? []).map(({ building }) => `${building} ${unit}`) : [])))))]
		.map((pair) => pair.split(" ").map(Number))
		.map(([building, unit]) => ({ building, unit }))
		.filter(({ building, unit }) => created.includes(building) && created.includes(unit) && isBuilding(building) && !isBuilding(unit));
	// Which one of the units at the same building it is
	const trainRounds = train.map(({ building }, i) => train.slice(0, i).filter((other) => other.building === building).length);
	const buildingTechs = units.filter((id) => isBuilding(id) && (all.get(id)!.tech ?? -1) >= 0);

	const data = writeData(
		testID,
		civs.length,
		{ numUnits: units.length, numTechs: techs.length, numCreate: created.length, numTrain: train.length, numTrainRounds: Math.max(0, ...trainRounds) + 1, numBuildingTechs: buildingTechs.length },
		{
			unitIDs: units,
			techIDs: techs,
			buildingTechBuildings: buildingTechs,
			buildingTechs: buildingTechs.map((id) => all.get(id)!.tech!),
			createIDs: created,
			// Where they are placed, see place() in the script
			createKinds: created.map((id) => (all.get(id)!.onLand === false ? 2 : isBuilding(id) ? 1 : 0)),
			createIsBuilding: created.map((id) => (isBuilding(id) ? 1 : 0)),
			trainRounds,
			trainUnits: train.map(({ unit }) => unit),
			trainUnitIndexes: train.map(({ unit }) => created.indexOf(unit)),
			trainBuildingIndexes: train.map(({ building }) => created.indexOf(building)),
		}
	);
	// The scenario editor can't parse comments in a script call
	const script = template.replace("/*DATA*/", () => data).replace(/^\s*\/\/.*\n/gm, "");
	const listed = new Set(techs);
	return {
		script,
		expected: {
			file,
			testID,
			train,
			players: players.map(({ id, name, ages }) => ({
				civ: id,
				name,
				ages: ages.map((age) => ({
					units: Object.fromEntries(units.filter((unit) => age.available.has(unit) && !age.isHiddenFromScripts(unit)).map((unit) => [unit, getAttributes(age.units.get(unit)!)])),
					techs: [...age.researched].filter((tech) => listed.has(tech)),
				})),
			})),
		},
	};
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
	const [file, folder] = process.argv.slice(2);
	if (!folder) throw new Error("Usage: node mod_tests/makeScenario.ts <mod.zip> <output folder>");
	const mod = loadMod(file);
	const template = fs.readFileSync(path.join(import.meta.dirname, "unitTest.xs"), "utf8");
	const { civilization_list: slots } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "..", "public", "vanillaFiles", "civilizations.json"), "utf8"));
	const testID = `${path.basename(file, ".zip")} ${new Date().toISOString()}`;
	fs.mkdirSync(folder, { recursive: true });

	const scenarios: ExpectedScenario[] = [];
	for (let first = 0; first < mod.civs.length; first += PLAYERS) {
		const civs = mod.civs.slice(first, first + PLAYERS);
		const name = `civbuilder-test-${scenarios.length + 1}`;
		const { script, expected } = makeTest(mod, civs, name, template, testID);
		const scriptFile = path.join(folder, `${name}.xs`);
		fs.writeFileSync(scriptFile, script);
		execFileSync(process.env.PYTHON ?? "python3", [path.join(import.meta.dirname, "makeScenario.py"), scriptFile, path.join(folder, `${name}.aoe2scenario`), ...civs.map(({ id }) => slots[id].data_name)], { stdio: "inherit" });
		scenarios.push(expected);
	}

	const units = new Map(mod.civs.flatMap(({ id }) => mod.dump.civs[id].units.map((unit) => [unit.id, unit])));
	const expected: Expected = {
		scenarios,
		unitNames: Object.fromEntries([...units].map(([id, { name }]) => [id, name])),
		techNames: Object.fromEntries(mod.dump.techs.map(({ name }, id) => [id, name])),
		strings: Object.fromEntries(mod.strings),
		unitStrings: Object.fromEntries(
			mod.civs.map(({ id }) => {
				const civ = new Civ(mod.dump, id).play();
				return [id, Object.fromEntries([...civ.available].flatMap((unit) => (civ.units.has(unit) ? [[unit, civ.units.get(unit)!.nameID]] : [])))];
			})
		),
		techStrings: Object.fromEntries(mod.dump.techs.map(({ nameID }, id) => [id, nameID])),
	};
	fs.writeFileSync(path.join(folder, "expected.json"), JSON.stringify(expected));
	console.log(`${scenarios.length} scenarios for ${mod.civs.length} civs in ${folder}`);
}
