const fs = require("fs");
const { getModCivIDs } = require("./vanillaGameFiles.js");
const { shipUpgradeStrings } = require("./shipUpgrades.js");

module.exports = {
	interperateLanguage,
};

// The game ignores string IDs that its own string table doesn't contain, so the ones below take over IDs that exist,
// mostly of campaign narration. Offsets from the name: +1000 button, +10000 tech tree, +21000 tooltip.

const uniqueNames = [
	"Longbowmen",
	"Throwing Axemen",
	"Huskarls",
	"Teutonic Knights",
	"Samurai",
	"Chu Ko Nu",
	"Cataphracts",
	"Mamelukes",
	"War Elephants",
	"Janissaries",
	"Berserks",
	"Mangudai",
	"Woad Raiders",
	"Conquistadors",
	"Jaguar Warriors",
	"Plumed Archers",
	"Tarkans",
	"War Wagons",
	"Genoese Crossbowmen",
	"Ghulam",
	"Kamayuks",
	"Magyar Huszars",
	"Boyars",
	"Organ Guns",
	"Shotel Warriors",
	"Gbetos",
	"Camel Archers",
	"Ballista Elephants",
	"Karambit Warriors",
	"Arambai",
	"Rattan Archers",
	"Konniks",
	"Keshiks",
	"Kipchaks",
	"Leitis",
	"Coustilliers",
	"Serjeants",
	"Obuch",
	"Hussite Wagons",
	"Crusader Knights",
	"Xolotl Warriors",
	"Saboteurs",
	"Ninjas",
	"Flamethrowers",
	"Photonmen",
	"Centurions",
	"Apukispay",
	"Monkey Boys",
	"Amazon Warriors",
	"Amazon Archers",
	"Iroquois Warriors",
	"Hetaireia",
	"Gendarme",
	"Cuahchiqueh",
	"Ritterbruder",
	"Kazaks",
	"Szlachcic",
	"Cuirassiers",
	"Rajput",
	"Seljuk Archers",
	"Numidian Javelinmen",
	"Sosso Guards",
	"Swiss Pikemen",
	"Headhunters",
	"Teulu",
	"Maillotins",
	"Hashashin",
	"Highlander",
	"Stradiot",
	"Ahosi",
	"Landsknecht",
	"Clibinarii",
	"Silahtar",
	"Jaridah",
	"Wolf Warriors",
	"Warrior Monks",
	"Castellan",
	"Wind Warriors",
	"Chakram Throwers",
	"Urumi Swordsmen",
	"Rathas",
	"Composite Bowmen",
	"Monaspas",
	"White Feather Guard",
	"Fire Archers",
	"Tiger Cavalry",
	"Iron Pagoda",
	"Liao Dao",
	"Konas",
	"Bolas Riders",
	"Blackwood Archers",
	"Ibirapema Warriors",
	"Guecha Warriors",
	"Temple Guards",
	"Hearth Troops",
	"Jarls",
	"Jomsvikings",
];

