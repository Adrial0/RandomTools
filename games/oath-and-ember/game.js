'use strict';

const art = '../guildmaster_dungeons/images/';
const currencyIcon = (currency, label = '') => '<img class="currency-icon" src="currency-' + currency +
  '.png" alt="' + label + '" draggable="false">';
const tiers = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
// Stage order defines rarity. Each line shares its faction, reach and core skill.
// Stages list save ID, name, base HP, base Attack, active skills, then the level 10 skill.
const evolutionLines = [
  {
    name: 'Shieldwall', faction: 'Order', reach: 'melee', art: 'shield', core: 'block',
    role: 'Tank', tactic: 'Hold the front and turn blocked hits into Attack.',
    ranks: [
      ['guard', 'Shield Recruit', 12, 5],
      ['sentinel', 'Sentinel', 14, 4, [], 'regeneration'],
      ['guardian', 'Guardian', 15, 5, ['escort'], 'block-rally'],
      ['shieldmarshal', 'Shield Marshal', 16, 5, ['row-ward', 'counter'], 'escort'],
      ['paladin', 'High Paladin', 17, 6, ['row-ward', 'counter', 'escort'], 'ally-block'],
    ],
  },
  {
    name: 'Field Medics', faction: 'Order', reach: 'ranged', art: 'medic', core: 'heal',
    role: 'Support', tactic: 'Give Order allies HP and rally them for a counterattack.',
    ranks: [
      ['pilgrim', 'Pilgrim', 6, 3],
      ['priest', 'Priest', 7, 4, [], 'row-heal'],
      ['beacon', 'Battle Priest', 8, 4, ['ally-aid'], 'row-heal'],
      ['saint', 'Saint', 8, 5, ['ally-aid', 'inspire'], 'row-heal'],
      ['healer', 'High Seraph', 9, 5, ['inspire', 'ally-aid', 'row-heal'], 'ally-block'],
    ],
  },
  {
    name: 'Cinder Coven', faction: 'Chaos', reach: 'ranged', art: 'flame', core: 'deploy',
    role: 'Burst mage', tactic: 'Blast the front enemy, then spread fire through packed rows.',
    ranks: [
      ['apprentice', 'Spark Apprentice', 5, 4],
      ['acolyte', 'Cinder Acolyte', 6, 5, [], 'scorch'],
      ['mage', 'Fire Mage', 6, 6, ['scorch'], 'fireball'],
      ['frost', 'Pyromancer', 7, 7, ['fireball'], 'scorch'],
      ['storm', 'Inferno Queen', 8, 8, ['fireball', 'scorch'], 'kill'],
    ],
  },
  {
    name: 'Venom Archers', faction: 'Chaos', reach: 'ranged', art: 'venom', core: 'weaken',
    role: 'Debuffer', tactic: 'Drain a row’s Attack and punish weakened enemies.',
    ranks: [
      ['bow', 'Marsh Archer', 5, 5],
      ['gnome', 'Vine Archer', 6, 5, [], 'exploit'],
      ['poacher', 'Poacher', 6, 6, ['exploit'], 'pierce'],
      ['serpent', 'Venom Bow', 7, 7, ['exploit', 'pierce'], 'rear-weaken'],
      ['herald', 'Blight Herald', 8, 8, ['exploit', 'pierce', 'rear-weaken'], 'kill'],
    ],
  },
  {
    name: 'Moonfang Pack', faction: 'Wild', reach: 'melee', art: 'pack', core: 'charge',
    role: 'Vanguard', tactic: 'Lead with a heavy first strike and rally the pack on kills.',
    ranks: [
      ['hunter', 'Wolf Cub', 8, 5],
      ['hunt', 'Trail Wolf', 10, 5, [], 'kill'],
      ['boar', 'Fang Runner', 11, 6, ['kill'], 'kill-command'],
      ['minotaur', 'Moonfang', 12, 6, ['kill-command', 'kill'], 'lifesteal'],
      ['packleader', 'Packleader', 13, 7, ['kill-command', 'ally-arrives', 'hunt-call'], 'kill'],
    ],
  },
  {
    name: 'Thornhide', faction: 'Wild', reach: 'melee', art: 'briar', core: 'thorns',
    role: 'Retaliation tank', tactic: 'Absorb attacks and grow stronger Thorns as Wild allies arrive.',
    ranks: [
      ['mossling', 'Briar Cub', 12, 3],
      ['lurker', 'Bramble Bear', 13, 4, [], 'regeneration'],
      ['ram', 'Thornback', 14, 4, ['bristle'], 'regeneration'],
      ['ashhound', 'Briar Mauler', 15, 5, ['bristle', 'regeneration'], 'block'],
      ['bear', 'Iron Bear', 17, 5, ['bristle', 'block', 'barbs'], 'regeneration'],
    ],
  },
  {
    name: 'Grove Keepers', faction: 'Wild', reach: 'ranged', art: 'grove', core: 'row-heal',
    role: 'Growth support', tactic: 'Give Wild allies HP and strengthen new arrivals.',
    ranks: [
      ['meadowhare', 'Herbalist', 6, 4],
      ['pollen', 'Leaf Tender', 7, 4, [], 'ally-aid'],
      ['harpy', 'Root Keeper', 7, 5, ['fortify'], 'ally-aid'],
      ['groveharpy', 'Grove Elder', 8, 5, ['fortify', 'ally-aid'], 'regeneration'],
      ['stagking', 'Stag King', 9, 5, ['fortify', 'ally-aid', 'growth'], 'regeneration'],
    ],
  },
  {
    name: 'Red Banners', faction: 'Chaos', reach: 'melee', art: 'banner', core: 'buff',
    role: 'Commander', tactic: 'Stand in front of Chaos allies and build their Attack each turn.',
    ranks: [
      ['lookout', 'Banner Runner', 10, 4],
      ['raider', 'Banner Guard', 11, 4, [], 'ally-arrives'],
      ['blade', 'War Herald', 12, 5, ['ally-arrives'], 'kill-command'],
      ['captain', 'Hill Captain', 13, 5, ['kill-command', 'ally-arrives'], 'kill'],
      ['chief', 'Warlord', 14, 6, ['summon', 'kill-command', 'ally-arrives'], 'kill'],
    ],
  },
  {
    name: 'Soul Harvest', faction: 'Chaos', reach: 'ranged', art: 'soul', core: 'enemy-death',
    role: 'Necromancer', tactic: 'Feed enemy deaths to your Hero and turn fallen enemies into reinforcements.',
    ranks: [
      ['goblin', 'Grave Whisperer', 6, 4],
      ['rogue', 'Soul Binder', 7, 5, [], 'death'],
      ['viper', 'Soul Reaper', 7, 6, ['harvest'], 'death'],
      ['elder', 'Necromancer', 8, 6, ['raise', 'harvest'], 'death'],
      ['lich', 'Lich King', 9, 7, ['raise', 'harvest', 'ally-arrives'], 'death'],
    ],
  },
  {
    name: 'Blood Court', faction: 'Chaos', reach: 'melee', art: 'blood', core: 'lifesteal',
    role: 'Duelist', tactic: 'Recover HP on every strike and share stolen life with your Hero.',
    ranks: [
      ['bandit', 'Blood Initiate', 8, 5],
      ['berserker', 'Nightblade', 9, 5, [], 'kill'],
      ['thorn', 'Crimson Duelist', 10, 6, ['extra-attack'], 'kill'],
      ['dreadguard', 'Dreadguard', 11, 7, ['extra-attack', 'siphon'], 'kill'],
      ['bloodreaver', 'Blood Reaver', 12, 7, ['extra-attack', 'siphon', 'kill'], 'harvest'],
    ],
  },
  {
    name: 'Marksmen', faction: 'Order', reach: 'ranged', art: 'marksman', core: 'pierce',
    role: 'Sharpshooter', tactic: 'Line up two enemies to inspire your ranged allies.',
    ranks: [
      ['sniper', 'Scout', 5, 5],
      ['trailmarksman', 'Trail Marksman', 6, 5, [], 'rear-weaken'],
      ['fieldmarksman', 'Field Marksman', 7, 6, ['volley'], 'rear-weaken'],
      ['veteranmarksman', 'Veteran Marksman', 8, 7, ['volley', 'rear-weaken'], 'kill'],
      ['crownmarksman', 'Crown Marksman', 9, 7, ['volley', 'extra-attack', 'summon'], 'rear-weaken'],
    ],
  },
  {
    name: 'Storm Drakes', faction: 'Wild', reach: 'ranged', art: 'drake', core: 'arc',
    role: 'Storm mage', tactic: 'Arc lightning into neighboring rows and draw power from Wild arrivals.',
    ranks: [
      ['mote', 'Spark Hatchling', 5, 4],
      ['wisp', 'Cloud Drake', 6, 4, [], 'storm-charge'],
      ['glimmersprite', 'Glimmer Drake', 6, 5, ['storm-charge'], 'kill'],
      ['skysprite', 'Sky Drake', 7, 6, ['storm-charge', 'thunder'], 'kill'],
      ['spellhawk', 'Tempest Wyrm', 8, 7, ['storm-charge', 'thunder', 'summon'], 'kill'],
    ],
  },
  {
    name: 'Sun Guard', faction: 'Order', reach: 'melee', art: 'sun', core: 'row-ward',
    role: 'Protector', tactic: 'Give allies Block, then give them HP and Attack when they block.',
    ranks: [
      ['embernovice', 'Sun Page', 10, 4],
      ['emberwarden', 'Ember Warden', 11, 4, [], 'ally-block'],
      ['crusader', 'Crusader', 12, 5, ['ally-block'], 'block-rally'],
      ['pyre', 'Dawn Knight', 13, 5, ['ally-block', 'block-rally'], 'counter'],
      ['suntemplar', 'Sun Templar', 15, 6, ['ally-block', 'counter', 'block-rally'], 'block'],
    ],
  },
];
const evolutionRate = 5;
const secondAbilityLevel = 10;
const reinforcements = { chief: 'bow', crownmarksman: 'sniper', spellhawk: 'mote' };
const units = {};
const evolutionByUnit = {};
const skills = {};
for (const line of evolutionLines) {
  line.stages = line.ranks.map(([id, title, hp, attack, active = [], unlock], rarity) => {
    const sprite = line.art === 'marksman' ? (rarity ? 'roster/' + title.toLowerCase().replace(' ', '-') + '.png' : 'subclasses/marksman') :
      'roster/' + line.art + '-' + rarity;
    units[id] = [title, rarity, line.reach, hp, attack, sprite, line.core, '', line.faction, line.faction];
    evolutionByUnit[id] = line;
    skills[id] = { active: [line.core, ...active], unlock };
    return id;
  });
}
const unitLeague = {
  viper: 29, beacon: 29, harpy: 28, gnome: 28, frost: 28, minotaur: 27, storm: 27,
  paladin: 25, stagking: 24, lich: 22, guardian: 29, acolyte: 29, goblin: 29, boar: 27,
  serpent: 26, wisp: 28, bear: 21, herald: 18,
  poacher: 27, captain: 25, ashhound: 23, packleader: 16,
  shieldmarshal: 26, groveharpy: 25, dreadguard: 24, spellhawk: 19, bloodreaver: 17,
  fieldmarksman: 28, veteranmarksman: 24, crownmarksman: 18, glimmersprite: 28, skysprite: 24, suntemplar: 17,
};
const factions = ['Order', 'Wild', 'Chaos'];
const pets = {
  fox: ['Briar Fox', 'briar-fox', 'Your melee recruits deploy with +1 Attack.'],
  slime: ['Moss Slime', 'moss-slime', 'All recruits deploy with +2 HP.'],
  hawk: ['Dust Hawk', 'dust-hawk', 'Your ranged recruits deploy with +1 Attack.'],
  hare: ['Thunder Hare', 'thunder-hare', 'Your hero starts battles with +10 HP.'],
  bear: ['Ironback Bear', 'ironback-bear', 'All recruits deploy with +3 HP.'],
};
const eggPools = [['fox', 'slime'], ['fox', 'hawk'], ['slime', 'hawk', 'hare'], ['hawk', 'hare', 'bear'], ['bear', 'hare']];
const eggTimes = [30, 90, 240, 600, 1200];
const levelsPerZone = 10;
const zones = [
  {
    name: 'Greenwood Crossing', background: 'greenwood-forest', rival: 'The Briar Company', portrait: 'guardian',
    roster: ['guard', 'bow', 'hunter', 'hunt', 'sentinel', 'bandit'],
    levels: ['Forest Gate', 'Old Bridge', 'Hunter’s Trail', 'Briar Camp', 'Watchtower', 'Fox Den', 'Fallen Oak', 'Mosswood', 'Deep Grove', 'Briar Keep'],
  },
  {
    name: 'Ironpeak Pass', background: 'ironpeak-mountains', rival: 'The Mountain Watch', portrait: 'warden',
    roster: ['thorn', 'gnome', 'crusader', 'harpy', 'sniper', 'frost'],
    levels: ['Foothills', 'Pine Ridge', 'Stone Steps', 'Cold Forge', 'Eagle’s Nest', 'Snowfield', 'Ice Cave', 'Summit Road', 'High Wall', 'Ironpeak Keep'],
  },
  {
    name: 'The Hollow Vault', background: 'bone-crypt', rival: 'The Pale Court', portrait: 'oracle',
    roster: ['elder', 'bandit', 'rogue', 'viper', 'frost', 'lich'],
    levels: ['Graveyard', 'Broken Chapel', 'Watch Crypt', 'Bone Hall', 'Sunken Tomb', 'Charnel Pit', 'Secret Passage', 'Pale Court', 'Royal Tomb', 'Vault of Kings'],
  },
  {
    name: 'Emberfall Citadel', background: 'emberfall-volcano', rival: 'The Ash Banner', portrait: 'warlord',
    roster: ['chief', 'berserker', 'minotaur', 'pyre', 'mage', 'raider', 'blade'],
    levels: ['Ash Road', 'Burned Fort', 'Cinder Mine', 'Fire Bridge', 'Iron Gate', 'War Camp', 'Furnace Hall', 'Lava Walk', 'Citadel Wall', 'Ember Throne'],
  },
  {
    name: 'The Last Oath', background: 'voidlands', rival: 'The Riftbound', portrait: 'frost-mage',
    roster: ['lich', 'paladin', 'stagking', 'healer', 'storm', 'beacon', 'elder', 'chief'],
    levels: ['Rift Gate', 'Shadow Road', 'Lost Shrine', 'Silent Ridge', 'Void Camp', 'Dark Crossing', 'Broken Spire', 'Rift Court', 'Last Stand', 'The Oath'],
  },
];

