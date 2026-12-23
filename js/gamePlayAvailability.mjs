// The scheduled checker commits only verified package IDs, never links or HTML.
const manifest = 'https://raw.githubusercontent.com/Sponsor-Sorter/Sponsor-Sorter.github.io/google-play-availability/availability.json';
const games = [
  { id: 'armies-at-war', pkg: 'com.fairplaygaming.armiesatwar', platform: 'Turn-based strategy · Browser & Android',
    notes: 'Solo progress stays in this browser. You can clear downloaded artwork and audio on the start screen without losing your save.' },
  { id: 'hollow-crown', pkg: 'com.sponsorsorter.hollowcrown', platform: 'Fantasy RPG · Android',
    build: 'Dungeons · Harbour voyages · Duels', requirements: 'Open Google Play on your Android device to check compatibility and install Hollow Crown.',
    notes: 'These Android screenshots show the harbour, the Ashen Bastion and a duel result.' }
];

export function applyPublicListings(state, doc) {
  const ids = state?.available;
  if (state?.version !== 1 || !Array.isArray(ids) || ids.length > games.length ||
      new Set(ids).size !== ids.length || !ids.every(id => games.some(g => g.pkg === id))) return false;
  for (const game of games) {
    if (!ids.includes(game.pkg)) continue;
    const card = doc.getElementById(game.id);
    if (!card?.hasAttribute('data-play-watch')) continue;
    const details = card.querySelector('.games-details');
    const requirement = details?.querySelector('.games-requirements');
    if (!requirement) continue;
    const url = 'https://play.google.com/store/apps/details?id=' + game.pkg;
    let actions = details.querySelector(':scope > .actions');
    if (!actions) {
      actions = doc.createElement('div');
      actions.className = 'actions';
      details.insertBefore(actions, requirement);
    }
    if (!actions.querySelector('a[href="' + url + '"]')) {
      const button = doc.createElement('a');
      button.href = url;
      button.className = 'button ' + (actions.querySelector('.primary') ? 'secondary' : 'primary');
      button.textContent = 'Get it on Google Play';
      actions.append(button);
    }
    const set = (selector, text) => {
      const el = details.querySelector(selector);
      if (el && text) el.textContent = text;
    };
    set('.game-heading span', game.platform);
    set('.games-build', game.build);
    set('.games-requirements', game.requirements);
    set(':scope > details > p', game.notes);
    card.removeAttribute('data-play-watch');
  }
  return ids.length === games.length;
}

export async function checkListings(doc, runtime = globalThis) {
  const controller = new runtime.AbortController();
  const timer = runtime.setTimeout(() => controller.abort(), 10000);
  try {
    const result = await runtime.fetch(manifest, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache',
      redirect: 'error', signal: controller.signal
    });
    if (!result.ok) return false;
    return applyPublicListings(await result.json(), doc);
  } catch {
    // Keep the published fallback and any existing buttons. Retry while visible.
    return false;
  } finally {
    runtime.clearTimeout(timer);
  }
}

if (typeof document !== 'undefined' && document.querySelector('[data-play-watch]')) {
  let active = false, next = 0;
  const refresh = async () => {
    if (active || document.hidden || Date.now() < next) return;
    active = true;
    next = Date.now() + 60000;
    try {
      if (await checkListings(document) || !document.querySelector('[data-play-watch]')) {
        clearInterval(poll);
        document.removeEventListener('visibilitychange', refresh);
        window.removeEventListener('pageshow', refresh);
      }
    } finally {
      active = false;
    }
  };
  const poll = setInterval(refresh, 10 * 60 * 1000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
  void refresh();
}
