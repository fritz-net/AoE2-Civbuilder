/** The tech tree of the website has to show the same units and techs for a bonus as the tech tree of the mod */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createTechtreeJson } = require('../process_mod/createTechtreeJson.js');
const { indexDictionary, numBasicTechs, numBonuses } = require('../process_mod/constants.js');
const { BONUS_TECH_MAPPINGS, getBonusEffects } = require('../src/frontend/app/composables/useBonusTechMapping.ts');
const { getConnections, getDefaultTree } = require('../src/frontend/app/composables/useTechtree.ts');
const { IMPERIAL_PALADIN } = require('../src/frontend/app/composables/useTechtreeData.ts');

const IMPERIAL_PALADIN_IN_DAT = 9999;
const { createDefaultTree } = require('../src/shared/civTree.js');
const [Unit, Building, Tech] = createDefaultTree();
const START = { Unit, Building, Tech };
const TYPES = ['Unit', 'Building', 'Tech'];

describe('Bonuses that give units or techs', () => {
  let dir;
  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-bonus-mapping-'));
  });
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  /** Availability of all nodes in the tech tree of the mod */
  function modTree(bonus, selected) {
    const techtree = Array(numBasicTechs).fill(0);
    TYPES.forEach((type, i) => selected[type].forEach((id) => indexDictionary[i][id] !== undefined && (techtree[indexDictionary[i][id]] = 1)));
    fs.writeFileSync(path.join(dir, 'data.json'), JSON.stringify({
      techtree: [techtree],
      civ_bonus: [bonus?.bonusType === 'civ' ? [bonus.bonusId] : []],
      team_bonus: [bonus?.bonusType === 'team' ? [bonus.bonusId] : []],
    }));
    fs.writeFileSync(path.join(dir, 'techtree-ids.json'), JSON.stringify({ civs: [{ imperialPaladin: { id: IMPERIAL_PALADIN_IN_DAT, tech: 9999 } }] }));
    createTechtreeJson(path.join(dir, 'data.json'), path.join(dir, 'trees'));
    const tree = JSON.parse(fs.readFileSync(path.join(dir, 'trees', 'BRITONS.json'), 'utf8'));
    return new Map([...tree.civ_techs_buildings, ...tree.civ_techs_units].map((node) => [`${node['Use Type']}:${node['Node ID']}`, node['Node Status'] !== 'NotAvailable']));
  }

  const keyOf = (id) => {
    const [type, number] = id.split('_');
    return `${type[0].toUpperCase()}${type.slice(1)}:${Number(number) === IMPERIAL_PALADIN ? IMPERIAL_PALADIN_IN_DAT : number}`;
  };
  const select = (ids) => {
    const selected = { Unit: [...START.Unit], Building: [...START.Building], Tech: [...START.Tech] };
    ids.map(keyOf).forEach((key) => selected[key.split(':')[0]].push(Number(key.split(':')[1])));
    return selected;
  };
  const newNodes = (before, after) => [...after].filter(([key, available]) => available && !before.get(key)).map(([key]) => key);
  const cases = BONUS_TECH_MAPPINGS.map((mapping) => [`${mapping.bonusType} ${mapping.bonusId}`, mapping]);

  test.each(cases)('%s gives the same as in the mod', (_, mapping) => {
    const { gives, needs = [], replaces = [] } = mapping;
    const before = modTree(undefined, select(needs));
    const after = modTree(mapping, select(needs));

    // Heavy Warships are picked, but without a ship to upgrade the mod only has them if the Dragon Ship needs them
    const added = newNodes(before, after).filter((key) => !needs.map(keyOf).includes(key));
    expect(added.sort()).toEqual(gives.map(({ id }) => keyOf(id)).sort());
    expect(replaces.filter((id) => after.get(keyOf(id)))).toEqual([]);
  });

  test.each(cases)('%s shows and locks everything that it gives and needs', (_, { bonusType, bonusId }) => {
    const effects = getBonusEffects({ [bonusType]: [bonusId] });
    const shown = getDefaultTree(600, effects).lanes.flatMap((lane) => Object.values(lane.rows).flat()).map(({ id }) => id);
    expect(new Set(shown).size).toBe(shown.length);

    const locked = [...effects.given, ...effects.needed];
    expect(locked.filter((id) => !shown.includes(id))).toEqual([]);
    expect(shown.filter((id) => effects.replaced.has(id))).toEqual([]);

    // Switching a node off also switches off the nodes below it, so everything above has to stay on too
    const parents = new Map(getConnections(effects).map(([from, to]) => [to, from]));
    const start = Object.entries(START).flatMap(([type, ids]) => ids.map((id) => `${type.toLowerCase()}_${id}`));
    const isSafe = (id) => id.startsWith('building_') || locked.includes(id) || start.includes(id);
    expect(locked.map((id) => parents.get(id)).filter((id) => id && !isSafe(id))).toEqual([]);
  });

  // 295 garrisons livestock in the Mill, and livestock gives no food in a Settlement
  test.each([
    [[367], 'building_2556'],
    [[367, 295], 'building_68'],
    [[374, 295, 356], 'building_68'],
    [[374, 295, 280], 'building_1734'],
    [[295], 'building_68'],
  ])('civs with the bonuses %j have their Mill techs in %s', (civ, mill) => {
    const effects = getBonusEffects({ civ });
    const shown = getDefaultTree(600, effects).lanes.flatMap((lane) => Object.values(lane.rows).flat()).map(({ id }) => id);
    expect(['building_68', 'building_1734'].filter((id) => shown.includes(id))).toEqual(mill === 'building_2556' ? [] : [mill]);
    expect(shown.includes('building_2556')).toBe(civ.some((id) => id === 367 || id === 374));

    const firstTech = civ.includes(356) ? 'tech_1014' : 'tech_14';
    const parents = getConnections(effects).filter(([, to]) => to === firstTech || to === 'building_84').map(([from]) => from);
    expect(parents).toEqual([mill, mill]);
  });

  test('no bonus that gives a unit, building or tech is missing in the table', () => {
    const missing = [];
    const everything = { Unit: Object.keys(indexDictionary[0]), Building: Object.keys(indexDictionary[1]), Tech: Object.keys(indexDictionary[2]) };
    const before = modTree(undefined, everything);
    for (const [bonusType, index] of [['civ', 0], ['team', 4]]) {
      for (let bonusId = 0; bonusId < numBonuses[index]; bonusId++) {
        if (BONUS_TECH_MAPPINGS.some((mapping) => mapping.bonusType === bonusType && mapping.bonusId === bonusId)) continue;
        const nodes = newNodes(before, modTree({ bonusType, bonusId }, everything));
        if (nodes.length) missing.push(`${bonusType} ${bonusId}: ${nodes}`);
      }
    }
    expect(missing).toEqual([]);
  }, 60000);
});