const saveKey = 'oath-ember-v1';
const starters = ['guard', 'bow', 'rogue', 'priest', 'hunt', 'sentinel', 'sniper', 'raider'];
const slotLeagues = [30, 30, 30, 30, 30, 30, 28, 25];
const partySize = league => slotLeagues.filter(required => league <= required).length;
const rarityStrength = [1, 1.15, 1.35, 1.65, 2];
const chestOdds = [80, 16.5, 3, .5];
const shardRanges = [[13, 17], [8, 12], [5, 8], [3, 5], [2, 4]];
const chestShardRanges = [[20, 28], [12, 17], ...shardRanges.slice(2)];
const legendaryChestChance = .005;
const legendaryShopLeague = 20;
const summonOffers = {
  rare: { title: 'Rare Contract', gems: 50, odds: [0, 0, 100], portraits: ['thorn', 'mage', 'blade'] },
  mixed: { title: 'Royal Contract', gems: 100, odds: [0, 0, 88, 10, 2], portraits: ['poacher', 'frost', 'chief'] },
  legendary: { title: 'Legendary Contract', gems: 600, odds: [0, 0, 0, 100], guaranteedLegendary: true, portraits: ['healer', 'storm', 'chief'], league: legendaryShopLeague },
};
const goldPacks = [{ gold: 250, gems: 35 }, { gold: 1000, gems: 120 }, { gold: 3000, gems: 300 }];
const shardOffers = { 3: { amount: 5, gems: 400 }, 4: { amount: 5, gems: 1000 } };
const eggDropThresholds = [.05, .07, .077, .0795, .08];
const arenaChestMinutes = [1, 2, 3, 5, 7, 10, 14, 20, 25, 30, 35, 40, 45, 50, 55, 60];
const arenaChestMultipliers = [1, 2, 3, 5, 10];
const arenaChestTimeMultiplier = 2;
const visibleArenaChestSlots = 4;
function requireFullParty() {
  const capacity = partySize(save.bestLeague);
  if (save.team.length === capacity && new Set(save.team).size === capacity &&
      save.team.every(id => save.collection[id]?.level > 0)) return true;
  navigate('Roster');
  say('Fill all ' + capacity + ' party slots before fighting. Drag an adventurer into the empty slot or use Best.');
  return false;
}
const lockedCollection = Object.fromEntries(Object.keys(units).map(id => [id, { level: 0, shards: 0 }]));
const initial = {
  gold: 150, gems: 0, wins: 0, arenaWins: 0, heroLevel: 1, bestLeague: 30, lastRating: 0, ratingScale: 0, eggs: [1,0,0,0,0],
  leagueRewards: [], promoReceipts: [], chestsOpened: 0,
  gemClaims: [], dailyGemQuest: { date: '', wins: 0, claimed: false },
  campaignProgress: zones.map(() => 0), legacyZoneAccess: 0,
  pets: [], activePet: null, hatch: null, team: starters.slice(0, partySize(30)),
  collection: { ...lockedCollection, ...Object.fromEntries(starters.map(id => [id, { level: 1, shards: 0 }])) },
  chests: [], arenaChests: [], arenaChestClaims: [],
};
function unlockFromShards(entry) {
  const required = shardCost(0);
  if (entry.level || entry.shards < required) return false;
  entry.shards -= required;
  entry.level = 1;
  entry.isNew = true;
  return true;
}
function readSave(fallback) {
  try {
    const raw = localStorage.getItem(saveKey);
    if (!raw) return fallback;
    const { maxStage, seals, ...stored } = JSON.parse(raw);
    const loaded = { ...structuredClone(initial), ...stored };
    if (stored.ratingScale !== 0) loaded.lastRating = fromLegacyRating(stored.lastRating) ?? 0;
    if (stored.gems === undefined && Number.isFinite(seals)) loaded.gems = Math.max(0, seals);
    if (!Array.isArray(stored.campaignProgress)) {
      const oldWins = Math.max(0, Math.floor(Number(maxStage) || 0));
      loaded.campaignProgress = zones.map((_, index) => Number(oldWins > index));
      loaded.legacyZoneAccess = Math.min(oldWins, zones.length - 1);
    }
    loaded.collection = { ...structuredClone(lockedCollection), ...stored.collection };
    for (const [id, entry] of Object.entries(loaded.collection)) {
      if ((unitLeague[id] ?? 30) >= loaded.bestLeague) unlockFromShards(entry);
    }
    const team = Array.isArray(loaded.team) ? loaded.team : starters;
    loaded.team = [...new Set(team)].filter(id => Object.hasOwn(units, id) && loaded.collection[id]?.level > 0)
      .slice(0, partySize(loaded.bestLeague));
    return loaded;
  } catch {
    return fallback;
  }
}
let save = readSave(structuredClone(initial));
function persist() {
  try { localStorage.setItem(saveKey, JSON.stringify(save)); }
  catch { say('Progress could not be saved on this device.'); }
}
function recordBattleWin(mode) {
  save.wins++;
  recordQuestWin(mode);
}

const app = document.querySelector('#app');
const nav = document.querySelector('#nav');
const dialog = document.querySelector('#dialog');
const keywordWindow = document.querySelector('#keyword-window');
const notice = document.querySelector('#notice');
let page = 'Town';
let tavernTab = 'Summons';
let battle = null;
let arenaOpponent = null;
let arenaClient;
let arenaPending = false;
let arenaRating = null;
let revealedArenaChest = null;
let revealedTavernShards = null;
let toastTimeout;
let selectedPet = null;
let rosterFaction = '';
let rosterRarity = '';
let cardDrag = null;
let suppressCardClick = false;
let selectedZone = null;
function fromLegacyRating(rating) {
  return Number.isFinite(rating) ? Math.max(0, rating - 1000) : rating;
}
const leagueForRating = rating => Math.max(1, 30 - Math.max(0, Math.floor(rating / 100)));
const availableAdventurer = id => save.collection[id]?.level > 0 || (unitLeague[id] ?? 30) >= save.bestLeague;
function recordLeagueRating(rating) {
  if (!Number.isFinite(rating)) return;
  arenaRating = rating;
  save.lastRating = rating;
  const league = leagueForRating(rating);
  for (let promoted = save.bestLeague - 1; promoted >= league; promoted--) save.leagueRewards.push(promoted);
  save.bestLeague = Math.min(save.bestLeague, league);
  for (const [id, entry] of Object.entries(save.collection)) {
    if (availableAdventurer(id)) unlockFromShards(entry);
  }
}
const stageZone = stage => Math.floor(stage / levelsPerZone);
const stageLevel = stage => stage % levelsPerZone;
const zoneUnlocked = zone => zone >= 0 && zone < zones.length &&
  (zone <= save.legacyZoneAccess || save.campaignProgress[zone - 1] === levelsPerZone);
const stageUnlocked = stage => Number.isInteger(stage) && stage >= 0 && zoneUnlocked(stageZone(stage)) &&
  stageLevel(stage) <= save.campaignProgress[stageZone(stage)];
const pick = array => array[Math.floor(Math.random() * array.length)];
function shuffle(ids) {
  const deck = ids.slice();
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}
function img(key, alt = '') {
  const source = key.startsWith('roster/') ? (key.endsWith('.png') ? key : key + '.webp') : art + key + '.png';
  return '<img src="' + source + '" alt="' + alt + '">';
}
const name = id => units[id][0];
function hasAbility({ id, level }, effect) {
  return skills[id].active.includes(effect) || (level >= secondAbilityLevel && skills[id].unlock === effect);
}
const primaryAbilityPower = [1, 2, 3, 4, 5];
const extraAbilityPower = [1, 1, 2, 2, 3];
function abilityPower(id, level, effect = units[id][6]) {
  const rarity = units[id][1];
  if (effect !== units[id][6]) {
    const offset = skills[id].unlock === effect ? secondAbilityLevel : 0;
    return extraAbilityPower[rarity] + Math.floor(Math.max(0, level - offset) / 5);
  }
  return primaryAbilityPower[rarity] + Math.floor(level / 5) * (rarity === 4 ? 2 : 1);
}
const chargeDamage = (id, level) => abilityPower(id, level) + units[id][1];
function supportAmount(id, level) {
  return abilityPower(id, level) + Number(units[id][6] === 'heal' || id === 'chief');
}
function summonLabel(recruit, level) {
  const { atk, hp } = stats(recruit, level);
  return atk + '/' + hp + ' ' + name(recruit);
}
function wardEffect(id, level) {
  return { includeSelf: id === 'suntemplar', amount: abilityPower(id, level, 'row-ward') };
}
const currentAttack = unit => Math.max(1, unit.attack - (unit.weakened ?? 0));
function stats(id, level) {
  const [, rarity, reach, hp, attack] = units[id];
  const scale = rarityStrength[rarity];
  const levels = level - 1;
  const ranged = reach === 'ranged';
  const fragile = ranged && attack > hp * 1.5;
  const attackScale = hasAbility({ id, level }, 'extra-attack') ? scale * .55 : scale;
  return {
    hp: Math.round((hp + (fragile ? Math.floor(levels / 2) : levels)) * scale),
    atk: Math.max(1, Math.round((attack + (ranged ? levels : Math.floor(levels / 2))) * attackScale)),
  };
}
const rarityPower = [[100, 10], [120, 15], [200, 20], [350, 35], [500, 50]];
function rosterScore(id, level) {
  const [base, perLevel] = rarityPower[units[id][1]];
  return base + Math.max(0, level - 1) * perLevel;
}
const partyPower = () => save.team.reduce((total, id) => total + rosterScore(id, save.collection[id].level), 0);
const maxHeroLevel = 20;
const heroHealth = level => 50 + (level - 1) * 5;
const heroPowerGoal = level => 1100 + (level - 1) * 250;
function validHeroLevel(level) {
  return Number.isInteger(level) ? Math.max(1, Math.min(maxHeroLevel, level)) : 1;
}
function compareRosterScore(first, second) {
  return rosterScore(second, save.collection[second].level) - rosterScore(first, save.collection[first].level) ||
    name(first).localeCompare(name(second));
}
function bestParty() {
  return Object.keys(units).filter(id => save.collection[id].level > 0).sort(compareRosterScore).slice(0, partySize(save.bestLeague));
}
function canAssignBestParty(best) {
  return best.length === partySize(save.bestLeague) && best.some((id, slot) => id !== save.team[slot]);
}
const shardCosts = [5, 10, 25, 50, 75, 100, 125, 150, 200, 250, 300, 350, 400, 500, 600, 700, 850, 1000];
function shardCost(level) {
  if (level < shardCosts.length) return shardCosts[level];
  const steps = level - (shardCosts.length - 1);
  return shardCosts.at(-1) + 150 * steps + 10 * steps ** 2;
}
const shardLabel = count => BigInt(count).toLocaleString('en-US');
const goldCost = level => Math.ceil((12 + 5 * level ** 1.45) * 1.2);
const maxLevel = 75;
const abilityText = (id, level, effect = units[id][6]) => {
  const power = abilityPower(id, level, effect);
  const tag = units[id][9];
  const allies = 'other ' + tag + ' allies';
  const ward = wardEffect(id, level);
  const stacking = ' Once per side for this adventurer.';
  return {
    summon: reinforcements[id] && 'On deploy · Summon a ' + summonLabel(reinforcements[id], power) + ' behind this unit.',
    escort: 'On deploy · Give other allies Attack equal to their Block.',
    counter: 'Ally block triggered · Give the blocker +' + power + ' Attack.',
    inspire: 'Start of turn · Give ' + allies + ' +' + power + ' Attack.',
    fortify: 'On deploy · Give other Wild allies an extra +' + power + ' HP.',
    growth: 'Ally appears · Give the new Wild ally +' + power + ' HP.',
    'hunt-call': 'On kill · Summon a ' + summonLabel('hunter', power) + ' to an empty front position.',
    raise: 'Enemy death · Raise a ' + summonLabel('bandit', power) + ' in an empty front position.',
    scorch: 'On kill · Give enemies in this row −' + power + ' Attack.',
    barbs: 'Ally appears · Give the new Wild ally ' + power + ' Thorns.',
    siphon: 'Attacks · Give your Hero +' + Math.min(power, abilityPower(id, level, 'lifesteal') + 1) + ' HP from Lifesteal.',
    arc: 'Attacks · Arc ' + power + ' damage to the front enemy in a neighboring row.',
    thunder: ' · Lightning reaches both neighboring rows.',
    'storm-charge': 'Ally appears · Gain +' + power + ' arc damage when a Wild ally arrives.',
    harvest: 'Enemy death · Gain +' + power + ' Attack and HP.',
    bristle: 'Ally appears · Gain ' + power + ' Thorns if the ally is ' + units[id][8] + '.',
    exploit: 'Attacks · Deal ' + power * 2 + ' extra damage to weakened targets.',
    volley: 'Attacks · When Pierce hits, give other ranged allies +' + power + ' Attack.',
    block: ' · Block ' + power,
    pierce: ' · Pierce ' + power,
    'extra-attack': ' · Extra attack',
    lifesteal: ' · Lifesteal ' + (power + 1),
    regeneration: 'End of turn · Regeneration ' + (power + 1),
    kill: 'On kill · Gain +' + power + ' Attack.',
    heal: 'Start of turn · Give ' + allies + ' +' + supportAmount(id, level) + ' HP.' + stacking,
    deploy: 'On deploy · Deal ' + (power + 1) + ' damage to the nearest enemy in this row.',
    thorns: ' · Thorns ' + power,
    death: id === 'elder' ? 'Death · Deal ' + (power + 3) + ' damage to enemies in this row and give your Hero +' +
      (power * 3 + 3) + ' HP.' : 'Death · Give your Hero +' + (power + 2) + ' HP.',
    buff: 'Start of turn · Give ' + allies + ' +' + supportAmount(id, level) + ' Attack.' + stacking,
    charge: 'First attack · Deal ' + chargeDamage(id, level) + ' extra damage.',
    fireball: 'Attacks · Deal ' + (power + 2) + ' extra damage to enemies in the target’s row.',
    weaken: 'On deploy · Give enemies in this row −' + power + ' Attack.',
    'rear-weaken': ' · Pierce also gives its target −' + power + ' Attack.',
    'ally-arrives': 'Ally appears · Give the new ally +' + power + ' Attack' + (tag ? ' (' + tag + ' only).' : '.'),
    'ally-aid': 'Ally attacked · Give that ally +' + power * 2 + ' HP.',
    'ally-block': 'Ally block triggered · Give the blocking ally +' + (power + 1) + ' HP.',
    'enemy-death': 'Enemy death · Give your Hero +' + power + ' HP.',
    'row-heal': 'On deploy · Give ' + allies + ' +' + (2 * power + 1) + ' HP.',
    'row-ward': 'On deploy · Give ' + (ward.includeSelf ? 'allies' : 'other allies') + ' ' + ward.amount + ' Block.',
    'block-rally': 'Ally block triggered · Gain +' + power + ' Attack the first time another ally blocks after this unit enters play.',
    'kill-command': 'On kill · Give other ' + (tag ?? 'Chaos') + ' allies +' + power + ' Attack.',
  }[effect];
};