const civBonusStrings = [
	"Town Centers cost -50% wood starting in the Castle Age",
	"Foot archers (except skirmishers) +1 range in Castle and Imperial Age (+2 total)",
	"Shepherds work 25% faster",
	"Castles cost -15% in Castle, -25% in Imperial Age",
	"Mounted units +20% hit points starting in Feudal Age",
	"Foragers work 15% faster",
	"Loom can be researched instantly",
	"Villagers +5 attack vs. wild boar; hunters carry +15 meat; hunt contains +20% meat",
	"+10 population in Imperial Age",
	"Infantry +1 attack vs. buildings per age (starting from Feudal Age)",
	"Infantry cost -15% in Dark, -20% in Feudal, -25% in Castle, -30% in Imperial Age",
	"Monks double healing range",
	"Towers garrison 2x units; Town Centers garrison +10",
	"Farms cost -40%",
	"Barracks and Stable units +1 melee armor in Castle and Imperial Age (+2 total)",
	"Economic drop-off buildings cost -50%",
	"Fishing Ships 2x hit points; +2P armor; work rate +5% Dark, +10% Feudal, +15% Castle, +20% Imperial Age",
	"Infantry attack 33% faster starting in Feudal Age",
	"Start with +3 villagers, -50 wood, -200 food; Town Centers support 15 population and +7 LOS",
	"Demolition ships +50% hit points",
	"Technologies cost -5% Feudal, -10% Castle, -15% Imperial Age",
	"Buildings +10% HP Dark, +20% Feudal, +30% Castle, +40% Imperial Age",
	"Fire Ships, Dromons and Dragon Ships attack 25% faster",
	"Camel Riders, Skirmishers, Spearman-line cost -25%",
	"Start with +50 wood, food",
	"Town Center, Dock 2x hit points",
	"Town Center, Dock work rate +5% Dark, +10% Feudal, +15% Castle, +20% Imperial Age",
	"Market costs -100 wood; market trade cost only 5%",
	"Transport Ships 2x hit points, +20 carry capacity",
	"Galleys attack 25% faster",
	"Camel units +25% hit points",
	"Gunpowder units +25% hit points",
	"Gold miners work 25% faster",
	"Scout Cavalry, Light Cavalry, Hussar +1 pierce armor",
	"Warships cost -10% Feudal Age, -15% Castle Age, -20% Imperial Age",
	"Infantry +20% hit points starting in Feudal Age",
	"Mounted Archers fire 25% faster",
	"Hunters work 40% faster",
	"Light Cavalry, Hussars, Steppe Lancers +20/30% hit points in Castle/Imperial Age",
	"Infantry moves +5/10/15/20% faster in Dark/Feudal/Castle/Imperial Age",
	"Lumberjacks work 15% faster",
	"Siege units fire 25% faster",
	"Can steal sheep, and sheep within one unit's LoS cannot be stolen",
	"Missionaries can be trained in monasteries",
	"Start with +50 gold",
	"+5 Monk hit points for each Monastery technology",
	"Start with +1 villager, but -50 food",
	"Mounted Archers cost -10% Castle, -20% Imperial Age",
	"Ranged Soldiers and Infantry cost -50% wood, Warships cost -20% wood",
	"Archer armor upgrades free",
	"Can train Turtle Ships in docks",
	"Can recruit Longships from docks",
	"Gunpowder units cost -20%",
	"Can upgrade Heavy Camel Riders to Imperial Camel Riders",
	"Fishermen work 10% faster",
	"Stable units +1P armor in Castle and Imperial Age (+2 total)",
	"Villagers cost -8% Dark, -13% Feudal, -18% Castle, -23% Imperial Age",
	"Military units cost -15, 20, 25, 30% food in Dark, Feudal, Castle, Imperial",
	"Buildings cost -15% stone (except Town Centers)",
	"Houses support 10 population",
	"Villagers affected by Blacksmith upgrades starting in the Castle Age",
	"Can recruit slingers from Archery Ranges",
	"Villagers kill wolves with 1 strike",
	"Scout Cavalry, Light Cavalry, Hussar cost -15%",
	"Siege Workshop units 15% cheaper",
	"All units cost -20% gold",
	"Foragers generate a trickle of wood (33%)",
	"Ships +10/15/20% HP in Feudal/Castle/Imperial Age",
	"Can build Feitoria in Imperial Age",
	"Can build Caravels in docks",
	"Foot archers fire 18% faster",
	"Receive +100 gold, +100 food when advancing to the next age",
	"Pikeman upgrade free",
	"Buildings cost -15% wood (except Town Centers)",
	"Barracks units +1 pierce armor per age (starting from Feudal Age)",
	"Villagers drop off 10% more gold",
	"Villagers move 5% faster in Dark Age, 10% faster in Feudal Age",
	"Ships move 10% faster",
	"Stable units cost -15% in Castle, -20% in Imperial Age",
	"Melee elephant units move 10% faster",
	"Villagers can garrison in Houses",
	"No buildings required to advance to the next age or to unlock other buildings",
	"Advance to the next age 66% faster",
	"Elephant units cost -25% Castle, -35% in Imperial Age",
	"Fish Traps cost -33% and provide +200% food",
	"Archer-line, Condottieri and Unique Units +1 melee/+1 pierce armor",
	"Lumber Camp upgrades free",
	"Infantry +1 attack per age (starting in the Feudal Age)",
	"Monastery technologies cost -50%",
	"Enemy positions are revealed at the start of the game",
	"Archery Range units +20% HP",
	"Militia-line upgrades free",
	"Town Centers cost -50% stone",
	"Can build Krepost",
	"Livestock animals last +50% longer",
	"Units deal +25% damage when fighting from higher elevation",
	"Thumb Ring, Parthian Tactics free",
	"Mounted units 5% faster each age (starting in Feudal Age)",
	"Additional Town Center can be built in the Feudal Age",
	"Siege Workshop and Battering Ram available in the Feudal Age; Capped Ram upgrade available in Castle Age",
	"Receive +100 food per Town Center",
	"Spearmen and Skirmishers move 10% faster",
	"Each garrisoned relic gives +1 attack to Knights and Unique Unit (maximum +4)",
	"Cavalier upgrade available in Castle Age",
	"Gunpowder units +25% attack",
	"Economic upgrades cost -40% food and available one age earlier",
	"Fortifications built 50%, Town Centers built 100% faster",
	"Soldiers receive 40% less bonus damage",
	"Farm upgrades provide +125% additional food",
	"Can build Donjon",
	"Farm upgrades free (require Mill)",
	"Forging, Iron Casting, Blast Furnace free",
	"Arson and Gambesons free",
	"Town Watch, Town Patrol free",
	"Murder Holes, Herbal Medicine free",
	"Chemistry free",
	"Light Cavalry and Hussar upgrades free",
	"Wheelbarrow, Hand Cart free",
	"Tower upgrades free (Bombard Tower requires Chemistry)",
	"Conscription free",
	"Farmers work 15% faster",
	"Advancing to the next age costs -15%",
	"Fishing Ships cost -15%",
	"Dock and University technologies cost -25%",
	"Advancing to Imperial Age costs -33%",
	"Blacksmith upgrades don't cost gold",
	"Gunpowder units fire 18% faster",
	"Builders work 30% faster",
	"Military units train +15% faster",
	"Villagers carry +3",
	"Trebuchet units fire more accurately at units and small targets",
	"Do not need houses, -100 wood",
	"Resources last 15% longer",
	"Foot archers (except skirmishers) cost -10% Feudal, -20% Castle, -30% Imperial Age",
	"Lumberjacks generate food in addition to wood",
	"Stone miners work 20% faster",
	"Economic upgrades cost no wood and research +100% faster",
	"Blacksmith and Siege Workshop technologies cost -50% food",
	"Stable technologies cost -50%",
	"New Town Centers spawn 2 sheep starting in the Castle Age",
	"Wonders don't cost wood and provide +50 to population limit (max 1)",
	"Villagers +3 HP per economic tech researched",
	"Villagers regenerate 10 HP/min in Feudal, 15 in Castle, 20 in Imperial Age",
	"Military buildings (except Castles) built 100% faster",
	"Resource drop-off buildings provide +5 population space",
	"Ballistics researched instantly and costs no wood",
	"Archer-line upgrades free",
	"Skirmisher-line upgrades free",
	"Camel-line upgrades free",
	"Infantry Armor upgrades free",
	"Cavalry Armor upgrades free",
	"Fletching, Bodkin Arrow, Bracer free",
	"Redemption free",
	"Squires free",
	"Eagle-line upgrades free",
	"Battle Elephant upgrades free",
	"Sanctity, Fervor free",
	"Atonement, Illumination free",
	"Theocracy, Block Printing free",
	"Hoardings, Fortified Wall free",
	"Masonry, Architecture free",
	"Mining Camp technologies free",
	"Sappers, Treadmill Crane free",
	"Galleon free",
	"Careening, Dry Dock free",
	"Fast Fire Ship free",
	"Heavy Demolition Ship free",
	"Gillnets free",
	"War Galley free",
	"Heavy Cavalry Archer free",
	"Ram-line upgrades free",
	"Trade units 20% faster",
	"Squires affects foot archers and skirmishers",
	"Shock Infantry +5% speed per age (starting in Feudal Age)",
	"Start with +150 wood",
	"Start with +100 stone",
	"Start with +50 wood, +50 stone",
	"Start with +70 food, +30 gold",
	"Monk units train 66% faster",
	"Trebuchet units train 50% faster",
	"Mounted Archers train 25% faster",
	"Land explosive units train 200% faster",
	"Land explosive units +8 pierce armor",
	"Bloodlines free in Castle Age",
	"Galleys +1 range",
	"Receive +100 wood, +100 stone when advancing to the next age",
	"Receive +400 food upon advancing to Castle Age",
	"Receive +350 stone upon advancing to Castle Age",
	"Receive +250 wood upon reaching Feudal Age",
	"Receive +500 gold upon reaching Imperial Age",
	"+100 HP and pierce armor for monks with relics",
	"Land explosive units 2x HP",
	"Town Centers spawn 2 villagers when the next Age is reached",
	"Can recruit Warrior Priests",
	"Castles and Kreposts +2000 HP",
	"Blacksmith upgrades are free an age after they become available",
	"Barracks cost -75 wood",
	"Stables cost -75 wood",
	"Archery Ranges cost -75 wood",
	"Monasteries cost -100 wood",
	"Siege Workshops cost -100 wood",
	"Military Buildings (except Castles) cost -50 wood",
	"Blacksmiths and Universities cost -100 wood",
	"Infantry +1 attack vs. villagers per age (starting in Dark Age)",
	"Fishermen and Fishing Ships carry +15",
	"Galleys +1 attack",
	"Steppe Lancers +10 attack vs. villagers",
	"Steppe Lancers attack 33% faster",
	"Elephant units attack 25% faster",
	"Stone Walls available in Dark Age",
	"Receive +50 food, +50 wood, +50 stone, +50 gold when advancing to the next age",
	"Villagers return 25 food on death",
	"Camel units attack 20% faster",
	"Mangonels can cut trees",
	"Can train a free Siege Tower in Feudal Age; Siege Towers cost -50%",
	"Rams, Siege Towers x2 garrison space",
	"Towers support 15 population",
	"Gunpowder units move 20% faster",
	"Completed castles provide 400 gold as long as they stay standing",
	"Monk units move 20% faster",
	"Melee Cavalry gain +2 bonus damage vs Skirmishers",
	"Spearman- and Militia-line upgrades (except Man-at-Arms) available one age earlier",
	"Can buy cows in mills (10 gold)",
	"Start with an extra horse",
	"Siege Towers 2x HP",
	"Siege Towers train 100% faster",
	"Siege units (except elephants, War Chariots and Mounted Trebuchets) cost -33% wood",
	"Cannon Galleons benefit from Ballistics (fire faster, more accurately)",
	"Warships +10 attack vs. villagers",
	"Rams generate stone by ramming",
	"Town Centers +50% work rate in Imperial Age",
	"Feudal Age costs -25%",
	"Spearmen and Skirmishers train 50% faster",
	"Spearmen +25% HP",
	"Market techs cost no gold",
	"Trees contain double the amount of wood",
	"Stone resources last 30% longer",
	"Gold resources last 30% longer",
	"Berries contain +35% more food",
	"Can upgrade Fortified Walls to City Walls in Imperial Age",
	"Fish contain +35% more food",
	"Units garrisoned in buildings heal 2x faster",
	"Repairers work 100% faster",
	"Skirmishers +1 attack vs. infantry",
	"Archery Range units +1 attack",
	"Archery range units +1 melee armor per age (starting in Feudal)",
	"Siege units (except elephants, War Chariots and Mounted Trebuchets) +1 pierce armor in Castle and Imperial (+2 total)",
	"Parthian Tactics available in Castle Age",
	"Castle Age costs -25%",
	"Cavalry +1 attack",
	"Infantry and cavalry +1/+1/+2 attack vs. buildings in Feudal/Castle/Imperial Age (+4 total)",
	"All buildings (except walls and gates) +3 pierce armor",
	"Foot archers +5% speed per age (starting in Feudal)",
	"Foot archers and skirmishers +1 attack vs. villagers",
	"Gunpowder +10 attack vs. camels",
	"Shock Infantry +6 attack vs. stone defenses",
	"Scouts, Light Cavalry, Hussar +4 attack vs. stone defenses",
	"All villagers work 5% faster",
	"Villagers +1 carry capacity per Town Center technology researched",
	"Farms 10x HP",
	"Militia-line +2 attack vs. cavalry, +1 vs. camels",
	"Steppe Lancer upgrades free",
	"Steppe Lancers +2 pierce armor",
	"Castles +100 and Kreposts +50 attack vs. buildings",
	"All villagers work 10% faster in Imperial Age",
	"Outposts +5 garrison capacity",
	"Villagers +10 pierce armor while building or repairing",
	"Castles and Kreposts support 50 population",
	"Bombard Towers +30 attack vs. rams",
	"Towers +6 attack vs. cavalry",
	"Can build Monastery in Feudal Age; Monks recruited in Feudal Age have longer conversions and cannot pickup relics",
	"Scorpions, Ballista Elephants, and War Wagons train 50% faster",
	"Town Centers fire 25% faster",
	"Trebuchet units cost -50% gold",
	"All explosive units (including Demolition Ships and Grenadiers) 2x blast radius",
	"Gunpowder units +8 attack vs. buildings",
	"Shock Infantry +1 pierce armor",
	"Gunpowder units +1 attack per university technology researched (cumulative)",
	"Buildings +3% HP per university technology researched (cumulative)",
	"Each monastery technology researched brings a monk to your cause",
	"Folwark replaces Mill",
	"Stone Miners generate gold in addition to stone",
	"Winged Hussar replaces Hussar",
	"Chemistry and Hand Cannoneer available in Castle Age",
	"Spearmen deals +25% bonus damage",
	"Fervor and Sanctity affects villagers",
	"Can upgrade Bombard Cannons to Houfnice",
	"Can build Caravanseri in Imperial Age",
	"Gunpowder units +1/+1P armor",
	"Receive +200 wood when advancing to the next age",
	"Barracks technologies cost -50%",
	"Skirmishers and Elephant Archers attack 25% faster",
	"Elephant units receive 25% less bonus damage and are more resistant to conversion",
	"Ships regenerate 15 HP per minute",
	"Start with 2 Forage Bushes",
	"Can garrison Mills with livestock to produce food",
	"Mounted units deal +20% bonus damage Feudal, +30% Castle, +40% Imperial Age",
	"Docks +10 garrison space",
	"Can train Thirisadai in docks",
	"Can recruit Shrivamsha Riders",
	"Can recruit Camel Scouts in Feudal Age",
	"Gain 20 gold for each technology researched",
	"Galley-line and Dromons +1/+1 armor",
	"Battle elephants +1/+1P armor",
	"Monk units +3/+3P armor",
	"Infantry receives double effect from Blacksmith armor upgrades",
	"Scorpions cost -50% gold",
	"Legionary replaces Two-Handed Swordsman / Champion",
	"Can upgrade Heavy Scorpions to Imperial Scorpions",
	"Can upgrade Elite Battle Elephants to Royal Battle Elephants",
	"Can upgrade Elite Steppe Lancers to Royal Lancers",
	"Mounted Archers +2 attack vs. Ranged Soldiers (except skirmishers)",
	"Wood and mining upgrades are 40% more effective, economic drop-off buildings cost -25%",
	"First religious building receives a free relic",
	"Savar replaces Paladin",
	"Galley-line and Dromons fire an additional projectile",
	"Fortified church replaces monastery",
	"Mule Carts replace Lumber Camps and Mining Camps",
	"Start with a Mule Cart",
	"Religious buildings provide Villagers in a 9 tile radius with +10% work rate",
	"Units and buildings receive -15% damage when fighting from higher elevation",
	"Mounted units regenerate 2/8/14 HP per minute, in the Feudal, Castle, Imperial Age",
	"Flaming Camels available in Siege Workshops in Imperial Age",
	"All buildings refund +1 stone per tile of foundation",
	"Villagers work faster when nearby other villagers",
	"Husbandry affects attack speed",
	"Trade yields 10% stone in addition to gold",
	"Blacksmith upgrades affect bonus damage",
	"Mounted Archers can dodge one projectile every 20 seconds",
	"Farmers don't require Mills/Town Centers to drop off food",
	"Farms are smaller",
	"Archery range techs cost -50%",
	"Knights available in Feudal Age with 30HP",
	"Siege Towers can fire arrows",
	"Fire Lancers and Fire Ships move +5/10% faster in Castle/Imperial Age",
	"Archer-line and Heavy Cavalry Archer upgrades, Thumb Ring, Parthian Tactics and archer upgrades at the Blacksmith cost -25%",
	"Siege Weapons, Petards, Flaming Camels, Lou Chuans and Turtle Ships move +10/15% faster in Castle/Imperial Age",
	"Can recruit War Chariots",
	"Gain access to Liu Bei",
	"Military production buildings and Docks provide +55 food",
	"Infantry regenerates 10/15/30 HP per minute in Feudal/Castle/Imperial Age",
	"Shock Infantry and Hei Guang Cavalry +2 attack in Imperial Age",
	"Careening and Dry Dock free and available one age earlier",
	"Can recruit Jian Swordsmen",
	"Gain access to Sun Jian",
	"Receive one free Villager for each economic upgrade researched",
	"Hei Guang Cavalry and Xianbei Raider +20/30% HP in Castle/Imperial Age",
	"Trebuchet units cost -25%",
	"Can recruit Xianbei Raiders",
	"Gain access to Cao Cao",
	"Meat of hunted and livestock animals doesn't decay",
	"Mounted units and Fire Lancers attack +25% faster starting in Feudal Age",
	"Siege Engineers available in Castle Age",
	"Siege and Fortification upgrades cost -75% wood and research +100% faster",
	"Units receive -50% friendly fire damage",
	"Can recruit Grenadiers",
	"Pastures replace Farms and Mill upgrades",
	"Shepherds and Herders generate +10% additional food",
	"Melee attack upgrade effects are doubled",
	"Skirmishers, Spearman- and Scout Cavalry-line train and upgrade +15% faster",
	"Heavy Cavalry Archer upgrade available in Castle Age and costs -50%",
	"Can train Mounted Trebuchets",
	"Dragon Ships replace Fast Fire Ships",
	"Can upgrade Paladins to Imperial Paladins",
	"Foot Archers, Skirmishers, Mounted Archers, Hand Cannoneers, Janissaries, Grenadiers and Champi Warriors +1/2/3 melee armor in Feudal/Castle/Imperial Age",
	"Caravan and Guilds free",
	"Monks regain faith +50% faster",
	"Settlements replace Mills, Lumber and Mining Camps; cost -33% and heal nearby units",
	"Foragers drop off +25% food",
	"Infantry, Slingers and Skirmishers +5/10/15 HP in Feudal/Castle/Imperial Age",
	"Enemy Castles are revealed on the map",
	"Settlements replace Mills, Lumber and Mining Camps; can train Spearman-line and Skirmishers",
	"Start with +25 of each resource",
	"Archery Range and Barracks upgrades cost -50% food",
	"Settlements replace Mills, Lumber and Mining Camps; Villagers can garrison inside",
	"Fallen units return 15% of their cost (except siege weapons and ships)",
	"Towers and Castles provide +10 population space",
	"Mounted units generate +3 gold when defeating military units",
	"Advancing to the next Age costs -50% gold",
	"Settlements replace Mills, Lumber Camps and Mining Camps",
	"Can recruit Bolas Riders at the Archery Range",
	"Can recruit Temple Guards at the Barracks and Monastery",
	"Can recruit Ibirapema Warriors at the Barracks",
	"Mills, Lumber and Mining Camps provide +35 food and +10 stone when built",
	"Foot Soldiers cost -5% per Town Center or Castle controlled (maximum -20%)",
	"Towers and Castles fire +100% base arrows starting in Castle Age",
	"Longships and Catapult Galleons +20% HP",
	"Shepherding, fishing and hunting also generate gold",
	"Bloodlines and Caravan effects +50%",
	"Varangian Guards attack +25% faster and generate +50% gold",
	"Longships and Catapult Galleons attack +15% faster",
	"Fishing Ships and Villagers drop off +5% food",
	"Loot 25% of the resource cost of each destroyed building",
	"Barracks and Siege Workshop upgrades cost -66% gold",
	"Varangian Guards and Longships move +10% faster",
	"Infantry armor upgrades also apply to cavalry",
	"Skirmishers regenerate 5/10 HP per minute in Feudal/Castle Age",
	"Buildings and towers +3 line of sight",
	"Stone Miners generate food in addition to stone",
	"Stable units heal 25 HP per minute when no enemies are nearby, starting in Castle Age",
	"Can recruit Flemish Militia at the Barracks",
	"Bombard Tower and Elite Cannon Galleon technologies cost -50%",
	"Bloodlines and Scout Cavalry-line upgrades cost -50% food",
];

