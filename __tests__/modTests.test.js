/**
 * Checks finished mods with mod_tests/, once with the script for CI and once with the one for the game.
 * See mod_tests/README.md.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkMod } = require('../mod_tests/checkMod.ts');
const { loadMod } = require('../mod_tests/loadMod.ts');
const { makeTest } = require('../mod_tests/makeScenario.ts');
const { compareResult, readResult } = require('../mod_tests/compareResult.ts');
const { startServer, createMod } = require('./helpers/server.js');
const { playScenario } = require('./helpers/fakeGame.js');

const projectRoot = path.join(__dirname, '..');
const civsDir = path.join(projectRoot, 'public', 'vanillaFiles', 'vanillaCivs', 'VanillaJson');
const loadCiv = (name) => JSON.parse(fs.readFileSync(path.join(civsDir, `${name}.json`), 'utf8'));

const ARCHER = 4;
const ARBALESTER = 492;
const MILITIA = 74;
const CHAMPION = 567;
const LOOM = 22;

const customUnit = {
  type: 'custom', unitType: 'infantry', baseUnit: 25, name: 'Test Guard', health: 123, attack: 17, meleeArmor: 3, pierceArmor: 2,
  attackSpeed: 2, speed: 1, range: 0, minRange: 0, cost: { food: 60, wood: 0, stone: 0, gold: 30 }, trainTime: 12, lineOfSight: 5,
  heroMode: false, attackBonuses: [],
};

// Faults of the generator that are not fixed yet. Remove them here when they are.
const KNOWN_PROBLEMS = fs.readFileSync(path.join(__dirname, 'fixtures', 'knownModProblems.txt'), 'utf8').split('\n').filter(Boolean);

describe('mod_tests', () => {
  const seed = `mod-tests-${Date.now()}`;
  let testDir;
  let server;
  let port;
  const created = [];

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-mod-tests-'));
    ({ server, port } = await startServer());
  }, 60000);

  afterAll(() => {
    server?.kill();
    fs.rmSync(testDir, { recursive: true, force: true });
    created.forEach((file) => fs.rmSync(path.join(projectRoot, 'modding', 'requested_mods', file), { force: true }));
  });

  async function build(name, presets) {
    const response = await createMod(port, `${seed}-${name}`, presets);
    expect(response.status).toBe(200);
    created.push(response.headers.get('content-disposition').match(/filename="([^"]+)"/)[1]);
    const file = path.join(testDir, `${name}.zip`);
    fs.writeFileSync(file, Buffer.from(await response.arrayBuffer()));
    return loadMod(file);
  }

  test('the civs of the game have no new problems as a mod', async () => {
    // Inca is an older copy of Incas
    const names = fs.readdirSync(civsDir).map((file) => path.basename(file, '.json')).filter((name) => name !== 'Inca');
    const mod = await build('vanilla', names.map(loadCiv));
    expect(mod.civs.length).toBe(names.length);
    // Without the civ that is replaced, because that depends on the order
    const problems = checkMod(mod).map(({ civ, check, text }) => `${civ.replace(/ \(.*/, '')}: ${check}: ${text}`);
    expect(problems.sort()).toEqual([...KNOWN_PROBLEMS].sort());
  }, 120000);

  test('custom units of each type have the stats of the editor', async () => {
    const units = [
      { unitType: 'infantry', baseUnit: 725, attackBonuses: [{ class: 8, amount: 7 }, { class: 8, amount: 2 }] },
      { unitType: 'cavalry', baseUnit: 38, health: 111, attackBonuses: [{ class: 4, amount: 5 }] },
      { unitType: 'archer', baseUnit: 8, range: 6, minRange: 1, lineOfSight: 8 },
      { unitType: 'siege', baseUnit: 36, range: 12, minRange: 5, lineOfSight: 14, attackBonuses: [{ class: 11, amount: 10 }] },
    ];
    const mod = await build('custom', units.map((unit) => ({ ...loadCiv('Britons'), bonuses: [[], [{ ...customUnit, ...unit }], [0], [0], []] })));
    expect(mod.civs.map((civ) => civ.customUnit.unitType)).toEqual(units.map(({ unitType }) => unitType));
    expect(checkMod(mod).filter(({ check }) => check === 'custom unit')).toEqual([]);
  }, 60000);

  test('the upgrades in the tooltips of created units have an effect', async () => {
    const SABOTEUR = 41;
    const WARRIOR_MONK = 75;
    const SIEGE_ENGINEERS = 377;
    const SANCTITY = 231;
    const FERVOR = 252;
    const mod = await build('created', [SABOTEUR, WARRIOR_MONK].map((index) => ({ ...loadCiv('Britons'), bonuses: [[], [index], [0], [0], []] })));
    const changes = (tech, unitID) => mod.dump.effects[mod.dump.techs[tech].effect].filter(([type, unit]) => type !== 2 && type !== 3 && unit === unitID).length;
    const [saboteur, warriorMonk] = mod.civs;
    for (const key of ['uniqueUnit', 'eliteUnit']) {
      expect(changes(SIEGE_ENGINEERS, saboteur[key])).toBe(2);
      expect(changes(SANCTITY, warriorMonk[key])).toBeGreaterThan(0);
      expect(changes(FERVOR, warriorMonk[key])).toBeGreaterThan(0);
    }
  }, 60000);

  describe('with a small mod', () => {
    let mod;
    let test8;
    beforeAll(async () => {
      const franks = loadCiv('Franks');
      franks.bonuses[1] = [customUnit];
      mod = await build('small', [loadCiv('Britons'), franks, loadCiv('Celts')]);
      const template = fs.readFileSync(path.join(projectRoot, 'mod_tests', 'unitTest.xs'), 'utf8');
      test8 = makeTest(mod, mod.civs, 'test', template, 'small');
    }, 60000);

    const clone = () => structuredClone(mod);
    const texts = (broken) => checkMod(broken).map(({ check, text }) => `${check}: ${text}`);
    const unitOf = (broken, civ, id) => broken.dump.civs[broken.civs[civ].id].units.find((unit) => unit.id === id);

    test('finds nothing if the mod is right', () => {
      expect(checkMod(mod)).toEqual([]);
    });

    test('finds a tech that the civ can not get', () => {
      const broken = clone();
      broken.dump.techs[LOOM].civ = 99;
      expect(texts(broken)).toContain(`tree: Tech Loom (${LOOM}) is in the tech tree, but the civ can't get it`);
    });

    test('finds two units on one button', () => {
      const broken = clone();
      unitOf(broken, 0, ARBALESTER).locations = unitOf(broken, 0, CHAMPION).locations;
      expect(texts(broken)).toContainEqual(expect.stringMatching(/^button: Barracks.*\(12\), button 1: unit .*\(567\) and unit .*\(492\)/));
    });

    test('finds an invisible unit and wrong values of a custom unit', () => {
      const broken = clone();
      const unit = unitOf(broken, 1, broken.civs[1].uniqueUnit);
      unit.standingGraphic = -1;
      unit.hp = 100;
      expect(texts(broken)).toEqual(expect.arrayContaining([
        expect.stringMatching(/^graphic: .*has no graphic/),
        'custom unit: Test Guard: HP is 100 instead of 123',
      ]));
    });

    describe('the script for the game', () => {
      const compare = (faults) => {
        const units = Object.fromEntries(mod.dump.civs[mod.civs[0].id].units.map(({ id, name }) => [id, name]));
        const expected = { scenarios: [test8.expected], unitNames: units, techNames: mod.dump.techs.map(({ name }) => name), strings: {}, unitStrings: Object.fromEntries(mod.civs.map(({ id }) => [id, {}])), techStrings: {} };
        const result = playScenario(test8.script, mod.dump, mod.civs.map(({ id }) => id), faults);
        return [...new Set(compareResult(expected, readResult(result)).map(({ text }) => text))];
      };

      test('has no comments, the scenario editor can not parse them', () => {
        expect(test8.script).not.toContain('//');
      });

      test('gives the expected result if the game does the same as mod_tests/civ.ts', () => {
        expect(compare()).toEqual([]);
      });

      test('notices units that are missing, vanish or have other stats', () => {
        expect(compare({ hidden: [ARCHER] })).toContain(`Imperial Age: ARCHR (${ARCHER}) is not available`);
        expect(compare({ stats: [ARCHER] }).some((text) => /^Imperial Age: ARCHR \(4\) has HP/.test(text))).toBe(true);
        const vanished = compare({ vanishing: [CHAMPION] }).join('\n');
        expect(vanished).toMatch(/\(74\) was created, but is gone \d+ seconds later/);
        expect(compare({ stuck: true })).toContain('Feudal Age was not reached (state 0), so nothing after it was compared');
        expect(compare({ killed: 2 })).toEqual(['2 units were killed by other players, so missing units can have died in a fight']);
        expect(vanished).toMatch(/\(74\) at .* was trained, but never appeared/);
      });
    });
  });
});
