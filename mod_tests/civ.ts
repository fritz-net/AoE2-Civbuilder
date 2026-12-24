/**
 * Plays through the techs of a civ in a dat file, like the game does, to find out what the civ can train and
 * research and which stats its units end up with. This doesn't use any code of create-data-mod, so that a mistake
 * there isn't repeated here.
 *
 * Node runs this file directly (type stripping), so only use erasable TypeScript syntax.
 */
export type Location = { building: number; button: number; time: number };
export type Cost = { resource: number; amount: number; paid: boolean };

export type Unit = {
	id: number;
	name: string;
	type: number;
	class: number;
	enabled: boolean;
	nameID: number;
	icon: number;
	standingGraphic: number;
	walkingGraphic: number;
	attackGraphic: number;
	dyingGraphic: number;
	deadUnit: number;
	hp: number;
	lineOfSight: number;
	speed: number;
	workRate: number;
	attacks: Record<string, number>;
	armors: Record<string, number>;
	range: number;
	minRange: number;
	reload: number;
	costs: Cost[];
	locations: Location[];
	/** False for ships and docks */
	onLand?: boolean;
	/** Only buildings: researched when the building is finished */
	tech?: number;
};

export type Tech = {
	name: string;
	civ: number;
	requiredCount: number;
	required: number[];
	effect: number;
	nameID: number;
	icon: number;
	costs: Cost[];
	locations: Location[];
};

/** [type, A, B, C, D] */
export type Command = [number, number, number, number, number];

/** The output of modding/dump-civs.cpp */
export type Dump = {
	techs: Tech[];
	effects: Command[][];
	graphics: number[];
	civs: Record<string, { name: string; techTreeEffect: number; teamBonusEffect: number; units: Unit[]; otherUnits: number[] }>;
};

export const BUILDING_TYPE = 80;
export const AGES = { dark: 104, feudal: 101, castle: 102, imperial: 103 };

/** Unit attributes that are numbers with the same name in Unit */
const NUMBER_ATTRIBUTES: Record<number, "hp" | "lineOfSight" | "speed" | "reload" | "range" | "workRate" | "minRange" | "icon" | "nameID" | "deadUnit" | "standingGraphic"> = {
	0: "hp",
	1: "lineOfSight",
	5: "speed",
	10: "reload",
	12: "range",
	13: "workRate",
	20: "minRange",
	25: "icon",
	50: "nameID",
	57: "deadUnit",
	71: "standingGraphic",
};
const ATTRIBUTE_ARMOR = 8;
const ATTRIBUTE_ATTACK = 9;
const ATTRIBUTE_TRAIN_LOCATION = 42;
const ATTRIBUTE_TRAIN_BUTTON = 43;
const ATTRIBUTE_ALL_COSTS = 100;
const ATTRIBUTE_TRAIN_TIME = 101;
/** Attribute 103 to 106: cost in food, wood, gold and stone */
const COST_RESOURCES: Record<number, number> = { 103: 0, 104: 1, 105: 3, 106: 2 };
const ATTRIBUTE_TRAIN_INDEX = 158;

type Operation = "set" | "add" | "multiply";
/** Effect commands that change unit attributes. 10 to 16 are for the whole team, which includes the civ itself. */
/** Techs that disable each other are settings, like the wood share of the Market. The ones of the Market stay ready in the game after they are researched, so they can't be compared. */
export function isSetting(dump: Dump, tech: number): boolean {
	const disables = (id: number) => (dump.effects[dump.techs[id]?.effect] ?? []).filter(([type]) => type === COMMAND_DISABLE_TECH).map((command) => command[4]);
	return disables(tech).some((other) => other !== tech && disables(other).includes(tech));
}

const ATTRIBUTE_COMMANDS: Record<number, Operation> = { 0: "set", 4: "add", 5: "multiply", 10: "set", 14: "add", 15: "multiply" };
const COMMAND_ENABLE_UNIT = [2, 12];
const COMMAND_UPGRADE_UNIT = [3, 13];
const COMMAND_MODIFY_TECH = [8, 18];
const COMMAND_TECH_COST = 101;
const COMMAND_DISABLE_TECH = 102;
const TECH_ATTRIBUTE_STATE = 12;

