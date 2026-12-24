/**
 * The game crashes if the Chronicles civs are changed or moved, so a mod with more than 45 civs has to skip them (#283).
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { createCivilizationsJson } = require('../process_mod/createCivilizationsJson.js');
const { interperateLanguage } = require('../process_mod/modStrings.js');
const { getModCivIDs, loadVanillaCivilizations } = require('../process_mod/vanillaGameFiles.js');
const { techtreeNames, numCivs } = require('../process_mod/constants.js');

const projectRoot = path.join(__dirname, '..');
const createDataMod = path.join(projectRoot, 'modding', 'build', 'create-data-mod');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');

const CHRONICLES_IDS = [46, 47, 48, 54, 55, 56];
const CHRONICLES_TREES = ['ACHAEMENIDS', 'ATHENIANS', 'SPARTANS', 'MACEDONIANS', 'THRACIANS', 'PURU'];

describe('Chronicles civs', () => {
  let testDir;
  const read = (file) => fs.readFileSync(path.join(testDir, file), 'utf8');

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-chronicles-'));
    const dataPath = path.join(testDir, 'data.json');
    const perCiv = (value) => Array(numCivs).fill(value);
    fs.writeFileSync(dataPath, JSON.stringify({
      name: perCiv('').map((_, i) => `Civ${i}`),
      description: perCiv(''),
      techtree: perCiv([1, ...Array(168).fill(1)]),
      castletech: perCiv([0]),
      imptech: perCiv([0]),
      civ_bonus: perCiv([]),
      team_bonus: perCiv([0]),
      architecture: perCiv(1),
      language: perCiv(0),
      wonder: perCiv(0),
      castle: perCiv(0),
      modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
      modifyDat: true,
    }));
    execFileSync(createDataMod, [dataPath, vanillaDat, path.join(testDir, 'out.dat'), path.join(testDir, 'ai.json')], { stdio: 'ignore' });
    createTechtreeJson(dataPath, path.join(testDir, 'CivTechTrees'));
    createCivilizationsJson(dataPath, path.join(testDir, 'civilizations.json'));
    interperateLanguage(dataPath, path.join(testDir, 'strings.txt'));
    // The strings are written by a stream that isn't returned
    while (!fs.existsSync(path.join(testDir, 'strings.txt')) || !read('strings.txt').includes('120202 "')) {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }, 60000);

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  test('are the ones skipped in modding/helpers.h', () => {
    const helpers = fs.readFileSync(path.join(projectRoot, 'modding', 'helpers.h'), 'utf8');
    const ids = helpers.match(/chroniclesCivIDs = \{([^}]*)\}/)[1].split(',').map(Number);
    expect(ids).toEqual(CHRONICLES_IDS);
    expect(getModCivIDs().filter((id) => ids.includes(id))).toEqual([]);
  });

  test('the DAT, tech trees and civilizations.json use the same civs', () => {
    const civIDs = getModCivIDs().slice(0, numCivs);
    const trees = civIDs.map((id) => loadVanillaCivilizations()[id].tech_tree_name);
    // The C++ tool uses getCivID for the ID it writes here
    expect(JSON.parse(read('ai.json')).civs.map((civ) => civ.id)).toEqual(civIDs);
    expect(fs.readdirSync(path.join(testDir, 'CivTechTrees')).sort()).toEqual(trees.map((name) => `${name}.json`).sort());
    expect(trees.filter((name) => CHRONICLES_TREES.includes(name))).toEqual([]);
    expect(trees.length).toBe(techtreeNames.length);
  });

  test('stay unchanged in civilizations.json', () => {
    const civilizations = JSON.parse(read('civilizations.json')).civilization_list;
    const vanilla = loadVanillaCivilizations();
    for (const id of CHRONICLES_IDS) {
      expect(civilizations[id]).toEqual(vanilla[id]);
    }
    expect(civilizations[49].unique_unit_id).toBe(281); // Throwing Axeman, the 46th civ of the mod
  });

  test('keep their names', () => {
    const strings = read('strings.txt');
    expect(strings).toContain('10315 "Civ44"');
    expect(strings).toContain('10319 "Civ45"');
    expect(strings).toContain('10323 "Civ49"');
    for (const id of CHRONICLES_IDS) {
      expect(strings).not.toMatch(new RegExp(`^(${10270 + id}|${90270 + id}|${120149 + id}) `, 'm'));
    }
  });
});
