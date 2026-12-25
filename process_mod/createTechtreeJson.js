const fs = require("fs");
const path = require("path");
const { indexDictionary } = require("./constants.js");
const { loadVanillaCivilizations, getModCivIDs, loadDatIds } = require("./vanillaGameFiles.js");
const { getShipUpgradeChanges } = require("./shipUpgrades.js");

module.exports = {
	createTechtreeJson,
};

const VANILLA_TECHTREES = path.join(__dirname, "../public/vanillaFiles/CivTechTrees");
// Any normal civ works, its unique and regional nodes are dropped
const TEMPLATE_CIV = "BRITONS";

const AVAILABLE = "ResearchedCompleted";
const NOT_AVAILABLE = "NotAvailable";

const USE_TYPES = ["Unit", "Building", "Tech"]; // Same order as indexDictionary

// Nodes that are switched by another entry of the website techtree (e.g. the Keep tech by the Keep building)
const linkedNodes = {
	"Tech:194": "Building:155", // Fortified Wall
	"Tech:140": "Building:234", // Guard Tower
	"Tech:63": "Building:235", // Keep
	"Tech:64": "Building:236", // Bombard Tower
	"Building:792": "Building:72", // Palisade Gate
};

const MILL = 68;
const MONASTERY = 104;
const FOLWARK = 1734;
const FORTIFIED_CHURCH = 1806;
const MULE_CART = 1808;
const LUMBER_CAMP = 562;
const MINING_CAMP = 584;
const CASTLE = 82;
const SETTLEMENT = 2556;

const MARKET_NODE = "Building:84";
const MILL_NODE = "Building:68";
const FARM_NODE = "Building:50";
const FARM_TECH_NODES = ["Tech:14", "Tech:13", "Tech:12"];
const CRANEQUINS_NODE = "Tech:1452";
const PASTURE_TECH_NODES = ["Tech:1014", "Tech:1013", "Tech:1012"];

const BONUS_SAVAR = 314;
const BONUS_PASTURES = 356;
const BONUS_EARLY_ECO_TECHS = 105;
const BONUS_LIVESTOCK_GARRISON = 295;
const BONUS_DRAGON_SHIP = 362;
const BONUS_IMPERIAL_PALADIN = 363;
const BONUS_SETTLEMENT_UNITS = 371;
// Can recruit Bolas Riders, Temple Guards, Ibirapema Warriors
const uniqueUnitBonuses = { 380: ["Unit:2569", "Unit:2571"], 381: ["Unit:2586", "Unit:2587"], 382: ["Unit:2582", "Unit:2584"] };

// Bonuses that only add nodes. "requires" is the index in civ.techtree of the unit it upgrades/needs
const bonusNodes = {
	43: { nodes: ["Unit:775"], requires: 146 }, // Missionary
	50: { nodes: ["Unit:831", "Unit:832"] }, // Turtle Ship
	51: { nodes: ["Unit:250", "Unit:533"] }, // Longship
	53: { nodes: ["Unit:207"], requires: 36 }, // Imperial Camel Rider
	61: { nodes: ["Unit:185"], requires: 17 }, // Slinger
	68: { nodes: ["Building:1021"], requires: 154 }, // Feitoria
	69: { nodes: ["Unit:1004", "Unit:1006"] }, // Caravel
	93: { nodes: ["Building:1251"] }, // Krepost
	109: { nodes: ["Building:1665"] }, // Donjon
	239: { nodes: ["Building:370"], requires: 83 }, // City Wall
	286: { nodes: ["Unit:1709"], requires: 53 }, // Houfnice
	287: { nodes: ["Building:1754"], requires: 154 }, // Caravanserai
	298: { nodes: ["Unit:1750"] }, // Thirisadai
	299: { nodes: ["Unit:1751", "Unit:1753"], requires: 28 }, // Shrivamsha Rider
	308: { nodes: ["Unit:1179"], requires: 51 }, // Imperial Scorpion
	309: { nodes: ["Unit:1180"], requires: 38 }, // Royal Battle Elephant
	310: { nodes: ["Unit:1181"], requires: 40 }, // Royal Lancer
	322: { nodes: ["Unit:1263"] }, // Flaming Camel
	337: { nodes: ["Unit:1962"] }, // War Chariot
	343: { nodes: ["Unit:1974"] }, // Jian Swordsman
	348: { nodes: ["Unit:1952"] }, // Xianbei Raider
	355: { nodes: ["Unit:1911"] }, // Grenadier
	361: { nodes: ["Unit:1923"] }, // Mounted Trebuchet
	400: { nodes: ["Unit:1699"] }, // Flemish Militia
};

