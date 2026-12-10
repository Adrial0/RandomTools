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
  const promotions = 30 - league;
  return { gold: 60 + promotions * 25, gems: 4 + promotions * 2, shards: 2 + promotions };
}
async function claimLeagueReward(league) {
  const gained = await withRewardSave(() => {
    if (!save.leagueRewards.includes(league)) return null;
    save.leagueRewards = save.leagueRewards.filter(item => item !== league);
    const { gold, gems, shards } = leagueReward(league);
    const id = drawUnit([60, 24, 10, 5, 1]);
    const rewards = { [id]: grantShards(id, shards) };
    save.gold += gold;
    save.gems += gems;
    persist();
    return { gold, gems, rewards, title: 'League ' + league + ' promotion' };
  });
  if (!gained) return;
  revealedQuestReward = gained;
  render();
  showChest(gained, true);
}
let revealedQuestReward = null;
function questScreen() {
  const tabs = screenTabs(['Daily', 'Quests', 'Battle Pass', 'League'], questTab, 'quest-tab');
  if (questTab === 'League') {
    const league = leagueForRating(arenaRating ?? save.lastRating);
    const rows = save.leagueRewards.map(number => {
      const reward = leagueReward(number);
      return '<div class="quest-row"><strong>League ' + number + ' promotion</strong><small>' +
        reward.gold + ' gold · ' + reward.gems + ' gems · ' + reward.shards + ' shards</small><button class="primary" data-act="claim-league" data-id="' +
        number + '">Claim</button></div>';
    }).join('');
    return socialFrame('Quests', '<div class="quest-summary"><strong>League ' + league + '</strong><span>Best League ' + save.bestLeague +
      '</span></div><div class="social-list">' + (rows || '<p>Win rated Arena matches to reach the next league.</p>') + '</div>', tabs);
  }
  const quests = gemRewardOptions().filter(quest => questTab === 'Daily' ? quest.id === 'daily' :
    questTab === 'Battle Pass' ? quest.id.startsWith('pass-') : quest.id.endsWith('-quest'));
  const milestones = questTab === 'Battle Pass' ? battlePassMilestones.map(([wins]) => [wins, save.wins]) :
    questTab === 'Daily' ? [1, 2, 3].map(wins => [wins, dailyGemQuest().wins]) : [[1, save.arenaWins], [3, save.campaignProgress.reduce((a,b)=>a+b,0)]];
  const track = '<div class="quest-track">' + milestones.map(([goal, progress]) => '<span class="' +
    (progress >= goal ? 'done' : '') + '"><img src="victory-chest.webp" alt="">' + goal +
    (progress >= goal ? ' ✓' : '') + '</span>').join('') + '</div>';
  const rows = quests.map(quest => '<div class="quest-row"><div><strong>' + quest.title + '</strong><div class="quest-meter">' +
    '<progress aria-label="Quest progress" value="' + Math.min(quest.progress, quest.goal) + '" max="' + quest.goal + '"></progress><span>' +
    Math.min(quest.progress, quest.goal) + ' / ' + quest.goal + '</span></div></div><b>◆ ' + quest.gems + '</b>' +
    (quest.claimed ? '<small>Claimed</small>' : quest.progress >= quest.goal ?
      '<button class="primary" data-act="claim-gems" data-id="' + quest.id + '">Claim</button>' :
      '<button data-act="page" data-id="' + (quest.id === 'arena-quest' ? 'Arena' : 'Campaign') + '">Go</button>') + '</div>').join('');
  return socialFrame('Quests', track + '<div class="social-list">' + (rows || '<p>All rewards claimed.</p>') + '</div>', tabs);
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-act]');
  if (!button || button.disabled) return;
  const { act, id } = button.dataset;
  if (act === 'chat-tab') { chatChannel = id; renderSocialPage(); void refreshSocial(); }
  else if (act === 'friend-tab') { friendTab = id; renderSocialPage(); void refreshSocial(); }
  else if (act === 'guild-chat') { chatChannel = 'Guild'; navigate('Chat'); }
  else if (act === 'quest-tab') { questTab = id; render(); }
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