function say(message) {
  notice.textContent = message;
  notice.className = 'toast';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { notice.textContent = ''; }, 3500);
}
function openDialog(content, backToRewards = false, chest = false, unitInfo = false) {
  if (dialog.open && dialog.matches(':modal') === unitInfo) dialog.close();
  dialog.classList.toggle('chest-dialog', chest);
  dialog.classList.toggle('unit-dialog', unitInfo);
  if (unitInfo) dialog.setAttribute('aria-labelledby', 'unit-info-name');
  else dialog.removeAttribute('aria-labelledby');
  dialog.innerHTML = content + '<div class="dialog-actions">' +
    (backToRewards ? '<button class="wide" data-act="reward">Back to rewards</button>' : '') +
    '<form method="dialog"><button class="' + (chest ? 'primary' : 'wide') + '">' +
    (chest ? 'Continue' : 'Close') + '</button></form></div>';
  if (!dialog.open) {
    if (unitInfo) dialog.show();
    else dialog.showModal();
  }
}
const townLandmarks = ['Tavern', 'Guild Hall', 'Hatchery', 'Arena', 'Campaign'];
function townScreen() {
  const now = new Date();
  const questAlert = questTabs.some(([tab]) => hasQuestReward(tab, now));
  return '<section class="town"><button class="town-profile" data-act="page" data-id="Profile"><b aria-hidden="true">✦</b> Profile</button>' +
    '<div class="town-title"><h1>Emberwatch</h1></div>' +
    '<div class="town-map">' + townLandmarks.map((title, index) => '<button class="town-stop stop-' + index +
    '" data-act="page" data-id="' + title + '"><strong>' + title + '</strong></button>').join('') +
    '</div><nav class="town-actions" aria-label="Town shortcuts">' +
    [['Roster','⚔'],['Chat','◈'],['Friends','♟'],['Quests','▤']].map(([title, icon]) => '<button data-act="page" data-id="' + title +
      '"' + (title === 'Quests' && questAlert ? questAlertAttributes : '') +
      '><b aria-hidden="true">' + icon + '</b><span>' + title + '</span></button>').join('') + '</nav></section>';
}
function campaignScreen() {
  if (campaignTrophiesOpen) return campaignTrophyScreen();
  if (selectedZone !== null && zoneUnlocked(selectedZone)) {
    const zone = zones[selectedZone];
    const cleared = save.campaignProgress[selectedZone];
    return '<section class="screen"><div class="heading"><div><h1>' + zone.name + '</h1><p>' + cleared +
      ' / ' + levelsPerZone + ' levels cleared</p></div><button data-act="world-map">World map</button></div>' +
      '<div class="campaign-map"><div class="zone-stages" style="--zone-art:url(' + art + 'backgrounds/' +
      zone.background + '.png)">' + zone.levels.map((title, index) => {
        const stage = selectedZone * levelsPerZone + index;
        return '<button class="zone-stage" data-act="stage" data-id="' + stage + '"' + (stageUnlocked(stage) ? '' : ' disabled') +
          '><strong>' + (index + 1) + ' · ' + title + '</strong><small>' +
          (index < cleared ? 'Cleared' : index === cleared ? 'Ready' : 'Locked') + '</small></button>';
      }).join('') + '</div></div></section>';
  }
  return '<section class="screen"><div class="heading"><h1>Campaign</h1><button data-act="campaign-trophies">Campaign Trophies</button></div><div class="campaign-map"><div class="campaign-route">' +
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="20,69 26,22 48,51 73,22 89,40"/></svg>' +
    zones.map((zone, index) => {
      const unlocked = zoneUnlocked(index);
      return '<button class="campaign-stop" style="--stage-art:url(' + art + 'backgrounds/' + zone.background +
        '.png)" data-act="zone" data-id="' + index + '"' + (unlocked ? '' : ' disabled') +
        '><strong>' + (index + 1) + ' · ' + zone.name + '</strong><small>' +
        (unlocked ? save.campaignProgress[index] + ' / ' + levelsPerZone + ' cleared' : 'Locked') +
        '</small></button>';
    }).join('') + '</div></div></section>';
}
const keywordHelp = {
  block: ['Block', 'Reduce each hit against this unit by the Block number, down to zero damage.'],
  pierce: ['Pierce', 'Deal damage equal to the Pierce number to the enemy one tile directly behind the attack target.'],
  thorns: ['Thorns', 'Deal damage equal to the Thorns number back to the attacker, even on a lethal hit.'],
  'extra-attack': ['Extra attack', 'Attack twice in a row. The second attack picks a target again and requires the unit to survive the first attack.'],
  lifesteal: ['Lifesteal', 'Gain the listed HP after each attack.'],
  regeneration: ['Regeneration', 'Gain the listed HP at the end of your turn.'],
};
const triggerHelp = {
  'On kill': 'Triggers when this adventurer lands the final hit on an enemy adventurer.',
  Attacks: 'Triggers when this adventurer attacks. Each extra attack counts separately.',
  Death: 'Triggers when this adventurer is defeated.',
  'Ally appears': 'Triggers when another allied adventurer is deployed.',
  'Ally attacked': 'Triggers when an enemy attack hits another ally in any row, regardless of faction.',
  'End of turn': 'Triggers after this side finishes attacking.',
  'Start of turn': 'Triggers before this side starts attacking.',
  'Enemy death': 'Triggers when any enemy adventurer is defeated, regardless of who lands the final hit.',
  'Ally block triggered': 'Triggers when another allied adventurer uses Block to reduce incoming damage.',
  Passive: 'Works whenever its condition is met.',
  'When attacked': 'Triggers when an enemy attacks this adventurer.',
  'First attack': 'Triggers the first time this adventurer attacks after being deployed.',
};
function showKeyword(id) {
  const explanation = keywordHelp[id] ?? (Object.hasOwn(triggerHelp, id) ? [id, triggerHelp[id]] : null);
  if (!explanation) return;
  const [title, description] = explanation;
  keywordWindow.innerHTML = '<div class="row"><h2>' + title +
    '</h2><button data-act="close-keyword" aria-label="Close explanation">×</button></div><p>' + description + '</p>';
  if (!keywordWindow.matches(':popover-open')) keywordWindow.showPopover();
}
const abilityIcons = { block:'⬟', pierce:'➶', kill:'✦', heal:'✚', deploy:'✧', thorns:'♠', death:'✚', buff:'↑',
  growth:'✚', 'hunt-call':'✦', raise:'✦', scorch:'✹', barbs:'✹', siphon:'♥', arc:'ϟ', thunder:'ϟ', 'storm-charge':'ϟ',
  summon:'✦', escort:'⬟', counter:'⚔', inspire:'↑', fortify:'✚', harvest:'♥', bristle:'✹', exploit:'↓', volley:'➶',
  charge:'⚔', fireball:'✹', weaken:'↓', 'extra-attack':'⚔', lifesteal:'♥', regeneration:'✚', 'ally-arrives':'↑',
  'ally-aid':'✚', 'ally-block':'⬟', 'enemy-death':'✦', 'row-heal':'✚', 'row-ward':'⬟', 'block-rally':'↑',
  'kill-command':'↑', 'rear-weaken':'↓' };
function infoAbility(id, level, effect, { locked = false, upgrade = false } = {}) {
  const [trigger, description] = abilityText(id, level, effect).split(' · ');
  const stacking = description.match(/ Once per side for this adventurer\.$/);
  const heading = trigger && trigger !== 'On deploy' ? '<button class="term-link term-trigger" data-act="keyword" data-id="' +
    trigger + '">' + trigger + '</button>' : '';
  const nextValues = upgrade ? abilityText(id, level + 1, effect).split(' · ')[1].match(/\d+/g) ?? [] : [];
  let index = 0;
  const text = (stacking ? description.slice(0, stacking.index) : description).replace(/\d+/g, value => {
    const next = nextValues[index++];
    return next && next !== value ? value + '<b class="ability-increase" aria-label="Next level: ' + next + '"> → ' + next + '</b>' : value;
  });
  const descriptionTag = Object.hasOwn(keywordHelp, effect) ? '<button class="term-link term-keyword" data-act="keyword" data-id="' +
    effect + '">' + text + '</button>' : text;
  return '<article class="info-ability' + (locked ? ' info-ability-locked' : '') + '"><span class="info-ability-icon" aria-hidden="true">' +
    abilityIcons[effect] + '</span><div>' +
    (heading ? '<div class="info-ability-heading">' + heading + '</div>' : '') + '<p>' + descriptionTag +
    '</p>' + (stacking ? '<small>One copy triggers per turn.</small>' : '') +
    (locked ? '<small class="ability-unlock">🔒 Unlocks at level ' + secondAbilityLevel + '</small>' : '') + '</div></article>';
}
function infoStat(label, icon, value, next = null) {
  return '<div class="info-stat"><span>' + label + '</span><strong><i aria-hidden="true">' + icon + '</i> ' + value + '</strong>' +
    (next !== null && next !== value ? '<b aria-label="Next level: ' + next + '">→ ' + next + '</b>' : '') + '</div>';
}
let evolutionOrigin;
function details(id, deployed = null, fromReward = false, mirrored = true, offer = null, evolutionFrom = null) {
  if (!evolutionFrom) evolutionOrigin = { id, deployed, fromReward, mirrored, offer };
  const entry = save.collection[id];
  const level = deployed?.level ?? Math.max(1, entry.level);
  const unit = units[id];
  const numbers = stats(id, level);
  const next = !deployed && entry.level && level < maxLevel ? stats(id, level + 1) : null;
  const upgradeAbility = Boolean(next) && (level + 1) % 5 === 0;
  const secondary = skills[id].unlock;
  const secondaryLocked = level < secondAbilityLevel;
  const capped = level >= maxLevel;
  if (!deployed && !evolutionFrom && entry.isNew) {
    delete entry.isNew;
    persist();
    render();
  }
  const levelLabel = deployed || entry.level ? 'Level ' + level : 'Undiscovered';
  const canUpgrade = entry.shards >= shardCost(entry.level) && save.gold >= goldCost(entry.level);
  let progression = '';
  if (!deployed) {
    let action;
    if (capped) action = '<small>Maximum level reached</small>';
    else if (entry.shards < shardCost(entry.level)) action = '<button class="primary" data-act="page" data-id="Tavern" ' +
      'aria-label="Go to the Tavern">Go <span aria-hidden="true">→</span></button>';
    else if (entry.level) action = '<button class="primary" data-act="upgrade" data-id="' + id + '"' +
      (fromReward ? ' data-from-reward' : '') + (canUpgrade ? '' : ' disabled') + '>Level up <span>· ' +
      currencyIcon('gold') + ' ' + goldCost(entry.level) + ' gold</span></button>';
    else action = '<small>Unlocks automatically at ' + shardCost(0) + ' shards</small>';
    const shopAction = offer && '<button class="primary" data-act="buy-shards" data-id="' + id + '"' +
      (save.gems < offer.gems ? ' disabled' : '') + '>Buy ' + offer.amount + ' shards · ' + currencyIcon('gems') + ' ' +
      offer.gems.toLocaleString('en-US') + ' gems</button><small>Balance · ' + save.gems + ' gems</small>';
    progression = '<div class="info-progression">' + guildShardMeter(entry, false) +
      (evolutionFrom ? '' : shopAction || action) + '</div>';
  }
  openDialog('<section class="unit-info"><div class="unit-showcase faction-' + unit[8] + (mirrored ? '' : ' unmirrored') +
    '"><span class="info-rarity ' + tiers[unit[1]] + '">' + tiers[unit[1]] + '</span><h2 id="unit-info-name">' + name(id) + '</h2>' +
    '<div class="identity-tags"><span>' + unit[8] + '</span><span>' + unit[2] + '</span><span>' + evolutionByUnit[id].role + '</span></div>' +
    '<div class="info-figure">' + portraitArtwork(id) + '</div><div class="info-power">Power <b>' +
    rosterScore(id, deployed?.level ?? entry.level) + '</b></div></div>' +
    '<div class="info-panel"><div class="info-panel-heading"><h3 class="info-level">' + levelLabel +
    '</h3><button data-act="evolution" data-id="' + (evolutionFrom ?? id) + '">' +
    (evolutionFrom ? '‹ Evolution' : 'Evolution') + '</button></div><div class="info-stats">' +
    infoStat('Attack', '⚔', deployed ? currentAttack(deployed) : numbers.atk, next?.atk ?? null) +
    infoStat('HP', '♥', deployed ? deployed.hp : numbers.hp, next?.hp ?? null) + '</div>' +
    '<div class="info-abilities">' + skills[id].active.map(effect =>
      infoAbility(id, level, effect, { upgrade: upgradeAbility })).join('') +
    (secondary ? infoAbility(id, Math.max(level, secondAbilityLevel), secondary,
      { locked: secondaryLocked, upgrade: upgradeAbility && !secondaryLocked }) : '') +
    '</div>' + progression + '</div></section>', fromReward, false, true);
}

function evolutionQuote(id) {
  const line = evolutionByUnit[id];
  const next = line?.stages[units[id][1] + 1];
  const entry = save.collection[id];
  const max = next ? Math.floor(entry.shards / evolutionRate) : 0;
  const reason = !next ? 'Legendary is the final stage.' :
    !availableAdventurer(next) ? 'Reach League ' + unitLeague[next] + ' to evolve into ' + name(next) + '.' :
    !entry.level ? 'Unlock ' + name(id) + ' to convert shards.' :
    !save.collection[next]?.level ? 'Unlock ' + name(next) + ' before converting shards.' :
    battle ? 'Shard conversion is available after battle.' :
    max < 1 ? 'Collect ' + evolutionRate + ' shards to make a conversion.' : '';
  return { line, next, max, reason };
}
function evolutionCard(id, source) {
  const rarity = tiers[units[id][1]];
  const entry = save.collection[id];
  return '<button type="button" class="evolution-card ' + portraitClass(id) + '" data-act="evolution-inspect" data-id="' +
    id + '" data-source="' + source + '" aria-label="View ' + name(id) + ' info">' + portraitArtwork(id) +
    '<small>' + rarity + '</small><strong>' + name(id) + '</strong>' + guildShardMeter(entry, false) + '</button>';
}
function showEvolution(id) {
  if (!evolutionOrigin || !Object.hasOwn(evolutionByUnit, id)) return;
  const { line, next, max, reason } = evolutionQuote(id);
  const path = line.stages.map(stage => '<button data-act="evolution" data-id="' + stage + '"' +
    (stage === id ? ' aria-current="step"' : '') + '>' + portraitArtwork(stage) +
    '<small class="info-rarity ' + tiers[units[stage][1]] + '">' +
    tiers[units[stage][1]] + '</small><span>' + name(stage) + '</span></button>').join('');
  const preview = next ? '<span class="evolution-arrow" aria-hidden="true">→</span>' + evolutionCard(next, id) : '';
  const exchangeButton = (amount, label) => '<button class="primary" data-act="evolve-shards" data-id="' + id +
    '" data-amount="' + amount + '"><span>−' + shardLabel(amount * evolutionRate) + ' → +' + shardLabel(amount) +
    '</span><strong>' + label + '</strong></button>';
  const exchange = reason ? '<p>' + reason + '</p>' : '<div class="evolution-actions">' +
    exchangeButton(1, 'Evolve') + (max > 1 ? exchangeButton(max, 'Evolve to max') : '') + '</div>';
  openDialog('<section class="evolution-view"><div class="row"><h2 id="unit-info-name">' + line.name +
    '</h2><button data-act="evolution-info">‹ Info</button></div><nav class="evolution-path" aria-label="Evolution stages">' +
    path + '</nav><p class="line-tactic">' + line.faction + ' · ' + line.role + ' · ' + line.tactic + '</p>' +
    '<div class="evolution-preview">' + evolutionCard(id, id) + preview + '</div>' +
    (next ? '<p class="evolution-rate">' + evolutionRate + ' ' + name(id) + ' shards → 1 ' + name(next) +
      ' shard</p>' : '') + exchange + '</section>', evolutionOrigin.fromReward, false, true);
}
async function convertEvolutionShards(button) {
  const id = button.dataset.id;
  const amount = Number(button.dataset.amount);
  if (!Number.isSafeInteger(amount) || amount < 1 || !Object.hasOwn(evolutionByUnit, id)) return;
  for (const choice of dialog.querySelectorAll('[data-act="evolve-shards"]')) choice.disabled = true;
  const gained = await withRewardSave(() => {
    if (!dialog.open || !dialog.contains(button)) return null;
    const { next, max, reason } = evolutionQuote(id);
    if (reason || (amount !== 1 && amount !== max)) return null;
    save.collection[id].shards -= amount * evolutionRate;
    grantShards(next, amount);
    persist();
    return next;
  });
  if (gained) render();
  if (dialog.open && dialog.contains(button)) showEvolution(id);
  if (gained) {
    playGameSound('shard', 1);
    if (units[gained][1] === 4) celebrateLegendary(dialog.querySelectorAll('.evolution-card.Legendary'));
    say('+' + shardLabel(amount) + ' ' + name(gained) + (amount === 1 ? ' shard' : ' shards'));
  }
}

