const fs = require('fs');
const path = require('path');
const { createModFolder, copyLanguages, copyVoices } = require('../process_mod/modFiles.ts');

describe('Mod file steps', () => {
  const modsDir = path.join(__dirname, '..', 'modding', 'requested_mods');
  const testId = 'test-modfiles-' + Date.now();
  const resources = path.join(modsDir, testId, `${testId}-ui`, 'resources');

  afterAll(() => {
    fs.rmSync(path.join(modsDir, testId), { recursive: true, force: true });
  });

  test.each(['../evil', '..', 'a/b', 'a\\b', '', 'x; rm -rf y'])('should reject the mod id "%s"', async (id) => {
    await expect(createModFolder(id, true)).rejects.toThrow('Invalid mod id');
  });

  test('should copy the english strings to all languages', async () => {
    await createModFolder(testId, true);
    const strings = (language) => path.join(resources, language, 'strings', 'key-value', 'key-value-modded-strings-utf8.txt');
    fs.writeFileSync(strings('en'), '1 "test"\n');
    await copyLanguages(testId);

    const languages = fs.readdirSync(resources).filter((dir) => dir !== '_common');
    expect(languages).toHaveLength(16);
    for (const language of languages) {
      expect(fs.readFileSync(strings(language), 'utf8')).toBe('1 "test"\n');
    }
  });

  test('should copy voices and skip invalid languages', async () => {
    await createModFolder(testId, true);
    await copyVoices(testId, [0, 0, '../0']);
    const expected = fs.readdirSync(path.join(__dirname, '..', 'public', 'vanillaFiles', 'voiceFiles', '0'));
    expect(fs.readdirSync(path.join(resources, '_common', 'drs', 'sounds')).sort()).toEqual(expected.sort());
  });
});
