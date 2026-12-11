'use strict';

const audioKey = 'oath-ember-audio';
const authKey = 'oath-and-ember-arena-session';
const promoKey = 'oath-ember-pending-promos';
let profileTab = 'Squad';
let revealedPromoReward = null;
let accountUser = null;
let accountBusy = false;
let resetDeadline = 0;
const audioSettings = readLocal(audioKey, { music: .18, effects: .4 });
const soundtrack = new Audio('../guildmaster_dungeons/MainTheme.mp3');
soundtrack.loop = true;
soundtrack.volume = audioSettings.music;
let audioContext;

function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function soundTone(type, frequency, endFrequency, start, duration, strength) {
  const tone = audioContext.createOscillator();
  const volume = audioContext.createGain();
  tone.type = type;
  tone.frequency.setValueAtTime(frequency, start);
  tone.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
  volume.gain.setValueAtTime(.0001, start);
  volume.gain.linearRampToValueAtTime(audioSettings.effects * strength, start + .006);
  volume.gain.exponentialRampToValueAtTime(.0001, start + duration);
  tone.connect(volume).connect(audioContext.destination);
  tone.start(start);
  tone.stop(start + duration);
}
function playGameSound(kind, progress = 0, offset = 0) {
  if (!audioContext || audioContext.state !== 'running' || !audioSettings.effects) return;
  const now = audioContext.currentTime + offset;
  if (kind === 'legendary') {
    // A low impact under a burst of bright, wind-like noise.
    soundTone('sine', 180, 35, now, .46, .36);
    const noise = audioContext.createBuffer(1, Math.floor(audioContext.sampleRate * 1.3), audioContext.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const burst = audioContext.createBufferSource();
    burst.buffer = noise;
    const filter = audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(380, now);
    filter.frequency.exponentialRampToValueAtTime(7800, now + .32);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 1.3);
    const envelope = audioContext.createGain();
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(audioSettings.effects * .32, now + .17);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + 1.3);
    burst.connect(filter).connect(envelope).connect(audioContext.destination);
    burst.start(now);
  } else if (kind === 'shard') {
    const pitch = 760 * 2 ** (progress * .75);
    soundTone('sine', pitch, pitch, now, .095, .09);
    soundTone('sine', pitch * 2.5, pitch * 2.5, now, .045, .025);
  } else if (kind === 'chest' || kind === 'unlock') {
    const chest = kind === 'chest';
    if (chest) {
      soundTone('triangle', 155, 52, now, .23, .25);
      soundTone('square', 240, 85, now, .055, .03);
    }
    const notes = chest ? [262, 392, 523, 659] : [523, 659, 784, 1047];
    notes.forEach((pitch, index) => {
      const start = now + (chest ? .08 : 0) + index * .055;
      soundTone('triangle', pitch, pitch, start, .26, .09);
      soundTone('sine', pitch * 2, pitch * 2, start, .18, .035);
    });
  } else if (kind === 'melee') {
    soundTone('triangle', 155, 62, now, .145, .16);
    soundTone('square', 330, 109, now, .042, .025);
  } else if (kind === 'ranged') {
    soundTone('triangle', 420, 120, now, .09, .095);
  }
}
function profileScreen() {
  const me = socialData?.me;
  const level = validHeroLevel(save.heroLevel);
  const rating = arenaRating ?? save.lastRating;
  const tabs = screenTabs(['Squad', 'Stats', 'Medals', 'Promotion Code'], profileTab, 'profile-tab');
  const identity = '<div class="profile-identity"><div class="profile-name"><h2>' +
    htmlText(me?.name ?? 'Adventurer') + '</h2><button data-act="rename-profile" aria-label="Change name">✎</button></div>' +
    '<p>ID <strong>' + htmlText(me?.code ?? '—') + '</strong>' + (me?.code ?
      ' <button data-act="copy-player-id">Copy</button>' : '') + '</p>' +
    '<img src="../guildmaster_dungeons/images/subclasses/crusader.png" alt="">' +
    '<div class="profile-pills"><span>League <b>' + leagueForRating(rating) + '</b></span><span>Hero Lv. <b>' +
    level + '</b></span><span>HP <b>' + heroHealth(level) + '</b></span><span>Party power <b>' +
    partyPower().toLocaleString('en-US') + '</b></span></div><small>' +
    htmlText(socialData?.guild?.name ?? 'No guild') + '</small></div>';
  const stats = [
    ['Arena rating', rating], ['Best league', save.bestLeague], ['Arena wins', save.arenaWins],
    ['Battle wins', save.wins], ['Campaign clears', save.campaignProgress.reduce((sum, value) => sum + value, 0)],
    ['Adventurers', Object.values(save.collection).filter(entry => entry.level > 0).length],
    ['Adventurer levels', Object.values(save.collection).reduce((sum, entry) => sum + entry.level, 0)],
    ['Pets', save.pets.length], ['Friends', socialData?.friends?.length ?? '—'],
    ['Chests opened', save.chestsOpened],
  ];
  let panel;
  if (profileTab === 'Stats') {
    panel = '<h2>Stats</h2><dl class="profile-stats">' + stats.map(([label, value]) => '<div><dt>' + label +
      '</dt><dd>' + value.toLocaleString('en-US') + '</dd></div>').join('') + '</dl>';
  } else if (profileTab === 'Medals') {
    const medals = Object.entries(save.seasonMedals ?? {}).sort(([a], [b]) => b.localeCompare(a));
    panel = '<h2>Season medals</h2>' + (medals.length ? '<div class="profile-medals">' +
      medals.map(([month, title]) => '<div><span class="season-medal" aria-hidden="true">✦</span><strong>' +
        htmlText(title) + '</strong><small>' + htmlText(month) + '</small></div>').join('') +
      '</div>' : '<p>Complete a Season Pass to earn its medal.</p>');
  } else if (profileTab === 'Promotion Code') {
    panel = '<h2>Promotion Code</h2><form class="social-form" data-profile-form="promo"><input name="value" ' +
      'placeholder="Enter promotion code" aria-label="Promotion code" minlength="12" maxlength="32" autocomplete="off" required>' +
      '<button class="primary">Redeem</button></form>';
  } else {
    panel = '<h2>Main lineup</h2><div class="profile-lineup">' + save.team.map(id =>
      '<button class="' + portraitClass(id) + ' guild-card" data-act="details" data-id="' + id +
      '" aria-label="' + cardLabel(id) + '">' + portraitContents(id, save.collection[id].level) +
      guildShardMeter(save.collection[id], false) + '</button>').join('') + '</div>';
  }
  return socialFrame('Profile', '<div class="profile-layout">' + identity + '<div class="profile-panel">' +
    panel + '</div></div>', tabs);
}
function openRenameProfile() {
  openDialog('<h2>Change name</h2><form class="social-form profile-form" data-profile-form="rename">' +
    '<input name="value" minlength="2" maxlength="24" aria-label="Display name" value="' +
    htmlText(socialData?.me?.name ?? '') + '" required><button class="primary">Save</button></form>');
}
function openSettings() {
  const volume = ['music', 'effects'].map(kind => '<label class="volume-setting"><span>' +
    (kind === 'music' ? 'Music' : 'Sound effects') + '</span><input type="range" min="0" max="100" value="' +
    Math.round(audioSettings[kind] * 100) + '" data-volume="' + kind + '"><output>' +
    Math.round(audioSettings[kind] * 100) + '%</output></label>').join('');
  const account = accountUser && !accountUser.is_anonymous && accountUser.email_confirmed_at ?
    '<p>Signed in as ' + htmlText(accountUser.email) + '</p><div class="row"><button data-act="cloud-save">Save to account</button>' +
    '<button data-act="cloud-load">Restore account save</button></div>' :
    '<form class="account-form" data-profile-form="email"><input type="email" name="value" autocomplete="email" aria-label="Email address" placeholder="Email address" required>' +
    '<div class="row"><button name="mode" value="link">Link this guest save</button><button name="mode" value="login">Log in by email</button></div></form>';
  openDialog('<section class="game-settings-panel"><h2>Settings</h2>' + volume + '<h3>Account</h3>' + account +
    '<button data-act="reset-progress">Reset progress</button></section>');
}
async function refreshAccount() {
  const client = await getArenaClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw error;
  accountUser = data.session?.user ?? null;
  return client;
}
async function accountAction(task) {
  if (accountBusy) return;
  accountBusy = true;
  try { await task(); }
  catch (error) { say(error.code === 'PGRST202' ? 'The account database needs its latest migration.' : error.message); }
  finally { accountBusy = false; }
}
async function emailAccess(email, mode) {
  const client = await refreshAccount();
  const redirect = location.origin + location.pathname;
  if (mode === 'link') {
    await ensureArenaSession(client);
    const { error } = await client.auth.updateUser({ email }, { emailRedirectTo: redirect });
    if (error) throw error;
    say('Check your email to confirm the link. Your player ID stays the same.');
  } else {
    const { error } = await client.auth.signInWithOtp({
      email, options: { emailRedirectTo: redirect, shouldCreateUser: false },
    });
    if (error) throw error;
    say('Check your email for the login link.');
  }
}
async function syncAccount(action) {
  await refreshAccount();
  if (!accountUser || accountUser.is_anonymous || !accountUser.email_confirmed_at) {
    throw new Error('Sign in with a verified email first.');
  }
  const result = await arenaRpc('oath_account', { action, payload: action === 'save' ? { save } : {} });
  if (action === 'load') {
    if (!result.save) throw new Error('This account has no saved progress yet.');
    save = { ...structuredClone(initial), ...result.save };
    persist();
    save = readSave(save);
    persist();
    arenaRating = save.lastRating;
    render();
    say('Account progress restored.');
  } else say('Progress saved to your account.');
}
async function redeemPromo(value) {
  const code = value.trim().toUpperCase();
  if (!/^[A-Z0-9]{12,32}$/.test(code)) throw new Error('Enter a valid promotion code.');
  const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code)))]
    .map(byte => byte.toString(16).padStart(2, '0')).join('');
  const pending = readLocal(promoKey, {});
  const token = pending[hash] ?? crypto.randomUUID();
  if (!pending[hash]) writeLocal(promoKey, { ...pending, [hash]: token });
  const result = await arenaRpc('oath_account', { action: 'promo', payload: { code, token } });
  const reward = await withRewardSave(() => {
    if (save.promoReceipts.includes(result.receipt)) return null;
    const { gold = 0, gems = 0, shards = 0, adventurer } = result.reward;
    save.gold += gold;
    save.gems += gems;
    const rewards = adventurer && shards ? { [adventurer]: grantShards(adventurer, shards) } : {};
    save.promoReceipts.push(result.receipt);
    persist();
    return { title: 'Promotion redeemed', gold, gems, rewards };
  });
  if (!reward) throw new Error('That code has already been redeemed.');
  render();
  if (page === 'Profile') {
    revealedPromoReward = reward;
    showChest(reward, true);
  }
}
function openResetConfirmation() {
  resetDeadline = Date.now() + 8000;
  openDialog('<h2>Reset progress?</h2><p>This resets your roster, Campaign, Arena rating, currencies, and saved progress. Your player ID and guild membership stay with your account.</p>' +
    '<p><button class="wide" data-act="confirm-reset" disabled>Reset in 8s</button></p>');
}
async function resetProgress() {
  if (!resetDeadline || Date.now() < resetDeadline || battle) return;
  if (localStorage.getItem(authKey)) {
    await arenaRpc('oath_account', { action: 'reset', payload: {} });
  }
  const fresh = structuredClone(initial);
  fresh.promoReceipts = save.promoReceipts.slice();
  save = fresh;
  persist();
  arenaRating = 1000;
  socialData = null;
  revealedPromoReward = null;
  revealedArenaChest = null;
  revealedTavernShards = null;
  revealedQuestReward = null;
  resetDeadline = 0;
  dialog.close();
  navigate('Town');
  say('Progress reset.');
}