function calculate(operation: Operation, current: number, value: number): number {
	if (operation === "set") return value;
	return operation === "add" ? current + value : current * value;
}

/** Attack and armor values hold the class too. A negative value means a negative amount, not a negative class. */
function changeClass(classes: Record<string, number>, operation: Operation, value: number): void {
	const encoded = Math.abs(Math.trunc(value));
	const type = String(encoded >> 8);
	const amount = Math.sign(value) * (encoded & 255);
	if (type in classes) {
		classes[type] = operation === "multiply" ? Math.trunc((classes[type] * amount) / 100) : calculate(operation, classes[type], amount);
	}
}

export class Civ {
	readonly id: number;
	readonly dump: Dump;
	/** Units as they are now. An upgraded unit is replaced by the unit that it became. */
	readonly units = new Map<number, Unit>();
	/** Units that can be trained or built, by their first ID: an upgraded Archer stays 4 */
	readonly available = new Set<number>();
	/** Unit ID to the units that are upgraded to it */
	private readonly upgradedFrom = new Map<number, Set<number>>();
	/** Techs in the order they were researched */
	readonly researched = new Set<number>();
	readonly disabled = new Set<number>();
	private readonly allowed = new Set<number>();
	private readonly freed = new Set<number>();
	private readonly trainIndex = new Map<number, number>();

	constructor(dump: Dump, id: number) {
		this.dump = dump;
		this.id = id;
		const civ = dump.civs[id];
		for (const unit of civ.units) {
			this.units.set(unit.id, structuredClone(unit));
			if (unit.enabled) this.available.add(unit.id);
		}
		// A tech that the civ is allowed to have stays, even if another effect disables it for everyone
		for (const effect of [civ.techTreeEffect, civ.teamBonusEffect]) {
			for (const [type, a, b, , d] of dump.effects[effect] ?? []) {
				if (COMMAND_MODIFY_TECH.includes(type) && b === TECH_ATTRIBUTE_STATE && d === 1) this.allowed.add(a);
			}
		}
		this.applyEffect(civ.techTreeEffect);
		this.applyEffect(civ.teamBonusEffect);
	}

	/**
	 * Researches everything that is possible.
	 * @param age last age that is researched
	 * @param canResearch leaves out techs, for example the ones that cost something
	 */
	play(age: number = AGES.imperial, canResearch: (tech: Tech, id: number) => boolean = () => true): this {
		const ages = Object.values(AGES);
		const later = new Set(ages.slice(ages.indexOf(age) + 1));
		let changed = true;
		while (changed) {
			changed = false;
			// Techs without requirements come before the first building, for example the one of the Pastures that disables Farms
			for (const [id, tech] of this.dump.techs.entries()) {
				if (!later.has(id) && this.isAllowed(id) && this.isReady(id) && canResearch(tech, id)) {
					this.research(id);
					changed = true;
				}
			}
			for (const id of [...this.available]) {
				const { type, tech = -1 } = this.units.get(id) ?? {};
				if (type === BUILDING_TYPE && tech >= 0 && !later.has(tech) && this.isAllowed(tech)) {
					this.research(tech);
					changed = true;
				}
			}
		}
		return this;
	}

	/** If the civ has a unit at some point, directly or as an upgrade */
	hasUnit(id: number, seen = new Set<number>()): boolean {
		if (this.available.has(id)) return true;
		if (seen.has(id)) return false;
		seen.add(id);
		return [...(this.upgradedFrom.get(id) ?? [])].some((from) => this.hasUnit(from, seen));
	}

	/**
	 * The scripts of the game don't call a unit available any more after another one, that the civ doesn't have, was upgraded to it.
	 * Its button still works. This happens to the Knight, because the mod upgrades the Feudal Knight to it together with Cavalier.
	 */
	isHiddenFromScripts(id: number): boolean {
		return [...(this.upgradedFrom.get(id) ?? [])].some((from) => !this.available.has(from));
	}

