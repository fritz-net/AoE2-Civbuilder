const fs = require('fs');
const path = require('path');
const os = require('os');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { numBasicTechs } = require('../process_mod/constants.js');

describe('Pastures and Royal Units Techtree Generation', () => {
  let testDir;

  beforeEach(() => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-pasture-test-'));
  });

  afterEach(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  // selected: indices of the basic techtree that the civ has
  function generateTree(civBonuses, selected = []) {
    const dataPath = path.join(testDir, 'data.json');
    const outputDir = path.join(testDir, 'CivTechTrees');
    fs.writeFileSync(dataPath, JSON.stringify({
      techtree: [Array.from({ length: numBasicTechs }, (_, i) => (selected.includes(i) ? 1 : 0))],
      civ_bonus: [civBonuses],
      team_bonus: [[0]],
    }));
    fs.writeFileSync(path.join(testDir, 'techtree-ids.json'), JSON.stringify({ civs: [{}] }));

    createTechtreeJson(dataPath, outputDir);

    return JSON.parse(fs.readFileSync(path.join(outputDir, 'BRITONS.json'), 'utf8'));
  }

  const findNode = (nodes, name) => nodes.find((node) => node.Name === name);

  test('should generate techtree with pastures (bonus 356)', () => {
    // 122-124: farm techs, 139: Farm, 183-184: the first two pasture techs
    const civ = generateTree([356], [122, 123, 124, 139, 183, 184]);

    // Like the Khitans: the Mill stays, the Farm and its techs are greyed out
    expect(findNode(civ.civ_techs_buildings, 'Mill')['Node Status']).toBe('ResearchedCompleted');
    expect(findNode(civ.civ_techs_buildings, 'Pasture')['Node Status']).toBe('ResearchedCompleted');
    expect(findNode(civ.civ_techs_buildings, 'Farm')['Node Status']).toBe('NotAvailable');
    for (const name of ['Horse Collar', 'Heavy Plow', 'Crop Rotation']) {
      expect(findNode(civ.civ_techs_units, name)['Node Status']).toBe('NotAvailable');
    }
    for (const [name, status] of [['Domestication', 'ResearchedCompleted'], ['Pastoralism', 'ResearchedCompleted'], ['Transhumance', 'NotAvailable']]) {
      expect(findNode(civ.civ_techs_units, name)['Node Status']).toBe(status);
    }
  });

  test('should link the Market and the farm techs to the Folwark (bonus 280)', () => {
    const civ = generateTree([[280, 1]]);

    expect(findNode(civ.civ_techs_buildings, 'Mill')).toBeUndefined();
    expect(findNode(civ.civ_techs_buildings, 'Market')['Link ID']).toBe(1734);
    expect(findNode(civ.civ_techs_units, 'Horse Collar')['Building ID']).toBe(1734);
  });

  test('should generate techtree with royal battle elephants (bonus 309)', () => {
    const civ = generateTree([309], [38]);
    expect(findNode(civ.civ_techs_units, 'Royal Battle Elephant')['Node Status']).toBe('ResearchedCompleted');
  });

  test('should generate techtree with royal lancers (bonus 310)', () => {
    const civ = generateTree([310], [40]);
    expect(findNode(civ.civ_techs_units, 'Royal Lancer')['Node Status']).toBe('ResearchedCompleted');
  });
});
