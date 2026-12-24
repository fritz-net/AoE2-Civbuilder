/**
 * The base units of the custom unit editor have to be the units they are named after in the dat.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const editor = fs.readFileSync(path.join(root, 'src/frontend/app/composables/useCustomUU.ts'), 'utf8');
const unitIDs = Object.fromEntries(
  [...fs.readFileSync(path.join(root, 'modding/enums/unit_ids.h'), 'utf8').matchAll(/UNIT_(\w+) = (\d+)/g)].map(([, name, id]) => [name, Number(id)])
);

// Where the name in the editor differs from the one in the game
const enumNames = {
  'Flemish Militia Female': 'FLEMISHPIKEMANF',
  Longswordman: 'LONG_SWORDSMAN',
  Karambit: 'KARAMBIT_WARRIOR',
  'Camel Line': 'CAMEL_RIDER',
  'Battering Ram': 'BATTERING_RAM_1', // BATTERING_RAM is the one from before DE
};
const enumName = (name) => enumNames[name] ?? name.replace(/ Line$/, '').replace(/[ -]/g, '_').toUpperCase();

const options = [...editor.matchAll(/\{ id: (\d+), name: '([^']+)', type: '(\w+)'(.*?)\}/g)].map(([, id, name, type, rest]) => ({
  id: Number(id),
  name,
  type,
  icon: rest.match(/techtreeIconId: (\d+)/)?.[1] ?? rest.match(/uuGraphicId: (\d+)/)[1],
}));

test('finds the base units', () => {
  expect(options.length).toBeGreaterThan(40);
});

test.each(options)('$name has the ID of that unit', ({ id, name }) => {
  expect(id).toBe(unitIDs[enumName(name)]);
});

test.each(options)('$name has an icon', ({ icon }) => {
  expect(fs.existsSync(path.join(root, 'public/aoe2techtree/img/Units', `${icon}.jpg`))).toBe(true);
});

test.each(['infantry', 'cavalry', 'archer', 'siege'])('the default base unit of %s can be selected', (type) => {
  const id = Number(editor.match(new RegExp(`${type}: \\{\\s+baseUnit: (\\d+)`))[1]);
  expect(options.filter((option) => option.type === type).map((option) => option.id)).toContain(id);
});