const teamBonusNodes = {
	1: { nodes: ["Unit:1010", "Unit:1012"] }, // Genitour
	16: { nodes: ["Unit:882"] }, // Condottiero
	35: { nodes: ["Unit:1155"], requires: 22 }, // Imperial Skirmisher
	73: { nodes: ["Unit:778"] }, // Canoe
};

const bonusAges = {
	99: { "Building:49": 2, "Unit:1258": 2, "Unit:1744": 2 }, // Siege Workshop, Battering Ram, Armored Elephant
	103: { "Unit:283": 3 }, // Cavalier
	209: { "Building:117": 1, "Building:487": 1 }, // Stone Wall, Gate
	247: { "Tech:436": 3 }, // Parthian Tactics
	270: { "Building:104": 2, "Unit:125": 2 }, // Monastery, Monk
	332: { "Unit:38": 2 }, // Knight
};

const bonusOneAgeEarlier = {
	// Economic technologies
	105: ["Tech:14", "Tech:13", "Tech:12", "Tech:48", "Tech:15", "Tech:202", "Tech:203", "Tech:221", "Tech:278", "Tech:279", "Tech:55", "Tech:182", "Tech:213", "Tech:249"],
	// Long Swordsman, Two-Handed Swordsman, Pikeman, Halberdier, Eagle Warrior, Elite Eagle Warrior
	221: ["Unit:77", "Unit:473", "Unit:358", "Unit:359", "Unit:753", "Unit:752"],
	// Careening, Dry Dock
	342: ["Tech:374", "Tech:375"],
	// Chemistry, Hand Cannoneer
	283: ["Tech:47", "Unit:5"],
};

// Units the mod creates itself on fixed IDs, so there is no vanilla node for them
const modNodes = [
	{
		Name: "Canoe",
		"Node Type": "UniqueUnit",
		"Link Node Type": "BuildingTech",
		"Draw Node Type": "UnitTech",
		"Use Type": "Unit",
		"Node Status": AVAILABLE,
		"Name String ID": 5119,
		"Age ID": 2,
		"Building ID": 45,
		"Help String ID": 105119,
		"Node ID": 778,
		"Picture Index": 164,
	},
	{
		Name: "City Wall",
		"Node Type": "BuildingNonTech",
		"Link Node Type": "BuildingNonTech",
		"Draw Node Type": "Building",
		"Use Type": "Building",
		"Node Status": AVAILABLE,
		"Name String ID": 209103,
		"Age ID": 4,
		"Building ID": 370,
		"Building in new column": false,
		"Building upgraded from ID": 155,
		"Help String ID": 309103,
		"Link ID": 155,
		"Node ID": 370,
		"Picture Index": 32,
	},
	{
		Name: "Imperial Scorpion",
		"Node Type": "UniqueUnit",
		"Link Node Type": "UnitUpgrade",
		"Draw Node Type": "UnitTech",
		"Use Type": "Unit",
		"Node Status": AVAILABLE,
		"Name String ID": 207601,
		"Age ID": 4,
		"Building ID": 49,
		"Help String ID": 307601,
		"Link ID": 542,
		"Node ID": 1179,
		"Picture Index": 89,
	},
	{
		Name: "Royal Battle Elephant",
		"Node Type": "UniqueUnit",
		"Link Node Type": "RegionalUnit",
		"Draw Node Type": "UnitTech",
		"Use Type": "Unit",
		"Node Status": AVAILABLE,
		"Name String ID": 207602,
		"Age ID": 4,
		"Building ID": 101,
		"Help String ID": 307602,
		"Link ID": 1134,
		"Node ID": 1180,
		"Picture Index": 246,
	},
	{
		Name: "Royal Lancer",
		"Node Type": "UniqueUnit",
		"Link Node Type": "RegionalUnit",
		"Draw Node Type": "UnitTech",
		"Use Type": "Unit",
		"Node Status": AVAILABLE,
		"Name String ID": 207603,
		"Age ID": 4,
		"Building ID": 101,
		"Help String ID": 307603,
		"Link ID": 1372,
		"Node ID": 1181,
		"Picture Index": 274,
	},
];

