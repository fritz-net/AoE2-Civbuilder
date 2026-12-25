const { execFileSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const {
  numBasicTechs,
  indexDictionary,
} = require("../process_mod/constants.js");
const { CHOOSABLE_BUTTONS } = require("../src/shared/buttonLayout.js");
const { placeButtons } = require("../src/shared/buttonPlacement.js");

const root = path.join(__dirname, "..");
const build = path.join(root, "modding", "build");
const createDataMod = path.join(build, "create-data-mod");
const extractDatInfo = path.join(build, "extract-dat-info");
const dat = path.join(root, "public", "vanillaFiles", "empires2_x2_p1.dat");

const BARRACKS = 12;
const DOCK = 45;
const SIEGE_WORKSHOP = 49;
const STABLE = 101;
const CASTLE = 82;
const KNIGHT = 38;
const HULK = 2626;
const HEI_GUANG = 1944;
const EAGLE = 751;
const FIRE_LANCER = 1901;

const FULL_TREE = new Array(numBasicTechs).fill(1);

// All buildings and techs, but only these units
function treeWith(...units) {
  const tree = [...FULL_TREE];
  Object.values(indexDictionary[0]).forEach((index) => (tree[index] = 0));
  units.forEach((unit) => (tree[indexDictionary[0][unit]] = 1));
  tree[0] = 1;
  return tree;
}

// One config for several civs: [{ tree, bonuses, castletech, uu, buttons }]
function config(civs) {
  const each = (value) => civs.map(value);
  return {
    name: each((_, i) => `Civ ${i}`),
    description: each(() => ""),
    techtree: each(({ tree, uu = 1 }) => [uu, ...tree.slice(1)]),
    castletech: each(({ castletech = 0 }) => [castletech]),
    imptech: each(({ imptech = 0 }) => [imptech]),
    civ_bonus: each(({ bonuses = [] }) => bonuses.map((id) => [id, 1])),
    team_bonus: each(() => [0]),
    architecture: each(() => 1),
    language: each(() => 0),
    wonder: each(() => 0),
    castle: each(() => 0),
    button_layout: each(({ buttons = [] }) => buttons),
    modifiers: {
      randomCosts: false,
      hp: 1,
      speed: 1,
      blind: false,
      infinity: false,
      building: 1,
    },
    modifyDat: true,
  };
}

describe("Button layout", () => {
  let dir;

  beforeAll(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "civbuilder-buttons-"));
  });

  afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function run(civs, ...output) {
    const configPath = path.join(dir, "data.json");
    fs.writeFileSync(configPath, JSON.stringify(config(civs)));
    execFileSync(
      createDataMod,
      [
        configPath,
        dat,
        path.join(dir, "out.dat"),
        path.join(dir, "ai.json"),
        ...output,
      ],
      { cwd: dir, stdio: "ignore" },
    );
  }

  function layout(...civs) {
    const output = path.join(dir, "buttons.json");
    run(civs, output);
    return JSON.parse(fs.readFileSync(output, "utf8"));
  }

  // IDs of the units that a civ in the dat of the last run has in a building
  function trainedIn(civ, building) {
    const info = path.join(dir, "trained.json");
    execFileSync(extractDatInfo, [path.join(dir, "out.dat"), info, "", civ], {
      stdio: "ignore",
    });
    return JSON.parse(fs.readFileSync(info, "utf8"))
      .units.filter(({ train_locations = [] }) =>
        train_locations.some(({ unit_id }) => unit_id === building),
      )
      .map(({ id }) => id);
  }

  const items = (civ, building) => civ.find(({ id }) => id === building).items;
  const unit = (civ, building, id) =>
    items(civ, building).find((item) => item.type === "unit" && item.id === id);
  const buttons = (civ, building, type) =>
    items(civ, building)
      .filter((item) => item.type === type)
      .map(({ button }) => button);

  test("moves nothing without a collision", () => {
    const [civ] = layout({ tree: treeWith(KNIGHT, EAGLE) });
    civ.forEach((building) => {
      expect(building.conflicts).toEqual([]);
      building.items.forEach(({ button, origin }) =>
        expect(button).toBe(origin),
      );
    });
  });

  test("puts colliding units on free buttons at the top of the first page", () => {
    const [civ] = layout({ tree: treeWith(KNIGHT, HEI_GUANG) });
    expect(unit(civ, STABLE, KNIGHT).button).toBe(2);
    expect(unit(civ, STABLE, HEI_GUANG).button).toBe(1);
  });

  test("gives every item its own button and keeps full buildings on one page", () => {
    // Turtle Ship and Caravel share a Dock button with the Demolition Raft
    const [full, ships] = layout(
      { tree: FULL_TREE },
      { tree: FULL_TREE, bonuses: [50, 69] },
    );
    for (const civ of [full, ships]) {
      civ
        .filter(({ conflicts }) => conflicts.length > 0)
        .forEach((building) => {
          const used = building.items.map(({ button }) => button);
          expect(new Set(used).size).toBe(used.length);
        });
    }
    // All units of the Barracks or the Dock at once need a second page
    expect(
      Math.max(...items(full, STABLE).map(({ button }) => button)),
    ).toBeLessThanOrEqual(15);
    // Units take the two upper rows before research
    expect(Math.max(...buttons(full, STABLE, "unit"))).toBeLessThan(10);
    // The Catapult Galleon is the only ship that doesn't fit
    expect(buttons(ships, DOCK, "unit").filter((button) => button > 14)).toHaveLength(1);
    expect(Math.max(...buttons(ships, DOCK, "tech"))).toBeGreaterThan(20);
    // The page arrow is there
    expect(items(ships, DOCK).map(({ button }) => button)).not.toContain(15);
  });

  test("fills the first page before it starts a second one", () => {
    // More units join the full Siege Workshop
    const [civ] = layout({ tree: FULL_TREE, bonuses: [61, 337, 355, 361] });
    const used = items(civ, SIEGE_WORKSHOP).map(({ button }) => button);
    expect(Math.max(...used)).toBeGreaterThan(20);
    expect(used).toEqual(
      expect.arrayContaining([1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14]),
    );
  });

  test("respects the buttons the player has chosen", () => {
    const [chosen, second, twice] = layout(
      {
        tree: treeWith(EAGLE, FIRE_LANCER),
        buttons: [{ building: BARRACKS, unit: FIRE_LANCER, button: 4 }],
      },
      {
        tree: treeWith(EAGLE, FIRE_LANCER),
        buttons: [
          { building: BARRACKS, unit: FIRE_LANCER, button: 22 },
          { building: CASTLE, unit: "unique", button: 4 },
        ],
      },
      {
        tree: treeWith(EAGLE, FIRE_LANCER),
        buttons: [
          { building: BARRACKS, unit: EAGLE, button: 6 },
          { building: BARRACKS, unit: FIRE_LANCER, button: 6 },
        ],
      },
    );
    expect(unit(chosen, BARRACKS, FIRE_LANCER).button).toBe(4);
    expect(unit(chosen, BARRACKS, EAGLE).button).not.toBe(4);

    expect(unit(second, BARRACKS, FIRE_LANCER).button).toBe(22);
    expect(unit(second, BARRACKS, EAGLE).button).toBe(4);
    expect(
      items(second, CASTLE).find(({ key }) => key === "unique").button,
    ).toBe(4);

    expect(unit(twice, BARRACKS, EAGLE).button).toBe(6);
    expect(unit(twice, BARRACKS, FIRE_LANCER).button).toBe(4);
  });

  test("places everything the same way in the builder as in the mod", () => {
    let seed = 7;
    const random = (max) => {
      seed = (seed * 16807) % 2147483647;
      return seed % max;
    };
    const pick = (list) => list[random(list.length)];
    const civs = Array.from({ length: 40 }, (_, i) => ({
      tree: i % 4 === 0 ? FULL_TREE : FULL_TREE.map(() => (random(4) ? 1 : 0)),
      bonuses: Array.from({ length: i % 8 }, () => random(380)),
      uu: random(80),
    }));
    const automatic = layout(...civs);
    automatic.forEach((civ) =>
      civ.forEach((building) =>
        expect(placeButtons(building, []).items).toEqual(building.items),
      ),
    );

    const choices = automatic.map((civ) =>
      civ.flatMap((building) =>
        Array.from({ length: random(5) }, () => {
          const { type, key } = pick(building.items);
          return {
            building: building.id,
            [type]: key,
            button: pick(CHOOSABLE_BUTTONS),
          };
        }).filter((entry) => (entry.unit ?? entry.tech) !== undefined),
      ),
    );
    const chosen = layout(
      ...civs.map((civ, i) => ({ ...civ, buttons: choices[i] })),
    );
    // The hotkeys are set by the mod only
    const placed = ({ items }) =>
      items.map(({ button, pinned }) => ({ button, pinned }));
    let moved = 0;
    chosen.forEach((civ, i) =>
      civ.forEach((building, j) => {
        expect(placed(placeButtons(automatic[i][j], choices[i]))).toEqual(
          placed(building),
        );
        moved += building.items.filter(
          ({ button }, k) => button !== automatic[i][j].items[k].button,
        ).length;
      }),
    );
    expect(moved).toBeGreaterThan(500);
  });

  test("lists the units that replace a unit on its button", () => {
    const [civ, withoutElite] = layout(
      { tree: FULL_TREE },
      { tree: treeWith(KNIGHT, FIRE_LANCER) },
    );
    const upgrades = (item) => item.upgrades.map(({ id }) => id);
    const research = (building, line) =>
      items(civ, building).filter(
        (item) => item.type === "tech" && item.line === line,
      );
    const MILITIA_LINE = [75, 77, 473, 567];
    expect(upgrades(unit(civ, BARRACKS, 74))).toEqual(MILITIA_LINE);
    const militia = items(civ, BARRACKS).findIndex(({ id }) => id === 74);
    expect(research(BARRACKS, militia).map(upgrades)).toEqual([MILITIA_LINE]);

    // Moved together with its upgrade
    expect(upgrades(unit(civ, BARRACKS, FIRE_LANCER))).toEqual([1903]);
    expect(unit(withoutElite, STABLE, KNIGHT).upgrades).toEqual([]);
  });

  test("moves upgraded units along with the first unit of the line", () => {
    const ELITE_FIRE_LANCER = 1903;
    run([{ tree: FULL_TREE, buttons: [{ building: BARRACKS, unit: FIRE_LANCER, button: 22 }] }]);
    const info = path.join(dir, "line.json");
    execFileSync(extractDatInfo, [path.join(dir, "out.dat"), info, "", 1], {
      stdio: "ignore",
    });
    const { units } = JSON.parse(fs.readFileSync(info, "utf8"));
    const location = (unitID) =>
      units
        .find(({ id }) => id === unitID)
        .train_locations.find(({ unit_id }) => unit_id === BARRACKS);
    expect(location(FIRE_LANCER)).toMatchObject({ button_id: 22 });
    expect(location(ELITE_FIRE_LANCER)).toMatchObject({
      button_id: 22,
      hotkey_id: location(FIRE_LANCER).hotkey_id,
    });
  });

  test("ignores broken entries", () => {
    const [civ] = layout({
      tree: treeWith(KNIGHT),
      buttons: [
        null,
        5,
        {},
        { building: 9999, unit: 1, button: 1 },
        { building: STABLE, unit: KNIGHT, button: 15 },
      ],
    });
    expect(unit(civ, STABLE, KNIGHT).button).toBe(2);
  });

  test("sets hotkeys along with buttons", () => {
    // Crusader Knight and Anarchy
    run([{ tree: treeWith(EAGLE, FIRE_LANCER), uu: 39, castletech: 12 }]);
    const info = path.join(dir, "info.json");
    execFileSync(extractDatInfo, [path.join(dir, "out.dat"), info], {
      stdio: "ignore",
    });
    const { units, techs } = JSON.parse(fs.readFileSync(info, "utf8"));

    const eliteUpgrade = techs.find(({ name }) =>
      /Elite Crusader Knight$/.test(name),
    );
    expect(eliteUpgrade.research_locations[0]).toMatchObject({
      button_id: 6,
      hotkey_id: 18441,
    });
    const barracksUnit = units.find(({ name }) => name === "BARRACKSUU0");
    expect(barracksUnit.train_locations[0].hotkey_id).toBeGreaterThan(16000);
  });

  test("hides the unique unit of the replaced civ", () => {
    // The civs replace Britons (Longbowman) and Franks (Throwing Axeman)
    run([
      {
        tree: FULL_TREE,
        uu: 8, // War Elephant
        buttons: [{ building: CASTLE, unit: "unique", button: 4 }],
      },
      { tree: FULL_TREE, uu: 0 }, // Longbowman
    ]);
    const castleUnits = (civ) => trainedIn(civ, CASTLE);
    const [LONGBOWMAN, ELITE_LONGBOWMAN] = [8, 530];
    const [AXEMAN, ELITE_AXEMAN] = [281, 531];
    const [WAR_ELEPHANT, ELITE_WAR_ELEPHANT] = [239, 558];

    const britons = castleUnits(1);
    expect(britons).toEqual(
      expect.arrayContaining([WAR_ELEPHANT, ELITE_WAR_ELEPHANT]),
    );
    expect(britons).not.toContain(LONGBOWMAN);
    expect(britons).not.toContain(ELITE_LONGBOWMAN);

    const franks = castleUnits(2);
    expect(franks).toEqual(
      expect.arrayContaining([LONGBOWMAN, ELITE_LONGBOWMAN]),
    );
    expect(franks).not.toContain(AXEMAN);
    expect(franks).not.toContain(ELITE_AXEMAN);
  });

  test("hides regional units of the replaced civ", () => {
    // The sixth civ replaces the Chinese, who have the Fire Lancer
    const ELITE_FIRE_LANCER = 1903;
    const others = new Array(5).fill({ tree: treeWith(KNIGHT) });

    run([...others, { tree: treeWith(KNIGHT) }]);
    expect(trainedIn(6, BARRACKS)).not.toContain(FIRE_LANCER);
    expect(trainedIn(6, BARRACKS)).not.toContain(ELITE_FIRE_LANCER);

    run([...others, { tree: treeWith(KNIGHT, FIRE_LANCER) }]);
    expect(trainedIn(6, BARRACKS)).toEqual(
      expect.arrayContaining([FIRE_LANCER, ELITE_FIRE_LANCER]),
    );
  });

  test("hides common units that are switched off", () => {
    const LINES = {
      GALLEY: [539, 21, 442],
      FIRE_GALLEY: [1103, 529, 532],
      HULK: [2626, 2627, 2628],
      DEMOLITION_RAFT: [1104, 527, 528],
      CANNON_GALLEON: [420, 691],
    };
    // One civ without any of the ships, one for each line that has only its first ship, and one with everything
    run([
      { tree: treeWith(KNIGHT) },
      ...Object.values(LINES).map(([first]) => ({
        tree: treeWith(KNIGHT, first),
      })),
      { tree: FULL_TREE },
    ]);
    const linesIn = (civ) => {
      const ids = trainedIn(civ, DOCK);
      return Object.keys(LINES).filter((line) =>
        LINES[line].some((id) => ids.includes(id)),
      );
    };
    expect(linesIn(1)).toEqual([]);
    // Not all of the replaced civs have the Cannon Galleon, then the game doesn't show it either
    Object.keys(LINES).forEach((line, i) =>
      expect(
        linesIn(i + 2).filter(
          (other) => other === line || other !== "CANNON_GALLEON",
        ),
      ).toEqual([line]),
    );
    expect(linesIn(7)).toEqual(Object.keys(LINES));
    expect(trainedIn(1, STABLE)).toContain(KNIGHT);
  });

  test("keeps units that an ally can bring", () => {
    // Italians, their Condottiero comes from a team bonus
    const CONDOTTIERO = 882;
    run(new Array(19).fill({ tree: treeWith(KNIGHT) }));
    expect(trainedIn(19, BARRACKS)).toContain(CONDOTTIERO);
  });

  test("keeps the unit that Flemish Revolution enables", () => {
    const [BURGUNDIANS, FLEMISH_REVOLUTION, FLEMISH_MILITIA] = [36, 4, 1699];
    const civs = new Array(BURGUNDIANS).fill({ tree: treeWith(KNIGHT) });
    run(civs);
    expect(trainedIn(BURGUNDIANS, BARRACKS)).not.toContain(FLEMISH_MILITIA);
    run(civs.with(-1, { tree: treeWith(KNIGHT), imptech: FLEMISH_REVOLUTION }));
    expect(trainedIn(BURGUNDIANS, BARRACKS)).toContain(FLEMISH_MILITIA);
  });

  test("only uses hotkeys whose key is certain", () => {
    const [civ] = layout({ tree: FULL_TREE });
    const moved = civ.flatMap((building) =>
      building.items.filter(({ hotkey }) => hotkey !== undefined),
    );
    expect(moved.length).toBeGreaterThan(0);
    // The game test showed R instead of D for 16106 (Longboat) on button 8, 18443 is D
    expect(unit(civ, BARRACKS, FIRE_LANCER)).toMatchObject({
      button: 8,
      hotkey: 18443,
    });
    moved.forEach(({ hotkey }) => {
      expect(hotkey).toBeGreaterThan(0);
      expect(hotkey).not.toBe(16106);
    });
  });

  test("gives a rearranged Dock one hotkey per button", () => {
    const [changed, unchanged] = layout(
      { tree: FULL_TREE, bonuses: [50, 51, 69] },
      { tree: treeWith(KNIGHT, HULK) },
    );
    const dock = items(changed, DOCK);
    const page = (from, to) =>
      dock
        .filter(({ button }) => button >= from && button <= to)
        .map(({ hotkey }) => hotkey);
    [page(1, 15), page(21, 35)].forEach((hotkeys) => {
      expect(hotkeys.length).toBeGreaterThan(0);
      hotkeys.forEach((hotkey) => expect(hotkey).toBeGreaterThan(0));
      expect(new Set(hotkeys).size).toBe(hotkeys.length);
    });

    const unchangedDock = items(unchanged, DOCK);
    expect(unchangedDock.length).toBeGreaterThan(0);
    unchangedDock.forEach(({ hotkey }) => expect(hotkey).toBeUndefined());
  });

  test("gives everything in the Castle the hotkey of its button", () => {
    const castleItems = (file) => {
      const info = path.join(dir, "castle.json");
      execFileSync(extractDatInfo, [file, info], { stdio: "ignore" });
      return JSON.parse(fs.readFileSync(info, "utf8")).techs.flatMap(
        ({ name, research_locations }) =>
          research_locations
            .filter(
              ({ location_id, button_id }) =>
                location_id === CASTLE && button_id > 0,
            )
            .map((location) => ({ name, ...location })),
      );
    };
    // Many unique techs have a hotkey of their own, so compare with the button it has in the game
    const buttonsOfHotkey = new Map();
    castleItems(dat).forEach(({ button_id, hotkey_id }) => {
      buttonsOfHotkey.set(hotkey_id, [
        ...(buttonsOfHotkey.get(hotkey_id) ?? []),
        button_id,
      ]);
    });

    // Zealotry and Kataparuto
    run([{ tree: FULL_TREE, castletech: 48 }]);
    const wrong = castleItems(path.join(dir, "out.dat")).filter(
      ({ button_id, hotkey_id }) =>
        !buttonsOfHotkey.get(hotkey_id)?.includes(button_id),
    );
    expect(wrong).toEqual([]);

    const zealotry = castleItems(path.join(dir, "out.dat")).find(({ name }) =>
      /Zealotry$/.test(name),
    );
    expect(zealotry.button_id).toBe(7);
  });
});