var uniqueCastleStrings = [
	"Atlatl (Skirmishers +1 attack, +1 range)",
	"Kasbah (team Castles work 25% faster)",
	"Yeomen (+1 foot archer and skirmisher range, +2 tower attack)",
	"Stirrups (Cavalry attack 33% faster)",
	"Burgundian Vineyards (Farmers slowly generate gold in addition to food)",
	"Manipur Cavalry (Cavalry +4 attack vs. Ranged Soldiers)",
	"Greek Fire (Fire ships +1 range, Bombard Towers and Dromons increased blast radius)",
	"Stronghold (Castles, Kreposts and Towers fire 33% faster, Castles and Kreposts heal allied infantry in a 7 tile radius)",
	"Great Wall (Walls and towers +30% HP)",
	"Steppe Husbandry (Light Cavalry, Steppe Lancers and Cavalry Archers trained 100% faster)",
	"Royal Heirs (Unique Unit and Camels receive -3 damage from Mounted Units)",
	"Bearded Axe (Unique Unit +1 range)",
	"Anarchy (create Unique Unit at barracks)",
	"Marauders (create Unique Unit at stables)",
	"Andean Sling (Skirmishers and Slingers no minimum range, Slingers +1 attack)",
	"Grand Trunk Road (All gold income 10% faster, Market trading fee reduced to 10%)",
	"Pavise (Archer-line, Condottiero, and Unique Unit +1/+1 armor)",
	"Yasama (Watch Tower-line shoots +2 arrows)",
	"Tusk Swords (Melee elephant units +3 attack)",
	"Eupseong (Watch Tower-line and Donjons +2 range)",
	"Hill Forts (Town Centers +3 range)",
	"Corvinian Army (Unique Unit gold cost converted to additional food/wood cost)",
	"Thalassocracy (upgrades Docks to Harbors, which fire arrows)",
	"Tigui (Town Centers fire arrows when ungarrisoned)",
	"Hul'che Javelineers (Skirmishers throw a second projectile)",
	"Nomads (lost houses do not decrease population headroom)",
	"Kamandaran (Archer-line gold cost is replaced by additional wood cost)",
	"Carrack (Ships +1/+1 armor)",
	"Madrasah (Monks return 50 gold when killed)",
	"First Crusade (Each Town Center (maximum 5) spawns a one-time batch of 5 of your Unique Unit; units are more resistant to conversion)",
	"Orthodoxy (Monk units +3/+3P armor)",
	"Inquisition (Monks and Missionaries convert faster; Missionaries +1 range)",
	"Silk Armor (Light Cavalry, Steppe Lancers and Mounted Archers receive +1/+1P armor)",
	"Ironclad (Siege units +4 melee armor)",
	"Sipahi (Mounted Archers +20 HP)",
	"Chatras (Elephant units +100 HP)",
	"Chieftains (Infantry +5 attack vs. cavalry, +4 vs. camels, generate gold when killing villagers, trade units, and monks)",
	"Szlachta Privileges (Knight-line costs -60% gold)",
	"Wagenburg Tactics (Gunpowder units and Fire Lancers move 10% faster)",
	"Deconstruction (Siege units, except elephants, War Chariots and Mounted Trebuchets, fire 33% faster)",
	"Obsidian Arrows (Archer-line +6 attack vs. buildings)",
	"Tortoise Engineers (Rams train 100% faster)",
	"Panoply (Infantry +1/+1P armor, +1 attack)",
	"Clout Archery (Archery Ranges work 50% faster)",
	"Medical Corps (Elephant units regenerate 30 HP per minute)",
	"Paiks (Unique Unit and elephant units attack 20% faster)",
	"Kshatriyas (Military units cost -25% food)",
	"Detinets (40% of Castle, Tower, Krepost, and Donjon stone cost replaced with wood)",
	"Zealotry (Camel units +20 hit points)",
	"Ballistas (Scorpions and Ballista Elephants fire 33% faster, Galleys +2 attack)",
	"Bimaristan (Monk units automatically heal multiple nearby units)",
	"Cilician Fleet (Demolition Ships +20% blast radius; Galley-line and Dromons +1 range)",
	"Svan Towers (Defensive buildings +2 attack; towers fire arrows that pierce multiple units)",
	"Replaceable Parts (Siege units, except elephants, War Chariots and Mounted Trebuchets, +1/+1P armor, repairing siege is free)",
	"Silk Road (Trade units cost -50%)",
	"Coiled Serpent Array (Spearman-line and Unique Unit gain additional HP when near each other)",
	"Red Cliff Tactics (Demolition Ships and Fire Archers deal fire damage to ships and buildings)",
	"Tuntian (Soldiers passively produce food)",
	"Fortified Bastions (Castles, Kreposts, Town Centers, towers, walls and gates regenerate 500 HP per minute)",
	"Lamellar Armor (Infantry and Skirmishers reflect 25% melee damage back to the attacker)",
	"Malon (Bolas Riders, Slingers and Skirmishers deal pass through damage)",
	"Caciques (Champi Warriors and Slingers attack +25% faster)",
	"Herbalism (Militia, Champi Warriors and foot archers, except skirmishers and Slingers, move +15% faster)",
	"Circumnavigation (Reveals the map; Ships train 33% faster)",
	"Ordonnance Companies (Mounted Crossbowmen cost -40% gold)",
	"Clerical Recruitment (Monks +1 conversion range; train +33% faster)",
	"Vendel Legacy (Knight-line deals trample damage)",
	"Hamask (Infantry deal more damage as they lose HP)",
	"Sparabaras (Spearman-line and Unique Unit +2/+1P armor)",
];

var uniqueImpStrings = [
	"Garland Wars (Infantry +4 attack)",
	"Maghrebi Camels (Camel units regenerate 15 HP per minute)",
	"Warwolf (Trebuchet units do blast damage and have 100% accuracy)",
	"Bagains (Militia-line gains +5 melee armor)",
	"Flemish Revolution (Upgrades all existing Villagers to Flemish Militia; create Flemish Militia at the Barracks)",
	"Howdah (Elephant units +1/+1P armor)",
	"Logistica (Unique Unit causes trample damage and gains +6 attack vs. infantry)",
	"Furor Celtica (Siege Workshop units +40% HP)",
	"Rocketry (Scorpions +4 attack, Unique Unit +2 attack, Rocket Carts and Lou Chuans +25% attack; Lou Chuans fire rockets)",
	"Elite Mercenaries (team members can train 5 free elite versions of your Unique Unit per castle)",
	"Torsion Engines (increases blast radius of Siege Workshop units)",
	"Chivalry (Stables work 40% faster)",
	"Perfusion (Barracks work 100% faster)",
	"Atheism (+100 years for Relic, Wonder victories; enemy relics generate -50% resources)",
	"Fabric Shields (Shock Infantry, Slingers, Unique Unit +1/+2 armor)",
	"Shatagni (Hand Cannoneers, Janissaries and Grenadiers +2 range)",
	"Pirotechnia (Hand cannoneers deal +15% pass through damage and are more accurate)",
	"Kataparuto (Trebuchet units fire, pack faster)",
	"Double Crossbow (Scorpion and Ballista units fire two projectiles)",
	"Shinkichon (Rocket Carts and Turtle Ships +1 range, fire additional rockets)",
	"Tower Shields (Spearmen and Skirmishers +2P armor)",
	"Recurve Bow (Mounted Archers +1 range, +1 attack)",
	"Forced Levy (Militia-line gold cost is replaced by additional food cost)",
	"Farimba (Cavalry +5 attack)",
	"El Dorado (Eagle Warriors and Xolotl Warriors have +40 hit points)",
	"Drill (Siege workshop units move 50% faster)",
	"Citadels (Castles and Kreposts fire Bullets [+4 attack, +3 vs Rams, +3 vs Infantry], receive -25% bonus damage)",
	"Arquebus (gunpowder units more accurate)",
	"Counterweights (Trebuchet units and Mangonel-line +15% attack)",
	"Hauberk (Knights +1/+2P armor)",
	"Druzhina (Infantry, except ranged infantry and Kamayuks, damage adjacent units)",
	"Supremacy (Villagers +40 HP, +6 attack, +2/+2P armor)",
	"Timurid Siegecraft (Trebuchet units +2 range)",
	"Crenellations (+3 range Castles garrisoned infantry fire arrows)",
	"Artillery (+2 range Bombard Towers, Bombard Cannons, Cannon Galleons)",
	"Paper Money (Lumberjacks slowly generate gold in addition to wood)",
	"Bogsveigar (Foot Archers and Unique ships +1 attack)",
	"Lechitic Legacy (Light Cavalry deals trample damage)",
	"Hussite Reforms (Monks and Monastery upgrades have their gold cost replaced by food)",
	"Brigandine Armor (Camels and Mounted Archers +2/+1P armor)",
	"Field Repairmen (Rams regain HP)",
	"Golden Age (All buildings work 10% faster)",
	"Villager's Revenge (Dead villagers become Halberdiers)",
	"Gate Crashing (Ram gold cost is replaced by additional wood cost)",
	"Wootz Steel (Infantry and cavalry attacks ignore armor)",
	"Mahayana (Villagers and monk units take 10% less population space)",
	"Frontier Guards (Camel units and Elephant Archers +4 melee armor)",
	"Comitatenses (Militia-line, Knight-line, and Unique Unit train 50% faster and receive a 5 damage charge attack)",
	"Fereters (Infantry except Spearmen +30 HP, Warrior Priests +100% heal speed)",
	"Aznauri Cavalry (Mounted units take 20% less population space)",
	"Pila (Skirmisher attacks strip armour)",
	"Enlistment (Infantry take 15% less population space)",
	"Marshalled Hunters (Foot archers and skirmishers take 15% less population space)",
	"Shigetō Yumi (Unique Unit, Mounted Archers, and Towers attack 15% faster and deal +2 anti-unique unit damage, Unique Unit +6)",
	"Bolt Magazine (Archer-line, Lou Chuans, and War Chariots fire additional projectiles)",
	"Sitting Tiger (Trebuchet units fire additional projectiles)",
	"Ming Guang Armor (Mounted units +4 melee armor)",
	"Thunderclap Bombs (Rocket Carts, Grenadiers, and Lou Chuans detonate when defeated; projectiles produce additional explosions)",
	"Ordo Cavalry (Cavalry regenerates HP in combat)",
	"Butalmapu (Team: Castle Unique Units and Bolas Riders cost -15%)",
	"Curare (Foot Archers and Fortifications deal poison damage)",
	"Huaracas (Slingers +1 range; train +50% faster)",
	"Shield Wall (Infantry gain additional armor when massed)",
	"Gothikon (Varangian Guards throw axes periodically)",
	"Northmen's Fury (Mangonel-line and Catapult Galleons +1 range; Siege Weapons and Siege Warships +40% attack vs buildings)",
	"Sagaris (Cavalry +2 attack that ignores armor)",
	"Peltasts (Skirmishers deal pass through damage)",
	"Vedic Teachings (Villagers work 2% faster for each University technology, except naval ones and Bombard Tower)",
];

const teamBonusStrings = [
	"Relics generate +33% gold",
	"Genitour available in the Archery Range starting in the Castle Age",
	"Archery Ranges work 10% faster",
	"Blacksmiths work 80% faster",
	"Relics generate both Gold and Food",
	"Relics visible on the map at the start of the game",
	"Monks +100% heal speed",
	"Siege Workshops work 20% faster",
	"Farms +10% food",
	"Palisade Walls +33% HP",
	"Outposts +3 LOS and cost no stone",
	"Knights +2 LOS",
	"Barracks work 20% faster",
	"Stables work 20% faster",
	"Start with a free Llama",
	"Camel and light cavalry units +2 attack vs. buildings",
	"Condottiero available in the Barracks in Imperial Age",
	"Galleys +4 LOS",
	"Scorpions +1 range",
	"Villagers +3 LOS",
	"Monasteries work 20% faster",
	"Mounted Archers trained 25% faster",
	"Docks +6 LOS",
	"Universities work 80% faster",
	"Walls cost -50%",
	"Scout Cavalry, Light Cavalry, Hussar +2 LOS",
	"Knights +2 attack vs. Ranged Soldiers",
	"Technologies research 25% faster (excluding Age Up)",
	"Foot archers and skirmisher-line +3 attack vs. buildings",
	"Transport Ships +5 LOS and cost -50%",
	"Military buildings (except Castles) provide +5 population room",
	"Trade units generate +25% gold",
	"Mounted Archers +2 LOS",
	"Units resist conversion",
	"Gunpowder units and Fire Lancers created 25% faster",
	"Imperial Skirmisher upgrade available in the Imperial Age",
	"Docks cost -15%",
	"Scout Cavalry, Light Cavalry, Hussar +1 attack vs. Ranged Soldiers",
	"Scorpion-line minimum range reduced",
	"Trade units +50 HP",
	"Houses built 100% faster",
	"Monks +2 LOS",
	"Herdables +2 LOS",
	"Mills, Lumber Camps, Mining Camps built 100% faster",
	"Unique Units +5% HP",
	"Skirmishers, Spearmen, and Scout-lines train 20% faster",
	"Fishing ships +2 LOS",
	"Scout-line +2 attack vs. gunpowder units",
	"Infantry +10 attack vs. Elephant units",
	"Explosive units (including Demolition Ships and Grenadiers) +20% speed",
	"All resources last 5% longer",
	"Castles, Kreposts, Donjons work 10% faster",
	"Markets work 80% faster",
	"Steppe Lancers +3 LOS",
	"Spearmen +3 attack vs. cavalry",
	"Elephant units +4 attack vs. buildings",
	"Shock Infantry +2 LOS",
	"Docks work 20% faster",
	"Monasteries 3x HP",
	"Markets 3x HP",
	"Explosive units (including Demolition Ships and Grenadiers) +6 LOS",
	"Outposts constructed 10x as fast, towers 50% faster",
	"Siege towers +50% garrison capacity",
	"Docks built 100% faster",
	"Infantry +2 LOS",
	"Trade carts 20% faster when empty",
	"All explosive units (including Demolition Ships and Grenadiers) +40% HP",
	"Town Centers +4 LOS",
	"Upgrading Unique Units to Elite costs -20%",
	"Docks provide +5 population room",
	"Trade units yield 10% food in addition to gold",
	"Camel and elephant units created 25% faster",
	"Can train spearmen from Town Centers",
	"Can train Canoes from docks",
	"Buildings cost 25% fewer resources to repair",
	"Mounted archers -50% frame delay",
	"Foot archers +2 LOS",
	"Cavalry +2 attack vs. siege weapons",
	"Gunpowder units +2 LOS",
	"Infantry +2 attack vs. Ranged Soldiers",
	"Natural gold sources last +15% longer",
	"Spearman-line, Skirmishers and Slingers +2 line of sight",
	"Towers and Castles provide +10 population space",
	"Repairers work +25% faster",
	"Knight-line +1 attack vs. Infantry",
	"Siege Weapons +2 line of sight",
	"Stable technologies research 50% faster",
	"Dock technologies research 50% faster",
	"Barracks technologies research 50% faster",
	"Trade Carts move 15% faster",
	"Mangonel-line minimum range reduced",
];