/**
 * Extract bonus ID from bonus data
 * Bonus data can be either a number (legacy) or [id, multiplier] (new UI)
 * @param {number|number[]} bonus - Either a number or [id, multiplier] array
 * @returns {number} - The bonus ID
 */
function extractBonusId(bonus) {
	return (Array.isArray(bonus) ? bonus[0] : bonus) ?? 0;
}

function nodeKey(node) {
	return `${node["Use Type"]}:${node["Node ID"]}`;
}

function clone(value) {
	return JSON.parse(JSON.stringify(value));
}

/** Read the tree files of the game and list every node variant they contain by its key */
function loadVanillaNodes() {
	const trees = {};
	for (const file of fs.readdirSync(VANILLA_TECHTREES).sort()) {
		trees[path.basename(file, ".json")] = JSON.parse(fs.readFileSync(path.join(VANILLA_TECHTREES, file), "utf8"));
	}
	const variants = new Map();
	const addNode = (node) => {
		const key = nodeKey(node);
		if (!variants.has(key)) {
			variants.set(key, []);
		}
		variants.get(key).push(node);
	};
	// The template civ first, so its variant is preferred
	for (const tree of [trees[TEMPLATE_CIV], ...Object.values(trees)]) {
		tree.civ_techs_buildings.forEach(addNode);
		tree.civ_techs_units.forEach(addNode);
	}
	modNodes.forEach(addNode);
	return { template: trees[TEMPLATE_CIV], variants };
}

/** The tree of one civ, starting with the nodes that all civs share */
class CivTree {
	constructor(civId, { template, variants }) {
		this.variants = variants;
		const isShared = (node) => !/^(Unique|Regional)/.test(node["Node Type"]);
		this.json = {
			civ_id: civId,
			civ_techs_buildings: clone(template.civ_techs_buildings.filter(isShared)),
			civ_techs_units: clone(template.civ_techs_units.filter(isShared)),
		};
	}

	nodes() {
		return [...this.json.civ_techs_buildings, ...this.json.civ_techs_units];
	}

	find(key) {
		return this.nodes().find((node) => nodeKey(node) === key);
	}

	setAvailable(node, available) {
		if (!available) {
			node["Node Status"] = NOT_AVAILABLE;
			return;
		}
		// Some nodes are "ResearchRequired" when a civ has them (e.g. Bombard Cannon)
		const vanilla = this.variants.get(nodeKey(node)).find((variant) => variant["Node Status"] !== NOT_AVAILABLE);
		node["Node Status"] = vanilla ? vanilla["Node Status"] : AVAILABLE;
	}

	insert(node) {
		const list = node["Use Type"] === "Building" ? this.json.civ_techs_buildings : this.json.civ_techs_units;
		const last = list.map((other) => other["Building ID"]).lastIndexOf(node["Building ID"]);
		list.splice(last === -1 ? list.length : last + 1, 0, node);
	}

