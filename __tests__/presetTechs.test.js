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
  const [BRITONS, BURGUNDIANS, KHITANS] = [1, 36, 53];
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
    execFileSync(path.join(build, 'dump-civs'), [file('out.dat'), file('dump.json'), String(BRITONS), String(BURGUNDIANS)], { stdio: 'ignore' });
    const { civs, effects, techs } = readJson('dump.json');
    const enabling = techs.filter((tech) => tech.civ === BURGUNDIANS && /Flemish Militia \(make avail\)/.test(tech.name));
    expect(enabling.map((tech) => effects[tech.effect])).toEqual([[[2, FLEMISH_MILITIA, 1, -1, 0]]]);
    const buildings = (civ) => civs[civ].units.find(({ id }) => id === FLEMISH_MILITIA).locations.map(({ building }) => building);
    expect(buildings(BURGUNDIANS)).toEqual([BARRACKS]);
    const node = tree('BURGUNDIANS').find((unit) => unit['Use Type'] === 'Unit' && unit['Node ID'] === FLEMISH_MILITIA);
    expect(node).toMatchObject({ 'Building ID': BARRACKS, 'Age ID': 2 });
    expect(node['Node Status']).not.toBe('NotAvailable');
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
