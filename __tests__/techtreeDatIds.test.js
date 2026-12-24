/**
 * The techtree files have to refer to the IDs that create-data-mod gave the units and techs,
 * a node with an ID that isn't in the dat can crash the game.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { createCivilizationsJson } = require('../process_mod/createCivilizationsJson.js');

const projectRoot = path.join(__dirname, '..');
const createDataMod = path.join(projectRoot, 'modding', 'build', 'create-data-mod');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');

const LONGBOWMAN = 0;
const CRUSADER_KNIGHT = 39;
const PHOTONMAN = 44;
const LIGHTNING_WARRIOR = 77;
const THROWING_AXEMAN = 1;

describe('Techtree IDs from the dat', () => {
  // The custom unit is based on the Teutonic Knight (25)
  const customUnit = { type: 'custom', name: 'My Unit', baseUnit: 25 };
  const uniqueUnits = [CRUSADER_KNIGHT, PHOTONMAN, LIGHTNING_WARRIOR, THROWING_AXEMAN, 0, PHOTONMAN, LONGBOWMAN];
  const CUSTOM_CIV = 4;
  const civIds = ['BRITONS', 'FRANKS', 'GOTHS', 'TEUTONS', 'JAPANESE', 'CHINESE', 'BYZANTINES'];
  let testDir;
  let ids;
  let trees;
  let civilizations;

  beforeAll(() => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-techtree-ids-'));
    const dataPath = path.join(testDir, 'data.json');
    const perCiv = (value) => uniqueUnits.map(() => value);
    fs.writeFileSync(dataPath, JSON.stringify({
      name: perCiv('Test'),
      description: perCiv(''),
      techtree: uniqueUnits.map((unit) => [unit, ...Array(168).fill(1)]),
      castletech: perCiv([39]), // Deconstruction, created by the mod
      imptech: perCiv([2]), // Warwolf
      civ_bonus: perCiv([]),
      team_bonus: perCiv([0]),
      architecture: perCiv(1),
      language: perCiv(0),
      wonder: perCiv(0),
      castle: perCiv(0),
      custom_units: uniqueUnits.map((_, i) => (i === CUSTOM_CIV ? customUnit : null)),
      modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
      modifyDat: true,
    }));
    execFileSync(createDataMod, [dataPath, vanillaDat, path.join(testDir, 'out.dat'), path.join(testDir, 'ai.json')], { stdio: 'ignore' });

    const treeDir = path.join(testDir, 'CivTechTrees');
    createTechtreeJson(dataPath, treeDir);
    createCivilizationsJson(dataPath, path.join(testDir, 'civilizations.json'));

    ids = JSON.parse(fs.readFileSync(path.join(testDir, 'techtree-ids.json'), 'utf8')).civs;
    trees = civIds.map((id) => JSON.parse(fs.readFileSync(path.join(treeDir, `${id}.json`), 'utf8')));
    civilizations = JSON.parse(fs.readFileSync(path.join(testDir, 'civilizations.json'), 'utf8')).civilization_list;
  }, 60000);

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  test('records the unit the civ really gets', () => {
    const names = ids.map((civ) => civ.uniqueUnit.base.name);
    expect(names.slice(0, 5)).toEqual(['CRUSADERKNIGHT', 'PHOTON', 'LIGHTNINGMCQUEEN', expect.any(String), 'My Unit']);
    expect(ids[3].uniqueUnit.base.id).toBe(281);
    // Shared unit, but every civ has its own elite upgrade
    expect(ids[5].uniqueUnit.base.id).toBe(ids[1].uniqueUnit.base.id);
    expect(ids[5].uniqueUnit.eliteTech).not.toBe(ids[1].uniqueUnit.eliteTech);
  });

  test('gives the Longbowman, the unit with index 0', () => {
    expect(ids[6].uniqueUnit.base.id).toBe(8);
    expect(ids[6].uniqueUnit.elite.id).toBe(530);
    expect(ids[6].uniqueUnit.eliteTech).toBe(360);
  });

  test('unique unit and unique tech nodes use the recorded IDs', () => {
    trees.forEach((tree, i) => {
      const { uniqueUnit, castletech, imptech } = ids[i];
      const [base, elite] = tree.civ_techs_units;
      expect(base['Node ID']).toBe(uniqueUnit.base.id);
      expect(elite['Node ID']).toBe(uniqueUnit.elite.id);
      expect(elite['Link ID']).toBe(uniqueUnit.base.id);
      expect(elite['Trigger Tech ID']).toBe(uniqueUnit.eliteTech);
      const uniqueTechs = tree.civ_techs_units.filter((node) => node['Node Type'] === 'UniqueTech');
      expect(uniqueTechs.map((node) => node['Node ID'])).toEqual([castletech[0].id, imptech[0].id]);
    });
  });

  test('no node has a negative ID', () => {
    for (const tree of trees) {
      for (const node of [...tree.civ_techs_buildings, ...tree.civ_techs_units]) {
        expect(node['Node ID']).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('civilizations.json keeps all civs of the game', () => {
    const vanilla = JSON.parse(fs.readFileSync(path.join(projectRoot, 'public', 'vanillaFiles', 'civilizations.json'), 'utf8')).civilization_list;
    expect(civilizations.map((civ) => civ.internal_name)).toEqual(vanilla.map((civ) => civ.internal_name));
    expect(civilizations[1].unique_unit_id).toBe(ids[0].uniqueUnit.base.id);
    // The Teutons slot has the Throwing Axeman of the Franks
    expect(civilizations[4].unique_unit_line).toBe(vanilla[2].unique_unit_line);
    expect(civilizations[8]).toEqual(vanilla[8]);
  });
});