	/** Add a node of the game that the shared nodes don't include */
	add(key, available = true) {
		let node = this.find(key);
		if (!node) {
			const variants = this.variants.get(key);
			if (!variants) {
				throw new Error(`No techtree node ${key} in ${VANILLA_TECHTREES}`);
			}
			// Civs can link the same unit to different nodes, take one that exists in this tree
			const linkExists = (variant) => variant["Link ID"] === undefined || this.nodes().some((other) => other["Node ID"] === variant["Link ID"]);
			node = clone(variants.find(linkExists) ?? variants[0]);
			this.insert(node);
		}
		this.setAvailable(node, available);
		return node;
	}

	/** Add a unit to every building the game trains it at, or only to the Castle if it's one of them */
	addAtAllBuildings(key) {
		const variants = this.variants.get(key) ?? [];
		const atCastle = variants.filter((variant) => variant["Building ID"] === CASTLE);
		const byBuilding = new Map((atCastle.length ? atCastle : variants).map((variant) => [variant["Building ID"], variant]));
		return [...byBuilding.values()]
			.filter((variant) => this.find(`Building:${variant["Building ID"]}`))
			.map((variant) => {
				const existing = this.nodes().find((node) => nodeKey(node) === key && node["Building ID"] === variant["Building ID"]);
				if (existing) {
					return existing;
				}
				const node = clone(variant);
				node["Node Status"] = AVAILABLE;
				this.insert(node);
				return node;
			});
	}

	remove(key) {
		for (const list of [this.json.civ_techs_buildings, this.json.civ_techs_units]) {
			const index = list.findIndex((node) => nodeKey(node) === key);
			if (index !== -1) {
				list.splice(index, 1);
			}
		}
	}

	moveTechs(fromBuildings, toBuilding) {
		for (const node of this.json.civ_techs_units) {
			if (fromBuildings.includes(node["Building ID"])) {
				node["Building ID"] = toBuilding;
			}
		}
	}
}

function applyBasicTechs(tree, techtree) {
	const isSelected = (key) => {
		const [useType, id] = (linkedNodes[key] ?? key).split(":");
		const index = indexDictionary[USE_TYPES.indexOf(useType)][id];
		// Nodes the website has no switch for are never disabled in the dat
		return index === undefined || techtree[index] == 1;
	};

	for (const node of tree.nodes()) {
		tree.setAvailable(node, isSelected(nodeKey(node)));
	}
	// Regional units (elephants, camels, eagles, ...) and techs only have a node if the civ gets them
	for (const key of [...Object.keys(indexDictionary[0]).map((id) => `Unit:${id}`), CRANEQUINS_NODE]) {
		if (!tree.find(key) && isSelected(key)) {
			tree.add(key);
		}
	}
}

/**
 * The mod adds this unit and its upgrade to the dat, so their IDs come from there.
 * It links to the Cavalier, because the game draws no third Imperial Age row, only a stray line below the Paladin.
 */
function imperialPaladinNode({ id, tech }, available) {
	return {
		Name: "Imperial Paladin",
		"Node Type": "UniqueUnit",
		"Link Node Type": "UnitUpgrade",
		"Draw Node Type": "UnitTech",
		"Use Type": "Unit",
		"Node Status": available ? AVAILABLE : NOT_AVAILABLE,
		"Name String ID": 14115,
		"Age ID": 4,
		"Building ID": 101,
		"Help String ID": 105115,
		"Link ID": 283,
		"Node ID": id,
		"Picture Index": 377,
		"Trigger Tech ID": tech,
	};
}

/** Move the techs for Farms and Pastures to the building that replaces the Mill */
function moveFieldTechs(tree, building) {
	for (const key of [...FARM_TECH_NODES, ...PASTURE_TECH_NODES]) {
		const node = tree.find(key);
		if (node) {
			node["Building ID"] = building;
		}
	}
}

