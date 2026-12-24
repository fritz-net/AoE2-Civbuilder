/**
 * The Imperial Paladin is a unit that create-data-mod adds to the dat, so its ID differs between dat versions.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');

const projectRoot = path.join(__dirname, '..');
const buildDir = path.join(projectRoot, 'modding', 'build');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');

const IMPERIAL_PALADIN = 363;
const SAVAR = 314;
const PALADIN_INDEX = 34; // In the techtree array

describe('Imperial Paladin', () => {
  let testDir;
  let ids;
  let trees;
  let dat;

  beforeAll(() => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-imperial-paladin-'));
    const dataPath = path.join(testDir, 'data.json');
    const outputDat = path.join(testDir, 'out.dat');
    const bonuses = [[IMPERIAL_PALADIN], [[IMPERIAL_PALADIN, 1]], [], [IMPERIAL_PALADIN, SAVAR], [IMPERIAL_PALADIN]];
    const perCiv = (value) => bonuses.map(() => value);
    const techtree = perCiv([1, ...Array(168).fill(1)]);
    techtree[4] = techtree[4].map((value, i) => (i === PALADIN_INDEX ? 0 : value));
    fs.writeFileSync(dataPath, JSON.stringify({
      name: perCiv('Test'),
      description: perCiv(''),
      techtree,
      castletech: perCiv([0]),
      imptech: perCiv([0]),
      civ_bonus: bonuses,
      team_bonus: perCiv([0]),
      architecture: perCiv(1),
      language: perCiv(0),
      wonder: perCiv(0),
      castle: perCiv(0),
      modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
      modifyDat: true,
    }));
    execFileSync(path.join(buildDir, 'create-data-mod'), [dataPath, vanillaDat, outputDat, path.join(testDir, 'ai.json')], { stdio: 'ignore' });
    createTechtreeJson(dataPath, path.join(testDir, 'CivTechTrees'));

    ids = JSON.parse(fs.readFileSync(path.join(testDir, 'techtree-ids.json'), 'utf8')).civs;
    trees = ['BRITONS', 'FRANKS', 'GOTHS', 'TEUTONS', 'JAPANESE'].map((civ) =>
      JSON.parse(fs.readFileSync(path.join(testDir, 'CivTechTrees', `${civ}.json`), 'utf8')).civ_techs_units);

    const infoPath = path.join(testDir, 'info.json');
    execFileSync(path.join(buildDir, 'extract-dat-info'), [outputDat, infoPath], { stdio: 'ignore' });
    dat = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
  }, 60000);

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  const findNode = (tree) => tree.find((node) => node.Name === 'Imperial Paladin');

  test('the recorded unit and tech are in the dat', () => {
    const { id, tech } = ids[0].imperialPaladin;
    expect(dat.units.find((unit) => unit.id === id).name).toBe('IMPALADIN');
    expect(dat.techs.find((other) => other.id === tech).name).toContain('Imperial Paladin');
  });

  test('the techtree node is next to the Paladin and uses the IDs from the dat', () => {
    const { id, tech } = ids[0].imperialPaladin;
    expect(findNode(trees[0])).toMatchObject({ 'Node ID': id, 'Link ID': 283, 'Trigger Tech ID': tech, 'Node Status': 'ResearchedCompleted' });
  });

  test('the second civ refers to its own copy of the tech', () => {
    const { tech } = ids[1].imperialPaladin;
    expect(ids[1].techCopies[tech]).toBeDefined();
    expect(findNode(trees[1])['Trigger Tech ID']).toBe(ids[1].techCopies[tech]);
  });

  test('civs that can not upgrade a Paladin do not get it', () => {
    expect(findNode(trees[2])).toBeUndefined();
    expect(findNode(trees[3])).toBeUndefined(); // Savar replaces Paladin
    expect(findNode(trees[4])['Node Status']).toBe('NotAvailable');
  });
});
