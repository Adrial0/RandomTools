'use strict';

const art = '../guildmaster_dungeons/images/';
const tiers = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
const units = {
  guard: ['Iron Guard', 0, 'melee', 12, 3, 'classes/warrior', 'armor', 'Ironclad'],
  bow: ['Briar Archer', 0, 'ranged', 6, 4, 'classes/ranger', 'pierce', 'Splinter Shot'],
  rogue: ['Ash Knifeworker', 1, 'melee', 7, 6, 'classes/rogue', 'kill', 'Blood Rush'],
  priest: ['Candle Keeper', 1, 'ranged', 7, 2, 'classes/priest', 'heal', 'Morning Rite'],
  mage: ['Ember Adept', 2, 'ranged', 6, 5, 'classes/mage', 'deploy', 'Cinderfall'],
  thorn: ['Thorn Knight', 2, 'melee', 10, 4, 'classes/paladin', 'thorns', 'Briar Mail'],
  elder: ['Grave Oracle', 3, 'ranged', 8, 4, 'subclasses/oracle', 'death', 'Last Rites'],
  chief: ['The Oathbreaker', 4, 'melee', 13, 6, 'subclasses/warlord', 'buff', 'War Cry'],
  frost: ['Rime Scholar', 3, 'ranged', 8, 5, 'subclasses/frost-mage', 'deploy', 'Ice Shard'],
  healer: ['Dawn Templar', 4, 'melee', 14, 4, 'subclasses/templar', 'heal', 'Daybreak'],
  hunt: ['Fox Warden', 1, 'ranged', 8, 3, 'subclasses/beastmaster', 'buff', 'Hunting Call'],
  blade: ['Hollow Duelist', 2, 'melee', 8, 6, 'subclasses/duelist', 'kill', 'Riposte Stance'],
};
const pets = {
  fox: ['Briar Fox', 'briar-fox', 'Your melee recruits deploy with +1 Attack.'],
  slime: ['Moss Slime', 'moss-slime', 'All recruits deploy with +2 HP.'],
  hawk: ['Dust Hawk', 'dust-hawk', 'Your ranged recruits deploy with +1 Attack.'],
  hare: ['Thunder Hare', 'thunder-hare', 'Your hero starts battles with +10 HP.'],
  bear: ['Ironback Bear', 'ironback-bear', 'All recruits deploy with +3 HP.'],
};
const eggPools = [['fox', 'slime'], ['fox', 'hawk'], ['slime', 'hawk', 'hare'], ['hawk', 'hare', 'bear'], ['bear', 'hare']];
const eggTimes = [30, 90, 240, 600, 1200];
const chapters = [
  ['Greenwood Crossing', 'greenwood-forest', 'The Briar Company', 'guardian', ['guard','bow','rogue','hunt']],
  ['Ironpeak Pass', 'ironpeak-mountains', 'The Mountain Watch', 'warden', ['thorn','bow','blade','hunt']],
  ['The Hollow Vault', 'bone-crypt', 'The Pale Court', 'oracle', ['elder','priest','frost','rogue']],
  ['Emberfall Citadel', 'emberfall-volcano', 'The Ash Banner', 'warlord', ['chief','mage','healer','thorn']],
  ['The Last Oath', 'voidlands', 'The Riftbound', 'frost-mage', ['chief','elder','frost','healer','mage','blade']],
];

const saveKey = 'oath-ember-v1';
const starters = ['guard', 'bow', 'rogue', 'priest', 'mage', 'thorn', 'hunt', 'blade'];
const initial = {
  gold: 150, seals: 2, maxStage: 0, wins: 0, arenaWins: 0, eggs: [1,0,0,0,0],
  pets: [], activePet: null, hatch: null, team: starters.slice(),
  collection: Object.fromEntries(Object.keys(units).map(id => [id, { level: Number(starters.includes(id)), shards: 0 }])),
  chests: [],
};
let save = structuredClone(initial);
try {
  const stored = localStorage.getItem(saveKey);
  if (stored) save = JSON.parse(stored);
} catch {}
function persist() {
  try { localStorage.setItem(saveKey, JSON.stringify(save)); }
  catch { say('Progress could not be saved on this device.'); }
}

