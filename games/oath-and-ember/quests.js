let campaignTrophiesOpen = false;
const questPeriods = {
  Daily: { step: 20, tasks: [
    ['wins-one', 'Win {n} battle', 'wins', 1, 20, 'Campaign'],
    ['wins-three', 'Win {n} battles', 'wins', 3, 40, 'Campaign'],
    ['wins-five', 'Win {n} battles', 'wins', 5, 40, 'Campaign'],
    ['arena', 'Win {n} Arena battle', 'arena', 1, 20, 'Arena', 29],
    ['guild', 'Complete {n} Guild Expedition', null, 1, 20, null, 23],
  ] },
  Weekly: { step: 36, tasks: [
    ['wins', 'Win {n} battles', 'wins', 15, 60, 'Campaign'],
    ['campaign', 'Win {n} Campaign battles', 'campaign', 10, 60, 'Campaign'],
    ['arena', 'Win {n} Arena battles', 'arena', 5, 60, 'Arena'],
    ['arena-league', 'Win {n} Arena battles', 'arena', 12, 36, 'Arena', 25],
    ['raid', 'Complete {n} Guild Raid', null, 1, 36, null, 20],
  ] },
  Monthly: { step: 44, tasks: [
    ['wins', 'Win {n} battles', 'wins', 60, 80, 'Campaign'],
    ['campaign', 'Win {n} Campaign battles', 'campaign', 40, 70, 'Campaign'],
    ['arena', 'Win {n} Arena battles', 'arena', 20, 70, 'Arena'],
    ['arena-league', 'Win {n} Arena battles', 'arena', 40, 44, 'Arena', 20],
    ['raid', 'Complete {n} Guild Raids', null, 5, 44, null, 20],
  ] },
};
const lifetimeQuests = {
  Epic: [
    ['campaign', 'Clear {n} Campaign levels', 3, 3, 4, 'Campaign', 'campaign-quest'],
    ['arena', 'Win {n} Arena battles', 1, 5, 3, 'Arena', 'arena-quest'],
    ['upgrades', 'Upgrade adventurers {n} times', 10, 15, 15, 'Roster'],
    ['league', 'Reach League {n}', 5, 1, 10, 'Arena'],
  ],
  Legendary: [
    ['chests', 'Open {n} chests', 30, 30, 50, 'Arena'],
    ['arena', 'Win {n} Arena battles', 50, 50, 60, 'Arena'],
    ['upgrades', 'Upgrade adventurers {n} times', 100, 100, 75, 'Roster'],
    ['wins', 'Win {n} battles', 150, 150, 75, 'Campaign'],
  ],
};
const campaignTrophies = [
  [1, { gold: 200 }, { gold: 1500 }],
  [5, { chest: 0 }, { chest: 2 }],
  [10, { gems: 5 }, { gems: 50 }],
  [20, { gold: 600 }, { gold: 3500 }],
  [30, { chest: 1 }, { chest: 3 }],
  [40, { gems: 15 }, { gems: 100 }],
  [50, { chest: 2 }, { chest: 4 }],
];

