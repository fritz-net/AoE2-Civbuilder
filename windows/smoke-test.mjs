// Creates mods with a server running on port 4000, to check that all parts of the Windows package or the Docker image work.
// Usage: node smoke-test.mjs <package folder> <output folder>
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [appDir, outDir] = process.argv.slice(2).map((dir) => path.resolve(dir));
const { io } = createRequire(import.meta.url)(path.join(appDir, "node_modules/socket.io/client-dist/socket.io.js"));
const base = "http://localhost:4000";
const minSize = 5 * 1024 * 1024; // The dat file alone is bigger

const loadCiv = (name) => ({
	...JSON.parse(fs.readFileSync(path.join(appDir, "public/vanillaFiles/vanillaCivs/VanillaJson", `${name}.json`), "utf8")),
	flag_palette: [3, 4, 5, 6, 7, 3, 3, 3],
});

function save(name, zip) {
	if (zip.length < minSize) throw new Error(`${name} is too small: ${zip.length} bytes`);
	fs.writeFileSync(path.join(outDir, `${name}.zip`), zip);
	console.log(`${name}: ok, ${zip.length} bytes`);
}

async function waitForServer() {
	for (let i = 0; i < 30; i++) {
		if (await fetch(base).then((response) => response.ok, () => false)) return;
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
	throw new Error("Server did not start");
}

async function checkPage(url, expected) {
	const response = await fetch(base + url);
	const text = await response.text();
	if (!response.ok || !text.includes(expected)) throw new Error(`${url}: status ${response.status}, "${expected}" not found`);
	console.log(`${url}: ok`);
}

async function createMod() {
	const response = await fetch(`${base}/create`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({
			seed: "smoketest",
			presets: JSON.stringify({ presets: [loadCiv("Britons"), loadCiv("Goths")] }),
			modifiers: JSON.stringify({ randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 }),
		}),
	});
	if (!response.ok) throw new Error(`/create: status ${response.status} ${await response.text()}`);
	save("create", Buffer.from(await response.arrayBuffer()));
}

async function createDraft() {
	const id = "100000000000001";
	const draftFile = path.join(os.tmpdir(), "civbuilder", "drafts", `${id}.json`);
	const players = ["Britons", "Celts"].map((name) => ({ ...loadCiv(name), ready: 0, name }));
	fs.mkdirSync(path.dirname(draftFile), { recursive: true });
	fs.writeFileSync(draftFile, JSON.stringify({ id, timestamp: Date.now(), preset: { slots: 2, points: 100, rounds: 3 }, players, gamestate: { phase: 3, turn: 0, cards: [] } }));

	const socket = io(base, { transports: ["websocket"] });
	const draft = await new Promise((resolve, reject) => {
		setTimeout(() => reject(new Error("Draft mod was not created in time")), 120_000).unref();
		socket.on("connect_error", reject);
		socket.on("set gamestate", (state) => state.gamestate.phase === 6 && resolve(state));
		socket.on("connect", () => {
			socket.emit("join room", id);
			players.forEach((player, index) => socket.emit("update tree", id, index, player.tree));
		});
	});
	socket.close();
	save("draft", fs.readFileSync(path.join(appDir, "modding", "requested_mods", `${draft.modFilename}.zip`)));
}

fs.mkdirSync(outDir, { recursive: true });
await waitForServer();
await checkPage("/v2/", "Civbuilder");
await checkPage("/civbuilder/", "<html");
await checkPage("/civbuilder/js/common.js", 'const hostname = "http://localhost:4000');
await createMod();
await createDraft();
process.exit(0);
