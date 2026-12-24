/**
 * File system steps of the mod creation: create the folder structure, copy strings,
 * voices and icons, run the C++ dat editor and zip the result.
 *
 * Plain Node code instead of shell scripts, so it runs on Linux and Windows.
 * Node runs this file directly (type stripping), so only use erasable TypeScript syntax.
 */
import { execFile } from "node:child_process";
import { createWriteStream } from "node:fs";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { ZipFile } from "yazl";

const appDir = path.join(import.meta.dirname, "..");
const modsDir = path.join(appDir, "modding", "requested_mods");
const publicDir = path.join(appDir, "public");

// All languages except "en", which is the one the strings are generated in
const copiedLanguages = ["br", "de", "es", "fr", "hi", "it", "jp", "ko", "ms", "mx", "ru", "tr", "tw", "vi", "zh"];
const stringsDir = path.join("strings", "key-value");
const stringsFile = "key-value-modded-strings-utf8.txt";

/** The id ends up in paths that are written to and deleted, so it must be a plain directory name */
function modDir(id: string): string {
	if (!/^[\w.-]+$/.test(id) || /^\.+$/.test(id)) {
		throw new Error(`Invalid mod id: ${id}`);
	}
	return path.join(modsDir, id);
}

async function mkdirs(root: string, dirs: string[]): Promise<void> {
	for (const dir of dirs) {
		await fs.mkdir(path.join(root, dir), { recursive: true });
	}
}

async function writeModInfo(root: string, description: string, title: string): Promise<void> {
	await fs.writeFile(path.join(root, "info.json"), JSON.stringify({ Author: "Krakenmeister", Description: description, Title: title }) + "\n");
	await fs.copyFile(path.join(publicDir, "img", "thumbnail.jpg"), path.join(root, "thumbnail.jpg"));
}

/** Creates the folder structure of the data mod and optionally the UI mod */
export async function createModFolder(id: string, withUi: boolean): Promise<void> {
	const dataDir = path.join(modDir(id), `${id}-data`);
	const wpfgDirs = ["civ_emblems", "uniticons", "civ_techtree"].map((dir) => `resources/_common/wpfg/resources/${dir}`);

	await mkdirs(dataDir, ["resources/_common/dat", ...(withUi ? wpfgDirs : [])]);
	await writeModInfo(
		dataDir,
		"Created at www.krakenmeister.com/civdrafter. Replaces existing civilizations with entirely overhauled ones, created randomly or through a multiplayer drafting process",
		`Custom Civilizations Mod [ID]=${id}`
	);
	if (!withUi) return;

	const uiDir = path.join(modDir(id), `${id}-ui`);
	await mkdirs(uiDir, [
		"resources/_common/ai",
		"resources/_common/drs/sounds",
		...wpfgDirs,
		...["en", ...copiedLanguages].map((language) => path.join("resources", language, stringsDir)),
		"widgetui/textures/ingame/icons/civ_techtree_buttons",
		"widgetui/textures/menu/civs",
	]);
	await writeModInfo(uiDir, "Text and images mod to accompany data mod of the same ID", `Custom Civilizations UI [ID]=${id}`);
	await fs.cp(path.join(publicDir, "img", "civ_emblems"), path.join(uiDir, "resources/_common/wpfg/resources/civ_emblems"), { recursive: true });
	await fs.writeFile(path.join(uiDir, "resources", "en", stringsDir, stringsFile), "");
}

/** Removes the files of a mod that could not be created */
export async function removeModFolder(id: string): Promise<void> {
	await fs.rm(modDir(id), { recursive: true, force: true });
}

/** Copies the tech tree civ icons to the second place where the game looks for them */
export async function copyCivIcons(id: string): Promise<void> {
	const uiDir = path.join(modDir(id), `${id}-ui`);
	await fs.cp(path.join(uiDir, "widgetui/textures/ingame/icons/civ_techtree_buttons"), path.join(uiDir, "resources/_common/wpfg/resources/civ_techtree"), { recursive: true });
}

/** Uses the english strings for all other languages */
export async function copyLanguages(id: string): Promise<void> {
	const resources = path.join(modDir(id), `${id}-ui`, "resources");
	for (const language of copiedLanguages) {
		await fs.copyFile(path.join(resources, "en", stringsDir, stringsFile), path.join(resources, language, stringsDir, stringsFile));
	}
}

/** Adds the voice files of every language (index of the folder in voiceFiles) */
export async function copyVoices(id: string, languages: (number | string)[]): Promise<void> {
	const sounds = path.join(modDir(id), `${id}-ui`, "resources/_common/drs/sounds");
	for (const language of new Set(languages.map(String))) {
		if (!/^\d+$/.test(language)) {
			console.error(`[${id}]: Skipping voice files of invalid language ${language}`);
			continue;
		}
		await fs.cp(path.join(publicDir, "vanillaFiles", "voiceFiles", language), sounds, { recursive: true }).catch((error) => {
			console.error(`[${id}]: Could not copy voice files of language ${language}:`, error.message);
		});
	}
}