function questWindow(tab, now = new Date()) {
  const start = new Date(now.getFullYear(), now.getMonth(), tab === 'Monthly' ? 1 : now.getDate());
  if (tab === 'Weekly') start.setDate(start.getDate() - (start.getDay() + 6) % 7);
  const end = new Date(start);
  if (tab === 'Monthly') end.setMonth(end.getMonth() + 1);
  else end.setDate(end.getDate() + (tab === 'Weekly' ? 7 : 1));
  return { key: start.toLocaleDateString('sv-SE'), end };
}
function questProgress(tab, now = new Date()) {
  const { key } = questWindow(tab, now);
  const saved = save.questBook?.periods[tab];
  if (saved?.key === key) return saved;
  const legacyWins = tab === 'Daily' && save.dailyGemQuest.date === key ? save.dailyGemQuest.wins : 0;
  return { key, wins: legacyWins, campaign: 0, arena: 0, points: 0, tasks: [], chests: [] };
}
function questSeason(now = new Date()) {
  const { key } = questWindow('Monthly', now);
  const saved = save.questBook?.season;
  return saved?.key === key ? saved : { key, points: 0, claims: [] };
}
function questBook() {
  return save.questBook ??= { periods: {}, season: null };
}
function recordQuestWin(mode, now = new Date()) {
  for (const tab of Object.keys(questPeriods)) {
    const progress = questProgress(tab, now);
    progress.wins++;
    progress[mode]++;
    questBook().periods[tab] = progress;
  }
}
function questTasks(tab, now) {
  if (questPeriods[tab]) {
    const progress = questProgress(tab, now);
    return questPeriods[tab].tasks.map(([id, label, metric, goal, points, destination, league]) => ({
      id, label: label.replace('{n}', goal), goal, progress: progress[metric] ?? 0,
      points, destination, league, claimed: progress.tasks.includes(id),
    }));
  }
  const totals = {
    campaign: save.campaignProgress.reduce((sum, count) => sum + count, 0),
    arena: save.arenaWins, league: 30 - save.bestLeague, wins: save.wins, chests: save.chestsOpened,
    upgrades: Object.values(save.collection).reduce((sum, entry) => sum + Math.max(0, entry.level - 1), 0),
  };
  return lifetimeQuests[tab].map(([id, label, first, step, gems, destination, legacy]) => {
    const claimed = save.gemClaims.filter(key => key.startsWith(tab + ':' + id + ':')).length +
      Number(Boolean(legacy && save.gemClaims.includes(legacy)));
    const goal = id === 'league' ? Math.min(29, first + step * claimed) : first + step * claimed;
    const capped = id === 'league' && first + step * claimed > 29;
    return { id, label: label.replace('{n}', id === 'league' ? 30 - goal : goal), goal,
      progress: totals[id], gems: Math.ceil(gems * 1.15), destination, claimed: capped, receipt: tab + ':' + id + ':' + goal };
  });
}
function seasonalTrophies(now) {
  const { end } = questWindow('Monthly', now);
  const dailyMaximum = new Date(end.getFullYear(), end.getMonth(), 0).getDate() * 100;
  const themes = ['Ember', 'Frost', 'Briar'];
  const rotation = (now.getFullYear() * 12 + now.getMonth()) % themes.length;
  const rewards = [
    { chest: 2 }, { gold: 500 }, { gems: 25 }, { rarity: 2, shards: 25 },
    { gold: 1000 }, { chest: 3 }, { gems: 40 }, { rarity: 2, shards: 40 },
    { gold: 1250 }, { rarity: 3, shards: 10 }, { gems: 60 }, { gold: 1500 },
    { chest: 3 }, { gems: 75 }, { gold: 2000 }, { rarity: 3, shards: 15 }, { rarity: 4, shards: 5 },
  ];
  const bonuses = [350, 475, 600, 750, 900];
  const track = rewards.map((free, index) => {
    const goal = index < 12 ? (index + 1) * 250 : dailyMaximum + bonuses[index - 12];
    const premium = free.gold ? { gold: free.gold * 5 } : free.gems ? { gems: free.gems * 3 } :
      free.shards ? { rarity: free.rarity, shards: free.shards * 3 } : { chest: free.chest + 1 };
    return [goal, free, premium];
  });
  return { name: themes[rotation] + ' Pass', tiers: track };
}
function seasonMedalKey(season) {
  return season.key.slice(0, 7);
}
function awardSeasonMedal(season, rotation) {
  const medal = seasonMedalKey(season);
  if (season.points < rotation.tiers.at(-1)[0] || save.seasonMedals?.[medal]) return false;
  (save.seasonMedals ??= {})[medal] = rotation.name;
  return true;
}
function questChest(tier, title) {
  // A quest chest can pull from the highest eligible rarity up to its advertised tier.
  while (tier > 0 && !Object.keys(units).some(id => units[id][1] === tier && availableAdventurer(id))) tier--;
  return { ...grantChest({ stage: 0, arena: false, rarity: tier }), title };
}
function claimTrackReward(reward, title) {
  if (reward.shards) {
    const id = drawUnit(tiers.map((_, tier) => Number(tier === reward.rarity)));
    return { title, rewards: { [id]: grantShards(id, reward.shards) }, gold: 0, gems: 0 };
  }
  if (reward.chest !== undefined) return questChest(reward.chest, title);
  const { gold = 0, gems = 0 } = reward;
  save.gold += gold;
  save.gems += gems;
  return { title, gold, gems, rewards: {} };
}
async function claimQuestProgress(action, id, period, key) {
  const result = await withRewardSave(() => {
    const now = new Date();
    if (period === 'Campaign' ? page !== 'Campaign' || !campaignTrophiesOpen :
        page !== 'Quests' || questTab !== period) return null;
    let reward;
    if (action === 'quest-task') {
      if (questPeriods[period] && questWindow(period, now).key !== key) return null;
      const task = questTasks(period, now).find(item => item.id === id);
      if (!task || task.claimed || !task.destination || task.progress < task.goal || save.bestLeague > (task.league ?? 30)) return null;
      if (questPeriods[period]) {
        const progress = questProgress(period, now);
        progress.tasks.push(id);
        const gained = Math.min(task.points, questPeriods[period].step * 5 - progress.points);
        progress.points += gained;
        questBook().periods[period] = progress;
        const season = questSeason(now);
        season.points += gained;
        questBook().season = season;
        const rotation = seasonalTrophies(now);
        reward = awardSeasonMedal(season, rotation) ? rotation.name + ' medal earned.' : gained + ' quest points earned.';
      } else {
        save.gemClaims.push(task.receipt);
        save.gems += task.gems;
        reward = task.gems + ' gems earned.';
      }
    } else if (action === 'quest-chest' && questPeriods[period]) {
      const progress = questProgress(period, now);
      const index = Number(id);
      if (progress.key !== key || !Number.isInteger(index) || index < 0 || index >= 5 ||
          progress.chests.includes(index) || progress.points < (index + 1) * questPeriods[period].step) return null;
      progress.chests.push(index);
      questBook().periods[period] = progress;
      reward = questChest(index === 4 ? (period === 'Daily' ? 1 : 2) : 0, period + ' quest chest');
      if (index === 4) {
        const bonus = { Daily: 2, Weekly: 5, Monthly: 10 }[period];
        save.gems += bonus;
        reward.gems = (reward.gems ?? 0) + bonus;
      }
    } else if (action === 'campaign-trophy' && period === 'Campaign') {
      const milestone = campaignTrophies.find(([goal]) => goal === Number(id));
      const receipt = 'campaign-trophy:' + milestone?.[0];
      if (!milestone || save.gemClaims.includes(receipt) ||
          save.campaignProgress.reduce((sum, count) => sum + count, 0) < milestone[0]) return null;
      save.gemClaims.push(receipt);
      reward = claimTrackReward(milestone[1], 'Campaign trophy');
    } else if (action === 'season-medal' && period === 'Season') {
      const season = questSeason(now);
      const rotation = seasonalTrophies(now);
      if (season.key !== key || !awardSeasonMedal(season, rotation)) return null;
      reward = rotation.name + ' medal earned.';
    } else if (action === 'season-trophy' && period === 'Season') {
      const season = questSeason(now);
      const milestone = seasonalTrophies(now).tiers.find(([goal]) => goal === Number(id));
      const receipt = String(milestone?.[0]);
      if (season.key !== key || !milestone || season.points < milestone[0] || season.claims.includes(receipt)) return null;
      season.claims.push(receipt);
      questBook().season = season;
      reward = claimTrackReward(milestone[1], 'Season reward');
    } else return null;
    persist();
    return reward;
  });
  if (page !== 'Quests' && !(page === 'Campaign' && campaignTrophiesOpen)) return;
  render();
  if (typeof result === 'string') say(result);
  else if (result) {
    revealedQuestReward = result;
    showChest(result, true);
  }
}

