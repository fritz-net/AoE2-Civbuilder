/**
 * The tech tree of a civ: [units, buildings, techs] with the IDs that the civ has.
 *
 * Trees from before the Hulk line, Heavy Warships and the Pasture techs could be picked don't list them, but their civs had
 * them. Newer trees always contain the tech Warships, which every civ has, so it tells them apart.
 */
const WARSHIPS = 34;
const HULK_LINE = [2626, 2627, 2628];
const HEAVY_WARSHIPS = 35;
const PASTURE_TECHS = [1014, 1013, 1012];
const BONUS_PASTURES = 356;

/** What a civ has before anything is picked */
export function createDefaultTree() {
  return [
    [13, 17, 21, 74, 545, 539, 331, 125, 83, 128, 440],
    [12, 45, 49, 50, 68, 70, 72, 79, 82, 84, 87, 101, 103, 104, 109, 199, 209, 276, 562, 584, 598, 621, 792],
    [22, 101, 102, 103, 408, WARSHIPS],
  ];
}

/** Returns a tree that lists everything the civ has. Newer trees are returned as they are. */
export function upgradeTree(tree, civBonuses = []) {
  if (!Array.isArray(tree) || tree.length < 3 || !tree.every(Array.isArray) || tree[2].includes(WARSHIPS)) return tree;
  const hasPastures = (civBonuses ?? []).some((bonus) => (Array.isArray(bonus) ? bonus[0] : bonus) === BONUS_PASTURES);
  const techs = [WARSHIPS, HEAVY_WARSHIPS, ...(hasPastures ? PASTURE_TECHS : [])];
  return [
    [...new Set([...tree[0], ...HULK_LINE])],
    [...tree[1]],
    [...new Set([...tree[2], ...techs])],
  ];
}
