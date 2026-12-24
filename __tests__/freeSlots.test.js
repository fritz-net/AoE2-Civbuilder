/**
 * create-data-mod takes units, techs, bonuses and voices away from every civ, so the slots that a mod
 * doesn't use are filled with the presets of the game's own civs.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { indexDictionary } = require('../process_mod/constants.js');
const { createCivilizationsJson } = require('../process_mod/createCivilizationsJson.js');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { interperateLanguage } = require('../process_mod/modStrings.js');
const { getModCivIDs, loadVanillaCivilizations, loadVanillaPresets } = require('../process_mod/vanillaGameFiles.js');

const root = path.join(__dirname, '..');
const build = path.join(root, 'modding', 'build');
const vanillaFiles = path.join(root, 'public', 'vanillaFiles');
const modifiers = { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 };

/** The config of a mod with these civs. In its own process, because Jest can't load the ES modules in src/shared. */
const modDataOf = (civs, { withoutLayout = false, fill = true } = {}) => {
  const script = `
    const { createModData, addVanillaCivs } = require("./process_mod/modData.js");
    const { civs, modifiers, withoutLayout, fill } = JSON.parse(require("fs").readFileSync(0, "utf8"));
    const modData = createModData(civs, modifiers);
    if (withoutLayout) delete modData.button_layout;
    if (fill) addVanillaCivs(modData);
    console.log(JSON.stringify(modData));`;
  const input = JSON.stringify({ civs, modifiers, withoutLayout, fill });
  return JSON.parse(execFileSync(process.execPath, ['-e', script], { cwd: root, input, encoding: 'utf8' }));
};

const nodes = (file) => {
  const tree = JSON.parse(fs.readFileSync(file, 'utf8'));
  return [...tree.civ_techs_buildings, ...tree.civ_techs_units].filter((node) => node['Node Status'] !== 'NotAvailable');
};

describe('Free slots of a mod', () => {
  const GOTHS = 3;
  const [HUSKARL, ELITE_HUSKARL, CASTLE] = [41, 555, 82];
  let dir;
  let modData;
  const file = (name) => path.join(dir, name);

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-free-slots-'));
    // The Goths of the mod replace the Franks, so both Goths need the Huskarl
    const [britons, , goths] = loadVanillaPresets();
    modData = modDataOf([britons, goths]);
    fs.writeFileSync(file('data.json'), JSON.stringify(modData));
    execFileSync(path.join(build, 'create-data-mod'), [file('data.json'), path.join(vanillaFiles, 'empires2_x2_p1.dat'), file('out.dat'), file('ai.json')], {
      stdio: 'ignore',
    });
    createTechtreeJson(file('data.json'), file('CivTechTrees'));
    createCivilizationsJson(file('data.json'), file('civilizations.json'));
    interperateLanguage(file('data.json'), file('strings.txt'));
  }, 60000);

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('are filled with the civs that belong there', () => {
    expect(modData.name).toEqual(['Britons', 'Goths']);
    const presets = loadVanillaPresets();
    const slots = getModCivIDs().length;
    for (const key of ['techtree', 'castletech', 'imptech', 'civ_bonus', 'team_bonus', 'architecture', 'language', 'castle', 'wonder', 'button_layout', 'custom_units']) {
      expect(modData[key]).toHaveLength(slots);
    }
    for (let i = 2; i < slots; i++) {
      expect(modData.civ_bonus[i]).toEqual(presets[i].bonuses[0]);
      expect([modData.language[i], modData.castle[i], modData.wonder[i]]).toEqual([i, i, i]);
    }
  });

  test('work for drafts and full mods', () => {
    // Drafts have no button layout
    const draft = modDataOf(loadVanillaPresets().slice(0, 2), { withoutLayout: true });
    expect(draft.button_layout).toHaveLength(getModCivIDs().length);
    expect(draft.button_layout.slice(0, 2)).toEqual([null, null]);

    const full = loadVanillaPresets();
    expect(modDataOf(full)).toEqual(modDataOf(full, { fill: false }));
  });

  test("give the game's Goths their Huskarls and unique techs", () => {
    execFileSync(path.join(build, 'extract-dat-info'), [file('out.dat'), file('goths.json'), '', String(GOTHS)], { stdio: 'ignore' });
    const { units, techs } = JSON.parse(fs.readFileSync(file('goths.json'), 'utf8'));
    for (const id of [HUSKARL, ELITE_HUSKARL]) {
      expect(units.find((unit) => unit.id === id).train_locations.map((location) => location.unit_id)).toContain(CASTLE);
    }
    const own = techs.filter((tech) => tech.civ === GOTHS).map((tech) => tech.name);
    for (const name of ['Huskarl (make avail)', 'Elite Huskarl', 'Anarchy', 'Perfusion']) {
      expect(own.some((tech) => tech.includes(name))).toBe(true);
    }
  });

  test("keep the game's names, texts and style", () => {
    const strings = fs.readFileSync(file('strings.txt'), 'utf8');
    for (const id of [10270, 90270, 120149]) {
      expect(strings).toMatch(new RegExp(`^${id + 2} "`, 'm'));
      expect(strings).not.toMatch(new RegExp(`^${id + GOTHS} "`, 'm'));
    }
    const civilizations = JSON.parse(fs.readFileSync(file('civilizations.json'), 'utf8')).civilization_list;
    expect(civilizations.slice(GOTHS).map((civ) => civ.hud_style)).toEqual(loadVanillaCivilizations().slice(GOTHS).map((civ) => civ.hud_style));
  });
});

describe('Presets', () => {
  // Differences on purpose, as type:id. The replacement needs the switch, or comes from a bonus.
  const EXCEPTIONS = {
    Chinese: ['Unit:532'], // Dragon Ships
    Persians: ['Unit:569'], // Savar
    Romans: ['Unit:473'], // Legionary
    Armenians: ['Building:104'], // Fortified Church
    Georgians: ['Building:104'],
    Shu: ['Tech:321', 'Tech:441'], // The dat disagrees with the game's tech tree
    Khitans: ['Building:50', 'Tech:12', 'Tech:13', 'Tech:14'], // Pastures
  };
  const civilizations = loadVanillaCivilizations();
  const presets = loadVanillaPresets().map((preset, i) => [preset.alias, preset, civilizations[getModCivIDs()[i]].tech_tree_name]);

  test.each(presets)('%s have at least three civ bonuses', (alias, preset) => {
    expect(preset.bonuses[0].length).toBeGreaterThanOrEqual(3);
  });

  test.each(presets)("%s have the switches of the game's tech tree", (alias, preset, treeName) => {
    const available = new Set(nodes(path.join(vanillaFiles, 'CivTechTrees', `${treeName}.json`)).map((node) => `${node['Use Type']}:${node['Node ID']}`));
    const differences = ['Unit', 'Building', 'Tech'].flatMap((type, i) =>
      Object.keys(indexDictionary[i])
        .filter((id) => preset.tree[i].includes(Number(id)) !== available.has(`${type}:${id}`))
        .map((id) => `${type}:${id}`)
    );
    expect(differences.sort()).toEqual((EXCEPTIONS[alias] ?? []).sort());
  });
});
