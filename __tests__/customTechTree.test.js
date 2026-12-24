/** Ships and Pasture techs that every civ used to get have to follow the tech tree that was picked */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { shipUpgradeStrings } = require('../process_mod/shipUpgrades.js');
const { getModCivIDs, loadVanillaCivilizations, loadVanillaPresets } = require('../process_mod/vanillaGameFiles.js');
const { createDefaultTree, upgradeTree } = require('../src/shared/civTree.js');
const { Civ } = require('../mod_tests/civ.ts');
const { dumpDat } = require('../mod_tests/loadMod.ts');

const root = path.join(__dirname, '..');
const vanillaDat = path.join(root, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');
const modifiers = { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 };
const PASTURES = 356;
const DRAGON_SHIP = 362;

const [GALLEY, WAR_GALLEY, FIRE_GALLEY, FIRE_SHIP, HULK, WAR_HULK, CARRACK, GALLEON, FAST_FIRE_SHIP] = [539, 21, 1103, 529, 2626, 2627, 2628, 442, 532];
const SHIPS = { GALLEY, WAR_GALLEY, FIRE_GALLEY, FIRE_SHIP, HULK, WAR_HULK, CARRACK, GALLEON, FAST_FIRE_SHIP };
const PALISADE_WALL = 72;
const MEDIUM_WARSHIPS = 34;
const HEAVY_WARSHIPS = 35;
const PASTURE_TECHS = [1014, 1013, 1012];

/** A new tree with more or without some of the default units, buildings and techs */
function tree({ units = [], techs = [], without = [] } = {}) {
  const [defaultUnits, buildings, defaultTechs] = createDefaultTree();
  return [[...defaultUnits, ...units].filter((id) => !without.includes(id)), buildings.filter((id) => !without.includes(id)), [...defaultTechs, ...techs]];
}
// Before the new nodes could be picked, no tree had Warships
const oldTree = () => createDefaultTree().map((ids) => ids.filter((id) => id !== 34));

const cases = {
  'a new civ': { tree: tree(), ships: ['GALLEY', 'WAR_GALLEY'] },
  'an old civ': { tree: oldTree(), ships: ['GALLEY', 'WAR_GALLEY', 'HULK', 'WAR_HULK', 'CARRACK'], heavyWarships: true },
  'an old civ with all ships': { tree: [[...oldTree()[0], FIRE_GALLEY, FIRE_SHIP, FAST_FIRE_SHIP, GALLEON], ...oldTree().slice(1)], ships: Object.keys(SHIPS), heavyWarships: true },
  'an old civ with Pastures': { tree: oldTree(), bonuses: [PASTURES], ships: ['GALLEY', 'WAR_GALLEY', 'HULK', 'WAR_HULK', 'CARRACK'], heavyWarships: true, pastureTechs: 3 },
  'Pastures without techs': { tree: tree(), bonuses: [PASTURES], ships: ['GALLEY', 'WAR_GALLEY'], pastureTechs: 0 },
  'Pastures with the first tech': { tree: tree({ techs: [1014] }), bonuses: [PASTURES], ships: ['GALLEY', 'WAR_GALLEY'], pastureTechs: 1 },
  'only the Hulk': { tree: tree({ units: [HULK], without: [GALLEY, WAR_GALLEY] }), ships: ['HULK'], mediumWarships: false },
  'only Heavy Warships': { tree: tree({ techs: [HEAVY_WARSHIPS], without: [GALLEY, WAR_GALLEY] }), ships: [], mediumWarships: false },
  'the Dragon Ship but no upgrades': { tree: tree({ units: [FIRE_GALLEY, FIRE_SHIP], techs: [HEAVY_WARSHIPS], without: [GALLEY, WAR_GALLEY] }), bonuses: [DRAGON_SHIP], ships: ['FIRE_GALLEY', 'FIRE_SHIP'], units: [1302], heavyWarships: true },
  'the Carrack but no Galleon': { tree: tree({ units: [HULK, WAR_HULK, CARRACK], techs: [HEAVY_WARSHIPS] }), ships: ['GALLEY', 'WAR_GALLEY', 'HULK', 'WAR_HULK', 'CARRACK'], heavyWarships: true },
  'the Fire Galley but no Fire Ship': { tree: tree({ units: [FIRE_GALLEY] }), ships: ['GALLEY', 'WAR_GALLEY', 'FIRE_GALLEY'] },
  'the Dragon Ship': { tree: tree({ units: [FIRE_GALLEY, FIRE_SHIP], techs: [HEAVY_WARSHIPS] }), bonuses: [DRAGON_SHIP], ships: ['GALLEY', 'WAR_GALLEY', 'FIRE_GALLEY', 'FIRE_SHIP'], units: [1302], heavyWarships: true },
  'no Palisade Wall': { tree: tree({ without: [PALISADE_WALL] }), ships: ['GALLEY', 'WAR_GALLEY'], noPalisade: true },
};

describe('Custom tech trees', () => {
  let dir;
  let dump;
  const ids = getModCivIDs();
  const civilizations = loadVanillaCivilizations();

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-custom-tree-'));
    const file = (name) => path.join(dir, name);
    const [preset] = loadVanillaPresets();
    const civs = Object.values(cases).map(({ tree, bonuses = [] }) => ({ ...preset, alias: 'Test', tree, bonuses: [bonuses, [0], [0], [0], [2]] }));
    const script = `
      const { createModData } = require("./process_mod/modData.js");
      console.log(JSON.stringify(createModData(JSON.parse(require("fs").readFileSync(0, "utf8")), ${JSON.stringify(modifiers)})));`;
    fs.writeFileSync(file('data.json'), execFileSync(process.execPath, ['-e', script], { cwd: root, input: JSON.stringify(civs) }));
    execFileSync(path.join(root, 'modding', 'build', 'create-data-mod'), [file('data.json'), vanillaDat, file('out.dat'), file('ai.json')], { stdio: 'ignore' });
    createTechtreeJson(file('data.json'), file('trees'));
    dump = dumpDat(fs.readFileSync(file('out.dat')), ids.slice(0, civs.length));
  }, 60000);

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test.each(Object.entries(cases))('%s', (name, { ships, units = [], mediumWarships = true, heavyWarships = false, pastureTechs, noPalisade = false }) => {
    const id = ids[Object.keys(cases).indexOf(name)];
    const civ = new Civ(dump, id).play();
    const json = JSON.parse(fs.readFileSync(path.join(dir, 'trees', `${civilizations[id].tech_tree_name}.json`), 'utf8'));
    const nodes = [...json.civ_techs_buildings, ...json.civ_techs_units];
    const isShown = (type, nodeID) => nodes.some((node) => node['Use Type'] === type && node['Node ID'] === nodeID && node['Node Status'] !== 'NotAvailable');

    expect(Object.keys(SHIPS).filter((ship) => civ.hasUnit(SHIPS[ship]))).toEqual(ships);
    expect(Object.keys(SHIPS).filter((ship) => isShown('Unit', SHIPS[ship]))).toEqual(ships);
    expect(units.filter((unit) => !civ.hasUnit(unit))).toEqual([]);
    expect([civ.researched.has(MEDIUM_WARSHIPS), isShown('Tech', MEDIUM_WARSHIPS)]).toEqual([mediumWarships, mediumWarships]);
    expect([civ.researched.has(HEAVY_WARSHIPS), isShown('Tech', HEAVY_WARSHIPS)]).toEqual([heavyWarships, heavyWarships]);
    expect([civ.hasUnit(PALISADE_WALL), isShown('Building', PALISADE_WALL)]).toEqual([!noPalisade, !noPalisade]);
    if (pastureTechs !== undefined) {
      const names = PASTURE_TECHS.map((tech) => dump.techs[tech].name.replace(/^\d+ /, ''));
      expect(names.map((techName) => [...civ.researched].some((tech) => dump.techs[tech].name.endsWith(techName)))).toEqual(names.map((_, i) => i < pastureTechs));
      const shown = nodes.filter((node) => ['Domestication', 'Pastoralism', 'Transhumance'].includes(node.Name) && node['Node Status'] !== 'NotAvailable');
      expect(shown).toHaveLength(pastureTechs);
    }
  });

  test.each([
    ['a new civ', 34, 'Upgrade to War Galley'],
    ['an old civ', 35, 'Upgrade to Carrack'],
    ['the Fire Galley but no Fire Ship', 34, 'Upgrade to War Galley'],
    ['the Dragon Ship', 34, 'Upgrade to War Galley and Fire Ship'],
    ['the Dragon Ship', 35, 'Research Heavy Warships'],
    // The game's own text names all three ships
    ['an old civ with all ships', 34, undefined],
    ['an old civ with all ships', 35, undefined],
  ])('%s: the text of tech %i names the ships it upgrades', (name, tech, text) => {
    const id = ids[Object.keys(cases).indexOf(name)];
    const strings = new Map([...shipUpgradeStrings().matchAll(/^(\d+) "(.*)"$/gm)].map(([, stringID, line]) => [Number(stringID), line]));
    const DESCRIPTION = 8;
    const stringID = dump.effects[dump.civs[id].techTreeEffect].find(([type, a, b]) => type === 8 && a === tech && b === DESCRIPTION)?.[4];
    const json = JSON.parse(fs.readFileSync(path.join(dir, 'trees', `${civilizations[id].tech_tree_name}.json`), 'utf8'));
    const node = [...json.civ_techs_buildings, ...json.civ_techs_units].find((other) => other['Use Type'] === 'Tech' && other['Node ID'] === tech);

    expect(strings.get(stringID)).toBe(text);
    if (text) expect(strings.get(stringID + 20000)).toContain('<cost>');
    // The tree shows the same tooltip
    expect(node['Help String ID']).toBe(text ? stringID + 99000 : 107000 + tech);
  });

  test('new trees and broken ones are not changed', () => {
    expect(upgradeTree(createDefaultTree())).toEqual(createDefaultTree());
    expect(upgradeTree(upgradeTree(oldTree(), [[PASTURES, 1]]))).toEqual(upgradeTree(oldTree(), [PASTURES]));
    expect(upgradeTree(undefined)).toBeUndefined();
  });
});