/**
 * Settlements replace Mills, Lumber Camps and Mining Camps, which stay greyed out like in the vanilla trees.
 * Civs that garrison livestock keep the Mill, because the livestock produces no food in a Settlement.
 */
function addSettlement(tree, civBonusIds) {
	tree.add(`Building:${SETTLEMENT}`);
	const keepsMill = civBonusIds.includes(BONUS_LIVESTOCK_GARRISON);
	const camps = keepsMill ? [LUMBER_CAMP, MINING_CAMP] : [MILL, LUMBER_CAMP, MINING_CAMP];
	if (!keepsMill && tree.find(MILL_NODE)) {
		const market = tree.find(MARKET_NODE);
		market["Link ID"] = SETTLEMENT;
		market["Building upgraded from ID"] = SETTLEMENT;
		const farm = tree.find(FARM_NODE);
		farm["Link ID"] = SETTLEMENT;
		farm["Building ID"] = farm["Node ID"];
	}
	for (const camp of camps) {
		const node = tree.find(`Building:${camp}`);
		if (node) {
			tree.setAvailable(node, false);
		}
	}
	tree.moveTechs(camps, SETTLEMENT);
}

/** The Spearman-line and Skirmishers get a second node at the Settlement */
function addSettlementUnits(tree) {
	for (const id of [7, 6, 93, 358, 359]) {
		const key = `Unit:${id}`;
		const node = clone(tree.variants.get(key).find((variant) => variant["Building ID"] === SETTLEMENT));
		node["Node Status"] = tree.find(key)["Node Status"];
		tree.insert(node);
	}
}

