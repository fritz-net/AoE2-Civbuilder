const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { numBasicTechs } = require('../process_mod/constants.js');

const build = path.join(__dirname, '..', 'modding', 'build');
const dat = path.join(__dirname, '..', 'public', 'vanillaFiles', 'empires2_x2_p1.dat');
const STABLE = 101;

describe('Cards with effects of the Chronicles civs', () => {
  let dir;
  let dump;

  /** Commands of the techs that only this civ has, by the name of the tech */
  const commands = (civ, name) => dump.techs.filter((tech) => tech.civ === civ && tech.name.startsWith(name)).flatMap((tech) => dump.effects[tech.effect] ?? []);
  const teamBonus = (civ) => dump.effects[dump.civs[civ].teamBonusEffect];

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-chronicles-'));
    const each = (first, second) => [first, second];
    fs.writeFileSync(
      path.join(dir, 'data.json'),
      JSON.stringify({
        name: each('One', 'Two'),
        description: each('', ''),
        techtree: each(new Array(numBasicTechs).fill(1), new Array(numBasicTechs).fill(1)).map((tree) => [0, ...tree.slice(1)]),
        castletech: each([[68, 1]], [[0, 1]]),
        imptech: each([[67, 1]], [[67, 2]]),
        civ_bonus: each([[395, 1]], [[398, 1]]),
        team_bonus: each([[86, 1]], [[86, 2], [89, 1]]),
        architecture: each(1, 1),
        language: each(0, 0),
        wonder: each(0, 0),
        castle: each(0, 0),
        modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
        modifyDat: true,
      })
    );
    execFileSync(path.join(build, 'create-data-mod'), [path.join(dir, 'data.json'), dat, path.join(dir, 'out.dat'), path.join(dir, 'ai.json')], { stdio: 'ignore' });
    execFileSync(path.join(build, 'dump-civs'), [path.join(dir, 'out.dat'), path.join(dir, 'dump.json'), '1', '2'], { stdio: 'ignore' });
    dump = JSON.parse(fs.readFileSync(path.join(dir, 'dump.json'), 'utf8'));
  });

  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('infantry armors give cavalry the armor of the barding armors', () => {
    const shared = commands(1, 'C-Bonus, Cavalry shares infantry armor');
    const barding = [81, 82, 80].flatMap((tech) => dump.effects[dump.techs[tech].effect]);
    expect(barding.length).toBeGreaterThan(0);
    expect(shared).toEqual(barding);
  });

  test('Vedic Teachings counts 12 University techs, twice with two copies', () => {
    const faster = [5, -1, 4, 13];
    const rates = [1, 2].map((civ) => commands(civ, 'Vedic Teachings, ').filter((command) => faster.every((value, i) => command[i] === value)));
    expect(rates[0]).toHaveLength(12);
    expect(rates[1].reduce((rate, command) => rate * command[4], 1)).toBeCloseTo(rates[0].reduce((rate, command) => rate * command[4], 1) ** 2, 3);
  });

  test('Stable techs are faster for the team, also when the bonus is there twice', () => {
    const stableTechs = dump.techs.flatMap((tech, id) => (tech.locations[0]?.building === STABLE && tech.locations[0].time > 0 ? [id] : []));
    const faster = (civ) => teamBonus(civ).filter(([type]) => type === 103).map(([, tech]) => tech);
    expect(stableTechs).toContain(435);
    expect(faster(1)).toEqual(stableTechs);
    expect(faster(2)).toEqual([...stableTechs, ...stableTechs]);
  });
});