	/** If the requirements of a tech are met */
	isReady(id: number): boolean {
		const tech = this.dump.techs[id];
		const payable = tech.locations.length > 0 || !tech.costs.some(({ amount }) => amount > 0) || this.freed.has(id) || this.allowed.has(id);
		// The game uses the [FTT] techs only for the full tech tree
		return payable && !tech.name.includes("[FTT]") && tech.required.filter((other) => this.researched.has(other)).length >= tech.requiredCount;
	}

	/** If a tech isn't researched yet, and nothing forbids it to the civ */
	isAllowed(id: number): boolean {
		const { civ } = this.dump.techs[id];
		return !this.researched.has(id) && !this.disabled.has(id) && (civ === -1 || civ === this.id);
	}

	research(id: number): void {
		this.researched.add(id);
		this.applyEffect(this.dump.techs[id].effect);
	}

	private applyEffect(effect: number): void {
		for (const command of this.dump.effects[effect] ?? []) {
			const [type, a, b, , d] = command;
			if (type in ATTRIBUTE_COMMANDS) {
				this.changeUnits(command, ATTRIBUTE_COMMANDS[type]);
			} else if (COMMAND_ENABLE_UNIT.includes(type)) {
				// The Flaming Camel has -1
				if (b === 0) this.available.delete(a);
				else this.available.add(a);
			} else if (COMMAND_UPGRADE_UNIT.includes(type)) {
				const target = this.units.get(b);
				if (!target) continue;
				for (const [id, unit] of this.units) {
					// Also units that became this one before
					if (id === a || unit.id === a) this.units.set(id, target);
				}
				this.upgradedFrom.set(b, (this.upgradedFrom.get(b) ?? new Set()).add(a));
			} else if (COMMAND_MODIFY_TECH.includes(type) && b === TECH_ATTRIBUTE_STATE && d === 1) {
				this.allowed.add(a);
				this.disabled.delete(a);
			} else if (type === COMMAND_TECH_COST) {
				this.freed.add(a);
			} else if (type === COMMAND_DISABLE_TECH && !this.allowed.has(d)) {
				this.disabled.add(d);
			}
		}
	}

	private changeUnits([, a, b, attribute, value]: Command, operation: Operation): void {
		for (const unit of new Set(this.units.values())) {
			if (unit.id !== a && (a !== -1 || unit.class !== b)) continue;
			if (attribute in NUMBER_ATTRIBUTES) {
				const name = NUMBER_ATTRIBUTES[attribute];
				unit[name] = calculate(operation, unit[name], value);
			} else if (attribute === ATTRIBUTE_ARMOR) {
				changeClass(unit.armors, operation, value);
			} else if (attribute === ATTRIBUTE_ATTACK) {
				changeClass(unit.attacks, operation, value);
			} else if (attribute === ATTRIBUTE_ALL_COSTS || attribute in COST_RESOURCES) {
				for (const cost of unit.costs) {
					if (cost.paid && (attribute === ATTRIBUTE_ALL_COSTS || cost.resource === COST_RESOURCES[attribute])) {
						cost.amount = calculate(operation, cost.amount, value);
					}
				}
			} else if (attribute === ATTRIBUTE_TRAIN_INDEX) {
				// Later changes are for this location. Multiplying adds one that the dat doesn't have.
				if (operation === "multiply") unit.locations.push({ building: -1, button: 0, time: unit.locations[0]?.time ?? 0 });
				this.trainIndex.set(unit.id, operation === "multiply" ? unit.locations.length - 1 : value);
			} else if ([ATTRIBUTE_TRAIN_LOCATION, ATTRIBUTE_TRAIN_BUTTON, ATTRIBUTE_TRAIN_TIME].includes(attribute)) {
				const index = this.trainIndex.get(unit.id) ?? 0;
				for (const [i, location] of unit.locations.entries()) {
					if (attribute === ATTRIBUTE_TRAIN_TIME) location.time = calculate(operation, location.time, value);
					else if (i === index) location[attribute === ATTRIBUTE_TRAIN_LOCATION ? "building" : "button"] = value;
				}
			}
		}
	}
}