function applyBonus(tree, bonusId, techtree, civBonusIds, ids) {
	(uniqueUnitBonuses[bonusId] ?? []).forEach((key) => tree.addAtAllBuildings(key));
	if (bonusNodes[bonusId]) {
		const { nodes, requires } = bonusNodes[bonusId];
		nodes.forEach((key) => tree.add(key, requires === undefined || techtree[requires] == 1));
	}
	for (const [key, age] of Object.entries(bonusAges[bonusId] ?? {})) {
		const node = tree.find(key);
		if (node) {
			node["Age ID"] = age;
		}
	}
	for (const key of bonusOneAgeEarlier[bonusId] ?? []) {
		const node = tree.find(key);
		if (node) {
			node["Age ID"]--;
		}
	}

	switch (bonusId) {
		case 193: // Can recruit Warrior Priests
			tree.add("Unit:1811", techtree[146] == 1)["Building ID"] = civBonusIds.includes(316) ? FORTIFIED_CHURCH : MONASTERY;
			break;
		case 280: {
			// Folwark replaces Mill. Settlements can be built next to it, the field techs are drawn at the Folwark then
			tree.remove(MILL_NODE);
			tree.add(`Building:${FOLWARK}`);
			const market = tree.find(MARKET_NODE);
			market["Link ID"] = FOLWARK;
			market["Building upgraded from ID"] = FOLWARK;
			const farm = tree.find(FARM_NODE);
			farm["Link ID"] = FOLWARK;
			farm["Building ID"] = FOLWARK;
			moveFieldTechs(tree, FOLWARK);
			break;
		}
		case 282: // Winged Hussar replaces Hussar
			tree.remove("Unit:441");
			tree.add("Unit:1707", techtree[30] == 1);
			break;
		case 300: {
			// Camel Scout in Feudal Age
			tree.add("Unit:1755", techtree[28] == 1);
			// The Camel Scout becomes the Camel Rider in the Castle Age
			const camelRider = tree.add("Unit:329", techtree[28] == 1);
			if (camelRider) {
				camelRider["Link ID"] = 1755;
				camelRider["Link Node Type"] = "UniqueUnit";
			}
			break;
		}
		case 307: // Legionary replaces Two-Handed Swordsman and Champion
			tree.remove("Unit:473");
			tree.remove("Unit:567");
			tree.add("Unit:1793", techtree[6] == 1);
			break;
		case BONUS_SAVAR: // Savar replaces Paladin
			tree.remove("Unit:569");
			tree.add("Unit:1813", techtree[33] == 1);
			break;
		case 316: // Fortified Church replaces Monastery
			tree.remove(`Building:${MONASTERY}`);
			tree.add(`Building:${FORTIFIED_CHURCH}`, techtree[146] == 1);
			tree.moveTechs([MONASTERY], FORTIFIED_CHURCH);
			break;
		case 317: // Mule Cart replaces Lumber and Mining Camp
			tree.add(`Building:${MULE_CART}`);
			tree.setAvailable(tree.find(`Building:${LUMBER_CAMP}`), false);
			tree.setAvailable(tree.find(`Building:${MINING_CAMP}`), false);
			tree.moveTechs([LUMBER_CAMP, MINING_CAMP], MULE_CART);
			break;
		case BONUS_SETTLEMENT_UNITS:
			addSettlement(tree, civBonusIds);
			addSettlementUnits(tree);
			break;
		case 367: // Cheaper Settlements that heal
		case 374: // Villagers can garrison in Settlements
		case 379: // Settlements replace Mills, Lumber Camps and Mining Camps
			addSettlement(tree, civBonusIds);
			break;
		case BONUS_DRAGON_SHIP: // Dragon Ship replaces Fast Fire Ship
			tree.remove("Unit:532");
			tree.add("Unit:1302", techtree[67] == 1);
			break;
		case BONUS_PASTURES:
			// Same as the Khitans: the Mill stays and gets the pasture techs, Farms are greyed out
			tree.add("Building:1889");
			PASTURE_TECH_NODES.forEach((key) => {
				const node = tree.add(key, techtree[indexDictionary[2][key.split(":")[1]]] == 1);
				if (civBonusIds.includes(BONUS_EARLY_ECO_TECHS)) {
					node["Age ID"]--;
				}
			});
			// The Folwark or Settlement has them if it replaces the Mill, whichever bonus comes first
			moveFieldTechs(tree, tree.find(FARM_TECH_NODES[0])["Building ID"]);
			[FARM_NODE, ...FARM_TECH_NODES].forEach((key) => tree.setAvailable(tree.find(key), false));
			break;
		case BONUS_IMPERIAL_PALADIN:
			// The upgrade needs the Paladin, which civs with the Savar don't have
			if (!civBonusIds.includes(BONUS_SAVAR)) {
				tree.insert(imperialPaladinNode(ids.imperialPaladin, techtree[34] == 1));
			}
			break;
	}
}

function castleNode(useType, dat, extra) {
	return {
		Name: dat.name,
		"Link Node Type": "BuildingTech",
		"Draw Node Type": "UnitTech",
		"Use Type": useType,
		"Node Status": AVAILABLE,
		"Building ID": CASTLE,
		"Node ID": dat.id,
		"Picture Index": dat.icon,
		...extra,
	};
}

function addUniqueUnit(tree, uniqueUnit) {
	const { base, elite, eliteTech } = uniqueUnit;
	const fromDat = (unit, extra) =>
		castleNode("Unit", unit, {
			"Node Type": "UniqueUnit",
			"Name String ID": unit.nameStringID,
			"Help String ID": unit.nameStringID + 100000,
			...extra,
		});
	// Some unique units of the game aren't trained at the Castle (e.g. Bolas Rider)
	const nodesOf = (unit, age) => {
		const vanilla = tree.addAtAllBuildings(`Unit:${unit.id}`);
		if (vanilla.length) {
			return vanilla;
		}
		const node = fromDat(unit, { "Age ID": age });
		tree.insert(node);
		return [node];
	};
	const baseNodes = nodesOf(base, 3);
	const eliteNodes = nodesOf(elite, 4);
	for (const eliteNode of eliteNodes) {
		eliteNode["Link ID"] = base.id;
		eliteNode["Link Node Type"] = "UniqueUnit";
		eliteNode["Trigger Tech ID"] = eliteTech;
	}
	// The unique unit comes first at the Castle
	const atCastle = [...baseNodes, ...eliteNodes].filter((node) => node["Building ID"] === CASTLE);
	tree.json.civ_techs_units = [...atCastle, ...tree.json.civ_techs_units.filter((node) => !atCastle.includes(node))];
}

