/**
 * /create with a custom unique unit and a chosen castle, through the real server and C++ builder.
 */
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const projectRoot = path.join(__dirname, '..');
const loadCiv = (name) =>
  JSON.parse(fs.readFileSync(path.join(projectRoot, 'public', 'vanillaFiles', 'vanillaCivs', 'VanillaJson', `${name}.json`), 'utf8'));

const customUnit = {
  type: 'custom', unitType: 'infantry', baseUnit: 25, name: 'Test Guard', health: 123, attack: 17, meleeArmor: 3, pierceArmor: 2,
  attackSpeed: 2, speed: 1, range: 0, minRange: 0, cost: { food: 60, wood: 0, stone: 0, gold: 30 }, trainTime: 12, lineOfSight: 5,
  heroMode: false, attackBonuses: [],
};

describe('/create with a custom unique unit', () => {
  const seed = `test-custom-unit-${Date.now()}`;
  const modsDir = path.join(projectRoot, 'modding', 'requested_mods');
  let server;
  let testDir;
  let response;
  let zipName;

  beforeAll(async () => {
    testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'civbuilder-custom-unit-'));
    // The port is fixed in server.js, so load it with a different one
    const script = `const http = require('http'); const listen = http.Server.prototype.listen;
      http.Server.prototype.listen = function (port, ...args) { return listen.call(this, 0, ...args).on('listening', () => console.log('PORT=' + this.address().port)); };
      require('./server.js');`;
    server = spawn('node', ['-e', script], { cwd: projectRoot });
    const port = await new Promise((resolve, reject) => {
      let output = '';
      server.stdout.on('data', (data) => {
        output += data;
        const match = output.match(/PORT=(\d+)/);
        if (match) resolve(match[1]);
      });
      server.on('exit', () => reject(new Error(`Server exited: ${output}`)));
    });

    const mongols = { ...loadCiv('Mongols'), castle: 5 };
    // The civ with the custom unit is last: writing the icons used to never finish then
    const franks = { ...loadCiv('Franks'), castle: 14 };
    franks.bonuses[1] = [customUnit];
    response = await fetch(`http://localhost:${port}/create`, {
      method: 'POST',
      body: new URLSearchParams({
        seed,
        presets: JSON.stringify({ presets: [mongols, franks] }),
        modifiers: JSON.stringify({ randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 }),
      }),
    });
    zipName = response.headers.get('content-disposition')?.match(/filename="([^"]+)"/)?.[1];
    const zip = path.join(testDir, 'mod.zip');
    fs.writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
    if (response.ok) execFileSync('unzip', ['-q', zip, 'data.json', 'techtree-ids.json', `${seed}-ui.zip`, '-d', testDir]);
    if (response.ok) execFileSync('unzip', ['-q', path.join(testDir, `${seed}-ui.zip`), '*key-value-modded-strings-utf8.txt', '-d', testDir]);
  }, 60000);

  afterAll(() => {
    server?.kill();
    fs.rmSync(testDir, { recursive: true, force: true });
    fs.rmSync(path.join(modsDir, seed), { recursive: true, force: true });
    if (zipName) fs.rmSync(path.join(modsDir, zipName), { force: true });
  });

  const read = (file) => JSON.parse(fs.readFileSync(path.join(testDir, file), 'utf8'));

  test('creates the mod', () => {
    expect(response.status).toBe(200);
  });

  test('passes the custom unit and the castles to the C++ builder', () => {
    const data = read('data.json');
    expect(data.castle.slice(0, 2)).toEqual([5, 14]);
    expect(data.custom_units.slice(0, 2)).toEqual([null, customUnit]);
    expect(data.techtree[0][0]).toBe(11); // Mangudai
    expect(data.techtree[1][0]).toBe(0);
  });

  test('gives the custom unit to its civ in the dat', () => {
    const [mongols, franks] = read('techtree-ids.json').civs;
    expect(franks.uniqueUnit.base.name).toBe('Test Guard');
    expect(franks.uniqueUnit.elite.name).toBe('Elite Test Guard');
    expect(mongols.uniqueUnit.base.name).not.toBe('Test Guard');
  });

  test('writes the name of the custom unit to the string IDs in the dat', () => {
    const { base, elite } = read('techtree-ids.json').civs[1].uniqueUnit;
    const strings = fs.readFileSync(path.join(testDir, 'resources/en/strings/key-value/key-value-modded-strings-utf8.txt'), 'utf8');
    expect(strings).toContain(`${base.nameStringID} "Test Guard"\n`);
    expect(strings).toContain(`${base.nameStringID + 1000} "Create Test Guard"\n`);
    expect(strings).toContain(`${elite.nameStringID} "Elite Test Guard"\n`);
    expect(strings).toContain('<b>Unique Unit:<b> \\nTest Guard\\n');
  });
});
