/**
 * Runs mod_tests/unitTest.xs without the game: the script is translated to JavaScript, and the functions of the game
 * are played by mod_tests/civ.ts. This only shows that the script and the comparison work together, not what the
 * game really does.
 */
const { Civ, AGES, BUILDING_TYPE } = require('../../mod_tests/civ.ts');

const NOT_READY = 0;
const READY = 1;
const DONE = 3;
const DISABLED = -1;
const COUNT_AFTER_TRAINING = 25; // seconds

function translate(script) {
  const type = '(?:int|float|bool|string|vector|void)';
  return script
    .replace(/^rule (\w+)[^{]*\{/gm, 'function $1() {')
    .replace(new RegExp(`^${type} (\\w+)\\(([^)]*)\\) \\{`, 'gm'), (_, name, params) => `function ${name}(${params.replace(new RegExp(`${type} `, 'g'), '')}) {`)
    .replace(new RegExp(`^(\\t*)(?:const )?${type} (\\w+) =`, 'gm'), '$1let $2 =')
    .replace(/for \((\w+) = ([^;]+); (<=?) ([^{]+)\) \{/g, 'for (let $1 = $2; $1 $3 $4; $1++) {')
    .replace(/(\([^()]*\)) \/ (\d+)/g, 'Math.trunc($1 / $2)')
    .replace(/\((\w+) \/ (\d+)\)/g, 'Math.trunc($1 / $2)');
}

/** @returns the .xsdat file. `faults` changes what the game does: { hidden, vanishing, stats, killed, stuck } */
function playScenario(script, dump, civIDs, faults = {}) {
  const civs = civIDs.map((id) => new Civ(dump, id));
  const arrays = [];
  const units = [];
  const queue = [];
  const file = [];
  let open = false;
  let disabled = false;
  let time = 0;

  // Techs without a button are researched by the game itself
  const autoResearch = (civ) => {
    let ready;
    do {
      ready = [...dump.techs.keys()].filter((id) => dump.techs[id].locations.length === 0 && civ.isAllowed(id) && civ.isReady(id));
      ready.forEach((id) => civ.isAllowed(id) && civ.research(id));
    } while (ready.length);
  };
  civs.forEach(autoResearch);

  const master = (player, object) => civs[player - 1].units.get(object);
  const attribute = {
    0: (unit) => unit.hp,
    1: (unit) => unit.lineOfSight,
    5: (unit) => unit.speed,
    8: (unit, type) => unit.armors[type] ?? 0,
    9: (unit, type) => unit.attacks[type] ?? 0,
    10: (unit) => unit.reload,
    12: (unit) => unit.range,
  };
  const cost = { 103: 0, 104: 1, 105: 3, 106: 2 };

  const game = {
    cHitpoints: 0, cLineOfSight: 1, cMovementSpeed: 5, cArmor: 8, cAttack: 9, cAttackReloadTime: 10, cMaxRange: 12,
    cFoodCost: 103, cWoodCost: 104, cGoldCost: 105, cStoneCost: 106, cTrainTime: 101, cSetAttribute: 0,
    cAttributeKilledByOthers: 154, cAttributeCurrentAge: 6, cModifyTech: 8, cAttrSetState: 12, cAttributeResearch: 2, cDiplomacyAlly: 0, cTechStateNotReady: NOT_READY, cTechStateReady: READY, cTechStateDone: DONE,
    xsArrayCreateInt: (size, value) => arrays.push(Array(size).fill(value)) - 1,
    xsArrayGetInt: (array, index) => {
      if (!(index in arrays[array])) throw new Error(`Array ${array} has no index ${index}`);
      return arrays[array][index];
    },
    xsArraySetInt: (array, index, value) => {
      if (!(index in arrays[array])) throw new Error(`Array ${array} has no index ${index}`);
      arrays[array][index] = value;
    },
    xsCreateFile: (append) => {
      if (!append) file.length = 0;
      open = true;
      return true;
    },
    xsCloseFile: () => (open = false),
    xsWriteString: (text) => {
      if (!open) throw new Error('The file is not open');
      const bytes = Buffer.from(text, 'utf8');
      const length = Buffer.alloc(4);
      length.writeUInt32LE(bytes.length);
      file.push(length, bytes);
    },
    xsDisableSelf: () => (disabled = true),
    xsSendChat: () => true,
    xsVectorSet: (x, y) => ({ x, y }),
    xsSetPlayerAttribute: () => {},
    xsEffectAmount: () => {},
    xsGetPlayerCivilization: (player) => civIDs[player - 1],
    xsGetPlayerCivName: (player) => `Civ ${player}`,
    xsGetTechState: (tech, player) => {
      const civ = civs[player - 1];
      if (civ.researched.has(tech)) return DONE;
      if (!civ.isAllowed(tech)) return DISABLED;
      return civ.isReady(tech) ? READY : NOT_READY;
    },
    xsResearchTechnology: (tech, force, available, player) => {
      const civ = civs[player - 1];
      if (civ.researched.has(tech)) throw new Error(`The game crashes if tech ${tech} is researched twice`);
      // The real game refused techs that aren't ready with force and available both true
      if (faults.stuck || !civ.isAllowed(tech) || (!civ.isReady(tech) && (!force || available))) return false;
      civ.research(tech);
      autoResearch(civ);
      return true;
    },
    xsIsObjectAvailable: (object, player) => civs[player - 1].available.has(object) && !civs[player - 1].isHiddenFromScripts(object) && !faults.hidden?.includes(object),
    xsGetObjectAttribute: (player, object, id, type) => {
      const unit = master(player, object);
      const value = id in cost ? (unit.costs.find(({ resource, paid }) => paid && resource === cost[id])?.amount ?? 0) : attribute[id](unit, type);
      return id === 0 && faults.stats?.includes(object) ? value + 5 : value;
    },
    xsGetObjectName: (object) => `unit ${object}`,
    xsGetTechName: (tech) => `tech ${tech}`,
    xsCreateUnit: (object, player, { x, y }) => {
      if (!(x >= 0 && x < 200 && y >= 0 && y < 200)) throw new Error(`Unit ${object} is outside of the map`);
      const isWater = y % 100 >= 72;
      const { id, type, onLand } = master(player, object);
      if (isWater === onLand) return -1;
      return units.push({ id, player, type, created: time }) - 1;
    },
    xsGetUnitObjectId: (unit) => units[unit].id,
    xsDoesUnitExist: (unit) => units[unit] !== null && !faults.vanishing?.includes(units[unit].id),
    xsGetUnitHitpoints: (unit) => master(units[unit].player, units[unit].id)?.hp ?? 1,
    xsGetDiplomacy: () => 1,
    xsSetDiplomacy: () => true,
    xsPlayerAttribute: () => faults.killed ?? 0,
    xsRemoveUnit: (unit) => {
      units[unit] = null;
      return true;
    },
    xsTrainObject: (building, object, count) => {
      const { player, type } = units[building];
      if (type !== BUILDING_TYPE) throw new Error(`Unit ${building} is not a building`);
      // The real game returns true here too
      if (!civs[player - 1].available.has(object)) return true;
      // Computer players lost what had to wait in the queue
      const isWaiting = queue.some((entry) => entry.building === building && entry.time > time);
      if (player === 1 || !isWaiting) queue.push({ player, building, id: master(player, object).id, time: time + count });
      return true;
    },
    xsGetObjectCount: (player, object) => {
      const vanished = faults.vanishing?.includes(object) && time > COUNT_AFTER_TRAINING;
      const trained = queue.filter((entry) => entry.player === player && entry.id === object && entry.time <= time && !vanished);
      return units.filter((unit) => unit && unit.player === player && unit.id === object).length + trained.length;
    },
  };

  Object.assign(game, { xsArrayCreateFloat: game.xsArrayCreateInt, xsArrayGetFloat: game.xsArrayGetInt, xsArraySetFloat: game.xsArraySetInt });

  const run = new Function(...Object.keys(game), `${translate(script)}\nreturn civbuilderUnitTest;`)(...Object.values(game));
  while (!disabled) {
    if (++time > 1000) throw new Error('The script does not finish');
    run();
  }
  return Buffer.concat(file);
}

module.exports = { playScenario };
