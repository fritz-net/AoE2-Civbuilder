const fs = require('fs');

module.exports = {createAI};

function createAI (json_path, ai_folder) {
        var data = fs.readFileSync(json_path)
        var civs = JSON.parse(data)

	for (var i=0; i<civs.name.length; i++) {
		// Windows doesn't allow these characters in filenames
		var name = String(civs.name[i]).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_');
		fs.writeFileSync(`${ai_folder}/${name} AI (pre-alpha).ai`, '');
		fs.appendFileSync(`${ai_folder}/${name} AI (pre-alpha).per`, `; Civbuilder generated AI File\n; Feel free to edit as you please\n`);
	}
}