function addUniqueTech(tree, uniqueTech, age) {
	const vanilla = tree.variants.get(`Tech:${uniqueTech.source}`);
	const node = vanilla
		? { ...clone(vanilla[0]), "Node ID": uniqueTech.id, "Node Status": AVAILABLE }
		: castleNode("Tech", uniqueTech, {
				"Node Type": "UniqueTech",
				"Name String ID": uniqueTech.nameStringID + 10000,
				"Help String ID": uniqueTech.nameStringID + 100000,
				"Age ID": age,
			});
	tree.insert(node);
}

/** Civs that share a unit or a bonus get their own copy of its techs, so the nodes have to refer to the copy */
function applyTechCopies(tree, techCopies) {
	for (const node of tree.nodes()) {
		node["Trigger Tech ID"] = techCopies[node["Trigger Tech ID"]] ?? node["Trigger Tech ID"];
		if (node["Use Type"] === "Tech") {
			node["Node ID"] = techCopies[node["Node ID"]] ?? node["Node ID"];
		}
	}
}

/**
 * Write one tree file per civ, the way the game ships them.
 * Has to run after create-data-mod, which writes the IDs of the units and techs it created next to data_json.
 * @param {string} data_json - Path to the data.json of the mod
 * @param {string} techtree_dir - Path to the CivTechTrees folder of the mod
 */
function createTechtreeJson(data_json, techtree_dir) {
	const civ = JSON.parse(fs.readFileSync(data_json, "utf8"));
	const datIds = loadDatIds(data_json);
	const civilizations = loadVanillaCivilizations();
	const civIDs = getModCivIDs();
	const vanillaNodes = loadVanillaNodes();

	fs.mkdirSync(techtree_dir, { recursive: true });

	for (let i = 0; i < civ.techtree.length; i++) {
		const civId = civilizations[civIDs[i]].tech_tree_name;
		const techtree = civ.techtree[i];
		const ids = datIds[i] ?? {};
		const tree = new CivTree(civId, vanillaNodes);

		applyBasicTechs(tree, techtree);

		const civBonusIds = civ.civ_bonus[i].map(extractBonusId);
		// A bonus can be picked several times
		for (const bonusId of new Set(civBonusIds)) {
			applyBonus(tree, bonusId, techtree, civBonusIds, ids);
		}
		for (const bonusId of new Set(civ.team_bonus[i].map(extractBonusId))) {
			if (teamBonusNodes[bonusId]) {
				const { nodes, requires } = teamBonusNodes[bonusId];
				nodes.forEach((key) => tree.add(key, requires === undefined || techtree[requires] == 1));
			}
		}
		getShipUpgradeChanges(techtree, civBonusIds.includes(BONUS_DRAGON_SHIP)).forEach(({ tech, isUnused, helpStringID }) => {
			const node = tree.find(`Tech:${tech}`);
			if (isUnused) {
				tree.setAvailable(node, false);
			} else {
				node["Help String ID"] = helpStringID;
			}
		});
		applyTechCopies(tree, ids.techCopies ?? {});

		if (ids.uniqueUnit) {
			addUniqueUnit(tree, ids.uniqueUnit);
		}
		(ids.castletech ?? []).forEach((tech) => addUniqueTech(tree, tech, 3));
		(ids.imptech ?? []).forEach((tech) => addUniqueTech(tree, tech, 4));

		fs.writeFileSync(path.join(techtree_dir, `${civId}.json`), JSON.stringify(tree.json, null, 2));
	}
}
