'use strict';

let chatChannel = 'World';
let friendTab = 'Suggested';
let questTab = 'Daily';
let socialData = null;
let socialLoading = false;
let socialError = '';
const socialPages = ['Chat', 'Friends', 'Guild Hall'];
const htmlText = value => String(value ?? '').replace(/[&<>"']/g, ch =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

function screenTabs(tabs, active, action) {
  return '<div class="screen-tabs">' + tabs.map(tab => '<button data-act="' + action + '" data-id="' + tab +
    '" aria-pressed="' + (tab === active) + '">' + tab + '</button>').join('') + '</div>';
}
function socialFrame(title, content, tabs = '') {
  return '<section class="social-screen"><div class="heading"><h1>' + title +
    '</h1><button data-act="page" data-id="Town">Back to Town</button></div>' + tabs + content + '</section>';
}
function socialPlayer(player, action = '', label = '') {
  return '<div class="social-player"><span class="social-emblem">✦</span><div><strong>' + htmlText(player.name) +
    '</strong><small>League ' + leagueForRating(player.rating) + ' · ' + htmlText(player.code) + '</small></div>' +
    (action ? '<button data-act="' + action + '" data-id="' + htmlText(player.code) + '">' + label + '</button>' : '') + '</div>';
}
function socialScreen() {
  if (socialError && !socialData) {
    return socialFrame(page, '<div class="panel"><p>' + htmlText(socialError) +
      '</p><button data-act="social-refresh">Retry</button></div>');
  }
  if (!socialData) return socialFrame(page, '<p>Connecting…</p>');
  if (page === 'Chat') {
    const hasGuild = Boolean(socialData.guild);
    const messages = chatChannel === 'Guild' ? socialData.guild_messages : socialData.world_messages;
    return socialFrame('Chat', '<div class="chat-feed" id="chat-feed">' +
      (messages?.length ? messages.map(message => '<article><strong>' + htmlText(message.name) +
        '</strong><time>' + htmlText(new Date(message.sent_at).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })) +
        '</time><p>' + htmlText(message.body) + '</p></article>').join('') :
        '<p>' + (chatChannel === 'Guild' && !hasGuild ? 'Join a guild to use Guild Chat.' : 'No messages yet.') + '</p>') +
      '</div>' + (chatChannel === 'Guild' && !hasGuild ?
        '<button data-act="page" data-id="Guild Hall">Visit Guild Hall</button>' :
        '<form class="social-form" data-social-form="message"><input name="value" aria-label="Message" placeholder="Write a message" maxlength="220" required><button class="primary">Send</button></form>'),
      screenTabs(['World', 'Guild'], chatChannel, 'chat-tab'));
  }
  if (page === 'Friends') {
    const candidates = friendTab === 'Suggested' ? socialData.suggestions : friendTab === 'Friends' ? socialData.friends : socialData.requests;
    const action = friendTab === 'Suggested' ? 'friend-invite' : friendTab === 'Requests' ? 'friend-accept' : '';
    return socialFrame('Friends', '<div class="social-list">' + (candidates?.length ?
      candidates.map(player => socialPlayer(player, action, action === 'friend-invite' ? 'Invite' : 'Accept')).join('') :
      '<p>' + (friendTab === 'Suggested' ? 'No nearby players to suggest yet.' : 'No ' + friendTab.toLowerCase() + ' yet.') + '</p>') +
      '</div><p>Your player ID <strong>' + htmlText(socialData.me.code) + '</strong></p>' +
      '<form class="social-form" data-social-form="invite"><input name="value" aria-label="Friend player ID" placeholder="Enter 6-character ID" maxlength="12" required><button class="primary">Add friend</button></form>',
      screenTabs(['Friends', 'Suggested', 'Requests'], friendTab, 'friend-tab'));
  }
  const guild = socialData.guild;
  return socialFrame('Guild Hall', guild ?
    '<div class="row"><h2>' + htmlText(guild.name) + '</h2><button data-act="guild-leave">Leave guild</button></div>' +
    '<div class="social-list">' + guild.members.map(player => socialPlayer(player)).join('') + '</div>' +
    '<button class="primary" data-act="guild-chat">Guild Chat</button>' :
    '<form class="social-form" data-social-form="guild"><input name="value" aria-label="Guild name" maxlength="26" placeholder="New guild name" required><button class="primary">Create guild</button></form>' +
    '<h2>Join a guild</h2><div class="social-list">' + (socialData.guilds?.length ? socialData.guilds.map(group =>
      '<div class="social-player"><span class="social-emblem">✧</span><div><strong>' + htmlText(group.name) +
      '</strong><small>' + group.members + ' members</small></div><button data-act="guild-join" data-id="' +
      htmlText(group.id) + '">Join</button></div>').join('') : '<p>No guilds yet.</p>') + '</div>');
}
function renderSocialPage() {
  if ((!socialPages.includes(page) && page !== 'Profile') || battle) return;
  const active = document.activeElement;
  if (active?.closest('#app') && active.tagName === 'INPUT') return;
  const previous = document.querySelector('#chat-feed');
  const oldOffset = previous?.scrollTop ?? 0;
  const atBottom = !previous || previous.scrollHeight - previous.clientHeight - oldOffset < 12;
  render();
  const feed = document.querySelector('#chat-feed');
  if (feed) feed.scrollTop = atBottom ? feed.scrollHeight : oldOffset;
}
async function refreshSocial(action = 'status', payload = {}) {
  if (socialLoading) return;
  socialLoading = true;
  try {
    const data = await arenaRpc('oath_social', { action, payload });
    socialData = data;
    socialError = '';
    if (Number.isFinite(data.me.rating) && !arenaPending) {
      if (save.lastRating !== data.me.rating) await withRewardSave(() => { recordLeagueRating(data.me.rating); persist(); });
      else arenaRating = data.me.rating;
    }
    if (action === 'invite') say('Friend request sent.');
    if (page === 'Arena' && !battle && !arenaPending) render();
    else renderSocialPage();
  } catch (error) {
    socialError = error.code === 'PGRST202' ? 'This server needs the social and leagues migration.' : error.message;
    if (socialPages.includes(page) || page === 'Profile') {
      if (socialData) say(socialError);
      else if (!battle) render();
    }
  } finally {
    socialLoading = false;
  }
}
function leagueReward(league) {
  const steps = 29 - league;
  const milestoneShards = {
    29: [[0, 35], [1, 12]], 25: [[2, 18]], 20: [[3, 12]], 15: [[3, 16]],
    10: [[4, 5]], 5: [[4, 6]], 1: [[4, 10]],
  };
  const milestone = league === 1 || league % 5 === 0;
  const bundles = milestoneShards[league] ?? (league > 25 ? [[0, 32 + steps * 2]] :
    league > 20 ? [[1, 22 + steps]] : league > 15 ? [[2, 14 + steps]] : [[3, 7 + steps]]);
  return {
    gold: 250 + steps * 75 + (league === 1 ? 1250 : milestone ? 250 : 0),
    gems: 20 + steps * 3 + (league === 1 ? 75 : milestone ? 25 : 0),
    bundles,
  };
}
function grantLeagueRewards(leagues) {
  const pending = leagues.filter(league => save.leagueRewards.includes(league));
  if (!pending.length) return null;
  const result = { gold: 0, gems: 0, rewards: {}, title: 'League ' + pending.at(-1) + ' promotion' };
  for (const league of pending) {
    const { gold, gems, bundles } = leagueReward(league);
    for (const [rarity, shards] of bundles) {
      const id = drawUnit(tiers.map((_, tier) => Number(tier === rarity)));
      const received = grantShards(id, shards);
      const previous = result.rewards[id];
      result.rewards[id] = previous ? { ...previous, amount: previous.amount + received.amount,
        unlocked: previous.unlocked || received.unlocked } : received;
    }
    result.gold += gold;
    result.gems += gems;
  }
  save.leagueRewards = save.leagueRewards.filter(league => !pending.includes(league));
  save.gold += result.gold;
  save.gems += result.gems;
  return result;
}
async function claimLeagueReward(league) {
  const gained = await withRewardSave(() => {
    const reward = grantLeagueRewards([league]);
    if (reward) persist();
    return reward;
  });
  if (!gained) return;
  revealedQuestReward = gained;
  render();
  showChest(gained, true);
}
let revealedQuestReward = null;
function leagueQuestScreen() {
  const league = leagueForRating(arenaRating ?? save.lastRating);
  const rows = save.leagueRewards.map(number => {
    const reward = leagueReward(number);
    return '<div class="quest-row"><strong>League ' + number + ' promotion</strong><small>' +
      currencyIcon('gold') + ' ' + reward.gold + ' gold · ' + currencyIcon('gems') + ' ' + reward.gems +
      ' gems · ' + reward.bundles.map(([rarity, count]) => count + ' ' + tiers[rarity] + ' shards').join(' + ') +
      '</small><button class="primary" data-act="claim-league" data-id="' +
      number + '">Claim</button></div>';
  }).join('');
  return '<div class="quest-summary"><strong>League ' + league + '</strong><span>Best League ' + save.bestLeague +
    '</span></div><div class="social-list">' + (rows || '<p>Win rated Arena matches to reach the next league.</p>') + '</div>';
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button || button.disabled) return;
  const { act, id } = button.dataset;
  if (act === 'chat-tab') { chatChannel = id; renderSocialPage(); void refreshSocial(); }
  else if (act === 'friend-tab') { friendTab = id; renderSocialPage(); void refreshSocial(); }
  else if (act === 'guild-chat') { chatChannel = 'Guild'; navigate('Chat'); }
  else if (act === 'quest-tab') { questTab = id; render(); }
  else if (act === 'campaign-trophies' && page === 'Campaign' && !battle) {
    campaignTrophiesOpen = !campaignTrophiesOpen;
    render();
  }
  else if (['quest-task', 'quest-chest', 'campaign-trophy', 'season-trophy', 'season-medal'].includes(act)) {
    void claimQuestProgress(act, id, act === 'campaign-trophy' ? 'Campaign' : questTab, button.dataset.periodKey);
  }
  else if (act === 'league-quests') { questTab = 'League'; navigate('Quests'); }
  else if (act === 'claim-league') void claimLeagueReward(Number(id));
  else if (act === 'friend-invite') void refreshSocial('invite', { code: id });
  else if (act === 'friend-accept') void refreshSocial('accept', { code: id });
  else if (act === 'guild-join') void refreshSocial('join', { guild: id });
  else if (act === 'guild-leave') void refreshSocial('leave');
  else if (act === 'social-refresh') void refreshSocial();
});
document.addEventListener('submit', event => {
  const action = event.target.dataset.socialForm;
  if (!action) return;
  event.preventDefault();
  if (socialLoading) return;
  const field = event.target.elements.value;
  const value = field.value.trim();
  if (!value) return;
  if (action === 'message') field.value = '';
  field.blur();
  void refreshSocial(action, { value, code: value, channel: chatChannel.toLowerCase() });
});
setInterval(() => {
  if (page === 'Chat' && !battle && socialData) void refreshSocial();
}, 6500);
