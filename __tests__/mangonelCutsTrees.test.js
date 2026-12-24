/**
 * "Mangonels can cut trees" copies the Onager's task for attacking trees to the Mangonel of that civ.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const buildDir = path.join(projectRoot, 'modding', 'build');
const vanillaDat = path.join(projectRoot, 'public', 'vanillaFiles', 'empires2_x2_p1.dat');

const MANGONEL = 280;
const ONAGER = 550;
const MANGONELS_CUT_TREES = 213;

test('only the civ with the bonus has Mangonels that can cut trees', () => {
  const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-mangonel-'));
  try {
    const file = (name) => path.join(testDir, name);
    const bonuses = [[], [MANGONELS_CUT_TREES]];
    const perCiv = (value) => bonuses.map(() => value);
    fs.writeFileSync(file('data.json'), JSON.stringify({
      name: perCiv('Test'),
      description: perCiv(''),
      techtree: perCiv([0, ...Array(168).fill(1)]),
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
    execFileSync(path.join(buildDir, 'create-data-mod'), [file('data.json'), vanillaDat, file('out.dat'), file('ai.json')], { stdio: 'ignore' });
    execFileSync(path.join(buildDir, 'extract-dat-info'), [file('out.dat'), file('out.json')], { stdio: 'ignore' });

    // Civ 0 is Gaia
    const [, without, withBonus] = JSON.parse(fs.readFileSync(file('out.json'), 'utf8')).tree_attackers;
    expect(without).toContain(ONAGER);
    expect(without).not.toContain(MANGONEL);
    expect(withBonus).toContain(MANGONEL);
  } finally {
    fs.rmSync(testDir, { recursive: true, force: true });
  }
}, 60000);