/** Copies the unique unit icons and hides the icons in blanks */
export async function copyUnitIcons(id: string, icons: (number | string)[], blanks: (number | string)[]): Promise<void> {
	const source = path.join(publicDir, "img", "uniticons");
	const target = path.join(modDir(id), `${id}-ui`, "resources/_common/wpfg/resources/uniticons");
	for (const blank of blanks) {
		await fs.copyFile(path.join(source, "blank.png"), path.join(target, `${blank}_50730.png`));
	}
	for (const icon of new Set(icons)) {
		await fs.copyFile(path.join(source, `${icon}_50730.png`), path.join(target, `${icon}_50730.png`)).catch((error) => {
			console.error(`[${id}]: Could not copy unit icon ${icon}:`, error.message);
		});
	}
}

/** Runs create-data-mod in the app folder. Use relative paths, it can't open paths with non-ASCII characters on Windows. */
export async function runDataModTool(args: string[], timeout: number = 120_000): Promise<string> {
	const executable = path.join(appDir, "modding", "build", process.platform === "win32" ? "create-data-mod.exe" : "create-data-mod");
	const { stdout } = await promisify(execFile)(executable, args, { cwd: appDir, maxBuffer: 64 * 1024 * 1024, timeout });
	return stdout;
}

/** Runs the C++ tool that writes the modded dat file and the AI config */
export async function createDataMod(id: string): Promise<void> {
	modDir(id);
	const mod = `./modding/requested_mods/${id}`;
	const stdout = await runDataModTool([
		`${mod}/data.json`,
		"./public/vanillaFiles/empires2_x2_p1.dat",
		`${mod}/${id}-data/resources/_common/dat/empires2_x2_p1.dat`,
		`${mod}/${id}-ui/resources/_common/ai/aiconfig.json`,
	]);
	console.log(stdout);
}

async function addToZip(zip: ZipFile, root: string, name: string): Promise<void> {
	const file = path.join(root, name);
	const stat = await fs.stat(file);
	if (stat.isDirectory()) {
		zip.addEmptyDirectory(name, { mtime: stat.mtime });
		for (const child of (await fs.readdir(file)).sort()) {
			await addToZip(zip, root, `${name}/${child}`);
		}
	} else {
		// addBuffer instead of addFile, so that sizes are in the local headers, like zip writes them
		// The zips and dat files inside are compressed already.
		zip.addBuffer(await fs.readFile(file), name, { mtime: stat.mtime, compress: !/\.(zip|dat)$/.test(name) });
	}
}

async function writeZip(target: string, root: string, names: string[]): Promise<void> {
	const zip = new ZipFile();
	for (const name of names) {
		await addToZip(zip, root, name);
	}
	zip.end();
	await pipeline(zip.outputStream, createWriteStream(target));
}

/**
 * Zips the mod to requested_mods/<zipName>.zip and removes the mod folder.
 * All JSON files in the mod folder are included.
 */
export async function zipModFolder(id: string, withUi: boolean, zipName: string = id): Promise<void> {
	const root = modDir(id);
	const safeName = path.basename(zipName).replace(/[^a-zA-Z0-9._-]/g, "_");

	await writeZip(path.join(root, `${id}-data.zip`), path.join(root, `${id}-data`), ["resources"]);
	if (withUi) {
		await writeZip(path.join(root, `${id}-ui.zip`), path.join(root, `${id}-ui`), ["resources", "widgetui"]);
	}
	await fs.rename(path.join(root, withUi ? `${id}-ui` : `${id}-data`, "thumbnail.jpg"), path.join(root, "thumbnail.jpg"));

	const jsonFiles = (await fs.readdir(root)).filter((name) => name.endsWith(".json")).sort();
	await writeZip(path.join(modsDir, `${safeName}.zip`), root, [`${id}-data.zip`, ...(withUi ? [`${id}-ui.zip`] : []), "thumbnail.jpg", ...jsonFiles]);
	await fs.rm(root, { recursive: true });
}

// Names from modFilename.js. Other files in the folder are never deleted.
const finishedMod = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\dZ_[0-9a-f]{4}_v[\w.-]+\.zip$/;

/** Deletes finished mods that are older than the given time. Running downloads can still finish. */
export async function deleteOldMods(maxAgeHours: number, dir: string = modsDir): Promise<string[]> {
	const deleted: string[] = [];
	for (const name of (await fs.readdir(dir)).filter((file) => finishedMod.test(file))) {
		const file = path.join(dir, name);
		try {
			if (Date.now() - (await fs.stat(file)).mtimeMs <= maxAgeHours * 3_600_000) continue;
			await fs.rm(file);
			deleted.push(name);
		} catch (error) {
			console.error(`Could not delete old mod ${name}:`, error);
		}
	}
	return deleted;
}

/** Hours to keep finished mods, 0 keeps them forever. Also used for unreadable values, to not delete too much. */
export function parseRetentionHours(value: string | undefined): number {
	if (!value?.trim()) return 24;
	const hours = Number(value);
	if (hours >= 0 && Number.isFinite(hours)) return hours;
	console.error(`MOD_RETENTION_HOURS must be a number of hours, not "${value}". Mods are not deleted.`);
	return 0;
}