function createSide(ids, levels, pet, heroHp, heroLevel = null) {
  const health = heroHp + (pet === 'hare' ? 10 : 0);
  const side = { ids, levels, pet, health, heroLevel, deck: shuffle(ids), hand: [], grid: Array(12).fill(null) };
  side.hand = side.deck.splice(0, Math.min(4, ids.length));
  return side;
}
function refill(side, slot) {
  // Shuffle only the adventurers outside the current hand on a new cycle.
  side.hand[slot] = null;
  if (!side.deck.length) {
    const outside = side.ids.filter(id => !side.hand.includes(id));
    const played = side.lastPlayed;
    side.deck = shuffle(outside);
    if (side.deck.length > 1 && side.deck[0] === played) side.deck.push(side.deck.shift());
  }
  side.hand[slot] = side.deck.shift();
}
function start(stage, opponent = null) {
  if ((battle && !battle.result) || (!opponent && !stageUnlocked(stage))) return;
  if (!requireFullParty()) return;
  if (dialog.open && dialog.classList.contains('unit-dialog')) dialog.close();
  const zoneIndex = stageZone(stage);
  const level = stageLevel(stage);
  const zone = zones[zoneIndex];
  const offset = level % zone.roster.length;
  const campaignRoster = [...zone.roster.slice(offset), ...zone.roster.slice(0, offset)]
    .slice(0, level === levelsPerZone - 1 ? zone.roster.length : 4 + Math.floor(level / 3));
  const cpuIds = opponent ? opponent.ids.slice(0, partySize(opponent.bestLeague ?? leagueForRating(opponent.rating))) : campaignRoster;
  const cpuLevels = Object.fromEntries(cpuIds.map(id => [id,
    opponent ? opponent.levels[id] ?? 1 : 1 + zoneIndex * 2 + Math.floor(level / 3)]));
  const ownHero = validHeroLevel(save.heroLevel);
  const rivalHero = opponent ? validHeroLevel(opponent.heroLevel) : null;
  battle = {
    stage, mode: opponent ? 'Arena' : 'Campaign', zone, round: 1, selected: null, busy: false,
    line: 'Drag a card to deploy · Click a card for details', result: null, match: opponent?.match,
    left: createSide(save.team.slice(), Object.fromEntries(save.team.map(id => [id, save.collection[id].level])),
      save.activePet, heroHealth(ownHero), ownHero),
    right: createSide(cpuIds, cpuLevels, opponent?.pet ?? null,
      opponent ? heroHealth(rivalHero) : 65 + zoneIndex * 13 + level * 3, rivalHero),
  };
  render();
}
const rowOf = index => Math.floor(index / 3);
const rowIndices = index => {
  const start = rowOf(index) * 3;
  return [start, start + 1, start + 2];
};
function enemyIndex(defender, row, attackingLeft) {
  const tiles = rowIndices(row * 3);
  return (attackingLeft ? tiles : tiles.reverse()).find(index => defender.grid[index]);
}
async function endCheck() {
  if (battle.result) return true;
  if (battle.left.health > 0 && battle.right.health > 0) return false;
  battle.result = battle.left.health <= 0 ? 'defeat' : 'victory';
  if (battle.result === 'victory' && battle.mode === 'Campaign') {
    const completed = battle;
    await withRewardSave(() => {
      recordBattleWin('campaign');
      const zone = stageZone(completed.stage);
      const cleared = stageLevel(completed.stage) + 1;
      const firstClear = cleared > save.campaignProgress[zone];
      if (firstClear) save.campaignProgress[zone] = cleared;
      completed.reward = grantChest({ stage: completed.stage, arena: false, firstClear });
      persist();
    });
  }
  return true;
}
function damageUnit(side, index, damage) {
  const target = side.grid[index];
  if (!target) return null;
  target.hp -= damage;
  if (target.hp > 0) return null;
  side.grid[index] = null;
  return target;
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const mark = (left, index, text) => ({ left, index, text });
async function showAbility(kind, id, source, targets) {
  battle.effect = null;
  battle.ability = { kind, source, targets };
  battle.line = name(id) + ' · ' + [...new Set(targets.map(target => target.text).filter(Boolean))].join(' · ');
  render();
  await delay(550);
  battle.ability = null;
}
async function giveHeroHp(side, left, sourceIndex, unit, amount) {
  side.health += amount;
  await showAbility('heal', unit.id, mark(left, sourceIndex), [mark(left, null, '+' + amount + ' HP')]);
}
async function giveUnitHp(side, left, sourceIndex, targetIndex, source, amount) {
  const target = side.grid[targetIndex];
  if (!target) return;
  target.hp += amount;
  await showAbility('heal', source.id, mark(left, sourceIndex), [mark(left, targetIndex, '+' + amount + ' HP')]);
}
async function reactToCombat(trigger, side, left, targetIndex = null) {
  const target = side.grid[targetIndex];
  for (const [index, unit] of side.grid.entries()) {
    if (!unit || unit === target) continue;
    if (trigger === 'ally-block' && target && hasAbility(unit, 'counter')) {
      const amount = abilityPower(unit.id, unit.level, 'counter');
      target.attack += amount;
      await showAbility('buff', unit.id, mark(left, index), [mark(left, targetIndex, '+' + amount + ' ATK')]);
    }
    if (trigger === 'enemy-death' && hasAbility(unit, 'harvest')) {
      const amount = abilityPower(unit.id, unit.level, 'harvest');
      unit.attack += amount;
      unit.hp += amount;
      await showAbility('buff', unit.id, mark(left, index), [mark(left, index, '+' + amount + ' ATK / HP')]);
    }
    if (trigger === 'enemy-death' && hasAbility(unit, 'raise')) {
      await summonAlly(side, left, index, 'bandit', 'raise');
    }
    if (trigger === 'ally-arrives' && units[target.id][8] === units[unit.id][8]) {
      const buffs = [];
      for (const effect of ['bristle', 'barbs', 'growth', 'storm-charge']) {
        if (!hasAbility(unit, effect)) continue;
        const amount = abilityPower(unit.id, unit.level, effect);
        if (effect === 'growth') {
          target.hp += amount;
          buffs.push(mark(left, targetIndex, '+' + amount + ' HP'));
        } else if (effect === 'storm-charge') {
          unit.arcBonus = (unit.arcBonus ?? 0) + amount;
          buffs.push(mark(left, index, '+' + amount + ' Arc'));
        } else {
          const tile = effect === 'bristle' ? index : targetIndex;
          const recipient = side.grid[tile];
          recipient.bonusThorns = (recipient.bonusThorns ?? 0) + amount;
          buffs.push(mark(left, tile, '+' + amount + ' Thorns'));
        }
      }
      if (buffs.length) await showAbility('buff', unit.id, mark(left, index), buffs);
    }
    if (trigger === 'ally-block' && !unit.blockRallied && hasAbility(unit, 'block-rally')) {
      const bonus = abilityPower(unit.id, unit.level, 'block-rally');
      unit.blockRallied = true;
      unit.attack += bonus;
      await showAbility('buff', unit.id, mark(left, index), [mark(left, index, '+' + bonus + ' ATK')]);
    }
    if (!hasAbility(unit, trigger)) continue;
    const power = abilityPower(unit.id, unit.level, trigger);
    if (trigger === 'enemy-death') await giveHeroHp(side, left, index, unit, power);
    else if (!target) continue;
    else if (trigger === 'ally-arrives') {
      const tag = units[unit.id][9];
      if (tag && units[target.id][8] !== tag) continue;
      target.attack += power;
      await showAbility('buff', unit.id, mark(left, index), [mark(left, targetIndex, '+' + power + ' ATK')]);
    } else if (trigger === 'ally-block') {
      await giveUnitHp(side, left, index, targetIndex, unit, power + 1);
    } else if (trigger === 'ally-aid') {
      await giveUnitHp(side, left, index, targetIndex, unit, power * 2);
    }
  }
}
async function defeatedUnit(side, left, index, fallen, source) {
  if (!fallen) return;
  const attackerSide = left ? battle.right : battle.left;
  if (hasAbility(fallen, 'death')) {
    const power = abilityPower(fallen.id, fallen.level, 'death');
    await giveHeroHp(side, left, index, fallen, fallen.id === 'elder' ? power * 3 + 3 : power + 2);
    if (fallen.id === 'elder') {
      const origin = mark(left, index);
      const targets = rowIndices(index).filter(tile => attackerSide.grid[tile]).map(tile => {
        const blocked = applyBlock(attackerSide.grid[tile], power + 3);
        const damage = power + 3 - blocked;
        return { tile, blocked, damage, fallen: damageUnit(attackerSide, tile, damage) };
      });
      if (targets.length) {
        await showAbility('spell', fallen.id, origin, targets.map(({ tile, damage }) => mark(!left, tile, '−' + damage)));
        for (const target of targets) {
          await defeatedUnit(attackerSide, !left, target.tile, target.fallen, origin);
          if (target.blocked) await reactToCombat('ally-block', attackerSide, !left, target.tile);
        }
      }
    }
  }
  const attacker = attackerSide.grid[source.index];
  if (attacker && hasAbility(attacker, 'hunt-call')) await summonAlly(attackerSide, !left, source.index, 'hunter', 'hunt-call');
  if (attacker && hasAbility(attacker, 'scorch')) {
    const amount = abilityPower(attacker.id, attacker.level, 'scorch');
    const targets = [];
    for (const tile of rowIndices(index)) {
      if (!side.grid[tile]) continue;
      const lost = weakenAttack(side.grid[tile], amount);
      if (lost) targets.push(mark(left, tile, '−' + lost + ' ATK'));
    }
    if (targets.length) await showAbility('debuff', attacker.id, source, targets);
  }
  if (attacker && hasAbility(attacker, 'kill')) {
    const bonus = abilityPower(attacker.id, attacker.level, 'kill');
    attacker.attack += bonus;
    await showAbility('buff', attacker.id, source, [mark(!left, source.index, '+' + bonus + ' ATK')]);
  }
  if (attacker && hasAbility(attacker, 'kill-command')) {
    const bonus = abilityPower(attacker.id, attacker.level, 'kill-command');
    const tag = units[attacker.id][9] ?? 'Chaos';
    const targets = [];
    for (const [allyIndex, ally] of attackerSide.grid.entries()) {
      if (!ally || ally === attacker || units[ally.id][8] !== tag) continue;
      ally.attack += bonus;
      targets.push(mark(!left, allyIndex, '+' + bonus + ' ATK'));
    }
    if (targets.length) await showAbility('buff', attacker.id, source, targets);
  }
  await reactToCombat('enemy-death', attackerSide, !left);
}
function applyBlock(target, amount) {
  if (!target || amount <= 0) return 0;
  const block = hasAbility(target, 'block') ? abilityPower(target.id, target.level, 'block') : 0;
  return Math.min(amount, block + (target.grantedBlock ?? 0));
}
function weakenAttack(unit, amount) {
  const weakened = unit.weakened ?? 0;
  const reduction = Math.min(amount, Math.max(0, unit.attack - weakened - 1));
  unit.weakened = weakened + reduction;
  return reduction;
}
async function abilityDamage(kind, id, source, side, left, index, amount, weaken = 0) {
  const blocked = applyBlock(side.grid[index], amount);
  const damage = amount - blocked;
  const fallen = damageUnit(side, index, damage);
  const target = side.grid[index];
  const reduction = weaken && target ? weakenAttack(target, weaken) : 0;
  if (damage || reduction) {
    const feedback = [damage ? '−' + damage : '', reduction ? '−' + reduction + ' ATK' : ''].filter(Boolean).join(' · ');
    await showAbility(kind, id, source, [mark(left, index, feedback)]);
  }
  await defeatedUnit(side, left, index, fallen, source);
  if (blocked) await reactToCombat('ally-block', side, left, index);
}
async function summonAlly(side, left, index, recruit, effect) {
  const source = side.grid[index];
  const tiles = rowIndices(index);
  const front = [0, 3, 6, 9].map(start => start + (left ? 2 : 0));
  const tile = effect === 'summon'
    ? (left ? tiles.reverse() : tiles).find(i => (left ? i < index : i > index) && !side.grid[i])
    : front.find(i => !side.grid[i]);
  if (tile === undefined) return;
  const level = abilityPower(source.id, source.level, effect);
  const { hp, atk } = stats(recruit, level);
  side.grid[tile] = { id: recruit, level, hp, attack: atk };
  await showAbility('buff', source.id, mark(left, index), [mark(left, tile, 'Summoned')]);
  await reactToCombat('ally-arrives', side, left, tile);
}
async function deploy(side, enemy, slot, index, left) {
  const id = side.hand[slot];
  const replaced = side.grid[index];
  const level = side.levels[id];
  const unit = units[id];
  const base = stats(id, level);
  const hp = base.hp + (side.pet === 'slime' ? 2 : side.pet === 'bear' ? 3 : 0);
  const attack = base.atk + Number(side.pet === 'fox' && unit[2] === 'melee' || side.pet === 'hawk' && unit[2] === 'ranged');
  side.grid[index] = { id, level, hp, attack };
  side.lastPlayed = id;
  refill(side, slot);
  battle.line = (left ? 'Your side' : 'The enemy') + (replaced ? ' replaces an adventurer' : ' deploys an adventurer') +
    ' in row ' + (rowOf(index) + 1) + '.';
  render();
  await delay(540);
  await reactToCombat('ally-arrives', side, left, index);
  const deployed = side.grid[index];
  if (hasAbility(deployed, 'summon')) await summonAlly(side, left, index, reinforcements[id], 'summon');
  if (hasAbility(deployed, 'deploy')) {
    const target = enemyIndex(enemy, rowOf(index), left);
    if (target !== undefined) {
      const power = abilityPower(id, level, 'deploy');
      await abilityDamage('spell', id, mark(left, index), enemy, !left, target, power + 1);
    }
  }
  if (hasAbility(deployed, 'weaken')) {
    const targets = [];
    for (const target of rowIndices(index)) {
      const opponent = enemy.grid[target];
      if (!opponent) continue;
      const reduction = weakenAttack(opponent, abilityPower(id, level, 'weaken'));
      if (!reduction) continue;
      targets.push(mark(!left, target, '−' + reduction + ' ATK'));
    }
    if (targets.length) await showAbility('debuff', id, mark(left, index), targets);
  }
  for (const effect of ['row-heal', 'row-ward']) {
    if (!hasAbility(deployed, effect)) continue;
    const power = abilityPower(id, level, effect);
    const ward = effect === 'row-ward' ? wardEffect(id, level) : null;
    const targets = [];
    for (const [allyIndex, ally] of side.grid.entries()) {
      if (!ally || (ally === deployed && !ward?.includeSelf)) continue;
      if (ward) {
        if ((ally.grantedBlock ?? 0) >= ward.amount) continue;
        ally.grantedBlock = ward.amount;
        targets.push(mark(left, allyIndex, '+' + ward.amount + ' Block'));
      } else {
        const tag = unit[9];
        if (tag && units[ally.id][8] !== tag) continue;
        const bonus = hasAbility(deployed, 'fortify') ? abilityPower(id, level, 'fortify') : 0;
        const amount = 2 * power + 1 + bonus;
        ally.hp += amount;
        targets.push(mark(left, allyIndex, '+' + amount + ' HP'));
      }
    }
    if (targets.length) await showAbility(effect === 'row-ward' ? 'armor' : 'heal', id, mark(left, index), targets);
  }
  if (hasAbility(deployed, 'escort')) {
    const targets = [];
    for (const [tile, ally] of side.grid.entries()) {
      if (!ally || ally === deployed) continue;
      const bonus = applyBlock(ally, Infinity);
      if (!bonus) continue;
      ally.attack += bonus;
      targets.push(mark(left, tile, '+' + bonus + ' ATK'));
    }
    if (targets.length) await showAbility('buff', id, mark(left, index), targets);
  }
}
async function attackPhase(side, defender, left) {
  const started = new Set();
  const order = [0, 3, 6, 9].flatMap(index => {
    const row = rowIndices(index);
    return left ? row.reverse() : row;
  });
  for (const index of order) {
    const unit = side.grid[index];
    if (!unit) continue;
    const ability = units[unit.id][6];
    if (!['heal', 'buff'].includes(ability)) continue;
    if (started.has(unit.id)) continue;
    started.add(unit.id);
    const amount = supportAmount(unit.id, unit.level);
    const targets = [];
    for (const allyIndex of order) {
      const ally = side.grid[allyIndex];
      if (!ally || ally === unit) continue;
      const tag = units[unit.id][9];
      if (tag && units[ally.id][8] !== tag) continue;

      if (ability === 'heal') {
        ally.hp += amount;
        const bonus = hasAbility(unit, 'inspire') ? abilityPower(unit.id, unit.level, 'inspire') : 0;
        ally.attack += bonus;
        targets.push(mark(left, allyIndex, '+' + amount + ' HP' + (bonus ? ' +' + bonus + ' ATK' : '')));
      } else {
        ally.attack += amount;
        targets.push(mark(left, allyIndex, '+' + amount + ' ATK'));
      }
    }
    if (targets.length) await showAbility(ability, unit.id, mark(left, index), targets);
  }
  for (const index of order) {
    const unit = side.grid[index];
    if (!unit) continue;
    const inFront = rowIndices(index).some(other => (left ? other > index : other < index) && side.grid[other]);
    if (units[unit.id][2] === 'melee' && inFront) continue;
    const strikes = hasAbility(unit, 'extra-attack') ? 2 : 1;
    for (let strike = 0; strike < strikes && side.grid[index] === unit; strike++) {
      if (await strikeWithUnit(side, defender, left, index, unit, strike > 0, strike + 1 < strikes)) return;
    }
  }
  for (const index of order) {
    const unit = side.grid[index];
    if (!unit) continue;
    if (hasAbility(unit, 'regeneration')) {
      await giveUnitHp(side, left, index, index, unit, abilityPower(unit.id, unit.level, 'regeneration') + 1);
    }
  }
}
async function strikeWithUnit(side, defender, left, index, unit, followUp, hasFollowUp) {
  const hit = enemyIndex(defender, rowOf(index), left);
  const target = defender.grid[hit];
  let damage = currentAttack(unit);
  if (target?.weakened && hasAbility(unit, 'exploit')) damage += 2 * abilityPower(unit.id, unit.level, 'exploit');
  const attack = { left, index, hit, ranged: units[unit.id][2] === 'ranged' };
  battle.effect = { ...attack, phase: 'windup', followUp };
  battle.line = (left ? 'An ally' : 'An enemy') + (battle.effect.ranged ? ' takes aim.' : ' lunges.');
  render();
  await delay(followUp ? 160 : 360);
  const ability = units[unit.id][6];
  const source = mark(left, index);
  if (ability === 'charge' && !unit.charged) {
    const bonus = chargeDamage(unit.id, unit.level);
    unit.charged = true;
    damage += bonus;
    await showAbility('spell', unit.id, source, [mark(!left, hit ?? null, '+' + bonus + ' DMG')]);
  }
  const blocked = applyBlock(target, damage);
  damage -= blocked;
  const fallen = target ? damageUnit(defender, hit, damage) : null;
  if (!target) defender.health = Math.max(0, defender.health - damage);
  const thorns = (target?.bonusThorns ?? 0) + (target && hasAbility(target, 'thorns') ? abilityPower(target.id, target.level, 'thorns') : 0);
  const thornsBlocked = thorns ? applyBlock(unit, thorns) : 0;
  const recoil = thorns - thornsBlocked;
  const recoilFallen = recoil ? damageUnit(side, index, recoil) : null;
  battle.line = (left ? 'An ally' : 'An enemy') + ' hits ' + (target ? 'an opposing unit' : 'the opposing hero') + ' for ' + damage + '.';
  battle.effect = { ...attack, phase: 'impact', damage, recoil };
  if (typeof playGameSound === 'function') playGameSound(attack.ranged ? 'ranged' : 'melee');
  const ended = await endCheck();
  render();
  await delay(hasFollowUp && !ended ? 120 : 570);
  if (ended) return true;
  if (!recoilFallen && hasAbility(unit, 'lifesteal')) {
    const before = unit.hp;
    await giveUnitHp(side, left, index, index, unit, abilityPower(unit.id, unit.level, 'lifesteal') + 1);
    if (hasAbility(unit, 'siphon')) {
      await giveHeroHp(side, left, index, unit, Math.min(unit.hp - before, abilityPower(unit.id, unit.level, 'siphon')));
    }
  }
  if (!target) return false;
  await defeatedUnit(defender, !left, hit, fallen, source);
  await defeatedUnit(side, left, index, recoilFallen, mark(!left, hit));
  if (thornsBlocked) await reactToCombat('ally-block', side, left, index);
  if (blocked) await reactToCombat('ally-block', defender, !left, hit);
  if (defender.grid[hit] === target) await reactToCombat('ally-aid', defender, !left, hit);
  if (hasAbility(unit, 'arc')) {
    const amount = abilityPower(unit.id, unit.level, 'arc') + (unit.arcBonus ?? 0);
    for (const row of [rowOf(hit) - 1, rowOf(hit) + 1]) {
      const tile = enemyIndex(defender, row, left);
      if (tile === undefined) continue;
      await abilityDamage('spell', unit.id, source, defender, !left, tile, amount);
      if (!hasAbility(unit, 'thunder')) break;
    }
  }
  const behind = hit + (left ? 1 : -1);
  if (hasAbility(unit, 'pierce') && rowOf(behind) === rowOf(hit) && defender.grid[behind]) {
    const weaken = hasAbility(unit, 'rear-weaken') ? abilityPower(unit.id, unit.level, 'rear-weaken') : 0;
    await abilityDamage('pierce', unit.id, source, defender, !left, behind, abilityPower(unit.id, unit.level, 'pierce'), weaken);
    if (hasAbility(unit, 'volley')) {
      const bonus = abilityPower(unit.id, unit.level, 'volley');
      const allies = [...side.grid.keys()].filter(i => i !== index && side.grid[i] && units[side.grid[i].id][2] === 'ranged');
      for (const i of allies) side.grid[i].attack += bonus;
      if (allies.length) await showAbility('buff', unit.id, source, allies.map(i => mark(left, i, '+' + bonus + ' ATK')));
    }
  }
  if (hasAbility(unit, 'fireball')) {
    const spread = rowIndices(hit).filter(tile => defender.grid[tile]);
    const flames = abilityPower(unit.id, unit.level, 'fireball') + 2;
    if (spread.length) {
      const impacts = [];
      for (const tile of spread) {
        const shield = applyBlock(defender.grid[tile], flames);
        impacts.push({ tile, shield, fallen: damageUnit(defender, tile, flames - shield) });
      }
      await showAbility('spell', unit.id, source, impacts.map(({ tile, shield }) => mark(!left, tile, '−' + (flames - shield))));
      for (const { tile, shield, fallen } of impacts) {
        await defeatedUnit(defender, !left, tile, fallen, source);
        if (shield) await reactToCombat('ally-block', defender, !left, tile);
      }
    }
  }
  return false;
}
function cpuDeploy() {
  const options = [];
  const side = battle.right;
  const full = side.grid.every(Boolean);
  for (const [slot, id] of side.hand.entries()) {
    const unit = units[id];
    for (const [index, occupant] of side.grid.entries()) {
      if (occupant && !full) continue;
      const row = rowOf(index);
      const col = index % 3;
      const opposing = enemyIndex(battle.left, row, false);
      const blocked = rowIndices(index).some(other => other < index && side.grid[other]);
      const friendly = rowIndices(index).some(other => side.grid[other]);
      const score = Math.random() * 3 + (opposing === undefined ? 1 : 2) + (!friendly ? 2 : 0) +
        (unit[2] === 'melee' ? 3 - col - (blocked ? 5 : 0) : col + 1);
      options.push({ slot, index, score });
    }
  }
  options.sort((a, b) => b.score - a.score);
  if (options.length) return deploy(side, battle.left, options[0].slot, options[0].index, false);
}
function canDeploy(index) {
  return battle && !battle.busy && !battle.result && Number.isInteger(index) && index >= 0 &&
    index < battle.left.grid.length && (!battle.left.grid[index] || battle.left.grid.every(Boolean));
}
async function playRound(index, slot = battle?.selected) {
  if (!canDeploy(index) || !battle.left.hand[slot]) return;
  battle.busy = true;
  battle.selected = null;
  await deploy(battle.left, battle.right, slot, index, true);
  await attackPhase(battle.left, battle.right, true);
  if (!battle.result) {
    battle.effect = null;
    await cpuDeploy();
    await attackPhase(battle.right, battle.left, false);
  }
  if (!battle.result) {
    battle.round++;
    // Full or tightly blocked rows can otherwise produce endless matches.
    if (battle.round > 45) {
      battle.result = 'draw';
      battle.line = 'Both companies withdraw after 45 rounds.';
    } else battle.line = battle.left.grid.every(Boolean) ? 'Board full. Deploy over an ally to replace them.' :
      'Drag a card to deploy · Click a card for details';
  }
  const victory = battle.result === 'victory';
  const arenaResult = battle.result && battle.match ? finishArena(battle) : null;
  if (victory) await Promise.all([arenaResult, delay(380)]);
  else if (arenaResult) await arenaResult;
  if (battle.result && battle.mode === 'Arena') {
    returnFromArena(battle);
    return;
  }
  battle.effect = null;
  battle.revealingVictory = Boolean(battle.reward);
  battle.busy = false;
  render();
  if (battle.revealingVictory) {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await delay(450);
    battle.revealingVictory = false;
    app.querySelector('.victory-actions')?.removeAttribute('inert');
    showChest(battle.reward, true);
  }
}

function hero(side, left, title, portrait) {
  const effect = battle.effect;
  const hit = effect?.phase === 'impact' && effect.left !== left && effect.hit === undefined;
  return '<div class="hero' + (left ? ' player-hero' : '') + (hit ? ' hero-hit' : '') + '">' +
    (hit ? '<b class="impact-number">−' + effect.damage + '</b>' : '') + abilityBadge(left, null) +
    img('subclasses/' + portrait) + '<div>' + title + '</div>' + (side.heroLevel ? '<small>Level ' + side.heroLevel + '</small>' : '') +
    '<div class="hp"><span>♥ ' + side.health + '</span></div>' +
    (side.pet ? '<small>' + pets[side.pet][0] + '</small>' : '') + '</div>';
}
function abilityBadge(left, index) {
  const ability = battle.ability;
  const target = ability?.targets.find(item => item.left === left && item.index === index);
  return target ? '<b class="ability-badge fx-' + ability.kind + '">' + target.text + '</b>' : '';
}
const boardDepth = [
  { y: 9, width: 69 }, { y: 26, width: 76 }, { y: 46, width: 83 },
  { y: 70, width: 91 }, { y: 98, width: 100 },
];
const boardPoint = (col, { y, width }) => [50 + (col / 6 - .5) * width, y];
function projectTile(row, col) {
  const far = boardDepth[row];
  const near = boardDepth[row + 1];
  const corners = [boardPoint(col, far), boardPoint(col + 1, far),
    boardPoint(col + 1, near), boardPoint(col, near)];
  const xs = corners.map(([x]) => x);
  const left = Math.min(...xs);
  const width = Math.max(...xs) - left;
  const height = near.y - far.y;
  // Keep the entire animation inside the intersection of the near and far edges.
  const safeLeft = Math.max(xs[0], xs[3]);
  const safeRight = Math.min(xs[1], xs[2]);
  const center = ((safeLeft + safeRight) / 2 - left) / width * 100;
  const safeWidth = (safeRight - safeLeft) / width * 100;
  const shape = corners.map(([x, y]) => ((x - left) / width * 100).toFixed(3) + '% ' +
    ((y - far.y) / height * 100).toFixed(3) + '%').join(',');
  return ' style="left:' + left + '%;top:' + far.y + '%;width:' + width +
    '%;height:' + height + '%;--tile-center:' + center + '%;--safe-width:' + safeWidth +
    'cqw;clip-path:polygon(' + shape + ')"';
}
const boardLines = '<svg class="board-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
  boardDepth.map(depth => '<polyline points="' + [boardPoint(0, depth), boardPoint(6, depth)].join(' ') + '"/>').join('') +
  Array.from({ length: 7 }, (_, col) => '<polyline' + (col === 3 ? ' class="center-line"' : '') + ' points="' +
    boardDepth.map(depth => boardPoint(col, depth)).join(' ') + '"/>').join('') + '</svg>';
function battlefield() {
  const b = battle;
  let tiles = '';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const left = col < 3;
      const side = left ? b.left : b.right;
      const index = row * 3 + col % 3;
      const unit = side.grid[index];
      const drop = left && canDeploy(index);
      const active = drop && b.selected !== null;
      const effect = b.effect;
      const attacking = effect?.phase === 'windup' && effect.left === left && effect.index === index;
      const struck = effect?.phase === 'impact' && (effect.left !== left ? effect.hit === index :
        effect.index === index && effect.recoil > 0);
      const ability = b.ability;
      const source = ability?.source.left === left && ability.source.index === index;
      const badge = abilityBadge(left, index);
      const classes = 'tile' + (left ? '' : ' enemy') + (active ? ' valid' : '') +
        (attacking ? ' strike ' + (effect.ranged ? 'ranged-strike' : 'melee-strike') +
          (effect.followUp ? ' follow-up-strike' : '') : '') + (struck ? ' hurt' : '') +
        (source ? ' ability-source' : '') + (badge ? ' ability-target fx-' + ability.kind : '');
      const label = (left ? 'Ally' : 'Enemy') + ' row ' + (row + 1) + ', column ' + (col % 3 + 1) +
        (unit ? ', ' + unit.hp + ' HP' : ', empty');
      const content = (unit ? img(units[unit.id][5]) + '<span class="numbers"><b class="damage">' +
        currentAttack(unit) + '</b><b class="life">' + unit.hp + '</b></span>' : '') +
        (struck ? '<b class="impact-number">−' + (effect.left === left ? effect.recoil : effect.damage) + '</b>' : '') + badge;
      const target = drop ? ' data-drop="' + index + '"' : '';
      const position = projectTile(row, col);
      tiles += active ? '<button class="' + classes + '"' + position + target + ' data-act="deploy" data-id="' + index + '" aria-label="' + label +
        '">' + content + '</button>' : unit ? '<button class="' + classes +
        '"' + position + target + ' data-act="inspect" data-side="' + (left ? 'left' : 'right') +
        '" data-id="' + index + '" aria-label="Inspect ' + label + '">' + content + '</button>' :
        '<div class="' + classes + '"' + position + target + ' title="' + label + '">' + content + '</div>';
    }
  }
  const background = stageZone(b.stage) === 0 ? 'briar-battle.webp' : art + 'backgrounds/' + b.zone.background + '.png';
  return '<div class="battlefield" style="--scene:url(' + background + ')">' +
    '<div class="round">Round ' + b.round + (b.busy ? ' · Combat' : ' · Deployment') + '</div><div class="field">' +
    hero(b.left, true, 'Your Hero', 'crusader') + '<div class="board">' + tiles + boardLines + '</div>' +
    hero(b.right, false, b.mode === 'Arena' ? 'Arena Challenger' : b.zone.rival, b.zone.portrait) +
    '</div><div class="battletext">' + b.line + '</div></div>';
}

