/* Real book covers from Open Library (openlibrary.org), a free public catalogue.
   Only a book's title and author are sent, and not the address of this app. */
const Covers = (() => {
  'use strict';

  const API = 'https://openlibrary.org';

  async function get(url) {
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error(String(response.status));
    return response;
  }

  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const EXTRAS = /\b(collection|box|boxed|set|summary|guide|workbook|analysis|colou?ring)\b/i;

  // Matches with a cover, the closest title first and box sets last.
  async function search(title, author) {
    const ask = async query => (await (await get(`${API}/search.json?${new URLSearchParams(query)}`)).json()).docs || [];
    const base = { title, limit: '10', fields: 'key,title,cover_i' };
    let docs = await ask(author ? { ...base, author } : base);
    if (author && !docs.some(d => d.cover_i)) docs = await ask(base);
    const wanted = plain(title);
    const score = d => {
      const name = plain(d.title);
      return (name === wanted ? 3 : name.startsWith(wanted) ? 2 : 1) - (EXTRAS.test(d.title) ? 2 : 0);
    };
    return docs.filter(d => d.cover_i > 0).sort((a, b) => score(b) - score(a));
  }

  // The most likely cover, or 0 if there is none.
  async function best(title, author) {
    const docs = await search(title, author);
    return docs.length ? docs[0].cover_i : 0;
  }

  // A few to choose from: the closest matches, then other editions of the first.
  async function choices(title, author) {
    const docs = await search(title, author);
    const ids = docs.slice(0, 3).map(d => d.cover_i);
    if (docs[0] && /^\/works\/OL\d+W$/.test(docs[0].key)) {
      const editions = (await (await get(`${API}${docs[0].key}/editions.json?limit=80`)).json()).entries || [];
      const wanted = plain(title);
      editions.filter(e => e.covers && e.covers[0] > 0)
        .sort((a, b) => Number(plain(b.title || '') === wanted) - Number(plain(a.title || '') === wanted))
        .forEach(e => ids.push(e.covers[0]));
    }
    return [...new Set(ids)].slice(0, 12);
  }

  const address = (id, size) => `https://covers.openlibrary.org/b/id/${Number(id)}-${size}.jpg?default=false`;
  const picture = async id => (await get(address(id, 'L'))).blob();

  return { best, choices, address, picture };
})();