function getCivType(techtree) {
	var civTypes = ["Infantry", "Archer", "Cavalry", "Siege", "Naval", "Monk", "Cavalry Archer", "Defensive", "Gunpowder", "Economic"];
	var missingArray = [0, 0, 0, 0, 0, 0, 1, 0, 1, 1];
	for (var i = 0; i < techtree.length; i++) {
		if (techtree[i] == 0) {
			if ((i > 4 && i < 17) || (i > 62 && i < 66) || i == 60 || i == 125 || i == 127 || i == 128) {
				missingArray[0]++;
			}
			if ((i > 16 && i < 23) || (i > 53 && i < 60) || i == 26 || i == 84 || i == 90) {
				missingArray[1]++;
			}
			if ((i > 27 && i < 43) || (i > 59 && i < 63) || (i > 126 && i < 130)) {
				missingArray[2]++;
			}
			if ((i > 42 && i < 54) || i == 90 || i == 92) {
				missingArray[3]++;
			}
			if ((i > 65 && i < 81) || (i > 53 && i < 60) || i == 87 || i == 90) {
				missingArray[4]++;
			}
			if ((i > 96 && i < 107) || i == 111 || i == 112 || (i > 117 && i < 122)) {
				missingArray[5]++;
			}
			if (i == 23 || i == 24 || i == 26 || i == 27 || i == 41 || i == 42 || (i > 53 && i < 60) || i == 84 || i == 90) {
				missingArray[6] += 2;
			}
			if ((i > 56 && i < 60) || (i > 80 && i < 95) || i == 107 || i == 108 || i == 126) {
				missingArray[7]++;
			}
			if (i == 25 || i == 53 || i == 74 || i == 75 || i == 91 || i == 92) {
				missingArray[8] += 3;
			}
			if (i == 90) {
				missingArray[8] = 999;
			}
			if (i > 108 && i < 125) {
				missingArray[9]++;
			}
		}
	}
	var min, secondMin;
	if (missingArray[1] < missingArray[0]) {
		min = 1;
		secondMin = 0;
	} else {
		min = 0;
		secondMin = 1;
	}
	for (var i = 2; i < missingArray.length; i++) {
		if (missingArray[i] < missingArray[min]) {
			secondMin = min;
			min = i;
		} else if (missingArray[i] < missingArray[secondMin]) {
			secondMin = i;
		}
	}
	if (missingArray[secondMin] - missingArray[min] == 0) {
		return civTypes[min] + " and " + civTypes[secondMin];
	} else {
		return civTypes[min];
	}
}

// Has to match getCustomUnitStringID in modding/helpers.cpp, which explains the IDs
const customUnitStringIDs = [[44008, 44029], [44108, 44126], [44208, 44231], [44308, 44317], [44408, 44418], [44508, 44519], [44708, 44727], [44808, 44829], [44908, 44926], [44608, 44616]].flatMap(([first, last]) =>
	Array.from({ length: last - first + 1 }, (_, i) => first + i)
);

