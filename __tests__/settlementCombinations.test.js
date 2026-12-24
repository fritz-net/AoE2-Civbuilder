/** Settlements, the Folwark and Pastures all change what the Mill does, and a civ can have any mix of them */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { checkMod } = require('../mod_tests/checkMod.ts');
const { AGES, Civ } = require('../mod_tests/civ.ts');
const { loadMod } = require('../mod_tests/loadMod.ts');
const { startServer, createMod } = require('./helpers/server.js');

const projectRoot = path.join(__dirname, '..');
const BRITONS = path.join(projectRoot, 'public', 'vanillaFiles', 'vanillaCivs', 'VanillaJson', 'Britons.json');

const [MILL, MINING_CAMP, LUMBER_CAMP, SETTLEMENT, FARM, PASTURE, MILL_COW] = [68, 584, 562, 2556, 50, 1889, 646];
const FARM_TECHS = { 14: 'Horse collar', 13: 'Heavy plow', 12: 'Crop rotation' };
const PASTURE_TECHS = { 1014: 'Livestock Husbandry', 1013: 'Enclosures', 1012: 'Grazing Grasslands' };
const [FOLWARK, COWS, PASTURES, EARLY_ECO_TECHS, LIVESTOCK_GARRISON] = [280, 222, 356, 105, 295];
const SETTLEMENT_BONUSES = [367, 371, 374, 379];

const CIVS = [
  ...SETTLEMENT_BONUSES.flatMap((bonus) => [[bonus], [bonus, FOLWARK], [PASTURES, bonus], [FOLWARK, PASTURES, bonus]]),
  [FOLWARK, ...SETTLEMENT_BONUSES, PASTURES, COWS],
  [FOLWARK, PASTURES],
  [EARLY_ECO_TECHS, PASTURES, FOLWARK],
  [PASTURES, FOLWARK, EARLY_ECO_TECHS],
  [LIVESTOCK_GARRISON, 374],
  [367, PASTURES, LIVESTOCK_GARRISON],
  [374, LIVESTOCK_GARRISON, FOLWARK],
];

