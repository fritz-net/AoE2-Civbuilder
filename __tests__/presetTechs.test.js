/** Presets of the game's own civs have to get the same units and techs in the dat as in the tech tree */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createCivilizationsJson } = require('../process_mod/createCivilizationsJson.js');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { getModCivIDs, loadVanillaCivilizations, loadVanillaPresets } = require('../process_mod/vanillaGameFiles.js');

const root = path.join(__dirname, '..');
const build = path.join(root, 'modding', 'build');
const vanillaDat = path.join(root, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');
const modifiers = { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 };

describe('Presets in a mod', () => {
  const [BRITONS, TURKS, PORTUGUESE, VIETNAMESE, BURGUNDIANS, POLES, GEORGIANS, WU, WEI, KHITANS] = [1, 10, 24, 31, 36, 38, 45, 50, 51, 53];
  const PASTURE_TECHS = ['Livestock Husbandry', 'Enclosures', 'Grazing Grasslands'];
  const presets = loadVanillaPresets();
  const civilizations = loadVanillaCivilizations();
  let dir;
  const file = (name) => path.join(dir, name);
  const readJson = (name) => JSON.parse(fs.readFileSync(file(name), 'utf8'));
  const tree = (name) => {
    const json = readJson(path.join('CivTechTrees', `${name}.json`));
    return [...json.civ_techs_buildings, ...json.civ_techs_units];
  };
  const indexOf = (alias) => presets.findIndex((preset) => preset.alias === alias);

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-preset-techs-'));
    // Jest can't load the ES modules in src/shared. The Khitans also replace the Britons, so two civs have Pastures.
    const script = `
      const { createModData, addVanillaCivs } = require("./process_mod/modData.js");
      const modData = createModData([JSON.parse(require("fs").readFileSync(0, "utf8"))], ${JSON.stringify(modifiers)});
      addVanillaCivs(modData);
      console.log(JSON.stringify(modData));`;
    const input = JSON.stringify(presets[indexOf('Khitans')]);
    fs.writeFileSync(file('data.json'), execFileSync(process.execPath, ['-e', script], { cwd: root, input }));
    execFileSync(path.join(build, 'create-data-mod'), [file('data.json'), vanillaDat, file('out.dat'), file('ai.json')], { stdio: 'ignore' });
    createTechtreeJson(file('data.json'), file('CivTechTrees'));
    createCivilizationsJson(file('data.json'), file('civilizations.json'));
    execFileSync(path.join(build, 'extract-dat-info'), [file('out.dat'), file('info.json')], { stdio: 'ignore' });
    execFileSync(path.join(build, 'dump-civs'), [file('out.dat'), file('dump.json'), String(BRITONS), String(BURGUNDIANS)], { stdio: 'ignore' });
  }, 60000);

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test.each([['BRITONS', BRITONS], ['KHITANS', KHITANS]])('with Pastures can research all of their techs (%s)', (slot, civ) => {
    const { techs } = readJson('info.json');
    const byID = new Map(techs.map((tech) => [tech.id, tech]));
    const shown = tree(slot).filter((node) => node['Use Type'] === 'Tech').map((node) => node['Node ID']);
    for (const name of PASTURE_TECHS) {
      const own = techs.filter((tech) => tech.civ === civ && tech.name.endsWith(name));
      expect(own).toHaveLength(1);
      expect(shown).toContain(own[0].id);
      // A requirement that belongs to the other civ can never be met
      const owners = own[0].required_techs.filter((id) => id >= 0).map((id) => byID.get(id).civ);
      expect(owners.filter((owner) => owner !== -1 && owner !== civ)).toEqual([]);
    }
  });

  test('without the Galleon keep the other ships that need Heavy Warships', () => {
    const { civs } = readJson('ai.json');
    for (const alias of ['Aztecs', 'Malians', 'Khitans']) {
      const disabled = civs[indexOf(alias)].tt;
      expect(disabled).toContain(911);
      expect(disabled).not.toContain(35);
    }
  });

  test('let the Burgundians train the Flemish Militia at the Barracks', () => {
    const [BARRACKS, FLEMISH_MILITIA] = [12, 1699];
    const { civs, effects, techs } = readJson('dump.json');
    const enabling = techs.filter((tech) => tech.civ === BURGUNDIANS && /Flemish Militia \(make avail\)/.test(tech.name));
    expect(enabling.map((tech) => effects[tech.effect])).toEqual([[[2, FLEMISH_MILITIA, 1, -1, 0]]]);
    const buildings = (civ) => civs[civ].units.find(({ id }) => id === FLEMISH_MILITIA).locations.map(({ building }) => building);
    expect(buildings(BURGUNDIANS)).toEqual([BARRACKS]);
    const node = tree('BURGUNDIANS').find((unit) => unit['Use Type'] === 'Unit' && unit['Node ID'] === FLEMISH_MILITIA);
    expect(node).toMatchObject({ 'Building ID': BARRACKS, 'Age ID': 2 });
    expect(node['Node Status']).not.toBe('NotAvailable');
  });

  describe('have the whole bonus of the game', () => {
    const [FOOD, WOOD, GOLD] = [0, 1, 3];
    const [TECH_COST, TECH_TIME, MULTIPLY] = [101, 103, 2];
    /** Commands of the techs that only this civ has */
    const commands = (civ, name = /./) => {
      const { effects, techs } = readJson('dump.json');
      return techs.filter((tech) => tech.civ === civ && name.test(tech.name)).flatMap((tech) => effects[tech.effect] ?? []);
    };

    test('Turks: Bombard Tower and Elite Cannon Galleon for half', () => {
      const half = [[64, FOOD], [64, WOOD], [376, WOOD], [376, GOLD]].map(([tech, resource]) => [TECH_COST, tech, resource, MULTIPLY, 0.5]);
      expect(commands(TURKS, /Gunpowder techs/)).toEqual(half);
    });

    test('Poles: Bloodlines and the Scout Cavalry-line for half the food', () => {
      const half = [435, 254, 428, 786].map((tech) => [TECH_COST, tech, FOOD, MULTIPLY, 0.5]);
      expect(commands(POLES, /Bloodlines/)).toEqual(half);
    });

    test('Georgians: Fortified Church without Warrior Priests', () => {
      const [MONASTERY, FORTIFIED_CHURCH, WARRIOR_PRIEST] = [104, 1806, 1811];
      expect(commands(GEORGIANS)).toContainEqual([3, MONASTERY, FORTIFIED_CHURCH, -1, 0]);
      const ids = (name) => tree(name).filter((node) => node['Use Type'] !== 'Tech').map((node) => node['Node ID']);
      expect(ids('GEORGIANS')).toContain(FORTIFIED_CHURCH);
      expect(ids('GEORGIANS')).not.toContain(MONASTERY);
      expect(ids('GEORGIANS')).not.toContain(WARRIOR_PRIEST);
      const priest = tree('ARMENIANS').find((node) => node['Node ID'] === WARRIOR_PRIEST);
      expect(priest['Building ID']).toBe(FORTIFIED_CHURCH);
    });

    test('Portuguese: ships get more HP in every age', () => {
      const [WARSHIP, HP] = [22, 0];
      const factors = commands(PORTUGUESE, /Ships \+/).filter(([type, , unitClass, attribute]) => type === 5 && unitClass === WARSHIP && attribute === HP);
      expect(factors).toHaveLength(3);
      expect(factors.reduce((hp, command) => hp * command[4], 1)).toBeCloseTo(1.2, 2);
    });

    test('Vietnamese: every economic upgrade, and Paper Money grows with the wood upgrades', () => {
      const eco = commands(VIETNAMESE, /Eco upgrades/);
      expect(eco).toContainEqual([TECH_COST, 906, WOOD, 0, 0]);
      for (const tech of [906, 48, 15]) {
        expect(eco).toContainEqual([TECH_TIME, tech, -1, MULTIPLY, 0.5]);
      }
      const { techs } = readJson('dump.json');
      const own = (name) => techs.flatMap((tech, id) => (tech.civ === VIETNAMESE && name.test(tech.name) ? [id] : []));
      const growing = own(/Paper Money \+/);
      expect(growing.map((id) => techs[id].required.at(-1)).sort()).toEqual([202, 203, 221]);
      growing.forEach((id) => expect(own(/Vietnamese UT/)).toContain(techs[id].required[0]));
    });

    test('Wu: Careening and Dry Dock free', () => {
      const free = commands(WU, /Careening, Dry Dock/);
      for (const tech of [374, 375]) {
        expect(free).toEqual(expect.arrayContaining([[TECH_COST, tech, FOOD, 0, 0], [TECH_COST, tech, GOLD, 0, 0], [TECH_TIME, tech, -1, 0, 0]]));
      }
      const ages = tree('WU').filter((node) => node['Use Type'] === 'Tech' && [374, 375].includes(node['Node ID'])).map((node) => node['Age ID']);
      expect(ages).toEqual([2, 3]);
    });

    test('Wei: a Villager for each of the 16 economic upgrades', () => {
      const [SPAWN, VILLAGER] = [7, 83];
      expect(commands(WEI, /Fre vill/).filter(([type, unit]) => type === SPAWN && unit === VILLAGER)).toHaveLength(16);
    });
  });

  test('show the Dragon Ship instead of the Fast Fire Ship', () => {
    const ids = tree('CHINESE').filter((node) => node['Use Type'] === 'Unit').map((node) => node['Node ID']);
    expect(ids).toContain(1302);
    expect(ids).not.toContain(532);
  });

  test('refer to the unique units of the game', () => {
    const own = readJson('civilizations.json').civilization_list;
    const ids = ({ data_name: civ, unique_unit_id: base, elite_unique_unit_id: elite }) => [civ, base, elite];
    // The first civ is replaced. The game's file has the Elite Genitour for the Berbers and the Konnik of the Krepost for the Bulgarians.
    const civIDs = getModCivIDs().slice(1).filter((id) => !['BERBERS', 'BULGARIANS'].includes(civilizations[id].tech_tree_name));
    expect(civIDs.map((id) => ids(own[id]))).toEqual(civIDs.map((id) => ids(civilizations[id])));
    const rathas = tree('BENGALIS').filter((node) => /Ratha/i.test(node.Name)).map((node) => node['Node ID']);
    expect(rathas.sort()).toEqual([1759, 1761]);
  });
});
