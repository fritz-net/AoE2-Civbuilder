/**
 * Compares what the game wrote during a test scenario with what makeScenario.ts expected.
 *
 * Usage: node mod_tests/compareResult.ts <expected.json> <result.xsdat> [more results]
 */
import * as fs from "node:fs";
import * as path from "node:path";
import { ATTRIBUTES } from "./makeScenario.ts";
import type { Expected } from "./makeScenario.ts";

export type Difference = { civ: string; text: string };

const AGE_NAMES = ["Dark Age", "Feudal Age", "Castle Age", "Imperial Age"];
const TECH_DONE = 3;

/** The file is a list of strings, each with its length in front */
export function readResult(data: Buffer): string[][] {
	const lines: string[] = [];
	for (let position = 0; position + 4 <= data.length; ) {
		const length = data.readUInt32LE(position);
		if (position + 4 + length > data.length) break; // The game stopped while it was writing
		// Some strings may end with a zero
		lines.push(data.toString("utf8", position + 4, position + 4 + length).replace(/\0+$/, ""));
		position += 4 + length;
	}
	return lines.map((line) => line.split("|"));
}

/** The game rounds costs and HP */
function isSame(index: number, actual: number, wanted: number): boolean {
	const isWhole = ["HP", "food cost", "wood cost", "gold cost", "stone cost"].includes(ATTRIBUTES[index]);
	return Math.abs(actual - wanted) <= (isWhole ? 1 : 0.02);
}

export function compareResult(expected: Expected, lines: string[][]): Difference[] {
	const testID = lines.find(([kind]) => kind === "test")?.[1];
	const scenario = expected.scenarios.find((scenario) => scenario.testID === testID && lines.some(([kind, player, civ]) => kind === "civ" && player === "1" && Number(civ) === scenario.players[0].civ));
	if (!scenario) throw new Error(`The result is from another test: ${testID ?? "no ID"}`);

	const differences: Difference[] = [];
	const add = (player: number, text: string) => differences.push({ civ: scenario.players[player - 1].name, text });
	const of = (kind: string, player: number) => lines.filter((line) => line[0] === kind && Number(line[1]) === player).map((line) => line.slice(2));
	const unitName = (id: number) => `${expected.unitNames[id]} (${id})`;
	const techName = (id: number) => `${expected.techNames[id]} (${id})`;

	if (lines.at(-1)?.[0] !== "done") {
		differences.push({ civ: "all", text: `the test stopped too early, its last line is ${lines.at(-1)?.join("|")}` });
	}

	for (const [index, { civ, ages }] of scenario.players.entries()) {
		const player = index + 1;
		const [[civID] = [], ] = of("civ", player);
		if (Number(civID) !== civ) {
			add(player, `is civ ${civID} in the game instead of ${civ}`);
			continue;
		}

		const units = of("unit", player);
		const techs = of("tech", player);
		let reached = true;
		for (const [age, { units: wantedUnits, techs: wantedTechs }] of ages.entries()) {
			const inAge = techs.filter(([line]) => Number(line) === age);
			if (!inAge.length) continue; // Stopped before
			const [[, state] = []] = of("age", player).filter(([line]) => Number(line) === age);
			if (age > 0 && Number(state) !== TECH_DONE) {
				add(player, `${AGE_NAMES[age]} was not reached (state ${state}), so nothing after it was compared`);
				reached = false;
				break;
			}
			const actualUnits = new Map(units.filter(([line]) => Number(line) === age).map(([, id, ...values]) => [Number(id), values.map(Number)]));
			for (const id of new Set([...actualUnits.keys(), ...Object.keys(wantedUnits).map(Number)])) {
				const actual = actualUnits.get(id);
				const wanted = wantedUnits[id];
				if (!actual) add(player, `${AGE_NAMES[age]}: ${unitName(id)} is not available`);
				else if (!wanted) add(player, `${AGE_NAMES[age]}: ${unitName(id)} is available, but shouldn't be`);
				else {
					for (const [i, value] of wanted.entries()) {
						if (value !== null && !isSame(i, actual[i], value)) add(player, `${AGE_NAMES[age]}: ${unitName(id)} has ${ATTRIBUTES[i]} ${actual[i]} instead of ${Number(value.toFixed(3))}`);
					}
				}
			}
			for (const [, id, state] of inAge) {
				const done = Number(state) === TECH_DONE;
				if (done !== wantedTechs.includes(Number(id))) add(player, `${AGE_NAMES[age]}: ${techName(Number(id))} ${done ? "is researched, but shouldn't be" : `can't be researched (state ${state})`}`);
			}
		}

		if (!reached) continue;

		const checkName = (label: string, stringID: number | undefined, name: string) => {
			const wanted = expected.strings[stringID ?? -1];
			if (!name) add(player, `${label} has no name`);
			else if (wanted !== undefined && name !== wanted) add(player, `${label} is called "${name}" instead of "${wanted}"`);
		};
		for (const [id, ...name] of of("unitName", player)) checkName(unitName(Number(id)), expected.unitStrings[civ][id], name.join("|"));
		for (const [id, ...name] of of("techName", player)) checkName(techName(Number(id)), expected.techStrings[id], name.join("|"));

		for (const [id, unit] of of("created", player)) {
			if (Number(unit) < 0) add(player, `${unitName(Number(id))} can't be created`);
		}
		for (const [id, seconds, hp] of of("gone", player)) {
			add(player, `${unitName(Number(id))} was created, but is gone ${seconds} seconds later (had ${hp} HP before)`);
		}
		const [[killed] = []] = of("killed", player);
		if (Number(killed) > 0) add(player, `${Number(killed)} units were killed by other players, so missing units can have died in a fight`);

		const counts = new Map(of("count", player).map(([entry, pass, count]) => [`${entry} ${pass}`, Number(count)]));
		for (const [entry, queued, before] of of("queued", player)) {
			const { building, unit } = scenario.train[Number(entry)];
			const label = `${unitName(unit)} at ${unitName(building)}`;
			// Everything is tried for all players
			if (!(unit in ages[ages.length - 1].units)) continue;
			const isAvailable = units.some(([age, id]) => Number(age) === ages.length - 1 && Number(id) === unit);
			const [first, second] = [counts.get(`${entry} 1`), counts.get(`${entry} 2`)];
			if (queued === "0") add(player, `${label} can't be trained`);
			else if (!isAvailable) add(player, `${label} can be trained, although it is not available`);
			else if (first !== undefined && Math.max(first, second ?? 0) <= Number(before)) add(player, `${label} was trained, but never appeared`);
			else if (first !== undefined && second !== undefined && second < first) add(player, `${label} was trained, but is gone later`);
		}
	}
	return differences;
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
	const [expectedFile, ...results] = process.argv.slice(2);
	if (!results.length) throw new Error("Usage: node mod_tests/compareResult.ts <expected.json> <result.xsdat> [more results]");
	const expected: Expected = JSON.parse(fs.readFileSync(expectedFile, "utf8"));
	for (const file of results) {
		const lines = readResult(fs.readFileSync(file));
		// The same difference in several civs is shown once
		const civs = new Map<string, string[]>();
		for (const { civ, text } of compareResult(expected, lines)) civs.set(text, [...(civs.get(text) ?? []), civ]);
		console.log(`${path.basename(file)}: ${lines.length} lines, ${civs.size} differences`);
		for (const [text, names] of civs) console.log(`  ${text}: ${names.join(", ")}`);
		if (civs.size) process.exitCode = 1;
	}
}
