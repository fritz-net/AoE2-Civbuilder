/**
 * Checks the civs of a finished mod without the game.
 *
 * Usage: node mod_tests/checkMod.ts <mod.zip>
 */
import { BUILDING_TYPE, Civ } from "./civ.ts";
import type { Dump, Unit } from "./civ.ts";
import { loadMod } from "./loadMod.ts";
import type { CustomUnit, Mod, ModCiv, TreeNode } from "./loadMod.ts";

export type Problem = { civ: string; check: "tree" | "button" | "graphic" | "value" | "custom unit"; text: string };

const MELEE = "4";
const PIERCE = "3";
/** Villagers build the second Town Center as another unit, and Spies are turned off for everything but Regicide */
const IGNORED_NODES = { Unit: [], Building: [109], Tech: [408] };

/** The tech tree has to show what the civ really has */
function checkTree(tree: TreeNode[], civ: Civ): string[] {
	return tree.flatMap((node) => {
		const { Name: name, "Node ID": id, "Use Type": type, "Node Status": status } = node;
		if ((IGNORED_NODES[type] as number[]).includes(id)) return [];
		const has = type === "Tech" ? civ.researched.has(id) : civ.hasUnit(id);
		const shown = status !== "NotAvailable";
		if (has === shown) return [];
		return [shown ? `${type} ${name} (${id}) is in the tech tree, but the civ can't get it` : `${type} ${name} (${id}) is greyed out in the tech tree, but the civ has it`];
	});
}

/** If tech needs other to be researched before, directly or through other techs */
function requires(dump: Dump, tech: number, other: number, seen = new Set<number>()): boolean {
	if (seen.has(tech)) return false;
	seen.add(tech);
	return dump.techs[tech].required.some((required) => required === other || requires(dump, required, other, seen));
}

/** Two things on the same button of a building: only one of them can be clicked */
function checkButtons(civ: Civ): string[] {
	const { dump } = civ;
	type Item = { label: string; tech?: number; nameID: number };
	const buttons = new Map<string, Item[]>();
	const add = (building: number, button: number, item: Item) => {
		// Villagers build from several menus that use the same buttons
		if (civ.units.get(building)?.type !== BUILDING_TYPE || !civ.available.has(building)) return;
		const key = `${civ.units.get(building)!.name} (${building}), button ${button}`;
		buttons.set(key, [...(buttons.get(key) ?? []), item]);
	};
	for (const unit of new Set([...civ.available].flatMap((id) => civ.units.get(id) ?? []))) {
		for (const { building, button } of unit.locations) add(building, button, { label: `unit ${unit.name} (${unit.id})`, nameID: unit.nameID });
	}
	for (const tech of civ.researched) {
		for (const { building, button } of dump.techs[tech].locations) add(building, button, { label: `tech ${dump.techs[tech].name} (${tech})`, tech, nameID: dump.techs[tech].nameID });
	}
	return [...buttons].flatMap(([place, items]) =>
		items.flatMap((item, i) =>
			items.slice(i + 1).flatMap((other) => {
				const inOrder = item.tech !== undefined && other.tech !== undefined && (requires(dump, item.tech, other.tech) || requires(dump, other.tech, item.tech));
				// Copies of the same unit, for example the Konnik of the Krepost
				const isCopy = item.tech === undefined && other.tech === undefined && item.nameID === other.nameID;
				return inOrder || isCopy ? [] : [`${place}: ${item.label} and ${other.label}`];
			})
		)
	);
}

const hasButton = ({ locations }: Unit) => locations.some(({ building, button }) => building >= 0 && button > 0);

/** Units that can be trained or built, and what they become. Without the ones that the game only uses internally, they have no name. */
export function trainable(civ: Civ): Unit[] {
	return [...new Set([...civ.available].flatMap((id) => civ.units.get(id) ?? []))].filter((unit) => hasButton(unit) && unit.nameID > 0);
}

/** A unit without a graphic is invisible, and one without a corpse is gone when it dies */
function checkGraphics(civ: Civ): string[] {
	const graphics = new Set(civ.dump.graphics);
	const { units, otherUnits } = civ.dump.civs[civ.id];
	const others = new Set(otherUnits);
	// Also the units that are upgraded later
	return units.flatMap((unit) => {
		if (!civ.hasUnit(unit.id) || !hasButton(unit)) return [];
		const problems = [];
		if (!graphics.has(unit.standingGraphic)) problems.push(`has no graphic (${unit.standingGraphic})`);
		if (unit.type !== BUILDING_TYPE && unit.speed > 0 && !graphics.has(unit.walkingGraphic)) problems.push(`has no walking graphic (${unit.walkingGraphic})`);
		if (unit.deadUnit >= 0 && !others.has(unit.deadUnit) && !civ.units.has(unit.deadUnit)) problems.push(`has a corpse that doesn't exist (${unit.deadUnit})`);
		return problems.map((text) => `${unit.name} (${unit.id}) ${text}`);
	});
}

