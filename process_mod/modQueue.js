/**
 * Limits how many mods are created at the same time, each one needs about 1.1 GB of memory.
 */
class ModQueue {
	constructor(maxRunning, maxWaiting) {
		this.maxRunning = maxRunning;
		this.maxWaiting = maxWaiting;
		this.running = 0;
		this.waiting = [];
		this.ids = new Set();
	}

	/** True if no more requests should be accepted */
	isFull() {
		return this.running >= this.maxRunning && this.waiting.length >= this.maxWaiting;
	}

	/** Runs the task when it is its turn. An id can only be used once at a time, because it is the folder name. */
	async run(id, task) {
		if (this.ids.has(id)) throw new Error(`Mod ${id} is already being created`);
		this.ids.add(id);
		try {
			if (this.running >= this.maxRunning) {
				// The finished task hands over its place, so running stays the same
				await new Promise((resolve) => this.waiting.push(resolve));
			} else {
				this.running++;
			}
			try {
				return await task();
			} finally {
				const next = this.waiting.shift();
				if (next) next();
				else this.running--;
			}
		} finally {
			this.ids.delete(id);
		}
	}
}

module.exports = { ModQueue };