describe('Settlements, Folwark and Pastures', () => {
  let testDir;
  let server;
  let mod;
  let problems;
  let created;

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-settlements-'));
    let port;
    ({ server, port } = await startServer());
    const presets = CIVS.map((bonuses) => {
      const preset = JSON.parse(fs.readFileSync(BRITONS, 'utf8'));
      preset.alias = bonuses.join(' ');
      preset.bonuses[0] = bonuses.map((bonus) => [bonus, 1]);
      preset.tree[2] = [...new Set([...preset.tree[2], ...Object.keys(FARM_TECHS), ...Object.keys(PASTURE_TECHS)].map(Number))];
      return preset;
    });
    const response = await createMod(port, `settlements-${Date.now()}`, presets);
    expect(response.status).toBe(200);
    created = response.headers.get('content-disposition').match(/filename="([^"]+)"/)[1];
    fs.writeFileSync(path.join(testDir, 'mod.zip'), Buffer.from(await response.arrayBuffer()));
    mod = loadMod(path.join(testDir, 'mod.zip'));
    problems = checkMod(mod);
  }, 120000);

  afterAll(() => {
    server?.kill();
    fs.rmSync(testDir, { recursive: true, force: true });
    if (created) fs.rmSync(path.join(projectRoot, 'modding', 'requested_mods', created), { force: true });
  });

  test.each(CIVS.map((bonuses, index) => [bonuses.join(', '), bonuses, index]))('civ with %s', (_, bonuses, index) => {
    const { id, tree } = mod.civs[index];
    const civ = new Civ(mod.dump, id).play();
    const hasSettlement = bonuses.some((bonus) => SETTLEMENT_BONUSES.includes(bonus));
    const hasFolwark = bonuses.includes(FOLWARK);
    const hasPastures = bonuses.includes(PASTURES);
    // Livestock produces no food in a Settlement
    const hasMill = hasFolwark || !hasSettlement || bonuses.includes(LIVESTOCK_GARRISON);
    const has = (building) => civ.available.has(building);

    // The Folwark is an upgrade of the Mill
    expect([MILL, LUMBER_CAMP, MINING_CAMP, SETTLEMENT, FARM, PASTURE].map(has)).toEqual([
      hasMill, !hasSettlement, !hasSettlement, hasSettlement, !hasPastures, hasPastures,
    ]);

    // Every field tech can be researched in every building that replaces the Mill. Civs can have their own copy of a tech.
    for (const name of Object.values(hasPastures ? PASTURE_TECHS : FARM_TECHS)) {
      const techs = [...civ.researched].map((tech) => mod.dump.techs[tech]).filter((tech) => tech.name.endsWith(name));
      expect(techs).toHaveLength(1);
      const places = techs[0].locations.map((location) => location.building).filter(has);
      expect(places).toEqual([...(has(MILL) ? [MILL] : []), ...(hasSettlement ? [SETTLEMENT] : [])]);
    }

    const shown = (type, node) => tree.find((other) => other['Use Type'] === type && other['Node ID'] === node);
    expect(shown('Building', 1734) !== undefined).toBe(hasFolwark);
    expect(shown('Building', SETTLEMENT) !== undefined).toBe(hasSettlement);
    const fieldTechs = tree.filter((node) => (hasPastures ? /^(Domestication|Pastoralism|Transhumance)$/ : /^(Horse Collar|Heavy Plow|Crop Rotation)$/).test(node.Name));
    expect(fieldTechs.map((node) => node['Building ID'])).toEqual(new Array(3).fill(hasFolwark ? 1734 : hasMill ? MILL : SETTLEMENT));
    expect(problems.filter((problem) => problem.civ.startsWith(`${bonuses.join(' ')} (`) && problem.check !== 'graphic')).toEqual([]);
  });

  test.each(CIVS.map((bonuses, index) => [bonuses, index]).filter(([bonuses]) => bonuses.includes(PASTURES)))('Pasture techs come in the age of the farm techs with %j', (bonuses, index) => {
    const { id, tree } = mod.civs[index];
    const count = Object.values(AGES).map((age) => {
      const civ = new Civ(mod.dump, id).play(age);
      return [...civ.researched].filter((tech) => Object.values(PASTURE_TECHS).some((name) => mod.dump.techs[tech].name.endsWith(name))).length;
    });
    const early = bonuses.includes(EARLY_ECO_TECHS);
    expect(count).toEqual(early ? [1, 2, 3, 3] : [0, 1, 2, 3]);
    const ages = ['Domestication', 'Pastoralism', 'Transhumance'].map((name) => tree.find((node) => node.Name === name)['Age ID']);
    expect(ages).toEqual(early ? [1, 2, 3] : [2, 3, 4]);
  });

  test('the Mill and Folwark have their own button next to the Settlement', () => {
    const buttonOf = (index, building) => mod.dump.civs[mod.civs[index].id].units.find((unit) => unit.id === building).locations.find((location) => location.building === 118).button;
    CIVS.forEach((bonuses, index) => {
      if ((bonuses.includes(FOLWARK) || bonuses.includes(LIVESTOCK_GARRISON)) && bonuses.some((bonus) => SETTLEMENT_BONUSES.includes(bonus))) {
        expect([MILL, 1734, SETTLEMENT].map((building) => buttonOf(index, building))).toEqual([3, 3, 2]);
      }
    });
  });

  test('Settlements sell the cows of the Mill', () => {
    const index = CIVS.findIndex((bonuses) => bonuses.includes(COWS));
    const { id } = mod.civs[index];
    expect(new Civ(mod.dump, id).play().available.has(MILL_COW)).toBe(true);
    expect(mod.dump.civs[id].units.find((unit) => unit.id === MILL_COW).locations.map((location) => location.building)).toEqual([MILL, SETTLEMENT]);
  });
});
