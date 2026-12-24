/**
 * The game ignores mod strings with an ID that its own string table doesn't contain and shows unrelated text instead,
 * e.g. "avoid_forest_zone" on the elite upgrade of the Ninja.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { interperateLanguage } = require('../process_mod/modStrings.js');
// [first, last] of the numeric IDs from 5000 in key-value-strings-utf8.txt, game build 26272505
const gameStringIdRanges = require('./fixtures/gameStringIdRanges.json');

const projectRoot = path.join(__dirname, '..');
const buildDir = path.join(projectRoot, 'modding', 'build');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');

// Units 39 to 77 are created by the mod, except for the ones that the game has now
const uniqueUnits = Array.from({ length: 39 }, (_, i) => 39 + i);
const CUSTOM_CIV = 0;
// Bearded Axe, Pavise, Carrack, Madrasah, Slavs' tech, Zealotry: no civ of the game has them anymore
const RETIRED_CASTLE_TECHS = [11, 16, 27, 28, 30, 48];
const CREATED_CASTLE_TECHS = [39, 40, 41, 42, 43, 53];
const CREATED_IMP_TECHS = [39, 40, 41, 42, 43, 50, 51, 52, 53];

describe('Strings and requirements of the units and techs in the dat', () => {
  let testDir;
  let strings;
  let ids;
  let units;
  let techs;

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-strings-'));
    const dataPath = path.join(testDir, 'data.json');
    const stringsPath = path.join(testDir, 'strings.txt');
    const datPath = path.join(testDir, 'out.dat');
    const infoPath = path.join(testDir, 'info.json');
    const perCiv = (value) => uniqueUnits.map(() => value);
    const castleTechs = [...RETIRED_CASTLE_TECHS, ...CREATED_CASTLE_TECHS];
    fs.writeFileSync(dataPath, JSON.stringify({
      name: perCiv('Test'),
      description: perCiv(''),
      techtree: uniqueUnits.map((unit) => [unit, ...Array(168).fill(1)]),
      castletech: uniqueUnits.map((_, i) => [castleTechs[i % castleTechs.length]]),
      imptech: uniqueUnits.map((_, i) => [CREATED_IMP_TECHS[i % CREATED_IMP_TECHS.length]]),
      civ_bonus: perCiv([]),
      team_bonus: uniqueUnits.map((_, i) => (i === 0 ? [[0, 1], [7, 2], 8] : [0])),
      architecture: perCiv(1),
      language: perCiv(0),
      wonder: perCiv(0),
      castle: perCiv(0),
      custom_units: uniqueUnits.map((_, i) => (i === CUSTOM_CIV ? { type: 'custom', name: 'My "Unit"', baseUnit: 25, pierceArmor: -3 } : null)),
      modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
      modifyDat: true,
    }));
    execFileSync(path.join(buildDir, 'create-data-mod'), [dataPath, vanillaDat, datPath, path.join(testDir, 'ai.json')], { stdio: 'ignore' });
    execFileSync(path.join(buildDir, 'extract-dat-info'), [datPath, infoPath], { stdio: 'ignore' });
    interperateLanguage(dataPath, stringsPath);

    // The strings are written through a stream
    let text = '';
    while (!text.includes('Upgrade to <b>Elite My Unit<b>')) {
      await new Promise((resolve) => setTimeout(resolve, 20));
      text = fs.existsSync(stringsPath) ? fs.readFileSync(stringsPath, 'utf8') : '';
    }
    strings = new Map([...text.matchAll(/^(\d+) +"(.*)"$/gm)].map(([, id, value]) => [Number(id), value]));
    ids = JSON.parse(fs.readFileSync(path.join(testDir, 'techtree-ids.json'), 'utf8')).civs;
    const info = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
    units = new Map(info.units.map((unit) => [unit.id, unit]));
    techs = new Map(info.techs.map((tech) => [tech.id, tech]));
  }, 60000);

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  const inGame = (id) => gameStringIdRanges.some(([first, last]) => first <= id && id <= last);

  test('only uses string IDs that the game has', () => {
    expect([...strings.keys()].filter((id) => id >= 5000 && !inGame(id))).toEqual([]);
  });

  test('all team bonuses are on one line, the civ picker shows no more', () => {
    expect(strings.get(120150).split('<b>Team Bonus:<b> \\n')[1]).toBe('• Relics generate +33% gold • Siege Workshops work 20% faster [x2] • Farms +10% food');
  });

  test('a civ without civ bonuses has a line that says so, the civ picker shows nothing otherwise', () => {
    expect(strings.get(120150)).toContain(' civilization \\n\\n• No civilization bonuses \\n\\n<b>Unique Unit:<b> \\n');
  });

  test('every elite unit and elite upgrade has its own name, button and tooltip', () => {
    const seen = new Set();
    ids.forEach(({ uniqueUnit }, i) => {
      // Centurion and Legionary are units of the game
      if (uniqueUnit.base.id < 2750) {
        return;
      }
      const elite = units.get(uniqueUnit.elite.id);
      const upgrade = techs.get(uniqueUnit.eliteTech);
      const name = strings.get(elite.language_dll_name);
      expect(name).toMatch(i === CUSTOM_CIV ? /^Elite My Unit$/ : /^Elite /);
      expect(seen.has(name)).toBe(false);
      seen.add(name);
      expect(strings.get(elite.language_dll_creation)).toBe(`Create ${name}`);
      expect(strings.get(elite.language_dll_name + 21000)).toContain(`Create <b>${name}<b> (<cost>)`);
      expect(strings.get(upgrade.language_dll_name)).toBe(name);
      expect(strings.get(upgrade.language_dll_description)).toBe(`Upgrade to ${name}`);
      expect(strings.get(upgrade.language_dll_name + 21000)).toContain(`Upgrade to <b>${name}<b> (<cost>)`);
      const base = units.get(uniqueUnit.base.id);
      expect(base.language_dll_creation).toBe(base.language_dll_name + 1000);
      expect(inGame(base.language_dll_name) && inGame(base.language_dll_creation)).toBe(true);
      // Some base units keep the name that the game has for them
      const baseName = strings.get(base.language_dll_name);
      if (baseName) {
        expect(strings.get(base.language_dll_creation)).toBe(`Create ${baseName}`);
        expect(strings.get(base.language_dll_name + 21000)).toContain(`Create <b>${baseName}<b> (<cost>)`);
      }
    });
    expect(seen.size).toBeGreaterThan(30);
  });

  test('no unit has negative pierce armor, the game shows 10000 for it', () => {
    const created = [...units.values()].filter((unit) => unit.id >= 2750 && unit.pierce_armor !== undefined);
    expect(created.length).toBeGreaterThan(70);
    expect(created.filter((unit) => unit.pierce_armor < 0 || unit.displayed_pierce_armor < 0)).toEqual([]);
  });

  test('every unique tech can be researched at its own button', () => {
    for (const civ of ids) {
      for (const [type, button] of [['castletech', 7], ['imptech', 8]]) {
        const tech = techs.get(civ[type][0].id);
        expect(tech.required_techs.length).toBeGreaterThanOrEqual(tech.required_tech_count);
        expect(tech.research_locations[0]).toMatchObject({ location_id: 82, button_id: button });
      }
    }
  });
});