const app = document.querySelector('#app');
const nav = document.querySelector('#nav');
const dialog = document.querySelector('#dialog');
const notice = document.querySelector('#notice');
let page = 'Campaign';
let battle = null;
let arenaOpponent = null;
let arenaClient;
let arenaPending = false;
let arenaRating = null;
let toastTimeout;
const pick = array => array[Math.floor(Math.random() * array.length)];
function shuffle(ids) {
  const deck = ids.slice();
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}
const img = (key, alt = '') => '<img src="' + art + key + '.png" alt="' + alt + '">';
const name = id => units[id][0];
const rank = level => 1 + Math.floor(level / 5);
const stats = (id, level) => ({ hp: units[id][3] + level - 1, atk: units[id][4] + Math.floor((level - 1) / 2) });
const shardCost = level => level ? Math.ceil(5 + 2 * level ** 1.48) : 12;
const goldCost = level => level ? Math.ceil(12 + 5 * level ** 1.45) : 30;
const maxLevel = 75;
const abilityText = (id, level) => {
  const power = rank(level);
  return {
    armor: 'Passive · Reduce incoming attack damage by ' + power + ' (minimum 1).',
    pierce: 'On attack · Deal ' + power + ' damage to the enemy directly behind the target.',
    kill: 'On kill · Gain +' + power + ' Attack for the rest of battle.',
    heal: 'Start of turn · Heal allies in this row by ' + (power + 1) + ' HP. Once per row for this adventurer.',
    deploy: 'On deploy · Deal ' + (power + 1) + ' damage to the nearest enemy in this row, if any.',
    thorns: 'When attacked · Deal ' + power + ' damage back, even on a lethal hit.',
    death: 'On death · Heal your hero by ' + (power + 2) + ' HP.',
    buff: 'Start of turn · Give allies in this row +' + power + ' Attack this turn. Once per row for this adventurer.',
  }[units[id][6]];
};

function say(message) {
  notice.textContent = message;
  notice.className = 'toast';
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { notice.textContent = ''; }, 3500);
}
function openDialog(content) {
  dialog.innerHTML = content + '<form method="dialog"><button class="wide">Close</button></form>';
  if (!dialog.open) dialog.showModal();
}
function card(id, level, { selected = false, locked = false, extra = '' } = {}) {
  const unit = units[id];
  const numbers = stats(id, Math.max(1, level));
  return '<div class="card ' + tiers[unit[1]] + (selected ? ' selected' : '') + (locked ? ' muted-card' : '') + '">' +
    '<button class="card-face" data-act="details" data-id="' + id + '">' + img(unit[5]) + '<strong>' + name(id) +
    '</strong><small><span class="damage">⚔ ' + numbers.atk + '</span> &nbsp; <span class="life">♥ ' + numbers.hp +
    '</span> &nbsp; ' + unit[2] + '</small></button>' + extra + '</div>';
}
function details(id, deployed = null) {
  const entry = save.collection[id];
  const level = deployed?.level ?? Math.max(1, entry.level);
  const unit = units[id];
  const numbers = stats(id, level);
  const next = stats(id, level + 1);
  const milestone = Math.max(5, Math.floor(level / 5) * 5 + 5);
  const capped = level >= maxLevel;
  if (deployed) {
    openDialog(img(unit[5]).replace('<img ', '<img class="detail-art" ') +
      '<div class="eyebrow">' + tiers[unit[1]] + ' · ' + unit[2] + '</div><h2>' + name(id) +
      '</h2><p>Level ' + level + ' · ' + deployed.hp + '/' + deployed.maxHp + ' HP · ' +
      (deployed.attack + deployed.buff) + ' Attack</p><h3>' + unit[7] + '</h3><p>' + abilityText(id, level) + '</p>');
    return;
  }
  openDialog('<div class="detail-art">' + img(unit[5]).replace('<img ', '<img class="detail-art" ') +
    '</div><div class="eyebrow">' + tiers[unit[1]] + ' · ' + unit[2] + '</div><h2>' + name(id) +
    '</h2><p>' + (entry.level ? 'Level ' + level : 'Undiscovered') + ' · ' + numbers.hp + ' HP · ' + numbers.atk +
    ' Attack</p><h3>' + unit[7] + '</h3><p>' + abilityText(id, level) + '</p>' +
    (!capped && entry.level ? '<p>Next level · ' + next.hp + ' HP · ' + next.atk + ' Attack</p><p>Level ' + milestone + ' · ' + abilityText(id, milestone) + '</p>' : '') +
    '<p>' + (capped ? 'Maximum level reached' : entry.shards + '/' + shardCost(entry.level) + ' shards · ' + goldCost(entry.level) + ' gold') + '</p>' +
    (!capped ? '<p><button class="primary" data-act="upgrade" data-id="' + id + '"' +
    (entry.shards < shardCost(entry.level) || save.gold < goldCost(entry.level) ? ' disabled' : '') + '>' +
    (entry.level ? 'Level up' : 'Unlock adventurer') + '</button></p>' : ''));
}

