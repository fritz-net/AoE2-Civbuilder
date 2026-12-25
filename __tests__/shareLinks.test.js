const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const presets = path.join(root, 'public', 'vanillaFiles', 'vanillaCivs', 'VanillaJson');

// common.js is a browser script, so its functions are read from its global scope
const context = vm.createContext({ console: { log() {} }, module: { exports: {} }, window: { addEventListener() {} }, document: { addEventListener() {} } });
vm.runInContext(fs.readFileSync(path.join(root, 'public', 'js', 'common.js'), 'utf8'), context);

const sorted = (tree) => tree.map((ids) => [...ids].sort((a, b) => a - b));

describe('Share links of the classic UI', () => {
  test.each(['Muisca', 'Danes', 'Britons', 'Wei'])('%s keep their tech tree and bonuses', (name) => {
    const civ = JSON.parse(fs.readFileSync(path.join(presets, `${name}.json`), 'utf8'));
    // Links hold flag colors up to 15 only
    civ.flag_palette = [-1, 1, 5, 6, 7, 3, 3, 3];
    const decrypted = JSON.parse(context.decryptPath(context.encryptJson(civ)));
    expect(sorted(decrypted.tree)).toEqual(sorted(civ.tree));
    expect(decrypted.bonuses).toEqual(civ.bonuses);
    expect(decrypted.castle).toBe(civ.castle);
  });

  test('civs without the new units keep the older link format', () => {
    const civ = JSON.parse(fs.readFileSync(path.join(presets, 'Wei.json'), 'utf8'));
    // Trees from before Warships were in them
    civ.tree = [civ.tree[0].filter((id) => id < 2550), civ.tree[1], civ.tree[2].filter((id) => ![34, 35, 1452].includes(id))];
    expect(context.encryptJson(civ).split('!')).toHaveLength(4);
  });
});
