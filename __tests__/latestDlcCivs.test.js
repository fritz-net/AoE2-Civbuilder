const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { numBasicTechs, numBonuses, iconids, indexDictionary } = require('../process_mod/constants.js');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { getModCivIDs, loadVanillaCivilizations } = require('../process_mod/vanillaGameFiles.js');
const { card_descriptions } = require('../public/js/common.js');

const root = path.join(__dirname, '..');
const vanillaFiles = path.join(root, 'public', 'vanillaFiles');
const presets = path.join(vanillaFiles, 'vanillaCivs', 'VanillaJson');
const NAMES = ['Muisca', 'Mapuche', 'Tupi', 'Saxons', 'Varangians', 'Danes'];
// The website has no switches for these ships and Dock techs, so civs always get them
const NO_SWITCH = ['Unit:2628', 'Tech:907', 'Tech:908', 'Tech:909', 'Tech:910'];

const toTechtree = (preset) => {
  const techtree = new Array(numBasicTechs).fill(0);
  techtree[0] = preset.bonuses[1][0];
  preset.tree.forEach((ids, type) =>
    ids.forEach((id) => {
      if (indexDictionary[type][id] !== undefined) techtree[indexDictionary[type][id]] = 1;
    })
  );
  return techtree;
};

const availableNodes = (file) => {
  const tree = JSON.parse(fs.readFileSync(file, 'utf8'));
  return [...tree.civ_techs_buildings, ...tree.civ_techs_units]
    .filter((node) => node['Node Status'] !== 'NotAvailable' && !NO_SWITCH.includes(`${node['Use Type']}:${node['Node ID']}`))
    .map((node) => `${node['Use Type']}:${node['Node ID']} at ${node['Building ID']}`)
    .sort();
};

describe('Civs of The Last Chieftains and The Viking Sagas', () => {
  let dir;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-dlc-'));
    const [filler, ...civs] = ['Britons', ...NAMES].map((name) => JSON.parse(fs.readFileSync(path.join(presets, `${name}.json`), 'utf8')));
    // Put them in their own slots of the dat, so a mod with all 56 civs is covered too
    const all = [...new Array(getModCivIDs().length - NAMES.length).fill(filler), ...civs];
    const each = (value) => all.map(value);
    fs.writeFileSync(
      path.join(dir, 'data.json'),
      JSON.stringify({
        name: each((civ) => civ.alias),
        description: each(() => ''),
        techtree: each(toTechtree),
        castletech: each((civ) => civ.bonuses[2]),
        imptech: each((civ) => civ.bonuses[3]),
        civ_bonus: each((civ) => civ.bonuses[0]),
        team_bonus: each((civ) => civ.bonuses[4]),
        architecture: each((civ) => civ.architecture),
        language: each((civ) => civ.language),
        wonder: each((civ) => civ.wonder),
        castle: each((civ) => civ.castle),
        modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
        modifyDat: true,
      })
    );
    execFileSync(
      path.join(root, 'modding', 'build', 'create-data-mod'),
      [path.join(dir, 'data.json'), path.join(vanillaFiles, 'empires2_x2_p1.dat'), path.join(dir, 'out.dat'), path.join(dir, 'ai.json')],
      { stdio: 'ignore' }
    );
    createTechtreeJson(path.join(dir, 'data.json'), path.join(dir, 'CivTechTrees'));
  });

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test.each(NAMES)('%s have the tech tree of the game', (name) => {
    const file = `${name.toUpperCase()}.json`;
    expect(loadVanillaCivilizations().map((civ) => civ.tech_tree_name)).toContain(name.toUpperCase());
    expect(availableNodes(path.join(dir, 'CivTechTrees', file))).toEqual(availableNodes(path.join(vanillaFiles, 'CivTechTrees', file)));
  });

  test('every card has a text and an image, every unique unit an icon', () => {
    expect(card_descriptions.map((cards) => cards.length)).toEqual(numBonuses);
    expect(iconids).toHaveLength(numBonuses[1]);
    const missing = ['bonus', 'uu', 'castle', 'imp', 'team'].flatMap((type, i) =>
      card_descriptions[i]
        .map(([, , , version], id) => `compressedcards/${type}_${id}_v${version}.jpg`)
        .concat(type === 'uu' ? iconids.map((icon) => `uniticons/${icon}_50730.png`) : [])
        .filter((file) => ['public/img', 'src/frontend/public/img'].some((folder) => !fs.existsSync(path.join(root, folder, file))))
    );
    expect(missing).toEqual([]);
  });
});
