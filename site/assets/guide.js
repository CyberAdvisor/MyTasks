/*
 * The Guide's own script (design doc, Section 2), on the hub and every
 * article. Nothing is fetched: the search index and the map of old links come
 * from /guide/guide-data.js, a script file made by scripts/guide.mjs.
 *
 * - On the hub, and where the one-page Guide was (/guide/all/), an old link
 *   (/guide/#token, /guide/all/#token) goes to its new page.
 * - The hub's search lists the articles holding every word typed, best first.
 * - On a phone, an article's Mac and PC steps start folded, its iPhone and
 *   iPad steps open.
 */
(() => {
  const data = window.MYTASKS_GUIDE;

  // Old links: /guide/#token and /guide/all/#token become
  // /guide/token-and-passphrase/#token, on arrival and when only the # part
  // changes. /guide/all/ with no # part, or an unknown one, opens the hub.
  function forward() {
    const moved = location.pathname === '/guide/all/';
    if (!data || (location.pathname !== '/guide/' && !moved)) return;
    const to = location.hash.length > 1 && data.forward[decodeURIComponent(location.hash.slice(1))];
    if (to) location.replace(to);
    else if (moved) location.replace('/guide/');
  }
  forward();
  addEventListener('hashchange', forward);

  // Phones: fold the Mac and PC steps.
  if (matchMedia('(max-width: 760px)').matches) {
    for (const mac of document.querySelectorAll('details.platform.mac')) mac.open = false;
  }

  const input = document.getElementById('guide-search');
  if (!data || !input) return;
  const results = document.getElementById('guide-results');
  const none = document.getElementById('guide-none');
  const index = data.articles.map((a) => ({
    a,
    title: a.title.toLowerCase(),
    headings: a.headings.join(' ').toLowerCase(),
    summary: a.summary.toLowerCase(),
    text: a.text.toLowerCase(),
  }));

  /** An article's score for the words, or 0 when a word isn't in it. */
  function score(entry, words) {
    let total = 0;
    for (const w of words) {
      const s =
        (entry.title.includes(w) ? 8 : 0) +
        (entry.headings.includes(w) ? 4 : 0) +
        (entry.summary.includes(w) ? 2 : 0) +
        (entry.text.includes(w) ? 1 : 0);
      if (!s) return 0;
      total += s;
    }
    return total;
  }

  function show() {
    const words = input.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
    results.replaceChildren();
    if (!words.length) {
      results.hidden = true;
      none.hidden = true;
      return;
    }
    const found = index
      .map((entry) => ({ entry, s: score(entry, words) }))
      .filter((r) => r.s > 0)
      .sort((x, y) => y.s - x.s)
      .slice(0, 8);
    for (const { entry } of found) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = entry.a.url;
      link.textContent = entry.a.title;
      const where = document.createElement('span');
      where.textContent = entry.a.summary || entry.a.section;
      li.append(link, where);
      results.append(li);
    }
    results.hidden = found.length === 0;
    none.hidden = found.length > 0;
  }

  input.addEventListener('input', show);
  input.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = results.querySelector('a');
    if (first) location.href = first.href;
  });
})();
