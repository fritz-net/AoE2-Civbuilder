/**
 * A charged attack of the base unit adds to the attack of the design, the game showed 12+1 for a Samurai with 12 attack.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const buildDir = path.join(projectRoot, 'modding', 'build');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');
const SAMURAI = 291;
const URUMI_SWORDSMAN = 1735;
const WAR_ELEPHANT = 239;
const baseUnits = [SAMURAI, URUMI_SWORDSMAN, WAR_ELEPHANT];

describe('Abilities of the base unit', () => {
  let testDir;
  let vanilla;
  let customUnits;

  beforeAll(() => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-abilities-'));
    const file = (name) => path.join(testDir, name);
    const perCiv = (value) => baseUnits.map(() => value);
    fs.writeFileSync(file('data.json'), JSON.stringify({
      name: perCiv('Test'),
      description: perCiv(''),
      techtree: perCiv([0, ...Array(168).fill(1)]),
      castletech: perCiv([0]),
      imptech: perCiv([0]),
      civ_bonus: perCiv([]),
      team_bonus: perCiv([0]),
      architecture: perCiv(1),
      language: perCiv(0),
      wonder: perCiv(0),
      castle: perCiv(0),
      custom_units: baseUnits.map((baseUnit) => ({ type: 'custom', name: 'Test', baseUnit, attack: 12 })),
      modifiers: { randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 },
      modifyDat: true,
    }));
    execFileSync(path.join(buildDir, 'create-data-mod'), [file('data.json'), vanillaDat, file('out.dat'), file('ai.json')], { stdio: 'ignore' });
    const readUnits = (dat) => {
      execFileSync(path.join(buildDir, 'extract-dat-info'), [dat, file('info.json')], { stdio: 'ignore' });
      return new Map(JSON.parse(fs.readFileSync(file('info.json'), 'utf8')).units.map((unit) => [unit.id, unit]));
    };
    vanilla = readUnits(vanillaDat);
    const units = readUnits(file('out.dat'));
    customUnits = JSON.parse(fs.readFileSync(file('techtree-ids.json'), 'utf8')).civs.map(({ uniqueUnit }) => [
      units.get(uniqueUnit.base.id),
      units.get(uniqueUnit.elite.id),
    ]);
  }, 60000);

  afterAll(() => {
    fs.rmSync(testDir, { recursive: true, force: true });
  });

  test.each([SAMURAI, URUMI_SWORDSMAN])('the charged attack of unit %i is not kept', (baseUnit) => {
    expect(vanilla.get(baseUnit).max_charge).toBeGreaterThan(0);
    for (const unit of customUnits[baseUnits.indexOf(baseUnit)]) {
      expect(unit).toMatchObject({ max_charge: 0, special_ability: 0, blast_width: 0 });
    }
  });

  test('trample damage is kept', () => {
    const { blast_width } = vanilla.get(WAR_ELEPHANT);
    expect(blast_width).toBeGreaterThan(0);
    for (const unit of customUnits[baseUnits.indexOf(WAR_ELEPHANT)]) {
      expect(unit.blast_width).toBe(blast_width);
    }
  });
});