function checkValues(units: Unit[]): string[] {
	return units.flatMap((unit) => {
		const problems = [];
		if (!(unit.hp > 0)) problems.push(`has ${unit.hp} HP`);
		if (unit.locations.some(({ time }) => !(time >= 0))) problems.push("has a negative train time");
		for (const { resource, amount, paid } of unit.costs) {
			if (paid && !(amount >= 0)) problems.push(`costs ${amount} of resource ${resource}`);
		}
		return problems.map((text) => `${unit.name} (${unit.id}) ${text}`);
	});
}

/** Has to match calculateEliteStats in src/frontend/app/composables/useCustomUU.ts, which the editor shows */
function eliteStats({ unitType = "infantry", health, attack, meleeArmor, pierceArmor, range }: CustomUnit) {
	const [healthFactor, moreAttack, moreMelee, morePierce, moreRange] = {
		infantry: [1.15, 2, 1, 0, 0],
		cavalry: [1.2, 2, 1, 1, 0],
		archer: [1.1, 1, 0, 1, 1],
		siege: [1.25, 3, 0, 1, range > 0 ? 1 : 0],
	}[unitType];
	return {
		health: Math.round(health * healthFactor),
		attack: attack + moreAttack,
		meleeArmor: meleeArmor + moreMelee,
		pierceArmor: pierceArmor + morePierce,
		range: range + moreRange,
	};
}

/** The values that the player entered for a custom unique unit have to be in the dat */
function checkCustomUnit({ customUnit, uniqueUnit, eliteUnit }: ModCiv, dump: Dump, civID: number): string[] {
	if (!customUnit) return [];
	return [false, true].flatMap((isElite) => {
		const wanted = isElite ? eliteStats(customUnit) : customUnit;
		const name = isElite ? `Elite ${customUnit.name}` : customUnit.name;
		const unit = dump.civs[civID].units.find(({ id }) => id === (isElite ? eliteUnit : uniqueUnit));
		if (!unit) return [`${name} is not in the dat`];
		const cost = (id: number) => unit.costs.find(({ resource, paid }) => paid && resource === id)?.amount ?? 0;
		const { food, wood, stone, gold } = customUnit.cost;
		const values: [string, number, number][] = [
			["HP", unit.hp, wanted.health],
			["melee armor", unit.armors[MELEE], wanted.meleeArmor],
			["pierce armor", unit.armors[PIERCE], wanted.pierceArmor],
			["reload time", unit.reload, customUnit.attackSpeed],
			["speed", unit.speed, customUnit.speed],
			["range", unit.range, wanted.range],
			["minimum range", unit.minRange, customUnit.minRange ?? 0],
			["line of sight", unit.lineOfSight, customUnit.lineOfSight ?? 5],
			["food cost", cost(0), food],
			["wood cost", cost(1), wood],
			["stone cost", cost(2), stone],
			["gold cost", cost(3), gold],
			["train time", unit.locations[0]?.time, customUnit.trainTime],
		];
		const bonuses = new Map<string, number>();
		for (const { class: armorClass, amount } of customUnit.attackBonuses ?? []) {
			const key = String(armorClass);
			bonuses.set(key, (bonuses.get(key) ?? 0) + (isElite ? Math.floor(amount * 1.5) : amount));
		}
		// Whether the attack is melee or pierce depends on the base unit, and a bonus can be on top of it
		const attackWithout = (armorClass: string) => (unit.attacks[armorClass] ?? 0) - (bonuses.get(armorClass) ?? 0);
		values.push(["attack", Math.max(attackWithout(MELEE), attackWithout(PIERCE)), wanted.attack]);
		for (const [armorClass, amount] of bonuses) {
			if (armorClass !== MELEE && armorClass !== PIERCE) values.push([`bonus against class ${armorClass}`, unit.attacks[armorClass] ?? 0, amount]);
		}
		return values.flatMap(([label, actual, value]) => (Math.abs(actual - value) < 0.001 ? [] : [`${name}: ${label} is ${actual} instead of ${value}`]));
	});
}

export function checkMod({ civs, dump }: Mod): Problem[] {
	return civs.flatMap((modCiv) => {
		const civ = new Civ(dump, modCiv.id).play();
		const units = trainable(civ);
		const problems = (check: Problem["check"], texts: string[]) => texts.map((text) => ({ civ: `${modCiv.name} (${modCiv.slot})`, check, text }));
		return [
			...problems("tree", checkTree(modCiv.tree, civ)),
			...problems("button", checkButtons(civ)),
			...problems("graphic", checkGraphics(civ)),
			...problems("value", checkValues(units)),
			...problems("custom unit", checkCustomUnit(modCiv, dump, modCiv.id)),
		];
	});
}

if (process.argv[1] && import.meta.filename === process.argv[1]) {
	const [file] = process.argv.slice(2);
	if (!file) throw new Error("Usage: node mod_tests/checkMod.ts <mod.zip>");
	const mod = loadMod(file);
	const problems = checkMod(mod);
	for (const { civ, check, text } of problems) console.log(`${civ}: ${check}: ${text}`);
	console.log(`${mod.civs.length} civs checked, ${problems.length} problems`);
	process.exitCode = problems.length ? 1 : 0;
}