/** Name of a custom unit, without the characters that mean something in the string file */
function customUnitName(unit) {
	return String(unit.name).replace(/["\\<>\r\n]/g, "");
}

/** The lines for the custom unique unit of a civ: the unit, the elite unit and the elite upgrade */
function customUnitStrings(unit, civIndex) {
	const [unitID, eliteID, upgradeID] = customUnitStringIDs.slice(civIndex * 3, civIndex * 3 + 3);
	const name = customUnitName(unit);
	const stats = "<hp> <attack> <armor> <piercearmor> <range>";
	const lines = [
		[unitID, name],
		[unitID + 1000, `Create ${name}`],
		[unitID + 21000, `Create <b>${name}<b> (<cost>) \\nCustom unique unit. \\n${stats}`],
		[eliteID, `Elite ${name}`],
		[eliteID + 1000, `Create Elite ${name}`],
		[eliteID + 21000, `Create <b>Elite ${name}<b> (<cost>) \\nCustom unique unit. \\n${stats}`],
		[upgradeID, `Elite ${name}`],
		[upgradeID + 1000, `Upgrade to Elite ${name}`],
		[upgradeID + 21000, `Upgrade to <b>Elite ${name}<b> (<cost>) \\nUpgrades your ${name} and lets you create Elite ${name}, which are stronger.`],
	];
	return lines.map(([id, text]) => `${id} "${text}"\n`).join("");
}

function interperateLanguage(json_path, txt_path) {
	var data = fs.readFileSync(json_path);
	var civs = JSON.parse(data);
	// Written in one go at the end, the next steps need the finished file
	var strings = [];
	var stringStream = { write: (text) => strings.push(text) };

	let getUniqueName = (tech, type) => {
		let index = -1;
		let cont = true;
		for (var i = 0; cont && i < civs[type].length; i++) {
			for (var j = 0; cont && j < civs[type][i].length; j++) {
				if (civs[type][i][j] == tech) {
					if (index == -1) {
						index = i;
					} else {
						index = -1;
						cont = false;
					}
				}
			}
		}
		if (index != -1) {
			return uniqueNames[civs["techtree"][index][0]];
		} else {
			return "Unique Units";
		}
	};

	const civIDs = getModCivIDs();
	for (var i = 0; i < civs.name.length; i++) {
		stringStream.write(civIDs[i] + 10270 + ' "' + civs.name[i] + '"\n');
	}
	for (var i = 0; i < civs.name.length; i++) {
		stringStream.write(civIDs[i] + 90270 + ' "Click to play as ' + civs.name[i] + '."\n');
	}
	civs.custom_units?.forEach((unit, i) => {
		if (unit) stringStream.write(customUnitStrings(unit, i));
	});
	//	stringStream.write("8296 \"Research Manipur Cavalry (Cavalry and " + uniqueNames[civs.techtree[getIndexOf(civs.imptech, 5)][0]] + " +6 attack vs buildings)\"\n")
	//	stringStream.write("28296 \"Research <b>Manipur Cavalry<b> (<cost>) \\nCavalry and " + uniqueNames[civs.techtree[getIndexOf(civs.imptech, 5)][0]] + " +6 bonus attack vs buildings.\"\n")
	stringStream.write('8318 "Research Logistica (' + getUniqueName(6, "imptech") + ' cause trample damage, +6 attack vs. infantry)"\n');
	stringStream.write('28318 "Research <b>Logistica<b> (<cost>) \\n ' + getUniqueName(6, "imptech") + ' cause trample damage and have +6 attack vs. infantry."\n');
	stringStream.write('8432 "Research Rocketry (+2 ' + getUniqueName(8, "imptech") + ' attack, +4P scorpion attack, Rocket Carts and Lou Chuans +25% attack)"\n');
	stringStream.write('28432 "Research <b>Rocketry<b> (<cost>) \\n ' + getUniqueName(8, "imptech") + ' have +2 attack; scorpion units have +4 piercing attack; Rocket Carts and Lou Chuans have +25% attack; Lou Chuans fire rockets."\n');
	stringStream.write('8312 "Research Chieftains (Infantry +5 attack vs. cavalry, +4 vs. camels, generate gold when killing villagers, trade units, and monks)"\n');
	stringStream.write('28312 "Research <b>Chieftains<b> (<cost>)\\nInfantry +5 attack vs. cavalry, +4 vs. camels, generate gold when killing villagers, trade units, and monks."\n');
	stringStream.write('7398 "Elite Mercenaries"\n');
	stringStream.write('3132 "%s has offered the services of elite mercenaries to their allies!"\n');
	stringStream.write('8398 "Research Elite Mercenaries (Team receives 5 free Elite ' + getUniqueName(9, "imptech") + ' per Castle)"\n');
	stringStream.write('28398 "Research <b>Elite Mercenaries<b> (<cost>) \\nTeam receives 5 free Elite ' + getUniqueName(9, "imptech") + ' per Castle."\n');
	stringStream.write('8324 "Research Bearded Axe (+1 range for ' + getUniqueName(11, "castletech") + ')"\n');
	stringStream.write('28324 "Research <b>Bearded Axe<b> (<cost>) \\n +1 range for ' + getUniqueName(11, "castletech") + '."\n');
	stringStream.write('8267 "Research Fabric Shields (' + getUniqueName(14, "imptech") + ', Slingers, Shock Infantry +1 armor/+2 pierce armor.)"\n');
	stringStream.write('28267 "Research <b>Fabric Shields<b> (<cost>) \\n' + getUniqueName(14, "imptech") + ', Slingers, Shock Infantry have +1 armor/+2 pierce armor."\n');
	// stringStream.write('8431 "Research Berserkergang (' + getUniqueName(36, "imptech") + ' can regenerate)"\n');
	// stringStream.write('28431 "Research <b>Berserkergang<b> (<cost>) \\n ' + getUniqueName(36, "imptech") + ' can regenerate."\n');
	stringStream.write('8252 "Research Royal Heirs (' + getUniqueName(10, "castletech") + ' and Camels receive -3 damage from Mounted Units)"\n');
	stringStream.write('28252 "Research <b>Royal Heirs<b> (<cost>) \\n' + getUniqueName(10, "castletech") + ' and Camels receive -3 damage from Mounted Units."\n');
	stringStream.write('8427 "Research Anarchy (create ' + getUniqueName(12, "castletech") + ' at Barracks)"\n');
	stringStream.write('28427 "Research <b>Anarchy<b> (<cost>) \\n Allows ' + getUniqueName(12, "castletech") + ' to be created at the Barracks."\n');
	stringStream.write('8370 "Research Marauders (create ' + getUniqueName(13, "castletech") + ' at Stables)"\n');
	stringStream.write('28370 "Research <b>Marauders<b> (<cost>) \\nEnables you to create ' + getUniqueName(13, "castletech") + ' at Stables."\n');
	stringStream.write('8272 "Research Pavise (Archer-line, Condottiero, and ' + getUniqueName(16, "castletech") + ' +1 armor/+1 pierce armor)"\n');
	stringStream.write('28272 "Research <b>Pavise<b> (<cost>) \\nArcher-line, Condottiero, and ' + getUniqueName(16, "castletech") + ' have +1 armor/+1 pierce armor."\n');
	stringStream.write('8275 "Research Corvinian Army (' + getUniqueName(21, "castletech") + ' gold cost converted to additional food/wood cost)"\n');
	stringStream.write('28275 "Research <b>Corvinian Army<b> (<cost>) \\n' + getUniqueName(21, "castletech") + ' gold cost converted to additional food/wood cost."\n');
	stringStream.write('8344 "Research First Crusade (Each Town Center (maximum 5) spawns a one-time batch of 5 ' + getUniqueName(29, "castletech") + '; units more resistant to conversion)"\n');
	stringStream.write('28344 "Research <b>First Crusade<b> (<cost>) \\nEach Town Center (maximum 5) spawns a one-time batch of 5 ' + getUniqueName(29, "castletech") + '; units more resistant to conversion."\n');
	stringStream.write('8359 "Research Paiks (' + getUniqueName(45, "castletech") + ' and elephant units attack 20% faster)"\n');
	stringStream.write('28359 "Research <b>Paiks<b> (<cost>) \\n' + getUniqueName(45, "castletech") + ' and elephant units attack 20% faster."\n');
	stringStream.write('8423 "Research Citadels (Castles and Kreposts fire bullets [+4 attack, +3 vs Rams, +3 vs Infantry], receive -25% bonus damage)"\n');
	stringStream.write('28423 "Research <b>Citadels<b> (<cost>)\\nCastles and Kreposts fire bullets (+4 attack, +3 vs Rams, +3 vs Infantry), receive -25% bonus damage."\n');
	stringStream.write('8477 "Research Coiled Serpent Array (Spearman-line and ' + getUniqueName(55, "castletech") + ' gain additional HP when near each other)"\n');
	stringStream.write('28477 "Research <b>Coiled Serpent Array<b> (<cost>)\\nSpearman-line and ' + getUniqueName(55, "castletech") + ' gain additional HP when near each other."\n');
	uniqueCastleStrings[10] = "Royal Heirs (" + getUniqueName(10, "castletech") + " and Camels receive -3 damage from Mounted Units)";
	uniqueCastleStrings[11] = "Bearded Axe (+1 range for " + getUniqueName(11, "castletech") + ")";
	uniqueCastleStrings[12] = "Anarchy (create " + getUniqueName(12, "castletech") + " at Barracks)";
	uniqueCastleStrings[13] = "Marauders (create " + getUniqueName(13, "castletech") + " at Stables)";
	uniqueCastleStrings[16] = "Pavise (Archer-line, Condottieri, and " + getUniqueName(16, "castletech") + " +1 armor/+1 pierce armor)";
	uniqueCastleStrings[21] = "Corvinian Army (" + getUniqueName(21, "castletech") + " gold cost converted to additional food/wood cost)";
	uniqueCastleStrings[29] = "First Crusade (Each Town Center (maximum 5) spawns a one-time batch of 5 " + getUniqueName(29, "castletech") + "; units more resistant to conversion)";
	uniqueCastleStrings[45] = "Paiks (" + getUniqueName(45, "castletech") + " and elephant units attack 20% faster)";
	uniqueCastleStrings[55] = "Coiled Serpent Array (Spearman-line and " + getUniqueName(55, "castletech") + " gain additional HP when near each other)";
	uniqueCastleStrings[68] = "Sparabaras (Spearman-line and " + getUniqueName(68, "castletech") + " +2/+1P armor)";
	//	uniqueImpStrings[5] = "Manipur Cavalry (Cavalry and " + uniqueNames[civs.techtree[getIndexOf(civs.imptech, 5)][0]] + " +6 attack vs. buildings)"
	uniqueImpStrings[6] = "Logistica (" + getUniqueName(6, "imptech") + " cause trample damage and gain +6 attack vs. infantry)";
	uniqueImpStrings[8] = "Rocketry (" + getUniqueName(8, "imptech") + " +2, scorpion units +4 attack; Rocket Carts and Lou Chuans +25% attack; Lou Chuans fire rockets)";
	uniqueImpStrings[9] = "Elite Mercenaries (team members can create 5 free Elite " + getUniqueName(9, "imptech") + " per Castle)";
	uniqueImpStrings[14] = "Fabric Shields (" + getUniqueName(14, "imptech") + ", Slingers, Shock Infantry +1/+2P armor)";
	// uniqueImpStrings[36] = "Berserkergang (" + getUniqueName(36, "imptech") + " can regenerate)";
	uniqueImpStrings[53] = "Shigeto Yumi (" + getUniqueName(53, "imptech") + ", Mounted Archers, and Towers attack 15% faster and deal +2 anti-unique unit damage, " + getUniqueName(53, "imptech") + " +6)";

	for (var i = 0; i < civs.name.length; i++) {
		if (civs.description[i] != "") {
			stringStream.write(civIDs[i] + 120149 + ' "' + civs.description[i] + " civilization \\n\\n");
		} else {
			stringStream.write(civIDs[i] + 120149 + ' "' + getCivType(civs.techtree[i]) + " civilization \\n\\n");
		}

		// In the civ picker of the game, civs with nothing between the first line and "Unique Unit:" had no text at all
		if (civs.civ_bonus[i].length === 0) {
			stringStream.write("• No civilization bonuses \\n");
		}
		for (var j = 0; j < civs.civ_bonus[i].length; j++) {
			if (!Array.isArray(civs.civ_bonus[i][j])) {
				stringStream.write("• " + civBonusStrings[civs.civ_bonus[i][j]] + " \\n");
			} else {
				if (civs.civ_bonus[i][j][1] > 1) {
					stringStream.write("• " + civBonusStrings[civs.civ_bonus[i][j][0]] + " [x" + civs.civ_bonus[i][j][1] + "]\\n");
				} else {
					stringStream.write("• " + civBonusStrings[civs.civ_bonus[i][j][0]] + " \\n");
				}
			}
		}
		stringStream.write("\\n<b>Unique Unit:<b> \\n" + (civs.custom_units?.[i] ? customUnitName(civs.custom_units[i]) : uniqueNames[civs.techtree[i][0]]) + "\\n\\n");
		stringStream.write("<b>Unique Techs:<b> \\n");
		for (var j = 0; j < civs.castletech[i].length; j++) {
			if (!Array.isArray(civs.castletech[i][j])) {
				stringStream.write("• " + uniqueCastleStrings[civs.castletech[i][j]] + " \\n");
			} else {
				if (civs.castletech[i][j][1] > 1) {
					stringStream.write("• " + uniqueCastleStrings[civs.castletech[i][j][0]] + " [x" + civs.castletech[i][j][1] + "]\\n");
				} else {
					stringStream.write("• " + uniqueCastleStrings[civs.castletech[i][j][0]] + " \\n");
				}
			}
		}
		for (var j = 0; j < civs.imptech[i].length; j++) {
			if (!Array.isArray(civs.imptech[i][j])) {
				stringStream.write("• " + uniqueImpStrings[civs.imptech[i][j]] + " \\n");
			} else {
				if (civs.imptech[i][j][1] > 1) {
					stringStream.write("• " + uniqueImpStrings[civs.imptech[i][j][0]] + " [x" + civs.imptech[i][j][1] + "]\\n");
				} else {
					stringStream.write("• " + uniqueImpStrings[civs.imptech[i][j][0]] + " \\n");
				}
			}
		}
		stringStream.write("\\n");
		stringStream.write("<b>Team Bonus:<b> \\n");
		// All on one line, because the civ picker of the game only shows the first line after "Team Bonus:"
		const teamBonuses = civs.team_bonus[i].map((bonus) => {
			const [id, copies] = Array.isArray(bonus) ? bonus : [bonus, 1];
			return "• " + teamBonusStrings[id] + (copies > 1 ? " [x" + copies + "]" : "");
		});
		stringStream.write(teamBonuses.join(" "));
		stringStream.write('"\n');
	}
	stringStream.write('209201 "Cow"\n');
	stringStream.write('210201 "Create Cow"\n');
	stringStream.write('230201 "Create <b>Cow<b> (<cost>) \\nHerdable animal that can be harvested by villagers for food."\n');
	stringStream.write('207601 "Imperial Scorpion"\n');
	stringStream.write('208601 "Build Imperial Scorpion"\n');
	stringStream.write('228601 "Build <b>Imperial Scorpion<b> (<cost>) \\nAnti-unit siege weapon. Fires bolts that pierce multiple units. Strong vs. large groups of units. Weak vs. cavalry and siege weapons.<i> Upgrades: attack, range (University); more resistant to Monks (Monastery).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('201402 "Imperial Scorpion"\n');
	stringStream.write('202402 "Upgrade to Imperial Scorpion"\n');
	stringStream.write('222402 "Upgrade to <b>Imperial Scorpion<b> (<cost>) \\nUpgrades your Heavy Scorpions and lets you build Imperial Scorpions, which are stronger and deal greatly increased collateral damage"\n');
	stringStream.write('211402 "Imperial\\nScorpion"\n');
	stringStream.write('207602 "Royal Battle Elephant"\n');
	stringStream.write('208602 "Create Royal Battle Elephant"\n');
	stringStream.write('228602 "Create <b>Royal Battle Elephant<b> (<cost>) \\nSlow and heavy cavalry. Strong vs. cavalry, infantry, and archers. Weak vs. Monks and Pikemen.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('208104 "Royal Battle Elephant"\n');
	stringStream.write('209104 "Upgrade to Royal Battle Elephant"\n');
	stringStream.write('229104 "Upgrade to <b>Royal Battle Elephant<b> (<cost>) \\nUpgrades your Elite Battle Elephants and lets you create Royal Battle Elephants, which are stronger."\n');
	stringStream.write('207603 "Royal Lancer"\n');
	stringStream.write('208603 "Create Royal Lancer"\n');
	stringStream.write('228603 "Create <b>Royal Lancer<b> (<cost>) \\nLight cavalry unit with increased attack range. Strong in groups. Weak vs. Camel Riders and archers.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('208151 "Royal Lancer"\n');
	stringStream.write('209151 "Upgrade to Royal Lancer"\n');
	stringStream.write('229151 "Upgrade to <b>Royal Lancer<b> (<cost>) \\nUpgrades your Elite Steppe Lancers and lets you create Royal Lancers, which are stronger."\n');
	// These IDs exist in the game, but no unit, tech or techtree node there uses them
	stringStream.write('5069 "Imperial Paladin"\n');
	stringStream.write('6069 "Create Imperial Paladin"\n');
	stringStream.write('14115 "Imperial\\nPaladin"\n');
	stringStream.write('26115 "Create <b>Imperial Paladin<b> (<cost>) \\nPowerful all-purpose heavy cavalry. Strong vs. infantry and archers. Weak vs. Pikemen, Camel Riders, and Monks.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('7021 "Imperial Paladin"\n');
	stringStream.write('8021 "Upgrade to Imperial Paladin"\n');
	stringStream.write('17021 "Imperial\\nPaladin"\n');
	stringStream.write('28021 "Upgrade to <b>Imperial Paladin<b> (<cost>) \\nUpgrades your Paladins and lets you create Imperial Paladins, which are stronger."\n');
	stringStream.write('209103 "City Wall"\n');
	stringStream.write('210103 "Build City Wall"\n');
	stringStream.write('230103 "Build <b>City Wall<b> (<cost>) \\nStone wall that is difficult to breach without siege weapons. Slows down your enemies and warns you of their approach. Cannot be converted by enemy Monks.<i> Upgrades: line of sight (Town Center); hit points, armor (University).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('209202 "City Gate"\n');
	stringStream.write('210202 "Build City Gate"\n');
	stringStream.write('230202 "Build <b>City Gate<b> (<cost>) \\nCan be built into existing walls to allow movement of friendly units. Can be locked and unlocked. Cannot be converted by enemy Monks.<i> Upgrades: line of sight (Town Center); hit points, armor.<i>\\n<hp>"\n');
	stringStream.write('201451 "City Wall"\n');
	stringStream.write('202451 "Upgrade to City Wall"\n');
	stringStream.write('222451 "Upgrade to <b>City Wall<b> (<cost>) \\nUpgrades your Fortified Walls and lets you build City Walls, which are stronger and harder to breach. Also increases the hit points of your Gates, which makes them harder to destroy."\n');
	stringStream.write('211451 "City\\nWall"\n');
	stringStream.write('201452 "Elite Crusader Knight"\n');
	stringStream.write('202452 "Create Elite Crusader Knight"\n');
	stringStream.write('222452 "Create <b>Elite Crusader Knight<b> (<cost>) \\nPowerful all-purpose cavalry. Strong vs. melee and slow ranged units. Weak vs. Halberdiers. Cannot be converted by enemy Monks.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable).<i> \\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('201501 "Elite Crusader Knight"\n');
	stringStream.write('202501 "Upgrade to Elite Crusader Knight"\n');
	stringStream.write('222501 "Upgrade to <b>Elite Crusader Knight<b> (<cost>) \\nUpgrades your Crusader Knights and lets you train Elite Crusader Knights, which are more durable."\n');
	stringStream.write('201502 "Elite Xolotl Warrior"\n');
	stringStream.write('202502 "Create Elite Xolotl Warrior"\n');
	stringStream.write('222502 "Create <b>Elite Xolotl Warrior<b> (<cost>) \\nMesoamerican cavalry unit. Strong vs. infantry and siege. Weak vs. Pikemen and Camel Riders. <i> Upgrades: attack (Blacksmith); creation speed (Castle); more resistant to Monks (Monastery). <i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('201503 "Elite Xolotl Warrior"\n');
	stringStream.write('202503 "Upgrade to Elite Xolotl Warrior"\n');
	stringStream.write('222503 "Upgrade to <b>Elite Xolotl Warrior<b> (<cost>) \\nUpgrades your Xolotl Warriors to Elite Xolotl Warriors, equipping them with the bare minimum of armor."\n');
	stringStream.write('202551 "Create Saboteur"\n');
	stringStream.write('222551 "Create <b>Saboteur<b> (<cost>) \\nDemolition unit armed with explosives. Strong vs. buildings and siege. Weak vs. other units. Self-destructs when used.<i> Upgrades: attack (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('201552 "Elite Saboteur"\n');
	stringStream.write('202552 "Create Elite Saboteur"\n');
	stringStream.write('222552 "Create <b>Elite Saboteur<b> (<cost>) \\nDemolition unit armed with explosives. Strong vs. buildings and siege. Weak vs. ranged units. Self-destructs when used.<i> Upgrades: attack (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('201553 "Elite Saboteur"\n');
	stringStream.write('202553 "Upgrade to Elite Saboteur"\n');
	stringStream.write('222553 "Upgrade to <b>Elite Saboteur<b> (<cost>) \\nUpgrades your Saboteurs to Elite Saboteurs, making them Castle demolition specialists."\n');
	stringStream.write('201554 "Elite Ninja"\n');
	stringStream.write('202554 "Create Elite Ninja"\n');
	stringStream.write('222554 "Create <b>Elite Ninja<b> (<cost>) \\nLight and quick infantry. Attacks ignore armor. Strong vs. unique units and heroes.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202105 "Elite Ninja"\n');
	stringStream.write('203105 "Upgrade to Elite Ninja"\n');
	stringStream.write('223105 "Upgrade to <b>Elite Ninja<b> (<cost>) \\nUpgrades your Ninjas to Elite Ninjas, who are deadly units in offense."\n');
	stringStream.write('202106 "Elite Flamethrower"\n');
	stringStream.write('203106 "Create Elite Flamethrower"\n');
	stringStream.write('223106 "Create <b>Elite Flamethrower<b> (<cost>) \\nSiege weapon that spews fire at close range. Strong vs. buildings, rams, and melee units. Weak vs. archers at long range.<i> Upgrades: attack, range (University); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202107 "Elite Flamethrower"\n');
	stringStream.write('203107 "Upgrade to Elite Flamethrower"\n');
	stringStream.write('223107 "Upgrade to <b>Elite Flamethrower<b> (<cost>) \\nUpgrades your Flamethrowers to Elite Flamethrowers, which are more durable in close-quarters combat."\n');
	stringStream.write('26016 "Create <b>Ninja<b> (<cost>) \\nLight and quick infantry. Attacks ignore armor. Strong vs. unique units and heroes.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('223203 "Create <b>Photonman<b> (<cost>) \\nSlow-moving astronaut equipped with a ray gun. High attack but long reload time. Strong vs. high armor.<i> Upgrades: armor (Blacksmith); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202204 "Elite Photonman"\n');
	stringStream.write('203204 "Create Elite Photonman"\n');
	stringStream.write('223204 "Create <b>Elite Photonman<b> (<cost>) \\nSlow-moving astronaut equipped with a ray gun. High attack but long reload time. Strong vs. high armor.<i> Upgrades: armor (Blacksmith); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202303 "Elite Photonman"\n');
	stringStream.write('203303 "Upgrade to Elite Photonman"\n');
	stringStream.write('223303 "Upgrade to <b>Elite Photonman<b> (<cost>) \\nIncreases the laser focus of your ray guns, giving them much greater range."\n');
	stringStream.write('26670 "Create <b>Legionary<b> (<cost>) \\nHeavy infantry unit. Very versatile, and particularly trained against ranged attacks.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202403 "Monkey Boy"\n');
	stringStream.write('203403 "Create Monkey Boy"\n');
	stringStream.write('223403 "Create <b>Monkey Boy<b> (<cost>) \\nWild and erratic carnivorous monkey. Strong vs. melee and siege. Weak vs. ranged and hunting units.<i> Upgrades: more resistant to Monks (Monastery)<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202504 "Elite Monkey Boy"\n');
	stringStream.write('203504 "Create Elite Monkey Boy"\n');
	stringStream.write('223504 "Create <b>Elite Monkey Boy<b> (<cost>) \\nWild and erratic carnivorous monkey. Strong vs. melee and siege. Weak vs. ranged and hunting units.<i> Upgrades: more resistant to Monks (Monastery)<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203101 "Elite Monkey Boy"\n');
	stringStream.write('204101 "Upgrade to Elite Monkey Boy"\n');
	stringStream.write('224101 "Upgrade to <b>Elite Monkey Boy<b> (<cost>) \\nUpgrades your Monkey Boys to Elite Monkey Boys, which are full of bloodlust and are capable of shrugging off more attacks."\n');
	stringStream.write('26303 "Create <b>Amazon Warrior<b> (<cost>) \\nFast-moving infantry unit. High attack, low defense, specializing in guerilla tactics.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203102 "Elite Amazon Warrior"\n');
	stringStream.write('204102 "Create Elite Amazon Warrior"\n');
	stringStream.write('224102 "Create <b>Elite Amazon Warrior<b> (<cost>) \\nFast-moving infantry unit. High attack, low defense, specializing in guerilla tactics.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203103 "Elite Amazon Warrior"\n');
	stringStream.write('204103 "Upgrade to Elite Amazon Warrior"\n');
	stringStream.write('224103 "Upgrade to <b>Elite Amazon Warrior<b> (<cost>) \\nUpgrades your Amazon Warriors to Elite Amazon Warriors, increasing their agility and offensive prowess."\n');
	stringStream.write('26304 "Create <b>Amazon Archer<b> (<cost>) \\nFast-moving archer. Strong vs. infantry, villagers, and animals. Weak vs. cavalry.<i> Upgrades: attack, range, armor (Blacksmith); accuracy (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203104 "Elite Amazon Archer"\n');
	stringStream.write('204104 "Create Elite Amazon Archer"\n');
	stringStream.write('224104 "Create <b>Elite Amazon Archer<b> (<cost>) \\nFast-moving archer. Strong vs. infantry, villagers, and animals. Weak vs. cavalry.<i> Upgrades: attack, range, armor (Blacksmith); accuracy (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203151 "Elite Amazon Archer"\n');
	stringStream.write('204151 "Upgrade to Elite Amazon Archer"\n');
	stringStream.write('224151 "Upgrade to <b>Elite Amazon Archer<b> (<cost>) \\nUpgrade your Amazon Archers to Elite Amazon Archers, increasing their agility and offensive prowess."\n');
	stringStream.write('203152 "Elite Iroquois Warrior"\n');
	stringStream.write('204152 "Create Elite Iroquois Warrior"\n');
	stringStream.write('224152 "Create <b>Elite Iroquois Warrior<b> (<cost>) \\nExceptionally quick infantry. Strong vs. buildings. <i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203201 "Elite Iroquois Warrior"\n');
	stringStream.write('204201 "Upgrade to Elite Iroquois Warrior"\n');
	stringStream.write('224201 "Upgrade to <b>Elite Iroquois Warrior<b> (<cost>) \\nUpgrades your Iroquois Warriors to Iroquois Warriors, significantly increasing their offensive prowess."\n');
	stringStream.write('203202 "Hetaireia"\n');
	stringStream.write('204202 "Create Hetaireia"\n');
	stringStream.write('224202 "Create <b>Hetaireia<b> (<cost>) \\nHighly armored cavalry unit. Strong vs. archers. Weak vs. infantry and monks. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203251 "Elite Hetaireia"\n');
	stringStream.write('204251 "Create Elite Hetaireia"\n');
	stringStream.write('224251 "Create <b>Elite Hetaireia<b> (<cost>) \\nHighly armored cavalry unit. Strong vs. archers. Weak vs. infantry and monks. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203252 "Elite Hetaireia"\n');
	stringStream.write('204252 "Upgrade to Elite Hetaireia"\n');
	stringStream.write('224252 "Upgrade to <b>Elite Hetaireia<b> (<cost>) \\nUpgrades your Hetaireia to Elite Hetaireia, equipping them with armor capable of withstanding a hail of fire."\n');
	stringStream.write('203253 "Gendarme"\n');
	stringStream.write('204253 "Create Gendarme"\n');
	stringStream.write('224253 "Create <b>Gendarme<b> (<cost>) \\nHighly armored cavalry unit. Strong vs. infantry and archers. Weak vs. siege and monks. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203301 "Elite Gendarme"\n');
	stringStream.write('204301 "Create Elite Gendarme"\n');
	stringStream.write('224301 "Create <b>Elite Gendarme<b> (<cost>) \\nHighly armored cavalry unit. Strong vs. infantry and archers. Weak vs. siege and monks. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203302 "Elite Gendarme"\n');
	stringStream.write('204302 "Upgrade to Elite Gendarme"\n');
	stringStream.write('224302 "Upgrade to <b>Elite Gendarme<b> (<cost>) \\nUpgrades your Gendarmes to Elite Gendarmes, equipping them with full plate body armor capable of deflecting almost any attack."\n');
	stringStream.write('203351 "Cuahchiqueh"\n');
	stringStream.write('204351 "Create Cuahchiqueh"\n');
	stringStream.write('224351 "Create <b>Cuahchiqueh<b> (<cost>) \\nBlunt melee infantry unit. Strong vs. lightly armored enemies. Weak vs. archers. <i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203352 "Elite Cuahchiqueh"\n');
	stringStream.write('204352 "Create Elite Cuahchiqueh"\n');
	stringStream.write('224352 "Create <b>Elite Cuahchiqueh<b> (<cost>) \\nBlunt melee infantry unit. Strong vs. lightly armored enemies. Weak vs. archers. <i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203401 "Elite Cuahchiqueh"\n');
	stringStream.write('204401 "Upgrade to Elite Cuahchiqueh"\n');
	stringStream.write('224401 "Upgrade to <b>Elite Cuahchiqueh<b> (<cost>) \\nUpgrades your Cuahchiqueh to Elite Cuahchiqueh, increasing their stamina, durability in combat, and brutality in melee."\n');
	stringStream.write('203402 "Ritterbruder"\n');
	stringStream.write('204402 "Create Ritterbruder"\n');
	stringStream.write('224402 "Create <b>Ritterbruder<b> (<cost>) \\nTeutonic unique cavalry unit. Slow and powerful. Strong vs. melee units. Weak vs. archers and Scorpions. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203451 "Elite Ritterbruder"\n');
	stringStream.write('204451 "Create Elite Ritterbruder"\n');
	stringStream.write('224451 "Create <b>Elite Ritterbruder<b> (<cost>) \\nTeutonic unique cavalry unit. Slow and powerful. Strong vs. melee units. Weak vs. archers and Scorpions. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203452 "Elite Ritterbruder"\n');
	stringStream.write('204452 "Upgrade to Elite Ritterbruder"\n');
	stringStream.write('224452 "Upgrade to <b>Elite Ritterbruder<b> (<cost>) \\nUpgrades your Ritterbruder to Elite Ritterbruder, increasing their righteous valour and experience in dispatching heretics."\n');
	stringStream.write('203501 "Kazak"\n');
	stringStream.write('204501 "Create Kazak"\n');
	stringStream.write(
		'224501 "Create <b>Kazak<b> (<cost>) \\nCavalry archer with excellent health. Strong vs. infantry and buildings. Weak vs. camels. <i> Upgrades: attack, range, armor (Blacksmith); speed, hit points (Stable); accuracy, armor (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('203502 "Elite Kazak"\n');
	stringStream.write('204502 "Create Elite Kazak"\n');
	stringStream.write(
		'224502 "Create <b>Elite Kazak<b> (<cost>) \\nCavalry archer with excellent health. Strong vs. infantry and buildings. Weak vs. camels. <i> Upgrades: attack, range, armor (Blacksmith); speed, hit points (Stable); accuracy, armor (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('203503 "Elite Kazak"\n');
	stringStream.write('204503 "Upgrade to Elite Kazak"\n');
	stringStream.write('224503 "Upgrade to <b>Elite Kazak<b> (<cost>) \\nUpgrades your Kazaks to Elite Kazaks, making them hardened warriors of the steppe and increasing their vigour in battle."\n');
	stringStream.write('203551 "Szlachcic"\n');
	stringStream.write('204551 "Create Szlachcic"\n');
	stringStream.write('224551 "Create <b>Szlachcic<b> (<cost>) \\nHeavy cavalry with durable armor. Strong vs. archers and cavalry. Weak vs. monks, camels, and infantry. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203552 "Elite Szlachcic"\n');
	stringStream.write('204552 "Create Elite Szlachcic"\n');
	stringStream.write('224552 "Create <b>Elite Szlachcic<b> (<cost>) \\nHeavy cavalry with durable armor. Strong vs. archers and cavalry. Weak vs. monks, camels, and infantry. <i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203601 "Elite Szlachcic"\n');
	stringStream.write('204601 "Upgrade to Elite Szlachcic"\n');
	stringStream.write('224601 "Upgrade to <b>Elite Szlachcic<b> (<cost>) \\nUpgrades your Szlachcic to Elite Szlachcic, supplying them with superior armor."\n');
	stringStream.write('203602 "Cuirassier"\n');
	stringStream.write('204602 "Create Cuirassier"\n');
	stringStream.write('224602 "Create <b>Cuirassier<b> (<cost>) \\nLight cavalry with lightning-quick attacks. Strong vs. villagers and cavalry archers. Weak vs. infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203603 "Elite Cuirassier"\n');
	stringStream.write('204603 "Create Elite Cuirassier"\n');
	stringStream.write('224603 "Create <b>Elite Cuirassier<b> (<cost>) \\nLight cavalry with lightning-quick attacks. Strong vs. villagers and cavalry archers. Weak vs. infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203651 "Elite Cuirassier"\n');
	stringStream.write('204651 "Upgrade to Elite Cuirassier"\n');
	stringStream.write('224651 "Upgrade to <b>Elite Cuirassier<b> (<cost>) \\nUpgrades your Cuirassiers to Elite Cuirassiers, granting them extra damage against gunpowder units."\n');
	stringStream.write('203652 "Rajput"\n');
	stringStream.write('204652 "Create Rajput"\n');
	stringStream.write('224652 "Create <b>Rajput<b> (<cost>) \\nFlexible cavalry unit. Strong vs. archers and cavalry archers. Weak vs. cavalry and infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203653 "Elite Rajput"\n');
	stringStream.write('204653 "Create Elite Rajput"\n');
	stringStream.write('224653 "Create <b>Elite Rajput<b> (<cost>) \\nFlexible cavalry unit. Strong vs. archers and cavalry archers. Weak vs. cavalry and infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('203654 "Elite Rajput"\n');
	stringStream.write('204654 "Upgrade to Elite Rajput"\n');
	stringStream.write('224654 "Upgrade to <b>Elite Rajput<b> (<cost>) \\nUpgrades your Rajputs to Elite Rajputs, giving them the ability to melt any archers that dare to stand their ground"\n');
	stringStream.write('204153 "Seljuk Archer"\n');
	stringStream.write('205153 "Create Seljuk Archer"\n');
	stringStream.write(
		'225153 "Create <b>Seljuk Archer<b> (<cost>) \\nMounted archer. Strong vs. slow units at long range. Weak vs. Elite Skirmishers and units at close range.<i> Upgrades: attack, range, armor (Blacksmith); accuracy, armor (Archery Range); attack, accuracy (University); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('204203 "Elite Seljuk Archer"\n');
	stringStream.write('205203 "Create Elite Seljuk Archer"\n');
	stringStream.write(
		'225203 "Create <b>Elite Seljuk Archer<b> (<cost>) \\nMounted archer. Strong vs. slow units at long range. Weak vs. Elite Skirmishers and units at close range.<i> Upgrades: attack, range, armor (Blacksmith); accuracy, armor (Archery Range); attack, accuracy (University); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('204303 "Elite Seljuk Archer"\n');
	stringStream.write('205303 "Upgrade to Elite Seljuk Archer"\n');
	stringStream.write('225303 "Upgrade to <b>Elite Seljuk Archer<b> (<cost>) \\nUpgrades your Seljuk Archers to Elite Seljuk Archers, masters of the bow and particularly adept at riding."\n');
	stringStream.write('204304 "Numidian Javelinman"\n');
	stringStream.write('205304 "Create Numidian Javelinman"\n');
	stringStream.write('225304 "Create <b>Numidian Javelinman<b> (<cost>) \\nMounted skirmisher. Strong vs. archers and cavalry archers. Weak vs. units at close range.<i> Upgrades: speed, hit points (Stable); attack, range, armor (Blacksmith); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('204353 "Elite Numidian Javelinman"\n');
	stringStream.write('205353 "Create Elite Numidian Javelinman"\n');
	stringStream.write('225353 "Create <b>Elite Numidian Javelinman<b> (<cost>) \\nMounted skirmisher. Strong vs. archers and cavalry archers. Weak vs. units at close range.<i> Upgrades: speed, hit points (Stable); attack, range, armor (Blacksmith); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('204403 "Elite Numidian Javelinman"\n');
	stringStream.write('205403 "Upgrade to Elite Numidian Javelinman"\n');
	stringStream.write('225403 "Upgrade to <b>Elite Numidian Javelinman<b> (<cost>) \\nUpgrades your Numidian Javelinmen to Elite Numidian Javelinmen, the ultimate bane of cavalry archers."\n');
	stringStream.write('205453 "Create Sosso Guard"\n');
	stringStream.write('225453 "Create <b>Sosso Guard<b> (<cost>) \\nAgile infantry unit. Effective against cavalry and deadly to elephants.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('204454 "Elite Sosso Guard"\n');
	stringStream.write('205454 "Create Elite Sosso Guard"\n');
	stringStream.write('225454 "Create <b>Elite Sosso Guard<b> (<cost>) \\nAgile infantry unit. Effective against cavalry and deadly to elephants.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('204553 "Elite Sosso Guard"\n');
	stringStream.write('205553 "Upgrade to Elite Sosso Guard"\n');
	stringStream.write('225553 "Upgrade to <b>Elite Sosso Guard<b> (<cost>) \\nUpgrades your Sosso Guard to Elite Sosso Guard, causing their lightning quick attacks to hit even harder."\n');
	stringStream.write('204604 "Swiss Pikeman"\n');
	stringStream.write('205604 "Create Swiss Pikeman"\n');
	stringStream.write('225604 "Create <b>Swiss Pikeman<b> (<cost>) \\nAnti-cavalry infantry unit. Strong vs. all mounted units. Weak vs. archers and infantry.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205101 "Elite Swiss Pikeman"\n');
	stringStream.write('206101 "Create Elite Swiss Pikeman"\n');
	stringStream.write('226101 "Create <b>Elite Swiss Pikeman<b> (<cost>) \\nAnti-cavalry infantry unit. Strong vs. all mounted units. Weak vs. archers and infantry.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205102 "Elite Swiss Pikeman"\n');
	stringStream.write('206102 "Upgrade to Elite Swiss Pikeman"\n');
	stringStream.write('226102 "Upgrade to <b>Elite Swiss Pikeman<b> (<cost>) \\nUpgrades your Swiss PIkemen to Elite Swiss Pikemen, the trusted defenders of the Pope himself."\n');
	stringStream.write('205103 "Headhunter"\n');
	stringStream.write('206103 "Create Headhunter"\n');
	stringStream.write('226103 "Create <b>Headhunter<b> (<cost>) \\nLight cavalry unit. Can kidnap enemy villagers. Weak vs. most units except Monks.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205104 "Elite Headhunter"\n');
	stringStream.write('206104 "Create Elite Headhunter"\n');
	stringStream.write('226104 "Create <b>Elite Headhunter<b> (<cost>) \\nLight cavalry unit. Can kidnap enemy villagers. Weak vs. most units except Monks.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205151 "Elite Headhunter"\n');
	stringStream.write('206151 "Upgrade to Elite Headhunter"\n');
	stringStream.write('226151 "Upgrade to <b>Elite Headhunter<b> (<cost>) \\nUpgrades your Headhunters to Elite Headhunters who will stop at nothing to complete their mission."\n');
	stringStream.write('205152 "Teulu"\n');
	stringStream.write('206152 "Create Teulu"\n');
	stringStream.write('226152 "Create <b>Teulu<b> (<cost>) \\nSturdy infantry unit. Strong vs. melee units. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205201 "Elite Teulu"\n');
	stringStream.write('206201 "Create Elite Teulu"\n');
	stringStream.write('226201 "Create <b>Elite Teulu<b> (<cost>) \\nSturdy infantry unit. Strong vs. melee units. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205202 "Elite Teulu"\n');
	stringStream.write('206202 "Upgrade to Elite Teulu"\n');
	stringStream.write('226202 "Upgrade to <b>Elite Teulu<b> (<cost>) \\nUpgrades your Teulu to Elite Teulu, hardening their resolve to withstand the most brutal of onslaughts."\n');
	stringStream.write('205204 "Maillotin"\n');
	stringStream.write('206204 "Create Maillotin"\n');
	stringStream.write('226204 "Create <b>Maillotin<b> (<cost>) \\nLight infantry equipped with a hammer. High attack, strong vs. heavily armored units. Weak vs. cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205251 "Elite Maillotin"\n');
	stringStream.write('206251 "Create Elite Maillotin"\n');
	stringStream.write('226251 "Create <b>Elite Maillotin<b> (<cost>) \\nLight infantry equipped with a hammer. High attack, strong vs. heavily armored units. Weak vs. cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205252 "Elite Maillotin"\n');
	stringStream.write('206252 "Upgrade to Elite Maillotin"\n');
	stringStream.write('226252 "Upgrade to <b>Elite Maillotin<b> (<cost>) \\nUpgrades your Maillotin to Elite Maillotin, increasing their control over their unwieldy weapons."\n');
	stringStream.write('205253 "Hashashin"\n');
	stringStream.write('206253 "Create Hashashin"\n');
	stringStream.write('226253 "Create <b>Hashashin<b> (<cost>) \\nMercenary guardsmen with a reputation for assassination. Strong vs. unique units and kings. Weak vs. archers and spearmen.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205301 "Elite Hashashin"\n');
	stringStream.write('206301 "Create Elite Hashashin"\n');
	stringStream.write('226301 "Create <b>Elite Hashashin<b> (<cost>) \\nMercenary guardsmen with a reputation for assassination. Strong vs. unique units and kings. Weak vs. archers and spearmen.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205302 "Elite Hashashin"\n');
	stringStream.write('206302 "Upgrade to Elite Hashashin"\n');
	stringStream.write('226302 "Upgrade to <b>Elite Hashashin<b> (<cost>) \\nUpgrades your Hashashin to Elite Hashashin, organizing their murderous intentions to frightening efficiency."\n');
	stringStream.write('205351 "Highlander"\n');
	stringStream.write('206351 "Create Highlander"\n');
	stringStream.write('226351 "Create <b>Highlander<b> (<cost>) \\nInfantry unit enormously skilled with a two-handed sword. Strong vs. infantry. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205352 "Elite Highlander"\n');
	stringStream.write('206352 "Create Elite Highlander"\n');
	stringStream.write('226352 "Create <b>Elite Highlander<b> (<cost>) \\nInfantry unit enormously skilled with a two-handed sword. Strong vs. infantry. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205401 "Elite Highlander"\n');
	stringStream.write('206401 "Upgrade to Elite Highlander"\n');
	stringStream.write('226401 "Upgrade to <b>Elite Highlander<b> (<cost>) \\nUpgrades your Highlander to Elite Highlander, giving nearly unstoppable power behind each swing of their massive sword."\n');
	stringStream.write('205402 "Stradiot"\n');
	stringStream.write('206402 "Create Stradiot"\n');
	stringStream.write('226402 "Create <b>Stradiot<b> (<cost>) \\nMercenary light cavalry. Strong vs. cavalry and cavalry archers. Weak vs. infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205404 "Elite Stradiot"\n');
	stringStream.write('206404 "Create Elite Stradiot"\n');
	stringStream.write('226404 "Create <b>Elite Stradiot<b> (<cost>) \\nMercenary light cavalry. Strong vs. cavalry and cavalry archers. Weak vs. infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205451 "Elite Stradiot"\n');
	stringStream.write('206451 "Upgrade to Elite Stradiot"\n');
	stringStream.write('226451 "Upgrade to <b>Elite Stradiot<b> (<cost>) \\nUpgrades your Stradiot to Elite Stradiot, increasing their flexibility, coordination, and ability to pick apart even the most defensive formations through hit-and-run tactics."\n');
	stringStream.write('205452 "Ahosi"\n');
	stringStream.write('206452 "Create Ahosi"\n');
	stringStream.write('226452 "Create <b>Ahosi<b> (<cost>) \\nLight infantry that deals pierce damage from close range. Strong vs. infantry and archers. Weak vs. siege and cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range"\n');
	stringStream.write('205501 "Elite Ahosi"\n');
	stringStream.write('206501 "Create Elite Ahosi"\n');
	stringStream.write('226501 "Create <b>Elite Ahosi<b> (<cost>) \\nLight infantry that deals pierce damage from close range. Strong vs. infantry and archers. Weak vs. siege and cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205502 "Elite Ahosi"\n');
	stringStream.write('206502 "Upgrade to Elite Ahosi"\n');
	stringStream.write('226502 "Upgrade to <b>Elite Ahosi<b> (<cost>) \\nUpgrades your Ahosi to Elite Ahosi, deadly female warriors often compared to the mythical Amazons, but intimidatingly real."\n');
	stringStream.write('205503 "Landsknecht"\n');
	stringStream.write('206503 "Create Landsknecht"\n');
	stringStream.write('226503 "Create <b>Landsknecht<b> (<cost>) \\nLight infantry, surprisingly deft with a two-handed sword. Strong vs. gunpowder and siege. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range"\n');
	stringStream.write('205504 "Elite Landsknecht"\n');
	stringStream.write('206504 "Create Elite Landsknecht"\n');
	stringStream.write('226504 "Create <b>Elite Landsknecht<b> (<cost>) \\nLight infantry, surprisingly deft with a two-handed sword. Strong vs. gunpowder and siege. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('205551 "Elite Landsknecht"\n');
	stringStream.write('206551 "Upgrade to Elite Landsknecht"\n');
	stringStream.write('226551 "Upgrade to <b>Elite Landsknecht<b> (<cost>) \\nUpgrades your Landsknecht to Elite Landsknecht, artists of the two-handed sword fighting style."\n');
	stringStream.write('205552 "Clibinarii"\n');
	stringStream.write('206552 "Create Clibinarii"\n');
	stringStream.write('226552 "Create <b>Clibinarii<b> (<cost>) \\nHeavy cavalry unit. Strong vs. archers. Weak vs. camels pikemen.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('206105 "Elite Clibinarii"\n');
	stringStream.write('207105 "Create Elite Clibinarii"\n');
	stringStream.write('227105 "Create <b>Elite Clibinarii<b> (<cost>) \\nHeavy cavalry unit. Strong vs. archers. Weak vs. camels and pikemen.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('206153 "Elite Clibinarii"\n');
	stringStream.write('207153 "Upgrade to Elite Clibinarii"\n');
	stringStream.write('227153 "Upgrade to <b>Elite Clibinarii<b> (<cost>) \\nUpgrades your Clibinarii to Elite Clibinarii, equipping their horses with near impenetrable armor."\n');
	stringStream.write('206203 "Silahtar Guard"\n');
	stringStream.write('207203 "Create Silahtar Guard"\n');
	stringStream.write(
		'227203 "Create <b>Silahtar Guard<b> (<cost>) \\nHonored personal guard of the Sultan. Strong vs. infantry and cavalry archers. Weak vs. camels and siege.<i> Upgrades: attack, range, armor (Blacksmith); speed, hit points (Stable); accuracy, armor (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('206303 "Elite Silahtar"\n');
	stringStream.write('207303 "Create Elite Silahtar"\n');
	stringStream.write('227303 "Create <b>Elite Silahtar<b> (<cost>) \\nHonored personal guard of the Sultan. Strong vs. infantry and cavalry archers. Weak vs. camels and siege.<i> Upgrades: attack, range, armor (Blacksmith); speed, hit points (Stable); accuracy, armor (Archery Range); attack, accuracy (University); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('206353 "Elite Silahtar"\n');
	stringStream.write('207353 "Upgrade to Elite Silahtar"\n');
	stringStream.write('227353 "Upgrade to <b>Elite Silahtar<b> (<cost>) \\nUpgrades your Silahtar Guard to Elite Silahtar Guard, greatly improving their combat prowess in every aspect."\n');
	stringStream.write('206403 "Jaridah"\n');
	stringStream.write('207403 "Create Jaridah"\n');
	stringStream.write('227403 "Create <b>Jaridah<b> (<cost>) \\nLight cavalry unit. Excellent at taking out villagers. Weak vs. heavy cavalry and heavy infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('206453 "Elite Jaridah"\n');
	stringStream.write('207453 "Create Elite Jaridah"\n');
	stringStream.write('227453 "Create <b>Elite Jaridah<b> (<cost>) \\nLight cavalry unit. Excellent at taking out villagers. Weak vs. heavy cavalry and heavy infantry.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('206553 "Elite Jaridah"\n');
	stringStream.write('207553 "Upgrade to Elite Jaridah"\n');
	stringStream.write('227553 "Upgrade to <b>Elite Jaridah<b> (<cost>) \\nUpgrades your Jaridah to Elite Jaridah, letting them ignore even more damage from anti-cavalry attacks."\n');
	stringStream.write('207101 "Wolf Warrior"\n');
	stringStream.write('208101 "Create Wolf Warrior"\n');
	stringStream.write('228101 "Create <b>Wolf Warrior<b> (<cost>) \\nOffensive cavalry unit. Strong vs. melee. Weak vs. camels and cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207102 "Elite Wolf Warrior"\n');
	stringStream.write('208102 "Create Elite Wolf Warrior"\n');
	stringStream.write('228102 "Create <b>Elite Wolf Warrior<b> (<cost>) \\nOffensive cavalry unit. Strong vs. melee. Weak vs. camels and cavalry archers.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207103 "Elite Wolf Warrior"\n');
	stringStream.write('208103 "Upgrade to Elite Wolf Warrior"\n');
	stringStream.write('228103 "Upgrade to <b>Elite Wolf Warrior<b> (<cost>) \\nUpgrades your Wolf Warriors to Elite Wolf Warriors, vile brutes with no regard for their own safety."\n');
	stringStream.write('207201 "Warrior Monk"\n');
	stringStream.write('208201 "Create Warrior Monk"\n');
	stringStream.write(
		'228201 "Create <b>Warrior Monk<b> (<cost>) \\nInfantry unit that benefits from Monk upgrades and bonuses. Highly resistant to ranged attacks.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); hit points, speed, more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('207202 "Elite Warrior Monk"\n');
	stringStream.write('208202 "Create Elite Warrior Monk"\n');
	stringStream.write(
		'228202 "Create <b>Elite Warrior Monk<b> (<cost>) \\nInfantry unit that benefits from Monk upgrades and bonuses. Highly resistant to ranged attacks.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); hit points, speed, more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n'
	);
	stringStream.write('207301 "Elite Warrior Monk"\n');
	stringStream.write('208301 "Upgrade to Elite Warrior Monk"\n');
	stringStream.write('228301 "Upgrade to <b>Elite Warrior Monk<b> (<cost>) \\nUpgrades your Warrior Monks to Elite Warrior Monks, truly enlightened and spiritually inspired men."\n');
	stringStream.write('207302 "Castellan"\n');
	stringStream.write('208302 "Create Castellan"\n');
	stringStream.write('228302 "Create <b>Castellan<b> (<cost>) \\nLight cavalry unit. High attack, strong vs. defensive units. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207401 "Elite Castellan"\n');
	stringStream.write('208401 "Create Elite Castellan"\n');
	stringStream.write('228401 "Create <b>Elite Castellan<b> (<cost>) \\nLight cavalry unit. High attack, strong vs. defensive units. Weak vs. archers.<i> Upgrades: attack, armor (Blacksmith); speed, hit points (Stable); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207402 "Elite Castellan"\n');
	stringStream.write('208402 "Upgrade to Elite Castellan"\n');
	stringStream.write('228402 "Upgrade to <b>Elite Castellan<b> (<cost>) \\nUpgrades your Castellan to Elite Castellan, increasing their inspiring presence on the battlefield."\n');
	stringStream.write('207501 "Wind Warrior"\n');
	stringStream.write('208501 "Create Wind Warrior"\n');
	stringStream.write('228501 "Create <b>Wind Warrior<b> (<cost>) \\nMesoamerican infantry unit. Strong vs. archers. Weak vs. heavy cavalry and elephants.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n <hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207502 "Elite Wind Warrior"\n');
	stringStream.write('208502 "Create Elite Wind Warrior"\n');
	stringStream.write('228502 "Create <b>Elite Wind Warrior<b> (<cost>) \\nMesoamerican infantry unit. Strong vs. archers. Weak vs. heavy cavalry and elephants.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('207503 "Elite Wind Warrior"\n');
	stringStream.write('208503 "Upgrade to Elite Wind Warrior"\n');
	stringStream.write('228503 "Upgrade to <b>Elite Wind Warrior<b> (<cost>) \\nUpgrades your Wind Warriors to Elite Wind Warriors, increasing their religious resolve and hatred of cowardly ranged combat."\n');
	stringStream.write('202304 "Apukispay"\n');
	stringStream.write('203304 "Create Apukispay"\n');
	stringStream.write('223304 "Create <b>Apukispay<b> (<cost>) \\nMesoamerican noble unit. Generalist infantry that receives no bonus damage. Strong vs. melee. Weak vs. ranged.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202305 "Elite Apukispay"\n');
	stringStream.write('203305 "Create Elite Apukispay"\n');
	stringStream.write('223305 "Create <b>Elite Apukispay<b> (<cost>) \\nMesoamerican noble unit. Generalist infantry that receives no bonus damage. Strong vs. melee. Weak vs. ranged.<i> Upgrades: attack, armor (Blacksmith); speed (Barracks); creation speed (Castle); more resistant to Monks (Monastery).<i>\\n<hp> <attack> <armor> <piercearmor> <range>"\n');
	stringStream.write('202306 "Elite Apukispay"\n');
	stringStream.write('203306 "Upgrade to Elite Apukispay"\n');
	stringStream.write('223306 "Upgrade to <b>Elite Apukispay<b> (<cost>) \\nUpgrades your Apukispay to Elite Apukispay, increasing their vitality and lengthening their presence on the battlefield."\n');
	stringStream.write('201551 "Saboteur"\n');
	stringStream.write('202203 "Photonman"\n');
	stringStream.write('203203 "Create Photonman"\n');
	stringStream.write('204453 "Sosso Guard"\n');
	stringStream.write('201101 "Deconstruction"\n');
	stringStream.write('202101 "Research Deconstruction (Siege units fire 33% faster)"\n');
	stringStream.write('222101 "Research <b>Deconstruction<b> (<cost>)\\nSiege units fire 33% faster."\n');
	stringStream.write('211101 "Deconstruction"\n');
	stringStream.write('201102 "Obsidian Arrows"\n');
	stringStream.write('202102 "Research Obsidian Arrows (Archer-line +6 attack vs. buildings)"\n');
	stringStream.write('222102 "Research <b>Obsidian Arrows<b> (<cost>)\\nArcher-line +6 attack vs. buildings."\n');
	stringStream.write('211102 "Obsidian\\nArrows"\n');
	stringStream.write('201103 "Tortoise Engineers"\n');
	stringStream.write('202103 "Research Tortoise Engineers (Rams train 100% faster)"\n');
	stringStream.write('222103 "Research <b>Tortoise Engineers<b> (<cost>)\\nRams train 100% faster."\n');
	stringStream.write('211103 "Tortoise\\nEngineers"\n');
	stringStream.write('201104 "Brigandine Armor"\n');
	stringStream.write('202104 "Research Brigandine Armor (Camels and Cavalry Archers +2/+1P armor)"\n');
	stringStream.write('222104 "Research <b>Brigandine Armor<b> (<cost>)\\nCamels and Cavalry Archers +2/+1P armor."\n');
	stringStream.write('211104 "Brigandine\\nArmor"\n');
	stringStream.write('201151 "Field Repairmen"\n');
	stringStream.write('202151 "Research Field Repairmen (Rams regain HP)"\n');
	stringStream.write('222151 "Research <b>Field Repairmen<b> (<cost>)\\nRams regain HP."\n');
	stringStream.write('211151 "Field\\nRepairmen"\n');
	stringStream.write('201152 "Golden Age"\n');
	stringStream.write('202152 "Research Golden Age (All buildings work 10% faster)"\n');
	stringStream.write('222152 "Research <b>Golden Age<b> (<cost>)\\nAll buildings work 10% faster."\n');
	stringStream.write('211152 "Golden\\nAge"\n');
	stringStream.write('201201 "Villager\'s Revenge"\n');
	stringStream.write('202201 "Research Villager\'s Revenge (Dead villagers become Halberdiers)"\n');
	stringStream.write('222201 "Research <b>Villager\'s Revenge<b> (<cost>)\\nDead villagers become Halberdiers."\n');
	stringStream.write('211201 "Villager\'s\\nRevenge"\n');
	stringStream.write('201202 "Panoply"\n');
	stringStream.write('202202 "Research Panoply (Infantry +1/+1P armor, +1 attack)"\n');
	stringStream.write('222202 "Research <b>Panoply<b> (<cost>)\\nInfantry +1/+1P armor, +1 attack."\n');
	stringStream.write('211202 "Panoply"\n');
	stringStream.write('201251 "Clout Archery"\n');
	stringStream.write('202251 "Research Clout Archery (Archery Ranges work 50% faster)"\n');
	stringStream.write('222251 "Research <b>Clout Archery<b> (<cost>)\\nArchery Ranges work 50% faster."\n');
	stringStream.write('211251 "Clout\\nArchery"\n');
	stringStream.write('201252 "Gate Crashing"\n');
	stringStream.write('202252 "Research Gate Crashing (Ram gold cost is replaced by additional wood cost)"\n');
	stringStream.write('222252 "Research <b>Gate Crashing<b> (<cost>)\\nRam gold cost is replaced by additional wood cost."\n');
	stringStream.write('211252 "Gate\\nCrashing"\n');
	stringStream.write('201301 "Replaceable Parts"\n');
	stringStream.write('202301 "Research Replaceable Parts (Siege units +1/+1P armor, repairing siege is free)"\n');
	stringStream.write('222301 "Research <b>Replaceable Parts<b> (<cost>)\\nSiege units +1/+1P armor, repairing siege is free."\n');
	stringStream.write('211301 "Replaceable\\nParts"\n');
	stringStream.write('201302 "Pila"\n');
	stringStream.write('202302 "Pila (Skirmisher attacks strip armor)"\n');
	stringStream.write('222302 "Research <b>Pila<b> (<cost>)\\nSkirmisher attacks strip armor."\n');
	stringStream.write('211302 "Pila"\n');
	stringStream.write('201351 "Enlistment"\n');
	stringStream.write('202351 "Research Enlistment (Infantry take 15% less population space)"\n');
	stringStream.write('222351 "Research <b>Enlistment<b> (<cost>)\\nInfantry take 15% less population space."\n');
	stringStream.write('211351 "Enlistment"\n');
	stringStream.write('201352 "Marshalled Hunters"\n');
	stringStream.write('202352 "Research Marshalled Hunters (Foot archers and skirmishers take 15% less population space)"\n');
	stringStream.write('222352 "Research <b>Marshalled Hunters<b> (<cost>)\\nFoot archers and skirmishers take 15% less population space."\n');
	stringStream.write('211352 "Marshalled\\nHunters"\n');
	stringStream.write('201401 "Shigeto Yumi"\n');
	stringStream.write('202401 "Research Shigeto Yumi (' + getUniqueName(53, "imptech") + ', Mounted Archers, and Towers attack 15% faster and deal +2 bonus damage vs. unique units)"\n');
	stringStream.write('222401 "Research <b>Shigeto Yumi<b> (<cost>)\\n' + getUniqueName(53, "imptech") + ', Mounted Archers, and Towers attack 15% faster and deal +2 bonus damage vs. unique units."\n');
	stringStream.write('211401 "Shigeto\\nYumi"\n');
	stringStream.write('208152 "Sparabaras"\n');
	stringStream.write('209152 "Research Sparabaras (Spearman-line and ' + getUniqueName(68, "castletech") + ' +2/+1P armor)"\n');
	stringStream.write('229152 "Research <b>Sparabaras<b> (<cost>)\\nSpearman-line and ' + getUniqueName(68, "castletech") + ' +2/+1P armor."\n');
	stringStream.write('218152 "Sparabaras"\n');
	stringStream.write('208153 "Sagaris"\n');
	stringStream.write('209153 "Research Sagaris (Cavalry +2 attack that ignores armor)"\n');
	stringStream.write('229153 "Research <b>Sagaris<b> (<cost>)\\nCavalry +2 attack that ignores armor."\n');
	stringStream.write('218153 "Sagaris"\n');
	stringStream.write('208251 "Peltasts"\n');
	stringStream.write('209251 "Research Peltasts (Skirmishers deal pass through damage)"\n');
	stringStream.write('229251 "Research <b>Peltasts<b> (<cost>)\\nSkirmishers deal pass through damage."\n');
	stringStream.write('218251 "Peltasts"\n');
	stringStream.write('208252 "Vedic Teachings"\n');
	stringStream.write('209252 "Research Vedic Teachings (Villagers work 2% faster for each University technology, except naval ones and Bombard Tower)"\n');
	stringStream.write('229252 "Research <b>Vedic Teachings<b> (<cost>)\\nVillagers work 2% faster for each University technology, except naval ones and Bombard Tower."\n');
	stringStream.write('218252 "Vedic\\nTeachings"\n');

	stringStream.write(shipUpgradeStrings());

	fs.appendFileSync(txt_path, strings.join(""));
}
