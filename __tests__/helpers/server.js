const { spawn } = require('child_process');
const path = require('path');

/** Starts server.js on a free port. Kill `server` afterwards. */
async function startServer() {
  // The port is fixed in server.js, so load it with a different one
  const script = `const http = require('http'); const listen = http.Server.prototype.listen;
    http.Server.prototype.listen = function (port, ...args) { return listen.call(this, 0, ...args).on('listening', () => console.log('PORT=' + this.address().port)); };
    require('./server.js');`;
  const server = spawn('node', ['-e', script], { cwd: path.join(__dirname, '..', '..') });
  const port = await new Promise((resolve, reject) => {
    let output = '';
    server.stdout.on('data', (data) => {
      output += data;
      const match = output.match(/PORT=(\d+)/);
      if (match) resolve(match[1]);
    });
    server.on('exit', () => reject(new Error(`Server exited: ${output}`)));
  });
  return { server, port };
}

/** Creates a mod from civ files of the builder */
function createMod(port, seed, presets) {
  return fetch(`http://localhost:${port}/create`, {
    method: 'POST',
    body: new URLSearchParams({
      seed,
      presets: JSON.stringify({ presets }),
      modifiers: JSON.stringify({ randomCosts: false, hp: 1, speed: 1, blind: false, infinity: false, building: 1 }),
    }),
  });
}

module.exports = { startServer, createMod };