function startGameAudio() {
  if (!audioContext && globalThis.AudioContext) audioContext = new AudioContext();
  if (audioContext?.state === 'suspended') void audioContext.resume();
  if (soundtrack.paused && audioSettings.music) void soundtrack.play().catch(() => {});
}
document.addEventListener('pointerdown', startGameAudio, { passive: true });
document.addEventListener('keydown', startGameAudio);
document.addEventListener('input', event => {
  const kind = event.target.dataset.volume;
  if (kind !== 'music' && kind !== 'effects') return;
  audioSettings[kind] = Number(event.target.value) / 100;
  writeLocal(audioKey, audioSettings);
  event.target.nextElementSibling.textContent = event.target.value + '%';
  if (kind === 'music') {
    soundtrack.volume = audioSettings.music;
    if (soundtrack.volume > 0 && soundtrack.paused) void soundtrack.play().catch(() => {});
    if (!soundtrack.volume) soundtrack.pause();
  }
});
document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const act = button.dataset.act;
  if (act === 'profile-tab') { profileTab = button.dataset.id; render(); }
  else if (act === 'rename-profile') openRenameProfile();
  else if (act === 'copy-player-id' && socialData?.me?.code) {
    void navigator.clipboard.writeText(socialData.me.code).then(() => say('Player ID copied.'), () => say('Copy the ID shown on your profile.'));
  } else if (act === 'settings') {
    openSettings();
    if (localStorage.getItem(authKey)) void accountAction(async () => {
      await refreshAccount();
      if (dialog.open && dialog.querySelector('.game-settings-panel')) openSettings();
    });
  } else if (act === 'cloud-save') void accountAction(() => syncAccount('save'));
  else if (act === 'cloud-load') {
    openDialog('<h2>Restore account save?</h2><p>This replaces the progress on this device with the account save.</p>' +
      '<p><button class="primary wide" data-act="confirm-cloud-load">Restore progress</button></p>');
  } else if (act === 'confirm-cloud-load') void accountAction(async () => { await syncAccount('load'); openSettings(); });
  else if (act === 'reset-progress') openResetConfirmation();
  else if (act === 'confirm-reset') void accountAction(resetProgress);
});
document.addEventListener('submit', event => {
  const action = event.target.dataset.profileForm;
  if (!action) return;
  event.preventDefault();
  const value = event.target.elements.value.value.trim();
  if (action === 'email') void accountAction(() => emailAccess(value, event.submitter?.value));
  else if (action === 'promo') void accountAction(() => redeemPromo(value));
  else if (action === 'rename') void accountAction(async () => {
    const data = await arenaRpc('oath_social', { action: 'rename', payload: { value } });
    socialData = data;
    dialog.close();
    render();
  });
});
setInterval(() => {
  const button = dialog.querySelector('[data-act="confirm-reset"]');
  if (!dialog.open || !button) return;
  const seconds = Math.max(0, Math.ceil((resetDeadline - Date.now()) / 1000));
  button.textContent = seconds ? 'Reset in ' + seconds + 's' : 'Reset all progress';
  button.disabled = Boolean(seconds) || accountBusy;
}, 250);
if (location.hash.includes('access_token=') || new URLSearchParams(location.search).has('code')) {
  void accountAction(async () => { await refreshAccount(); openSettings(); });
}