const portraitClass = id => 'portrait-card faction-' + units[id][8] + ' ' + tiers[units[id][1]];
const cardLabel = id => 'Inspect ' + tiers[units[id][1]] + ' ' + units[id][8] + ' adventurer';
// Visible sprite bounds in pixels, measured on the original 182 × 136 artwork.
function portraitArtwork(id) {
  const key = units[id][5];
  const bounds = id === 'sniper' ? [34, 0, 119, 123] : null;
  if (!bounds) {
    return '<span class="portrait-window">' + img(key).replace('<img ', '<img draggable="false" ') + '</span>';
  }
  const [left, top, visibleWidth, visibleHeight] = bounds;
  const margin = 3;
  const width = visibleWidth + margin * 2;
  const height = visibleHeight + margin * 2;
  const style = 'left:' + (margin - left) / width * 100 + '%;top:' + (margin - top) / height * 100 +
    '%;width:' + 182 / width * 100 + '%;height:' + 136 / height * 100 + '%';
  return '<span class="portrait-window"><span class="portrait-crop" style="--portrait-ratio:' + width / height +
    '">' + img(key).replace('<img ', '<img draggable="false" style="' + style + '" ') + '</span></span>';
}
function portraitContents(id, level) {
  const numbers = stats(id, Math.max(1, level));
  return '<span class="portrait-stats"><b class="damage">⚔ ' + numbers.atk + '</b><b class="life">♥ ' +
    numbers.hp + '</b></span>' + portraitArtwork(id);
}
const compactShards = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
function guildShardMeter(entry, markers = true) {
  const capped = entry.level >= maxLevel;
  const goal = capped ? null : shardCost(entry.level);
  const enoughShards = goal !== null && entry.shards >= goal;
  const canUpgrade = entry.level > 0 && enoughShards && save.gold >= goldCost(entry.level);
  const progress = goal ? Math.min(1, entry.shards / goal) : 1;
  const label = capped ? 'Max level' : shardLabel(entry.shards) + ' of ' + shardLabel(goal) + ' shards';
  const shortLabel = capped ? 'Max' : compactShards.format(entry.shards) + '/' + compactShards.format(goal);
  const levelLabel = entry.level ? 'Level ' + entry.level : 'Locked';
  return '<span class="guild-shard-meter' + (enoughShards ? ' shards-ready' : '') +
    '" style="--shard-fill:' + progress * 100 + '%" role="img" aria-label="' + levelLabel + ', ' + label + '">' +
    '<span class="guild-level" aria-hidden="true">' + (entry.level || '–') + '</span>' +
    '<span class="guild-shard-total" aria-hidden="true">' + (markers ? shortLabel : capped ? 'Max' :
      shardLabel(entry.shards) + ' / ' + shardLabel(goal)) + '</span></span>' +
    (markers && canUpgrade ? '<span class="upgrade-marker" aria-label="Level up available">!</span>' : '') +
    (markers && entry.isNew ? '<span class="guild-new">NEW</span>' : '');
}
function battleScreen() {
  const b = battle;
  const arena = b.mode === 'Arena';
  const hand = b.left.hand.map((id, slot) => {
    return '<button class="' + portraitClass(id) + ' hand-card" data-act="hand-details" data-id="' + slot +
      '" aria-label="' + cardLabel(id) +
      '" title="Click for details. Drag or press Space to deploy.' +
      '" aria-pressed="' + (b.selected === slot) + '"' + (b.busy || b.result ? ' disabled' : '') + '>' +
      portraitContents(id, b.left.levels[id]) + '</button>';
  }).join('');
  return '<section class="battle-screen"><div class="heading"><div><div class="eyebrow">' + (arena ? 'Arena matchup' :
    b.zone.name + ' · Level ' + (stageLevel(b.stage) + 1)) +
    '</div><h1>' + (arena ? 'Challenge Battle' : b.zone.levels[stageLevel(b.stage)]) + '</h1></div><button data-act="' +
    (b.result ? 'leave-battle' : 'resign') + '"' + (b.busy ? ' disabled' : '') + '>' +
    (b.result ? (arena ? 'Back to Arena' : 'Back to zone') : 'Resign') + '</button></div>' + battlefield() +
    '<div class="dock"><section class="hand-tray" aria-label="Deployment hand">' +
    (b.result && !b.busy ? '<div class="result"><h2>' + (b.result === 'draw' ? 'Draw' : 'Defeat') +
      '</h2><p>Change your party or try another battle.</p><div class="compact">' +
      (arena ? '<button data-act="leave-battle">Find another opponent</button>' : '<button data-act="retry">Rematch</button>') +
      (b.arenaReport ? '<p>' + b.arenaReport + '</p>' : '') + '</div></div>' : '<div class="hand">' + hand + '</div>') +
    '</section></div></section>';
}
function victoryScreen() {
  const arena = battle.mode === 'Arena';
  const next = arena || stageUnlocked(battle.stage + 1);
  return '<section class="victory-screen"><span class="victory-emblem" aria-hidden="true">✦</span><h1>Victory</h1>' +
    (battle.arenaReport ? '<p>' + battle.arenaReport + '</p>' : '') +
    (battle.arenaReward ? '<p>A chest is unlocking in the Arena.</p>' : '') +
    '<div class="row victory-actions"' + (battle.revealingVictory ? ' inert' : '') +
    '><button data-act="leave-battle">Back to ' + (arena ? 'Arena' : next ? 'zone' : 'Campaign') +
    '</button>' + (next ? '<button class="primary" data-act="next-battle">Next battle</button>' : '') + '</div></section>';
}
function openHeroInfo() {
  const level = validHeroLevel(save.heroLevel);
  const power = partyPower();
  const goal = heroPowerGoal(level);
  const capped = level >= maxHeroLevel;
  openDialog('<section class="hero-progression"><div class="row"><h2>Your Hero</h2><span class="info-level">Level ' + level +
    '</span></div><div class="hero-progression-summary">' + img('subclasses/crusader') + infoStat('HP', '♥', heroHealth(level),
    capped ? null : heroHealth(level + 1)) + '</div><h3>Party power</h3>' +
    (capped ? '<p>Maximum level reached · ' + power.toLocaleString('en-US') + ' party power</p>' :
      '<p>Increase the total power of your selected adventurers to level up your Hero.</p><div class="hero-power-progress">' +
      '<progress aria-label="Party power toward the next Hero level" max="' + goal + '" value="' + Math.min(power, goal) +
      '"></progress><strong>' + power.toLocaleString('en-US') + ' / ' + goal.toLocaleString('en-US') +
      '</strong></div><button class="primary wide" data-act="hero-upgrade"' + (power < goal ? ' disabled' : '') +
      '>Level up Hero</button>') + '</section>');
}
function upgradeHero() {
  const level = validHeroLevel(save.heroLevel);
  if (page !== 'Roster' || battle || level >= maxHeroLevel || partyPower() < heroPowerGoal(level)) return;
  save.heroLevel = level + 1;
  persist();
  render();
  openHeroInfo();
}
function rosterSelect(key, label, values, current) {
  return '<select id="roster-' + key + '" aria-label="' + label + '"><option value="">All ' + label.toLowerCase() +
    '</option>' + values.map(value => '<option' + (value === current ? ' selected' : '') + '>' + value + '</option>').join('') + '</select>';
}
const collectionRows = 3;
function collectionGap(ownedCount, lockedCount) {
  const remaining = (collectionRows - ownedCount % collectionRows) % collectionRows;
  return lockedCount && remaining ? '<span style="grid-row:span ' + remaining + '" aria-hidden="true"></span>' : '';
}
function collectionScreen() {
  const capacity = partySize(save.bestLeague);
  const rosterCard = (id, slot = null) => {
    if (!id) {
      const locked = slot >= capacity;
      return '<div class="roster-slot"><div class="portrait-card party-vacancy"' +
        (locked ? '' : ' data-party-slot="' + slot + '"') + '>' +
        (locked ? '<b>🔒</b>League ' + slotLeagues[slot] : '<b>+</b>Drop here') + '</div></div>';
    }
    const entry = save.collection[id];
    const partySlot = slot !== null;
    const inParty = !partySlot && save.team.includes(id);
    return '<div class="roster-slot"><button class="' + portraitClass(id) + ' guild-card' +
      (!entry.level ? ' muted-card' : '') + (inParty ? ' in-party' : '') + '" data-act="details" data-id="' + id + '"' +
      (entry.level ? ' data-roster-drag="' + id + '"' : '') +
      (partySlot ? ' data-party-slot="' + slot + '"' : '') + '>' +
      '<span class="visually-hidden">' + cardLabel(id) + '</span>' +
      portraitContents(id, entry.level) + '<span class="roster-score" aria-label="Roster score ' +
      rosterScore(id, entry.level) + '">' + rosterScore(id, entry.level) + '</span>' + guildShardMeter(entry) +
      (inParty ? '<span class="party-check" aria-hidden="true">✓</span><span class="visually-hidden">In your party</span>' : '') +
      '</button></div>';
  };
  const visible = Object.keys(units).filter(id => availableAdventurer(id) && (!rosterFaction || units[id][8] === rosterFaction) &&
    (!rosterRarity || tiers[units[id][1]] === rosterRarity))
    .sort(compareRosterScore);
  const owned = visible.filter(id => save.collection[id].level > 0);
  const locked = visible.filter(id => !save.collection[id].level);
  return '<section class="screen roster compact-roster"><h1>Roster</h1><section class="roster-shelf">' +
    '<div class="row"><h2>Party <small>' + save.team.length + '/' + capacity + '</small></h2><div class="party-tools">' +
    '<small>Drag an unlocked adventurer onto a party slot.</small><button class="hero-info-button" data-act="hero-info">Hero Lv. ' +
    validHeroLevel(save.heroLevel) + '</button><button class="best-party" data-act="best-party" ' +
    'title="Assign your highest-scoring adventurers"' + (canAssignBestParty(bestParty()) ? '' : ' disabled') +
    '><span aria-hidden="true">✦</span> Best</button></div></div>' +
    '<div class="party-cards roster-strip" role="region" aria-label="Party cards" tabindex="0">' +
    slotLeagues.map((_, slot) => rosterCard(save.team[slot], slot)).join('') +
    '</div></section><section class="roster-shelf"><div class="row"><h2>Collection</h2><div class="roster-filters">' +
    rosterSelect('faction', 'Factions', factions, rosterFaction) + rosterSelect('rarity', 'Rarities', tiers.slice().reverse(), rosterRarity) +
    '</div></div>' + (visible.length ? '<div class="collection-cards roster-strip" role="region" aria-label="Collection cards" tabindex="0" style="--collection-rows:' +
      collectionRows + '">' + owned.map(id => rosterCard(id)).join('') + collectionGap(owned.length, locked.length) +
      locked.map(id => rosterCard(id)).join('') + '</div>' :
      '<p>No adventurers match those filters.</p>') + '</section></section>';
}
function drawUnit(odds, excluded = []) {
  const available = Object.keys(units).filter(id => availableAdventurer(id) && !excluded.includes(id) && odds[units[id][1]] > 0);
  const pools = odds.map((weight, tier) => {
    const ids = available.filter(id => units[id][1] === tier);
    return { ids, weight: ids.length ? weight : 0 };
  });
  let roll = Math.random() * pools.reduce((total, pool) => total + pool.weight, 0);
  for (const pool of pools) {
    if (roll < pool.weight) return pick(pool.ids);
    roll -= pool.weight;
  }
  return available.at(-1);
}
const between = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const dropShards = (id, ranges = shardRanges) => between(...ranges[units[id][1]]);
function grantShards(id, amount) {
  const entry = save.collection[id];
  const reward = { amount, before: entry.shards, goal: entry.level >= maxLevel ? null : shardCost(entry.level) };
  entry.shards += amount;
  reward.unlocked = availableAdventurer(id) && unlockFromShards(entry);
  if (!availableAdventurer(id)) reward.league = unitLeague[id];
  return reward;
}
function arenaShardOdds(rarity, firstBundle) {
  return tiers.map((_, tier) => tier === rarity ? (firstBundle ? 100 : 80) :
    (!firstBundle && tier === rarity + 1 ? 20 : 0));
}
function grantChest(chest) {
  save.chestsOpened++;
  const gold = 24 + chest.stage * 5 + (chest.arena ? 10 : 0);
  const rewards = {};
  const rarity = chest.arena ? (chest.rarity ?? 0) : chest.rarity;
  const legendary = rarity === undefined ? chest.firstClear === true && Math.random() < legendaryChestChance : rarity === 4;
  const bundles = legendary ? 1 : between(2, 3);
  for (let count = 0; count < bundles; count++) {
    const odds = chest.arena ? arenaShardOdds(rarity, count === 0) : rarity === undefined
      ? (legendary ? [0, 0, 0, 0, 1] : chestOdds)
      : count === 0 ? tiers.map((_, tier) => Number(tier === rarity)) : chestOdds.slice(0, rarity + 1);
    const id = drawUnit(odds, Object.keys(rewards));
    if (!id) break;
    rewards[id] = grantShards(id, dropShards(id, chestShardRanges));
  }
  const roll = Math.random();
  const tier = eggDropThresholds.findIndex(threshold => roll < threshold);
  const egg = tier >= 0 ? tier : null;
  if (egg !== null) save.eggs[egg]++;
  save.gold += gold;
  const gems = Math.random() < (chest.arena ? .12 : .05) ? (chest.arena ? between(2, 4) : between(1, 3)) : 0;
  save.gems += gems;
  const title = rarity === undefined ? undefined : tiers[rarity] + ' Arena chest';
  return { gold, gems, rewards, egg, title };
}
function celebrateLegendary(cards) {
  if (!cards.length) return;
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (motion) for (const card of cards) card.classList.add('legendary-reveal');
  const index = [...dialog.querySelectorAll('.reward-card')].indexOf(cards[0]);
  if (typeof playGameSound === 'function') playGameSound('legendary', 0, motion ? .22 + Math.max(0, index) * .15 : 0);
}
function showChest({ gold, gems, rewards, egg = null, title = 'Victory chest', promotion = null }, animate = false) {
  const freshReveal = animate;
  animate = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = Object.entries(rewards).map(([id, reward]) => {
    const unit = units[id];
    const tier = tiers[unit[1]];
    const card = promotion === null ? 'button' : 'div';
    return '<' + card + ' class="' + portraitClass(id) + ' reward-card" data-id="' + id +
      (promotion === null ? '" data-act="reward-details' : '') +
      '" aria-label="' + tier + ' adventurer, ' + reward.amount + ' shards awarded"><strong class="reward-rarity">' +
      tier + '</strong>' + portraitArtwork(id) +
      (reward.unlocked ? '<span class="reward-unlock" aria-hidden="true"><strong>NEW</strong><small>Adventurer unlocked</small></span>' : '') +
      (reward.league ? '<span class="reward-rarity">Unlocks at League ' + reward.league + '</span>' : '') +
      '<span class="reward-shards">+' + reward.amount + ' shards</span><span class="reward-meter" role="progressbar" ' +
      'aria-label="Shard progress" aria-valuemin="0" aria-valuemax="' + (reward.goal ?? 1) + '">' +
      '<span class="reward-fill"></span><span class="reward-total"></span></span></' + card + '>';
  }).join('');
  const lootCard = (style, image, label, amount) => '<div class="portrait-card loot-card loot-' + style + '">' +
    image + '<span><b>+' + amount + '</b><small>' + label + '</small></span></div>';
  const loot = (gold ? lootCard('gold', currencyIcon('gold'), 'Gold', gold) : '') +
    (gems ? lootCard('gems', currencyIcon('gems'), 'Gems', gems) : '') +
    (egg !== null ? lootCard('egg ' + tiers[egg], '<i class="loot-egg-icon" aria-hidden="true"></i>', tiers[egg] + ' egg', 1) : '');
  const emblem = promotion === null ? '<img src="victory-chest.webp" alt="">' :
    '<strong class="promotion-emblem" aria-label="League ' + promotion + '">' + promotion + '</strong>';
  openDialog('<section class="chest-reveal' + (promotion === null ? '' : ' promotion-reveal') + '"><h2>' + title +
    '</h2><div class="reward-cards">' + cards + loot + '</div><div class="chest-plinth">' + emblem +
    '</div></section>', false, true);
  if (freshReveal && typeof playGameSound === 'function') playGameSound('chest');
  if (freshReveal) celebrateLegendary(dialog.querySelectorAll('.reward-card.Legendary, .loot-egg.Legendary'));
  const startTime = performance.now();
  for (const [index, card] of [...dialog.querySelectorAll('.reward-card')].entries()) {
    const { amount, before, goal, unlocked } = rewards[card.dataset.id];
    const meter = card.querySelector('.reward-meter');
    const label = card.querySelector('.reward-total');
    let counted = 0;
    const update = progress => {
      const received = Math.floor(amount * progress);
      if (typeof playGameSound === 'function') {
        if (animate) {
          for (let shard = counted + 1; shard <= received; shard++) {
            playGameSound('shard', shard / amount, Math.min(.14, (shard - counted - 1) * .018));
          }
        } else if (freshReveal && received > 0) {
          playGameSound('shard', 1, .32 + index * .07);
        }
      }
      counted = received;
      const total = before + received;
      const justUnlocked = unlocked && total >= goal;
      const target = justUnlocked ? shardCost(1) : goal;
      const collected = justUnlocked ? total - goal : total;
      if (justUnlocked && !card.classList.contains('reward-unlocked')) {
        card.classList.add('reward-unlocked');
        if (animate) card.classList.add('reward-unlock-burst');
        if (freshReveal && typeof playGameSound === 'function') playGameSound('unlock', 0, animate ? 0 : .42);
        card.setAttribute('aria-label', card.getAttribute('aria-label') + '. New adventurer unlocked.');
      }
      meter.style.setProperty('--fill', (target ? Math.min(collected / target, 1) * 100 : 100) + '%');
      meter.classList.toggle('reward-ready', target !== null && collected >= target);
      label.textContent = target === null ? 'Max level' : shardLabel(collected) + ' / ' + shardLabel(target);
      meter.setAttribute('aria-valuemax', target ?? 1);
      meter.setAttribute('aria-valuenow', target ? Math.min(collected, target) : 1);
      meter.setAttribute('aria-valuetext', label.textContent);
    };
    if (!animate) {
      update(1);
      continue;
    }
    card.style.setProperty('--reveal-delay', index * 150 + 'ms');
    card.classList.add('reward-revealing');
    update(0);
    const tick = now => {
      if (!dialog.open || !card.isConnected) return;
      const progress = Math.min(1, Math.max(0, (now - startTime - 250 - index * 150) / 800));
      update(progress);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
function drawContract(offer) {
  const selected = [];
  const odds = offer.odds.slice();
  while (selected.length < 5) {
    const guaranteed = offer.guaranteedLegendary && selected.length === 0;
    const unit = drawUnit(guaranteed ? [0, 0, 0, 0, 100] : odds, selected);
    if (!unit) return null;
    selected.push(unit);
    if (units[unit][1] === 4) odds[4] = 0;
  }
  return selected;
}
async function purchaseTavernOffer(kind, id, button) {
  const offer = kind === 'summon' ? (Object.hasOwn(summonOffers, id) ? summonOffers[id] : null) : goldPacks[Number(id)];
  if (page !== 'Tavern' || !offer) return;
  button.disabled = true;
  const reward = await withRewardSave(() => {
    if (page !== 'Tavern' || save.gems < offer.gems || save.bestLeague > (offer.league ?? 30)) return null;
    const selected = kind === 'summon' ? drawContract(offer) : [];
    if (!selected) return null;
    save.gems -= offer.gems;
    const rewards = {};
    for (const unit of selected) rewards[unit] = grantShards(unit, dropShards(unit));
    const gold = offer.gold ?? 0;
    save.gold += gold;
    persist();
    return { title: offer.title ?? 'Gold purchased', rewards, gold };
  });
  if (page !== 'Tavern') return;
  render();
  if (reward) {
    revealedTavernShards = reward;
    showChest(reward, true);
  }
}
function tavernDay(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}
function dailyShardOffers(day = tavernDay()) {
  const pickOffers = (tier, count) => {
    const pool = Object.keys(units).filter(id => availableAdventurer(id) && units[id][1] === tier);
    return Array.from({ length: Math.min(count, pool.length) }, (_, slot) => pool[(count * day + slot) % pool.length]);
  };
  return [...(save.bestLeague <= legendaryShopLeague ? pickOffers(4, 1) : []), ...pickOffers(3, 2)];
}
function tavernDailyOffers() {
  const day = tavernDay();
  const cards = dailyShardOffers(day).map(id => {
    const tier = units[id][1];
    const offer = shardOffers[tier];
    return '<button class="tavern-shard-tile" data-act="shard-offer" data-id="' + id + '">' +
      '<span class="' + portraitClass(id) + ' guild-card">' + portraitContents(id, save.collection[id].level) + '</span>' +
      '<strong>' + name(id) + '</strong><small>' + tiers[tier] + ' · ' + offer.amount +
      ' shards</small><b>' + currencyIcon('gems', 'Gems') + ' ' + offer.gems.toLocaleString('en-US') + '</b></button>';
  }).join('');
  return '<div class="tavern-offers"><div class="row"><h2>Daily shard offers</h2>' +
    '<small>Refresh at midnight</small></div><div class="tavern-shard-list" data-day="' + day + '">' +
    (cards || '<p>No offers available.</p>') + '</div></div>';
}
function tavernPrice(gems) {
  return currencyIcon('gems', 'Gems') + ' ' + gems.toLocaleString('en-US');
}
function tavernOffers() {
  return '<div class="summon-offers">' + Object.entries(summonOffers).map(([id, offer]) => {
    const locked = save.bestLeague > (offer.league ?? 30);
    const odds = offer.guaranteedLegendary ? '<span class="info-rarity Legendary">1 Legendary</span> · <span class="info-rarity Epic">4 Epic</span>' :
      id === 'rare' ? '<span class="info-rarity Rare">5 Rare adventurers</span>' :
      offer.odds.map((chance, tier) => chance ? '<span class="info-rarity ' + tiers[tier] + '">' +
        tiers[tier] + ' ' + chance + '%</span>' : '').filter(Boolean).join(' · ') + ' per draw · Max 1 Legendary';
    return '<article class="summon-banner summon-' + id + '"><div class="summon-art" aria-hidden="true">' +
      offer.portraits.map(unit => '<div>' + portraitArtwork(unit) + '</div>').join('') +
      '</div><div class="summon-copy"><h2>' + offer.title + '</h2><p>' + odds + '</p>' +
      (locked ? '<span class="summon-lock">🔒 League ' + offer.league + ' · ' + tavernPrice(offer.gems) + '</span>' :
        '<button class="primary" data-act="summon-shards" data-id="' + id + '"' +
        (save.gems < offer.gems ? ' disabled' : '') + '>Shards for 5 · ' + tavernPrice(offer.gems) + '</button>') + '</div></article>';
  }).join('') + '</div>';
}
function tavernGoldShop() {
  return '<div class="shop-pack-grid">' + goldPacks.map(({ gold, gems }, index) =>
    '<article class="shop-pack"><h2>' + gold.toLocaleString('en-US') + ' gold</h2>' +
    '<div class="shop-pack-art" aria-hidden="true">' + currencyIcon('gold') + '</div>' +
    '<button class="primary" data-act="buy-gold" data-id="' + index + '"' + (save.gems < gems ? ' disabled' : '') +
    '>Buy · ' + tavernPrice(gems) + '</button></article>').join('') + '</div>';
}
function tavernGemShop() {
  return '<div class="gem-shop-banner"><h2>Earn gems</h2><p>Gem purchases are currently unavailable.</p></div>' +
    '<div class="shop-pack-grid gem-sources">' + [
      ['Quests', 'page', 'Quests'], ['Campaign Trophies', 'campaign-shop-trophies', 'Campaign'],
      ['League rewards', 'league-quests', 'League'],
    ].map(([label, action, id]) => '<article class="shop-pack"><h2>' + label + '</h2><div class="shop-pack-art" aria-hidden="true">' +
      currencyIcon('gems') + '</div><button data-act="' + action + '" data-id="' + id + '">Go <span aria-hidden="true">→</span></button></article>')
      .join('') + '</div>';
}
function tavernScreen() {
  const sections = { Summons: tavernOffers, 'Daily Offers': tavernDailyOffers,
    'Gem Shop': tavernGemShop, 'Gold Shop': tavernGoldShop };
  const tabs = Object.keys(sections).map(tab => '<button data-act="tavern-tab" data-id="' + tab + '"' +
    (tab === tavernTab ? ' aria-current="page"' : '') + '>' + tab + '</button>').join('');
  return '<section class="tavern"><aside class="tavern-sidebar"><h1>Tavern</h1><nav aria-label="Tavern shops">' +
    tabs + '</nav><button data-act="page" data-id="Town">‹ Town</button></aside><div class="tavern-content">' +
    sections[tavernTab]() + '</div></section>';
}
function openShardOffer(id) {
  const tier = units[id]?.[1];
  const offer = shardOffers[tier];
  if (page !== 'Tavern' || !offer || !dailyShardOffers().includes(id)) return;
  details(id, null, false, true, offer);
}
async function buyTavernShards(id, button) {
  const offer = shardOffers[units[id]?.[1]];
  if (page !== 'Tavern' || !offer) return;
  button.disabled = true;
  const gained = await withRewardSave(() => {
    if (!dailyShardOffers().includes(id) || save.gems < offer.gems) return null;
    save.gems -= offer.gems;
    const shards = grantShards(id, offer.amount);
    persist();
    return shards;
  });
  if (page !== 'Tavern') return;
  render();
  if (!gained) {
    if (dialog.open && dailyShardOffers().includes(id)) openShardOffer(id);
    else {
      if (dialog.open) dialog.close();
      say('The Tavern has new daily offers.');
    }
    return;
  }
  revealedTavernShards = { title: 'Tavern purchase', rewards: { [id]: gained } };
  showChest(revealedTavernShards, true);
}
function hatchTime(seconds) {
  return seconds < 60 ? seconds + 's' : Math.floor(seconds / 60) + 'm ' + String(seconds % 60).padStart(2, '0') + 's';
}
function hatchStatus() {
  if (!save.hatch) return '<p>The incubator is empty.</p>';
  const time = Math.max(0, Math.ceil((save.hatch.ready - Date.now()) / 1000));
  return '<p>' + tiers[save.hatch.tier] + ' egg · ' + (time ? hatchTime(time) + ' remaining' : 'Ready to hatch') + '</p>' +
    '<button class="primary" data-act="hatch"' + (time ? ' disabled' : '') + '>Hatch egg</button>';
}
function hatchScreen() {
  if (!save.pets.includes(selectedPet)) selectedPet = save.activePet ?? save.pets[0];
  const companion = pets[selectedPet];
  return '<h1>Hatchery</h1><div class="subgrid"><section class="panel"><h2>Incubator</h2><div id="hatch-status">' +
    hatchStatus() + '</div><div class="list">' + save.eggs.map((count, tier) => '<button data-act="incubate" data-id="' + tier + '"' +
    (!count || save.hatch ? ' disabled' : '') + '>' + tiers[tier] + ' egg ×' + count + ' · ' + hatchTime(eggTimes[tier]) +
    '</button>').join('') + '</div></section><section class="panel"><h2>Companions</h2><p>One companion can support your party in each battle.</p>' +
    (companion ? '<div class="list"><select id="pet-picker" aria-label="Companion">' + save.pets.map(id =>
    '<option value="' + id + '"' + (id === selectedPet ? ' selected' : '') + '>' + pets[id][0] +
    (save.activePet === id ? ' · Active' : '') + '</option>').join('') + '</select><div class="panel row"><div>' +
    img('enemies/' + companion[1]).replace('<img ', '<img width="48" height="48" ') +
    '<strong>' + companion[0] + '</strong><p>' + companion[2] + '</p></div><button data-act="equip" data-id="' + selectedPet +
    '">' + (save.activePet === selectedPet ? 'Unequip' : 'Equip') + '</button></div></div>' :
    '<p>Hatch your first egg to meet a companion.</p>') + '</section></div>';
}
const chestRemaining = (chest, now = Date.now()) => Math.max(0, Math.ceil((chest.ready - now) / 1000));
function arenaChestBaseMinutes(league) {
  return arenaChestMinutes[Math.min(30 - league, arenaChestMinutes.length - 1)] * arenaChestTimeMultiplier;
}
function rollArenaChestRarity(league, roll = Math.random() * 100) {
  const progress = (30 - league) / 29;
  const chances = [0, 18 + progress, 5.5 + 1.5 * progress,
    league <= 25 ? 1.4 + .6 * (25 - league) / 24 : 0,
    league <= 20 ? .1 + .1 * (20 - league) / 19 : 0];
  for (let rarity = chances.length - 1; rarity > 0; rarity--) {
    if (roll < chances[rarity]) return rarity;
    roll -= chances[rarity];
  }
  return 0;
}
const chestGemCost = remaining => Math.ceil(remaining / 60);
function chestOpenLabel(cost) {
  return cost ? 'Open now ' + currencyIcon('gems') + ' ' + cost + (cost === 1 ? ' gem' : ' gems') : 'Open chest';
}
function arenaChestSlots() {
  const now = Date.now();
  const slots = save.arenaChests.slice(0, visibleArenaChestSlots).map(chest => {
    const remaining = chestRemaining(chest, now);
    const rarity = tiers[chest.rarity ?? 0];
    return '<button class="arena-chest-slot ' + rarity + (remaining ? ' waiting' : ' ready') +
      '" data-act="arena-chest" data-id="' +
      chest.id + '" data-ready="' + chest.ready + '">' +
      '<img src="victory-chest.webp" alt=""><strong>' + rarity + ' chest</strong>' +
      (remaining ? '<span class="chest-clock">' + arenaChestTime(remaining) + '</span>' : '') +
      '<span class="chest-open">' + chestOpenLabel(chestGemCost(remaining)) + '</span></button>';
  });
  return slots.concat('<div class="arena-chest-slot empty"><span aria-hidden="true">◇</span><small>Empty slot</small></div>'
    .repeat(visibleArenaChestSlots - slots.length)).join('');
}
function arenaChestTime(seconds) {
  if (seconds < 3600) return hatchTime(seconds);
  return Math.floor(seconds / 3600) + 'h ' + Math.floor(seconds % 3600 / 60) + 'm';
}
function arenaScreen() {
  const queued = Math.max(0, save.arenaChests.length - visibleArenaChestSlots);
  return '<section class="arena-screen"><div class="arena-matchmaking"><h1>Arena</h1>' +
    '<div class="arena-rating"><span>League ' + leagueForRating(arenaRating ?? save.lastRating) + '</span>' +
    '<strong>' + (arenaRating ?? save.lastRating) + '</strong></div>' +
    '<p>Challenge a player near your rating.</p><button class="primary" data-act="fight"' + (arenaPending ? ' disabled' : '') + '>' +
    (arenaPending ? 'Finding an opponent…' : 'Fight') + '</button>' + (save.leagueRewards.length ?
      '<button data-act="league-quests">League rewards (' + save.leagueRewards.length + ')</button>' : '') + '</div>' +
    '<section class="arena-chests"><div class="row"><h2>Arena chests</h2><small>' +
    (queued ? queued + ' more in your queue' : 'Common chest · ' + arenaChestBaseMinutes(save.bestLeague) + ' min') +
    '</small></div><div class="arena-slots">' + arenaChestSlots() + '</div></section></section>';
}
function updateArenaChestTimers() {
  const now = Date.now();
  for (const button of app.querySelectorAll('.arena-chest-slot.waiting')) {
    const remaining = chestRemaining({ ready: Number(button.dataset.ready) }, now);
    if (remaining) {
      button.querySelector('.chest-clock').textContent = arenaChestTime(remaining);
      const cost = chestGemCost(remaining);
      if (button.dataset.cost !== String(cost)) {
        button.dataset.cost = cost;
        button.lastElementChild.innerHTML = chestOpenLabel(cost);
      }
    } else {
      button.querySelector('.chest-clock').remove();
      button.lastElementChild.textContent = 'Open chest';
      button.classList.replace('waiting', 'ready');
      button.disabled = false;
    }
  }
  if (dialog.open) updateChestOffer(now);
}
function updateChestOffer(now) {
  const button = dialog.querySelector('[data-act="confirm-chest"]');
  if (!button) return;
  const remaining = chestRemaining({ ready: Number(button.dataset.ready) }, now);
  const cost = chestGemCost(remaining);
  dialog.querySelector('.chest-clock').textContent = remaining ? arenaChestTime(remaining) + ' left' : 'Ready for free';
  if (button.dataset.cost !== String(cost)) {
    button.dataset.cost = cost;
    button.innerHTML = chestOpenLabel(cost);
  }
  button.disabled = cost > save.gems;
}
function offerArenaChest(id) {
  const chest = save.arenaChests.find(item => item.id === id);
  if (!chest || page !== 'Arena' || battle) return;
  if (!chestRemaining(chest)) return claimArenaChest(id);
  openDialog('<h2>' + tiers[chest.rarity ?? 0] + ' chest</h2><p class="chest-clock"></p>' +
    '<p>1 gem per minute left, rounded up. You have ' + currencyIcon('gems') + ' ' + save.gems + '.</p>' +
    '<button class="primary" data-act="confirm-chest" data-id="' + id + '" data-ready="' + chest.ready + '"></button>');
  updateChestOffer(Date.now());
}
function withRewardSave(action) {
  const update = () => {
    save = readSave(save);
    return action();
  };
  return navigator.locks ? navigator.locks.request(saveKey + '-rewards', update) : Promise.resolve(update());
}
async function claimArenaChest(id, maxCost = 0) {
  if (page !== 'Arena' || battle) return;
  const reward = await withRewardSave(() => {
    if (page !== 'Arena' || battle) return null;
    const index = save.arenaChests.findIndex(chest => chest.id === id);
    if (index < 0) return null;
    const cost = chestGemCost(chestRemaining(save.arenaChests[index]));
    if (!(cost <= maxCost && cost <= save.gems)) return null;
    save.gems -= cost;
    const [chest] = save.arenaChests.splice(index, 1);
    save.arenaChestClaims.push(id);
    const gained = grantChest({ stage: 0, arena: true, rarity: chest.rarity });
    persist();
    return gained;
  });
  if (page !== 'Arena' || battle) return;
  render();
  if (reward) {
    revealedArenaChest = reward;
    showChest(reward, true);
  } else if (dialog.querySelector('[data-act="confirm-chest"]')) {
    dialog.close();
    say('Chest or gem balance changed. Please check again.');
  }
}
async function getArenaClient() {
  if (!arenaClient) {
    if (!globalThis.supabase) throw new Error('Arena client is unavailable.');
    const response = await fetch('../guildmaster/data/online.json');
    if (!response.ok) throw new Error('Arena configuration is unavailable.');
    const settings = await response.json();
    if (!settings.enabled) throw new Error('Online Arena is unavailable.');
    arenaClient = globalThis.supabase.createClient(settings.supabaseUrl, settings.publishableKey, {
      auth: { storageKey: 'oath-and-ember-arena-session', detectSessionInUrl: true },
    });
  }
  return arenaClient;
}
async function ensureArenaSession(client) {
  const session = await client.auth.getSession();
  if (session.error) throw session.error;
  if (session.data.session) return session.data.session;
  const signIn = await client.auth.signInAnonymously();
  if (signIn.error) throw signIn.error;
  return signIn.data.session;
}
async function arenaRpc(name, parameters) {
  const client = await getArenaClient();
  await ensureArenaSession(client);
  const { data, error } = await client.rpc(name, parameters);
  if (error?.code === 'PGRST202' && name !== 'oath_social' && name !== 'oath_account') {
    throw new Error('Oath & Ember’s arena database is awaiting deployment.');
  }
  if (name === 'oath_find_match' && error?.message === 'Invalid adventurer.') {
    throw new Error('The Arena database needs the latest Oath & Ember migration to accept this roster.');
  }
  if (error) throw error;
  if (data && data.rating_scale !== 0) {
    if (name === 'oath_find_match' || name === 'oath_finish_match') {
      if (Number.isFinite(data.change)) data.change = fromLegacyRating(data.rating) - fromLegacyRating(data.rating - data.change);
      data.rating = fromLegacyRating(data.rating);
      data.opponent_rating = fromLegacyRating(data.opponent_rating);
    } else if (name === 'oath_social') {
      const players = [data.me, ...(data.friends ?? []), ...(data.suggestions ?? []), ...(data.requests ?? []),
        ...(data.guild?.members ?? [])];
      for (const player of players) if (player) player.rating = fromLegacyRating(player.rating);
    }
  }
  return data;
}
async function findMatch() {
  if (arenaPending || !requireFullParty()) return;
  arenaPending = true;
  render();
  try {
    const roster = {
      bestLeague: save.bestLeague,
      ids: save.team, levels: Object.fromEntries(save.team.map(id => [id, save.collection[id].level])), pet: save.activePet,
      heroLevel: validHeroLevel(save.heroLevel),
    };
    const result = await arenaRpc('oath_find_match', { roster });
    await withRewardSave(() => { recordLeagueRating(result.rating); persist(); });
    if (page !== 'Arena' || !requireFullParty()) return;
    if (!result.opponent) {
      say('No players near your rating yet. Your defense is available for other players to challenge.');
    } else {
      arenaOpponent = { ...result.opponent, match: result.match, rating: result.opponent_rating };
      start(0, arenaOpponent);
    }
  } catch (error) {
    say(error.message || 'Matchmaking is temporarily unavailable.');
  } finally {
    arenaPending = false;
    render();
  }
}
async function finishArena(completed) {
  completed.arenaReward = false;
  try {
    const report = await arenaRpc('oath_finish_match', { match_id: completed.match, outcome: completed.result });
    await withRewardSave(() => {
      const oldLeague = save.bestLeague;
      recordLeagueRating(report.rating);
      if (save.bestLeague < oldLeague) {
        const leagues = Array.from({ length: oldLeague - save.bestLeague }, (_, index) => oldLeague - index - 1);
        const reward = grantLeagueRewards(leagues);
        if (reward) completed.promotionReward = { ...reward, promotion: save.bestLeague };
      }
      persist();
    });
    completed.arenaReport = 'Rating ' + report.rating + ' (' + (report.change >= 0 ? '+' : '') + report.change + ')';
    if (completed.result === 'victory') {
      completed.arenaReward = await withRewardSave(() => {
        const id = completed.match;
        if (save.arenaChestClaims.includes(id) || save.arenaChests.some(chest => chest.id === id)) return false;
        save.arenaWins++;
        recordBattleWin('arena');
        const league = save.bestLeague;
        const rarity = rollArenaChestRarity(league);
        const minutes = arenaChestBaseMinutes(league) * arenaChestMultipliers[rarity];
        save.arenaChests.push({ id, rarity, ready: Date.now() + minutes * 60_000 });
        persist();
        return true;
      });
    }
  } catch (error) {
    completed.arenaReport = 'Arena result could not be recorded.';
    say(error.message || completed.arenaReport);
  }
}
function returnFromArena(completed) {
  completed.busy = false;
  navigate('Arena');
  if (completed.promotionReward) showChest(completed.promotionReward, true);
  else if (completed.arenaReport) say(completed.arenaReport);
}
function render() {
  const trophyStrip = app.querySelector('.trophy-strip');
  const trophyOffset = trophyStrip?.scrollLeft;
  const victory = battle?.result === 'victory' && !battle.busy;
  const locked = Boolean(battle && (battle.busy || !battle.result || victory));
  nav.innerHTML = ['Town', ...townLandmarks, 'Roster'].map(label => '<button data-act="page" data-id="' +
    label + '" class="' + (label === page ? 'active' : '') + '"' + (locked ? ' disabled' : '') + '>' + label + '</button>').join('');
  document.querySelector('.logo').disabled = locked;
  document.querySelector('#wallet').innerHTML = '<span>' + currencyIcon('gold') + ' ' + save.gold + ' gold</span><button class="wallet-gems" data-act="gem-rewards"' +
    (locked ? ' disabled' : '') + ' aria-label="' + save.gems + ' gems. View gem rewards.">' + currencyIcon('gems') + ' ' + save.gems +
    ' gems</button><button class="game-settings" data-act="settings" aria-label="Settings"' +
    (locked ? ' disabled' : '') + '>⚙</button>';
  app.dataset.screen = victory ? 'victory' : battle ? 'battle' : page.toLowerCase();
  if (victory) app.innerHTML = victoryScreen();
  else if (battle) app.innerHTML = battleScreen();
  else if (page === 'Town') app.innerHTML = townScreen();
  else if (page === 'Campaign') app.innerHTML = campaignScreen();
  else if (page === 'Roster') {
    const offsets = [...app.querySelectorAll('.roster-strip')].map(strip => strip.scrollLeft);
    app.innerHTML = collectionScreen();
    app.querySelectorAll('.roster-strip').forEach((strip, index) => { strip.scrollLeft = offsets[index] ?? 0; });
  }
  else if (page === 'Tavern') app.innerHTML = tavernScreen();
  else if (page === 'Hatchery') app.innerHTML = hatchScreen();
  else if (page === 'Quests') app.innerHTML = questScreen();
  else if (page === 'Profile') app.innerHTML = profileScreen();
  else if (['Chat', 'Friends', 'Guild Hall'].includes(page)) app.innerHTML = socialScreen();
  else app.innerHTML = arenaScreen();
  const nextStrip = app.querySelector('.trophy-strip');
  if (nextStrip && nextStrip.getAttribute('aria-label') === trophyStrip?.getAttribute('aria-label')) {
    nextStrip.scrollLeft = trophyOffset;
  }
}
function navigate(to, zone = null) {
  if (battle && (battle.busy || !battle.result)) return;
  if (dialog.open && dialog.classList.contains('unit-dialog')) dialog.close();
  battle = null;
  page = to;
  campaignTrophiesOpen = false;
  selectedZone = to === 'Campaign' ? zone : null;
  if (to === 'Tavern') tavernTab = 'Summons';
  if (to === 'Arena') save = readSave(save);
  render();
  if (['Chat', 'Friends', 'Guild Hall', 'Arena', 'Profile'].includes(to)) void refreshSocial();
}
async function resignBattle() {
  if (!battle || battle.busy || battle.result) return;
  dialog.close();
  battle.result = 'defeat';
  if (battle.match) {
    battle.busy = true;
    render();
    await finishArena(battle);
    returnFromArena(battle);
    return;
  }
  navigate(battle.mode, stageZone(battle.stage));
}
app.addEventListener('pointerdown', event => {
  const card = event.target.closest('.hand-card, [data-roster-drag]');
  if (!card || card.disabled || !event.isPrimary || event.button !== 0) return;
  const roster = Boolean(card.dataset.rosterDrag);
  suppressCardClick = false;
  cardDrag = { card, pointer: event.pointerId, roster, x: event.clientX, y: event.clientY };
});
const dragTarget = (event, drag) => document.elementFromPoint(event.clientX, event.clientY)
  ?.closest(drag.roster ? '[data-party-slot]' : '[data-drop]');
app.addEventListener('pointermove', event => {
  if (cardDrag?.pointer !== event.pointerId) return;
  const drag = cardDrag;
  if (!drag.ghost) {
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 7 || (drag.roster && event.pointerType === 'touch' && Math.abs(dx) > Math.abs(dy))) return;
    drag.card.setPointerCapture(event.pointerId);
    drag.ghost = drag.card.cloneNode(true);
    drag.ghost.removeAttribute('data-act');
    drag.ghost.removeAttribute('data-roster-drag');
    drag.ghost.removeAttribute('data-party-slot');
    drag.ghost.classList.add('drag-ghost');
    drag.ghost.tabIndex = -1;
    drag.ghost.setAttribute('aria-hidden', 'true');
    drag.ghost.style.width = drag.card.offsetWidth + 'px';
    document.body.append(drag.ghost);
    app.classList.add(drag.roster ? 'dragging-roster' : 'dragging-hand');
  }
  drag.ghost.style.left = event.clientX + 'px';
  drag.ghost.style.top = event.clientY + 'px';
  drag.target?.classList.remove('drop-hover');
  drag.target = dragTarget(event, drag);
  drag.target?.classList.add('drop-hover');
});
function endDrag(event, drop) {
  if (cardDrag?.pointer !== event.pointerId) return;
  const drag = cardDrag;
  cardDrag = null;
  if (!drag.ghost) return;
  suppressCardClick = true;
  drag.ghost.remove();
  drag.target?.classList.remove('drop-hover');
  app.classList.remove('dragging-hand', 'dragging-roster');
  const target = drop && dragTarget(event, drag);
  if (!target) return;
  if (drag.roster) replacePartyMember(drag.card.dataset.rosterDrag, Number(target.dataset.partySlot));
  else void playRound(Number(target.dataset.drop), Number(drag.card.dataset.id));
}
function replacePartyMember(id, slot) {
  if (page !== 'Roster' || battle || !save.collection[id]?.level || !Number.isInteger(slot) ||
    slot < 0 || slot >= partySize(save.bestLeague) || save.team[slot] === id) return;
  const previous = save.team.indexOf(id);
  if (slot >= save.team.length) {
    if (previous >= 0) return;
    save.team.push(id);
  } else {
    if (previous >= 0) save.team[previous] = save.team[slot];
    save.team[slot] = id;
  }
  persist();
  render();
}
function assignBestParty() {
  if (page !== 'Roster' || battle) return;
  const best = bestParty();
  if (!canAssignBestParty(best)) return;
  save.team = best;
  persist();
  render();
  app.querySelector('.party-cards').scrollLeft = 0;
  app.querySelector('[data-party-slot="0"]').focus({ preventScroll: true });
}
document.addEventListener('pointerup', event => endDrag(event, true));
document.addEventListener('pointercancel', event => endDrag(event, false));
app.addEventListener('wheel', event => {
  const strip = event.target.closest('.roster-strip');
  if (!strip || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  const before = strip.scrollLeft;
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? strip.clientWidth : 1;
  strip.scrollLeft += event.deltaY * unit;
  if (strip.scrollLeft !== before) event.preventDefault();
}, { passive: false });
app.addEventListener('keydown', event => {
  const card = event.target.closest('.hand-card');
  if (event.key !== ' ' || !card || card.disabled) return;
  event.preventDefault();
  if (event.repeat) return;
  battle.selected = Number(card.dataset.id);
  render();
  app.querySelector('[data-act="deploy"]')?.focus();
});
dialog.addEventListener('click', event => {
  if (dialog.classList.contains('chest-dialog') && !dialog.querySelector('.promotion-reveal') &&
      !event.target.closest('button')) dialog.close();
});
dialog.addEventListener('close', () => {
  if (!dialog.open) app.querySelector('[data-act="next-battle"]')?.focus();
});
document.addEventListener('click', event => {
  if (!dialog.open || !dialog.classList.contains('unit-dialog') ||
      dialog.contains(event.target) || keywordWindow.contains(event.target)) return;
  if (keywordWindow.matches(':popover-open')) keywordWindow.hidePopover();
  dialog.close();
}, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && keywordWindow.matches(':popover-open')) keywordWindow.hidePopover();
});
document.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button || button.disabled) return;
  if (suppressCardClick && event.detail && button.matches('.hand-card, [data-roster-drag]')) {
    suppressCardClick = false;
    event.preventDefault();
    return;
  }
  const { act, id } = button.dataset;
  const number = Number(id);
  switch (act) {
    case 'page': navigate(id); break;
    case 'retry': if (battle?.result) start(battle.stage); break;
    case 'stage': start(number); break;
    case 'zone': if (zoneUnlocked(number)) navigate('Campaign', number); break;
    case 'world-map': navigate('Campaign'); break;
    case 'best-party': assignBestParty(); break;
    case 'hero-info': if (page === 'Roster' && !battle) openHeroInfo(); break;
    case 'hero-upgrade': upgradeHero(); break;
    case 'keyword': showKeyword(id); break;
    case 'close-keyword': keywordWindow.hidePopover(); break;
    case 'gem-rewards': navigate('Quests'); break;
    case 'hand-details': if (battle?.left.hand[number]) details(battle.left.hand[number]); break;
    case 'deploy': void playRound(number); break;
    case 'details': details(id); break;
    case 'evolution': showEvolution(id); break;
    case 'evolution-inspect':
      if (evolutionOrigin && evolutionByUnit[id] && evolutionByUnit[id] === evolutionByUnit[button.dataset.source]) {
        details(id, null, evolutionOrigin.fromReward, true, null, button.dataset.source);
      }
      break;
    case 'evolution-info':
      if (evolutionOrigin) {
        const { id, deployed, fromReward, mirrored, offer } = evolutionOrigin;
        details(id, deployed, fromReward, mirrored, offer);
      }
      break;
    case 'evolve-shards': void convertEvolutionShards(button); break;
    case 'inspect': {
      const side = button.dataset.side === 'right' ? 'right' : 'left';
      const deployed = battle?.[side].grid[number];
      if (deployed) details(deployed.id, deployed, false, side === 'left');
      break;
    }
    case 'reward': {
      const reward = battle?.reward ?? (page === 'Arena' ? revealedArenaChest : page === 'Tavern' ? revealedTavernShards :
        page === 'Quests' || (page === 'Campaign' && campaignTrophiesOpen) ? revealedQuestReward :
          page === 'Profile' ? revealedPromoReward : null);
      if (reward) showChest(reward);
      break;
    }
    case 'reward-details': details(id, null, true); break;
    case 'arena-chest': void offerArenaChest(id); break;
    case 'confirm-chest':
      button.disabled = true;
      void claimArenaChest(id, Number(button.dataset.cost));
      break;
    case 'tavern-tab':
      if (page === 'Tavern' && ['Summons', 'Daily Offers', 'Gem Shop', 'Gold Shop'].includes(id)) {
        tavernTab = id;
        render();
      }
      break;
    case 'summon-shards': void purchaseTavernOffer('summon', id, button); break;
    case 'buy-gold': void purchaseTavernOffer('gold', id, button); break;
    case 'campaign-shop-trophies':
      if (page === 'Tavern' && !battle) {
        navigate('Campaign');
        campaignTrophiesOpen = true;
        render();
      }
      break;
    case 'shard-offer': openShardOffer(id); break;
    case 'buy-shards': void buyTavernShards(id, button); break;
    case 'fight': void findMatch(); break;
    case 'leave-battle': {
      const lastLevel = battle.result === 'victory' && !stageUnlocked(battle.stage + 1);
      navigate(battle.mode, lastLevel ? null : stageZone(battle.stage));
      break;
    }
    case 'next-battle':
      if (battle?.result !== 'victory' || battle.busy) break;
      if (battle.mode === 'Arena') {
        navigate('Arena');
        void findMatch();
      } else start(battle.stage + 1);
      break;
    case 'resign':
      openDialog('<h2>Resign battle?</h2><p>Your party withdraws and earns no rewards.</p><p><button data-act="confirm-resign">Resign battle</button></p>');
      break;
    case 'confirm-resign': void resignBattle(); break;
    case 'upgrade': {
      const entry = save.collection[id];
      const cost = shardCost(entry.level);
      const gold = goldCost(entry.level);
      if (!entry.level || entry.level >= maxLevel || entry.shards < cost || save.gold < gold) return;
      entry.shards -= cost;
      save.gold -= gold;
      entry.level++;
      persist();
      render();
      details(id, null, button.hasAttribute('data-from-reward'));
      break;
    }
    case 'incubate':
      if (save.hatch || !save.eggs[number]) return;
      save.eggs[number]--;
      save.hatch = { tier: number, ready: Date.now() + eggTimes[number] * 1000 };
      persist();
      render();
      break;
    case 'hatch': {
      if (!save.hatch || save.hatch.ready > Date.now()) return;
      const id = pick(eggPools[save.hatch.tier]);
      const duplicate = save.pets.includes(id);
      if (duplicate) save.gold += 50;
      else {
        save.pets.push(id);
        save.activePet ??= id;
      }
      selectedPet = id;
      save.hatch = null;
      persist();
      render();
      openDialog('<h2>' + pets[id][0] + ' hatched</h2>' + img('enemies/' + pets[id][1]).replace('<img ', '<img class="detail-art" ') +
        '<p>' + pets[id][2] + '</p>' + (duplicate ? '<p>Duplicate hatchling · +50 gold</p>' : ''));
      break;
    }
    case 'equip':
      save.activePet = save.activePet === id ? null : id;
      persist();
      render();
      break;
  }
});
document.addEventListener('change', event => {
  const { id, value } = event.target;
  if (id === 'roster-faction' || id === 'roster-rarity') {
    if (id === 'roster-faction') rosterFaction = value;
    else rosterRarity = value;
    render();
    document.getElementById(id).focus();
    return;
  }
  if (event.target.id !== 'pet-picker' || !save.pets.includes(event.target.value)) return;
  selectedPet = event.target.value;
  render();
  document.querySelector('#pet-picker').focus();
});
setInterval(() => {
  const shop = app.querySelector('.tavern-shard-list');
  if (shop && Number(shop.dataset.day) !== tavernDay()) render();
  if (page === 'Arena' && !battle) updateArenaChestTimers();
  const status = document.querySelector('#hatch-status');
  if (status && save.hatch) {
    const update = hatchStatus();
    if (status.innerHTML !== update) status.innerHTML = update;
  }
}, 500);
window.addEventListener('storage', event => {
  if (event.key !== saveKey || !['Arena', 'Town', 'Quests'].includes(page) || battle) return;
  save = readSave(save);
  render();
});
if (save.chests?.length) {
  for (const chest of save.chests) grantChest(chest);
  save.chests = [];
  persist();
}
document.addEventListener('DOMContentLoaded', render, { once: true });