function createSide(ids, levels, pet, heroHp) {
  const health = heroHp + (pet === 'hare' ? 10 : 0);
  const side = { ids, levels, pet, health, maxHealth: health, deck: shuffle(ids), hand: [], grid: Array(12).fill(null) };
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
  if (battle?.busy) return;
  const chapter = chapters[stage % chapters.length];
  const act = Math.floor(stage / chapters.length);
  const cpuIds = opponent?.ids ?? chapter[4];
  const cpuLevels = opponent?.levels ?? Object.fromEntries(cpuIds.map(id => [id, 1 + Math.floor(stage / 2)]));
  battle = {
    stage, mode: opponent ? 'Arena' : 'Campaign', chapter, round: 1, selected: null, busy: false,
    line: 'Choose a card, then choose an empty tile.', result: null, match: opponent?.match,
    left: createSide(save.team.slice(), Object.fromEntries(save.team.map(id => [id, save.collection[id].level])), save.activePet, 52),
    right: createSide(cpuIds, cpuLevels, opponent?.pet ?? null, opponent ? 52 : 29 + stage * 4 + act * 3),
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
function endCheck() {
  if (battle.left.health > 0 && battle.right.health > 0) return false;
  battle.result = battle.left.health <= 0 ? 'defeat' : 'victory';
  if (battle.result === 'victory') {
    save.wins++;
    if (battle.mode === 'Campaign') {
      save.maxStage = Math.max(save.maxStage, battle.stage + 1);
      save.chests.push({ stage: battle.stage, arena: false });
    }
    persist();
  }
  return true;
}
function damageUnit(side, index, damage) {
  const target = side.grid[index];
  if (!target) return false;
  target.hp -= damage;
  if (target.hp > 0) return false;
  side.grid[index] = null;
  if (units[target.id][6] === 'death') {
    side.health = Math.min(side.maxHealth, side.health + rank(target.level) + 2);
  }
  return true;
}
function deploy(side, enemy, slot, index, left) {
  const id = side.hand[slot];
  const level = side.levels[id];
  const unit = units[id];
  const base = stats(id, level);
  const hp = base.hp + (side.pet === 'slime' ? 2 : side.pet === 'bear' ? 3 : 0);
  const attack = base.atk + Number(side.pet === 'fox' && unit[2] === 'melee' || side.pet === 'hawk' && unit[2] === 'ranged');
  side.grid[index] = { id, level, hp, maxHp: hp, attack, buff: 0 };
  side.lastPlayed = id;
  refill(side, slot);
  if (unit[6] === 'deploy') {
    const target = enemyIndex(enemy, rowOf(index), left);
    if (target !== undefined) damageUnit(enemy, target, rank(level) + 1);
  }
  battle.line = name(id) + ' deploys in row ' + (rowOf(index) + 1) + '.';
}
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function attackPhase(side, defender, left) {
  const started = new Set();
  for (const unit of side.grid) {
    if (unit) unit.buff = 0;
  }
  for (const [index, unit] of side.grid.entries()) {
    if (!unit) continue;
    const ability = units[unit.id][6];
    if (!['heal', 'buff'].includes(ability)) continue;
    const key = unit.id + ':' + rowOf(index);
    if (started.has(key)) continue;
    started.add(key);
    for (const allyIndex of rowIndices(index)) {
      const ally = side.grid[allyIndex];
      if (!ally || ally === unit) continue;
      if (ability === 'heal') ally.hp = Math.min(ally.maxHp, ally.hp + rank(unit.level) + 1);
      else ally.buff += rank(unit.level);
    }
  }
  for (const [index, unit] of side.grid.entries()) {
    if (!unit) continue;
    const inFront = rowIndices(index).some(other => (left ? other > index : other < index) && side.grid[other]);
    if (units[unit.id][2] === 'melee' && inFront) continue;
    const hit = enemyIndex(defender, rowOf(index), left);
    const target = defender.grid[hit];
    let damage = unit.attack + unit.buff;
    battle.effect = { left, index, hit, row: rowOf(index), ranged: units[unit.id][2] === 'ranged', phase: 'windup' };
    battle.line = name(unit.id) + (battle.effect.ranged ? ' takes aim.' : ' lunges.');
    render();
    await delay(360);
    if (target) {
      const defense = units[target.id][6];
      if (defense === 'armor') damage = Math.max(1, damage - rank(target.level));
      const killed = damageUnit(defender, hit, damage);
      if (units[unit.id][6] === 'pierce') {
        const behind = hit + (left ? 1 : -1);
        if (rowOf(behind) === rowOf(hit)) damageUnit(defender, behind, rank(unit.level));
      }
      if (killed && units[unit.id][6] === 'kill') unit.attack += rank(unit.level);
      if (defense === 'thorns') damageUnit(side, index, rank(target.level));
    } else {
      defender.health = Math.max(0, defender.health - damage);
    }
    battle.line = name(unit.id) + ' hits ' + (target ? name(target.id) : 'the opposing hero') + ' for ' + damage + '.';
    battle.effect = { ...battle.effect, phase: 'impact', damage };
    const ended = endCheck();
    render();
    await delay(570);
    if (ended) return;
  }
}
function cpuDeploy() {
  const options = [];
  const side = battle.right;
  for (const [slot, id] of side.hand.entries()) {
    const unit = units[id];
    for (const [index, occupant] of side.grid.entries()) {
      if (occupant) continue;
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
  if (options.length) deploy(side, battle.left, options[0].slot, options[0].index, false);
}
async function playRound(index = null) {
  if (!battle || battle.busy || battle.result) return;
  if (index !== null && (battle.selected === null || battle.left.grid[index])) return;
  battle.busy = true;
  if (index !== null) deploy(battle.left, battle.right, battle.selected, index, true);
  battle.selected = null;
  render();
  await delay(360);
  await attackPhase(battle.left, battle.right, true);
  if (!battle.result) {
    battle.effect = null;
    cpuDeploy();
    render();
    await delay(420);
    await attackPhase(battle.right, battle.left, false);
  }
  if (!battle.result) {
    battle.round++;
    // Full or tightly blocked rows can otherwise produce endless matches.
    if (battle.round > 45) {
      battle.result = 'draw';
      battle.line = 'Both companies withdraw after 45 rounds.';
    } else battle.line = 'Choose a card, then choose an empty tile.';
  }
  battle.effect = null;
  if (battle.result && battle.match) await finishArena(battle);
  battle.busy = false;
  render();
}

function hero(side, left, title, portrait) {
  const effect = battle.effect;
  const hit = effect?.phase === 'impact' && effect.left !== left && effect.hit === undefined;
  return '<div class="hero' + (hit ? ' hero-hit' : '') + '">' + (hit ? '<b class="impact-number">−' + effect.damage + '</b>' : '') +
    img('subclasses/' + portrait) + '<div>' + title + '</div><div class="hp"><i style="width:' +
    Math.max(0, side.health / side.maxHealth * 100) + '%"></i><span>' + side.health + ' / ' + side.maxHealth + '</span></div>' +
    (side.pet ? '<small>' + pets[side.pet][0] + '</small>' : '') + '</div>';
}
function battlefield() {
  const b = battle;
  let tiles = '';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 6; col++) {
      const left = col < 3;
      const side = left ? b.left : b.right;
      const index = row * 3 + col % 3;
      const unit = side.grid[index];
      const active = left && !unit && b.selected !== null && !b.result && !b.busy;
      const effect = b.effect;
      const attacking = effect?.phase === 'windup' && effect.left === left && effect.index === index;
      const struck = effect?.phase === 'impact' && effect.left !== left && effect.hit === index;
      const classes = 'tile' + (left ? '' : ' enemy') + (active ? ' valid' : '') +
        (attacking ? ' strike ' + (effect.ranged ? 'ranged-strike' : 'melee-strike') : '') + (struck ? ' hurt' : '');
      const label = (left ? 'Ally' : 'Enemy') + ' row ' + (row + 1) + ', column ' + (col % 3 + 1) +
        (unit ? ', ' + name(unit.id) + ', ' + unit.hp + ' HP' : ', empty');
      const content = (unit ? img(units[unit.id][5]) + '<span class="numbers"><b class="damage">' +
        (unit.attack + unit.buff) + '</b><b class="life">' + unit.hp + '</b></span>' : '') +
        (struck ? '<b class="impact-number">−' + effect.damage + '</b>' : '');
      tiles += active ? '<button class="' + classes + '" data-act="deploy" data-id="' + index + '" aria-label="' + label +
        '">' + content + '</button>' : left && unit ? '<button class="' + classes +
        '" data-act="inspect" data-id="' + index + '" aria-label="Inspect ' + label + '">' + content + '</button>' :
        '<div class="' + classes + '" title="' + label + '">' + content + '</div>';
    }
  }
  return '<div class="battlefield" style="--scene:url(' + art + 'backgrounds/' + b.chapter[1] + '.png)">' +
    '<div class="round">Round ' + b.round + (b.busy ? ' · Combat' : ' · Deployment') + '</div><div class="field">' +
    hero(b.left, true, 'Your Hero', 'crusader') + '<div class="board">' + tiles + '</div>' +
    hero(b.right, false, b.mode === 'Arena' ? 'Arena Challenger' : b.chapter[2], b.chapter[3]) +
    '</div><div class="battletext">' + b.line + '</div></div>';
}

function battleScreen() {
  const b = battle;
  const arena = b.mode === 'Arena';
  const hand = b.left.hand.map((id, slot) => card(id, b.left.levels[id], { selected: b.selected === slot,
    extra: '<div class="card-actions"><button data-act="select" data-id="' + slot + '"' +
    (b.busy || b.result ? ' disabled' : '') + '>' + (b.selected === slot ? 'Selected' : 'Deploy') + '</button></div>',
  })).join('');
  const stageList = chapters.map(([title], index) => {
    const stage = Math.floor(b.stage / chapters.length) * chapters.length + index;
    return '<button data-act="stage" data-id="' + stage + '" class="' + (stage === b.stage ? 'stage-active' : '') + '"' +
      (stage > save.maxStage || b.busy ? ' disabled' : '') + '>' + (index + 1) + '. ' + title + '</button>';
  }).join('');
  return '<div class="heading"><div><div class="eyebrow">' + (arena ? 'Arena matchup' : 'Campaign · Act ' +
    (Math.floor(b.stage / chapters.length) + 1) + ' · Stage ' + (b.stage % chapters.length + 1)) +
    '</div><h1>' + (arena ? 'Challenge Battle' : b.chapter[0]) + '</h1></div><button data-act="' +
    (arena ? 'leave-arena' : 'retry') + '"' + (b.busy ? ' disabled' : '') + '>' +
    (arena ? 'Back to Arena' : 'Restart') + '</button></div>' + battlefield() +
    '<div class="dock"><section class="panel"><div class="row"><strong>Deployment hand</strong>' +
    (!b.result && !b.busy ? '<button data-act="pass">Pass round</button>' : '') + '</div>' +
    (b.result && !b.busy ? '<div class="result"><h2>' + ({victory:'Victory', defeat:'Defeat', draw:'Draw'})[b.result] +
      '</h2><p>' + (b.result === 'victory' ? (b.arenaReward === false ? 'The battle ended before the server confirmed your reward.' :
        'A victory chest has been added to your vault.') : 'Change your party or try another battle.') +
      '</p><div class="compact">' + (b.result === 'victory' ? '<button class="primary" data-act="vault">Open vault</button> ' : '') +
      (b.result === 'victory' && !arena ? '<button data-act="stage" data-id="' + (b.stage + 1) + '">Next stage</button>' :
      arena ? '<button data-act="leave-arena">Find another opponent</button>' : '<button data-act="retry">Rematch</button>') +
      (b.arenaReport ? '<p>' + b.arenaReport + '</p>' : '') + '</div></div>' : '<div class="hand">' + hand + '</div>') +
    '</section><aside class="panel">' + (arena ? '<h2>Arena</h2><p>Opponent rating ' + arenaOpponent.rating +
      '. Their defense is controlled by the game.</p>' :
    '<h2>Campaign trail</h2><div class="list">' + stageList + '</div>') + '</aside></div>';
}
function collectionScreen() {
  return '<div class="heading"><div><h1>Adventurers</h1><p>' + save.team.length +
    ' / 8 in your party. Party changes apply to your next fight.</p></div></div><div class="cards">' +
    Object.keys(units).map(id => {
      const entry = save.collection[id];
      const inParty = save.team.includes(id);
      return card(id, entry.level, { locked: !entry.level, extra: '<small>' + (entry.level ? 'Lv. ' + entry.level : 'Locked') +
        ' · ' + entry.shards + (entry.level >= maxLevel ? '' : '/' + shardCost(entry.level)) +
        ' shards</small>' + (entry.level ? '<div class="card-actions"><button data-act="party" data-id="' + id + '">' +
        (inParty ? 'Remove' : 'Add') + '</button></div>' : '') });
    }).join('') + '</div>';
}
function drawUnit() {
  const roll = Math.random() * 100;
  const tier = roll < 48 ? 0 : roll < 75 ? 1 : roll < 91 ? 2 : roll < 98 ? 3 : 4;
  return pick(Object.keys(units).filter(id => units[id][1] === tier));
}
function collectChest() {
  const chest = save.chests.shift();
  if (!chest) return;
  const gold = 24 + chest.stage * 5 + (chest.arena ? 10 : 0);
  const rewards = {};
  for (let count = 0; count < 3; count++) {
    const id = drawUnit();
    const amount = 2 + Math.floor(Math.random() * 4) + Math.floor(chest.stage / 3);
    save.collection[id].shards += amount;
    rewards[id] = (rewards[id] ?? 0) + amount;
  }
  const roll = Math.random();
  const egg = roll < .15 ? 0 : roll < .24 ? 1 : roll < .29 ? 2 : roll < .32 ? 3 : roll < .33 ? 4 : null;
  if (egg !== null) save.eggs[egg]++;
  save.gold += gold;
  save.seals += chest.arena ? 2 : 1;
  persist();
  render();
  openDialog('<h2>Victory chest</h2><p>+' + gold + ' gold · +' + (chest.arena ? 2 : 1) +
    ' recruitment seals</p>' + Object.entries(rewards).map(([id, amount]) => '<p>+' + amount + ' ' + name(id) +
    ' shards</p>').join('') + (egg !== null ? '<p>+' + tiers[egg] + ' egg</p>' : ''));
}
function recruit() {
  if (save.seals < 3) return;
  save.seals -= 3;
  const id = drawUnit();
  const entry = save.collection[id];
  const reward = entry.level ? '+8 ' + name(id) + ' shards' : name(id) + ' joins your roster';
  if (entry.level) entry.shards += 8;
  else entry.level = 1;
  persist();
  render();
  openDialog('<h2>' + reward + '</h2>' + card(id, entry.level));
}
function vaultScreen() {
  return '<h1>Vault</h1><div class="subgrid"><section class="panel"><h2>Victory chests</h2><p>' +
    save.chests.length + ' ready to open. Chests contain gold, adventurer shards, a recruitment seal, and a chance at an egg.</p>' +
    '<button class="primary" data-act="chest"' + (save.chests.length ? '' : ' disabled') +
    '>Open chest</button></section><section class="panel"><h2>Recruitment</h2><p>Spend 3 seals to recruit an adventurer. Duplicate recruits give 8 shards.</p>' +
    '<p class="hint">Common 48% · Uncommon 27% · Rare 16% · Epic 7% · Legendary 2%</p><button class="primary" data-act="recruit"' +
    (save.seals < 3 ? ' disabled' : '') + '>Recruit · 3 seals</button></section></div>';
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
  return '<h1>Hatchery</h1><div class="subgrid"><section class="panel"><h2>Incubator</h2><div id="hatch-status">' +
    hatchStatus() + '</div><div class="list">' + save.eggs.map((count, tier) => '<button data-act="incubate" data-id="' + tier + '"' +
    (!count || save.hatch ? ' disabled' : '') + '>' + tiers[tier] + ' egg ×' + count + ' · ' + hatchTime(eggTimes[tier]) +
    '</button>').join('') + '</div></section><section class="panel"><h2>Companions</h2><p>One companion can support your party in each battle.</p>' +
    (save.pets.length ? '<div class="list">' + save.pets.map(id => '<div class="panel row"><div>' +
    img('enemies/' + pets[id][1]).replace('<img ', '<img width="48" height="48" ') +
    '<strong>' + pets[id][0] + '</strong><p>' + pets[id][2] + '</p></div><button data-act="equip" data-id="' + id +
    '">' + (save.activePet === id ? 'Unequip' : 'Equip') + '</button></div>').join('') + '</div>' :
    '<p>Hatch your first egg to meet a companion.</p>') + '</section></div>';
}
function arenaScreen() {
  return '<div class="heading"><div><div class="eyebrow">Online beta</div><h1>Arena</h1></div></div>' +
    '<section class="panel"><h2>' + (arenaRating === null ? 'Rated matchmaking' : 'Rating ' + arenaRating) +
    '</h2><p>Fight a player near your rating. Entering matchmaking also makes your current party available as a defense.</p>' +
    '<button class="primary" data-act="fight"' + (arenaPending ? ' disabled' : '') + '>' +
    (arenaPending ? 'Finding an opponent…' : 'Fight') + '</button></section>';
}
async function arenaRpc(name, parameters) {
  if (!arenaClient) {
    if (!globalThis.supabase) throw new Error('Arena client is unavailable.');
    const response = await fetch('../guildmaster/data/online.json');
    if (!response.ok) throw new Error('Arena configuration is unavailable.');
    const settings = await response.json();
    if (!settings.enabled) throw new Error('Online Arena is unavailable.');
    arenaClient = globalThis.supabase.createClient(settings.supabaseUrl, settings.publishableKey, {
      auth: { storageKey: 'oath-and-ember-arena-session', detectSessionInUrl: false },
    });
  }
  const session = await arenaClient.auth.getSession();
  if (session.error) throw session.error;
  if (!session.data.session) {
    const signIn = await arenaClient.auth.signInAnonymously();
    if (signIn.error) throw signIn.error;
  }
  const { data, error } = await arenaClient.rpc(name, parameters);
  if (error?.code === 'PGRST202') throw new Error('Oath & Ember’s arena database is awaiting deployment.');
  if (error) throw error;
  return data;
}
async function findMatch() {
  if (arenaPending) return;
  arenaPending = true;
  render();
  try {
    const roster = {
      ids: save.team, levels: Object.fromEntries(save.team.map(id => [id, save.collection[id].level])), pet: save.activePet,
    };
    const result = await arenaRpc('oath_find_match', { roster });
    arenaRating = result.rating;
    if (!result.opponent) {
      say('No players near your rating yet. Your defense is available for other players to challenge.');
    } else if (page === 'Arena') {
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
    arenaRating = report.rating;
    completed.arenaReport = 'Rating ' + report.rating + ' (' + (report.change >= 0 ? '+' : '') + report.change + ')';
    if (completed.result === 'victory') {
      completed.arenaReward = true;
      save.arenaWins++;
      save.chests.push({ stage: 0, arena: true });
      persist();
    }
  } catch (error) {
    completed.arenaReport = 'Arena result could not be recorded.';
    say(error.message || completed.arenaReport);
  }
}
function render() {
  nav.innerHTML = ['Campaign', 'Adventurers', 'Vault', 'Hatchery', 'Arena'].map(label => '<button data-act="page" data-id="' +
    label + '" class="' + (label === page ? 'active' : '') + '"' + (battle?.busy ? ' disabled' : '') + '>' + label +
    (label === 'Vault' && save.chests.length ? ' (' + save.chests.length + ')' : '') + '</button>').join('');
  document.querySelector('#wallet').textContent = save.gold + ' gold · ' + save.seals + ' seals';
  if (page === 'Campaign' || page === 'Arena' && battle?.mode === 'Arena') app.innerHTML = battleScreen();
  else if (page === 'Adventurers') app.innerHTML = collectionScreen();
  else if (page === 'Vault') app.innerHTML = vaultScreen();
  else if (page === 'Hatchery') app.innerHTML = hatchScreen();
  else app.innerHTML = arenaScreen();
}
function navigate(to) {
  if (battle?.busy) return;
  page = to;
  if (to === 'Campaign' && battle?.mode !== 'Campaign') start(save.maxStage);
  else render();
}
document.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button || button.disabled) return;
  const { act, id } = button.dataset;
  const number = Number(id);
  switch (act) {
    case 'page': navigate(id); break;
    case 'vault': navigate('Vault'); break;
    case 'retry': start(battle.stage, battle.mode === 'Arena' ? arenaOpponent : null); break;
    case 'stage': if (number <= save.maxStage) start(number); break;
    case 'select': battle.selected = battle.selected === number ? null : number; render(); break;
    case 'deploy': void playRound(number); break;
    case 'pass': void playRound(); break;
    case 'details': details(id); break;
    case 'inspect': {
      const deployed = battle?.left.grid[number];
      if (deployed) details(deployed.id, deployed);
      break;
    }
    case 'chest': collectChest(); break;
    case 'recruit': recruit(); break;
    case 'fight': void findMatch(); break;
    case 'leave-arena': battle = null; render(); break;
    case 'party':
      if (save.team.includes(id)) {
        if (save.team.length === 1) return say('Keep at least one adventurer in the party.');
        save.team = save.team.filter(member => member !== id);
      } else {
        if (save.team.length >= 8) return say('Your party already has eight adventurers.');
        save.team.push(id);
      }
      persist();
      render();
      break;
    case 'upgrade': {
      const entry = save.collection[id];
      const cost = shardCost(entry.level);
      const gold = goldCost(entry.level);
      if (entry.level >= maxLevel || entry.shards < cost || save.gold < gold) return;
      entry.shards -= cost;
      save.gold -= gold;
      entry.level++;
      persist();
      render();
      details(id);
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
setInterval(() => {
  const status = document.querySelector('#hatch-status');
  if (status && save.hatch) {
    const update = hatchStatus();
    if (status.innerHTML !== update) status.innerHTML = update;
  }
}, 500);
start(save.maxStage);
