/** Civ bonuses that once had other numbers than the civs of the game */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { AGES, Civ } = require('../mod_tests/civ.ts');
const { loadMod } = require('../mod_tests/loadMod.ts');
const { startServer, createMod } = require('./helpers/server.js');

const projectRoot = path.join(__dirname, '..');
const BRITONS = path.join(projectRoot, 'public', 'vanillaFiles', 'vanillaCivs', 'VanillaJson', 'Britons.json');

// Attributes of units and techs in effect commands
const [FOOD_COST, TRAIN_TIME] = [103, 101];
const [TECH_FOOD_COST, TECH_ALL_COSTS] = [13, 17];
const [MULTIPLY_UNIT, CHANGE_TECH_TIME, CHANGE_TECH] = [5, 103, 8];
const [GOLD_MINER, MILITIA, SKIRMISHER, SCORPION, HEAVY_SCORPION] = [579, 74, 7, 279, 542];
const INFANTRY_CLASS = 6;
const [HORSE_COLLAR, WHEELBARROW, BALLISTICS, CAREENING, PIKEMAN] = [14, 213, 93, 374, 197];
const [WORK_RATE, GOLD_COST] = [13, 105];

const BONUSES = [32, 57, 105, 123, 128, 306, 359];

describe('Civ bonuses with the numbers of the game', () => {
  let testDir;
  let server;
  let mod;
  let created;

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-values-'));
    let port;
    ({ server, port } = await startServer());
    const presets = BONUSES.map((bonus) => {
      const preset = JSON.parse(fs.readFileSync(BRITONS, 'utf8'));
      preset.alias = `Bonus ${bonus}`;
      preset.bonuses[0] = [[bonus, 1]];
      return preset;
    });
    const response = await createMod(port, `values-${Date.now()}`, presets);
    expect(response.status).toBe(200);
    created = response.headers.get('content-disposition').match(/filename="([^"]+)"/)[1];
    fs.writeFileSync(path.join(testDir, 'mod.zip'), Buffer.from(await response.arrayBuffer()));
    mod = loadMod(path.join(testDir, 'mod.zip'));
  }, 120000);

  afterAll(() => {
    server?.kill();
    fs.rmSync(testDir, { recursive: true, force: true });
    if (created) fs.rmSync(path.join(projectRoot, 'modding', 'requested_mods', created), { force: true });
  });

  /** Factor on a value of a unit or tech, from all bonus techs of the civ until the age */
  function factor(bonus, type, target, attribute, age = AGES.imperial) {
    const { id } = mod.civs[BONUSES.indexOf(bonus)];
    const civ = new Civ(mod.dump, id).play(age);
    const commands = [...civ.researched].filter((tech) => mod.dump.techs[tech].civ === id).flatMap((tech) => mod.dump.effects[mod.dump.techs[tech].effect] ?? []);
    const matches = commands.filter((command) => command[0] === type && (command[1] === target.id || (target.unitClass !== undefined && command[2] === target.unitClass)) && (command[2] === attribute || command[3] === attribute));
    expect(matches.length).toBeGreaterThan(0);
    return matches.reduce((product, command) => product * command[4], 1);
  }

  test('gold miners work 25% faster', () => {
    expect(factor(32, MULTIPLY_UNIT, { id: GOLD_MINER }, WORK_RATE)).toBeCloseTo(1.25);
  });

  test.each([['dark', 0.85], ['feudal', 0.8], ['castle', 0.75], ['imperial', 0.7]])('military units cost less food in the %s age', (age, expected) => {
    expect(factor(57, MULTIPLY_UNIT, { id: MILITIA, unitClass: INFANTRY_CLASS }, FOOD_COST, AGES[age])).toBeCloseTo(expected);
  });

  test('economic upgrades cost -40% food', () => {
    for (const id of [HORSE_COLLAR, WHEELBARROW]) expect(factor(105, CHANGE_TECH, { id }, TECH_FOOD_COST)).toBeCloseTo(0.6);
  });

  test('Dock and University technologies cost -25%', () => {
    for (const id of [BALLISTICS, CAREENING]) expect(factor(123, CHANGE_TECH, { id }, TECH_ALL_COSTS)).toBeCloseTo(0.75);
  });

  test('military units train 15% faster', () => {
    expect(factor(128, MULTIPLY_UNIT, { id: MILITIA, unitClass: INFANTRY_CLASS }, TRAIN_TIME)).toBeCloseTo(1 / 1.15);
  });

  test('Scorpions cost -50% gold', () => {
    for (const id of [SCORPION, HEAVY_SCORPION]) expect(factor(306, MULTIPLY_UNIT, { id }, GOLD_COST)).toBeCloseTo(0.5);
  });

  test('Skirmishers train and Pikemen are upgraded 15% faster', () => {
    expect(factor(359, MULTIPLY_UNIT, { id: SKIRMISHER }, TRAIN_TIME)).toBeCloseTo(1 / 1.15);
    expect(factor(359, CHANGE_TECH_TIME, { id: PIKEMAN }, -1)).toBeCloseTo(1 / 1.15);
  });
});
