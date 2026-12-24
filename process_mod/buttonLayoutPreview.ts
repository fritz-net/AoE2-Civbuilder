/**
 * Shows where the units and techs of a civ end up. create-data-mod places them,
 * so that the preview has the same rules as the mod. See docs/BUTTON_LAYOUT.md.
 *
 * Node runs this file directly (type stripping), so only use erasable TypeScript syntax.
 */
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { runDataModTool } from "./modFiles.ts";

interface Named {
	id: number;
	name: number;
	internal_name: string;
}

interface Item extends Named {
	key?: number | "unique";
	upgrades: Named[];
}

interface Building {
	name: number;
	available: boolean;
	items: Item[];
}

const appDir = path.join(import.meta.dirname, "..");
const TIMEOUT_MS = 30000;

// Unique units in the Barracks, Stable, Krepost and Donjon are copies with these names
const UNIQUE_UNIT_COPY = /^(BARRACKSUU|STABLEUU|KREPOSTUNIT|DONJONUNIT)\d+$/;

function nameOf({ name, internal_name }: Named, strings: Record<string, string>): string {
	// Some names in the dat start with the tech's ID
	return strings[name] || internal_name.replace(/^\d+ /, "");
}

/** Returns the buildings of the first civ in the config of create-data-mod. The id is the name of a temporary folder. */
export async function previewButtonLayout(id: string, modData: object): Promise<object[]> {
	const strings: Record<string, string> = JSON.parse(await fs.readFile(path.join(appDir, "public/aoe2techtree/data/locales/en/strings.json"), "utf8"));
	const dir = `./modding/requested_mods/${id}`;
	const absoluteDir = path.join(appDir, dir);
	await fs.mkdir(absoluteDir, { recursive: true });
	try {
		await fs.writeFile(path.join(absoluteDir, "data.json"), JSON.stringify(modData));
		await runDataModTool(
			[`${dir}/data.json`, "./public/vanillaFiles/empires2_x2_p1.dat", `${dir}/out.dat`, `${dir}/ai.json`, `${dir}/buttons.json`],
			TIMEOUT_MS
		);
		const [buildings]: Building[][] = JSON.parse(await fs.readFile(path.join(absoluteDir, "buttons.json"), "utf8"));
		return (
			(buildings ?? [])
				// Buildings of Chronicles civs have no name here
				.filter(({ name, available }) => available && strings[name])
				.map(({ available, ...building }) => ({
					...building,
					name: strings[building.name],
					items: building.items.map(({ internal_name, ...item }) => ({
						...item,
						name: nameOf({ ...item, internal_name }, strings),
						upgrades: item.upgrades.map((upgrade) => ({ id: upgrade.id, name: nameOf(upgrade, strings) })),
						unique: item.key === "unique" || UNIQUE_UNIT_COPY.test(internal_name),
					})),
				}))
		);
	} finally {
		await fs.rm(absoluteDir, { recursive: true, force: true });
	}
}