function questTime(end, now = new Date()) {
  const seconds = Math.max(0, Math.ceil((end - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  if (days) return days + 'd ' + hours + 'h';
  return [hours, Math.floor(seconds / 60) % 60, seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
}
function questCountdown(tab, now) {
  const { end } = questWindow(tab, now);
  return '<time data-quest-end="' + end.getTime() + '" aria-label="Time until reset">' + questTime(end, now) + '</time>';
}
function questMeter(value, max, label) {
  return '<div class="quest-meter"><progress aria-label="' + label + '" value="' + Math.min(value, max) +
    '" max="' + max + '"></progress><span>' + Math.min(value, max) + ' / ' + max + '</span></div>';
}
function questButton(action, id, key, label, disabled = false, classes = '') {
  return '<button data-act="' + action + '" data-id="' + id + '"' + (classes ? ' class="' + classes + '"' : '') +
    (key ? ' data-period-key="' + key + '"' : '') +
    (disabled ? ' disabled' : '') + '>' + label + '</button>';
}
function questTaskScreen(tab, now) {
  const config = questPeriods[tab];
  const progress = config && questProgress(tab, now);
  const full = config && progress.points >= config.step * 5;
  const track = config ? '<section class="quest-chest-track">' +
    questMeter(progress.points, config.step * 5, 'Quest points') + '<div class="quest-milestones">' +
    Array.from({ length: 5 }, (_, index) => {
      const goal = (index + 1) * config.step;
      const opened = progress.chests.includes(index);
      const ready = progress.points >= goal;
      return questButton('quest-chest', index, progress.key, '<img src="victory-chest.webp" alt=""><b>' +
        goal + '</b><small>' + (opened ? '✓ Opened' : ready ? 'Open' : 'Locked') + '</small>', opened || !ready);
    }).join('') + '</div></section>' : '';
  const rows = questTasks(tab, now).map(task => {
    const locked = save.bestLeague > (task.league ?? 30);
    const action = task.claimed ? '<small>' + (config ? 'Claimed' : 'Complete') + '</small>' :
      locked ? '<small>🔒 League ' + task.league + '</small>' :
      !task.destination ? '<small>Coming soon</small>' :
      full ? '<small>Track complete</small>' :
      task.progress >= task.goal ? questButton('quest-task', task.id, progress?.key, 'Claim') :
      '<button data-act="page" data-id="' + task.destination + '">Go</button>';
    return '<article class="quest-row"><div><strong>' + task.label + '</strong>' +
      questMeter(task.progress, task.goal, task.label) + '</div><b>' +
      (config ? task.points + ' pts' : currencyIcon('gems', 'Gems') + ' ' + task.gems) + '</b>' + action + '</article>';
  }).join('');
  return track + '<div class="social-list quest-tasks">' + rows + '</div>';
}
function trophyCard(reward, action, goal, key, ready, claimed, premium) {
  const tier = reward.chest ?? reward.rarity;
  const chest = tier !== undefined;
  const label = reward.shards ? reward.shards + ' ' + tiers[tier] + ' shards' : chest ? tiers[tier] + ' chest' : reward.gold ? reward.gold.toLocaleString() + ' gold' : reward.gems + ' gems';
  const status = premium ? '🔒 Premium' : claimed ? '✓ Claimed' : ready ? 'Claim' : 'Locked';
  const category = chest ? tiers[tier].toLowerCase() : reward.gold ? 'gold' : 'gems';
  const classes = ['trophy-reward', 'reward-' + category, claimed ? 'claimed' : ready ? 'claimable' : 'locked'].join(' ');
  return questButton(action, goal, key,
    (chest ? '<img class="trophy-chest ' + tiers[tier] + '" src="victory-chest.webp" alt="" draggable="false">' :
      currencyIcon(reward.gold ? 'gold' : 'gems')) +
    '<b>' + label + '</b><small>' + status + '</small>', premium || claimed || !ready, classes);
}
function campaignTrackFill(cleared, track = campaignTrophies, extra = 0) {
  const nextIndex = track.findIndex(([goal]) => goal > cleared);
  if (nextIndex < 0) return 100;
  const next = track[nextIndex][0];
  const previous = nextIndex ? track[nextIndex - 1][0] : 0;
  const from = nextIndex ? nextIndex - .5 : 0;
  const to = nextIndex + .5;
  return 100 * (from + (to - from) * (cleared - previous) / (next - previous)) / (track.length + extra);
}
function campaignTrophyScreen() {
  const cleared = save.campaignProgress.reduce((sum, count) => sum + count, 0);
  const max = campaignTrophies.at(-1)[0];
  const columns = campaignTrophies.map(([goal, free, premium]) => '<div class="trophy-column">' +
    trophyCard(premium, 'campaign-trophy', goal, '', false, false, true) +
    '<span class="trophy-step' + (cleared >= goal ? ' reached' : '') + '">' + goal + '</span>' +
    trophyCard(free, 'campaign-trophy', goal, '', cleared >= goal, save.gemClaims.includes('campaign-trophy:' + goal), false) +
    '</div>').join('');
  return '<section class="pass-screen campaign-pass"><div class="campaign-pass-heading"><button data-act="campaign-trophies">‹ World map</button>' +
    '<div><h1>Campaign Trophies</h1><p>' + cleared + ' / ' + max + ' levels cleared</p></div></div>' +
    '<div class="trophy-board"><div class="trophy-lane-labels"><b><i aria-hidden="true">✦</i>Premium<small>Unavailable</small></b>' +
    '<span aria-hidden="true"></span><b><i aria-hidden="true">⬟</i>Free</b></div>' +
    '<div class="trophy-strip" tabindex="0" role="region" aria-label="Campaign trophy track"><div class="campaign-track">' +
    '<div class="campaign-progress-rail" role="progressbar" aria-label="Campaign levels cleared" aria-valuemin="0" aria-valuenow="' +
    Math.min(cleared, max) + '" aria-valuemax="' + max + '"><i style="width:' + campaignTrackFill(cleared) + '%"></i></div>' +
    columns + '</div></div></div></section>';
}
function seasonTrophyScreen(now) {
  const season = questSeason(now);
  const rotation = seasonalTrophies(now);
  const next = rotation.tiers.find(([goal]) => goal > season.points)?.[0] ?? rotation.tiers.at(-1)[0];
  const complete = season.points >= rotation.tiers.at(-1)[0];
  const medal = Boolean(save.seasonMedals?.[seasonMedalKey(season)]);
  const columns = rotation.tiers.map(([goal, free, premium]) => '<div class="trophy-column">' +
    trophyCard(premium, 'season-trophy', goal, season.key, false, false, true) +
    '<span class="trophy-step' + (season.points >= goal ? ' reached' : '') + '">' + goal + '</span>' +
    trophyCard(free, 'season-trophy', goal, season.key, season.points >= goal, season.claims.includes(String(goal)), false) +
    '</div>').join('');
  return '<section class="pass-screen campaign-pass season-pass"><div class="row"><h2>' + rotation.name + '</h2>' +
    questCountdown('Monthly', now) + '</div><p>Earn season points from Daily, Weekly, and Monthly quests.</p>' +
    questMeter(season.points, next, 'Season points') +
    '<div class="trophy-board"><div class="trophy-lane-labels"><b><i>✦</i>Premium<small>Unavailable</small></b>' +
    '<span></span><b><i>⬟</i>Free</b></div><div class="trophy-strip" tabindex="0" aria-label="Season reward track">' +
    '<div class="campaign-track"><div class="campaign-progress-rail"><i style="width:' +
    campaignTrackFill(season.points, rotation.tiers, 1) + '%"></i></div>' +
    columns + '<div class="trophy-column medal-column"><span></span><span class="trophy-step' +
    (complete ? ' reached' : '') + '">Final</span>' + questButton('season-medal', 'medal', season.key,
      '<span class="season-medal" aria-hidden="true">✦</span><b>Season medal</b><small>' +
      (medal ? '✓ Earned' : complete ? 'Claim' : 'Locked') + '</small>', !complete || medal) + '</div></div></div></div></section>';
}
const questAlertAttributes = ' class="quest-alert" aria-description="Reward available"';
const questTabs = [['Daily', '☀'], ['Weekly', '◐'], ['Monthly', '☾'], ['Epic', '✦'], ['Legendary', '♛'],
    ['Season', '◆', 'Season Pass'], ['League', '⬡']];
function hasQuestReward(tab, now) {
  if (tab === 'League') return save.leagueRewards.length > 0;
  if (tab === 'Season') {
    const season = questSeason(now);
    const track = seasonalTrophies(now).tiers;
    return track.some(([goal]) => season.points >= goal && !season.claims.includes(String(goal))) ||
      (season.points >= track.at(-1)[0] && !save.seasonMedals?.[seasonMedalKey(season)]);
  }
  if (questPeriods[tab]) {
    const progress = questProgress(tab, now);
    const earned = Math.min(5, Math.floor(progress.points / questPeriods[tab].step));
    for (let i = 0; i < earned; i++) {
      if (!progress.chests.includes(i)) return true;
    }
    if (earned === 5) return false;
  }
  return questTasks(tab, now).some(task => !task.claimed && task.destination &&
    save.bestLeague <= (task.league ?? 30) && task.progress >= task.goal);
}
function questScreen() {
  const now = new Date();
  const sidebar = questTabs.map(([tab, icon, label = tab]) => '<button data-act="quest-tab" data-id="' + tab + '"' +
    (hasQuestReward(tab, now) ? questAlertAttributes : '') +
    (tab === questTab ? ' aria-current="page"' : '') + '><span aria-hidden="true">' + icon +
    '</span><span>' + label + (questPeriods[tab] ? questCountdown(tab, now) : '') + '</span></button>').join('');
  const content = questTab === 'League' ? leagueQuestScreen() :
    questTab === 'Season' ? seasonTrophyScreen(now) : questTaskScreen(questTab, now);
  return '<section class="quest-journal"><aside><button data-act="page" data-id="Town">‹ Town</button>' +
    '<h1>Quests</h1><nav aria-label="Quest categories">' + sidebar + '</nav></aside>' +
    '<div class="quest-journal-content">' + content + '</div></section>';
}
let nextQuestReset = questWindow('Daily').end.getTime();
setInterval(() => {
  if (Date.now() >= nextQuestReset) {
    nextQuestReset = questWindow('Daily').end.getTime();
    if (page === 'Town' && !battle) render();
  }
  if (page !== 'Quests') return;
  const now = new Date();
  for (const timer of app.querySelectorAll('[data-quest-end]')) {
    const end = Number(timer.dataset.questEnd);
    if (end <= now.getTime()) {
      render();
      return;
    }
    timer.textContent = questTime(end, now);
  }
}, 1000);

let trophyDrag;
let suppressTrophyClick = false;
app.addEventListener('pointerdown', event => {
  const strip = event.target.closest('.trophy-strip');
  if (!strip || event.pointerType !== 'mouse' || event.button !== 0) return;
  suppressTrophyClick = false;
  trophyDrag = { strip, pointer: event.pointerId, x: event.clientX, scroll: strip.scrollLeft };
});
document.addEventListener('pointermove', event => {
  if (!trophyDrag || event.pointerId !== trophyDrag.pointer) return;
  const { strip, x, scroll } = trophyDrag;
  const distance = event.clientX - x;
  if (!suppressTrophyClick && Math.abs(distance) < 6) return;
  suppressTrophyClick = true;
  strip.classList.add('dragging');
  strip.scrollLeft = scroll - distance;
  event.preventDefault();
});
function endTrophyDrag(event) {
  if (event.pointerId !== trophyDrag?.pointer) return;
  trophyDrag.strip.classList.remove('dragging');
  trophyDrag = null;
  setTimeout(() => { suppressTrophyClick = false; }, 0);
}
document.addEventListener('pointerup', endTrophyDrag);
document.addEventListener('pointercancel', endTrophyDrag);
app.addEventListener('click', event => {
  if (!suppressTrophyClick || !event.target.closest('.trophy-strip')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}, true);
