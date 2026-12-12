import { describe, expect, test } from 'bun:test';
import { cle, estBandcamp, estFlux, hote, http, idSoundcloud, lireFlux, melanger, sortieBandcamp, sortiesBandcamp, texte, trouverFlux } from './flux-parse';

describe('texte', () => {
  test('CDATA, entités et balises', () => {
    expect(texte('<![CDATA[<p>Salut&nbsp;&amp;  &#233;t&#xE9;</p>]]>')).toBe('Salut & été');
  });
  test('entité inconnue laissée telle quelle', () => {
    expect(texte('a &foo; b')).toBe('a &foo; b');
  });
});

test('http', () => {
  expect(http('https://a.fr')).toBe(true);
  expect(http('HTTP://a.fr')).toBe(true);
  expect(http('javascript:alert(1)')).toBe(false);
  expect(http('ftp://a.fr')).toBe(false);
});

test('hote', () => {
  expect(hote('https://www.youtube.com/@x')).toBe('youtube.com');
  expect(hote('pas une url')).toBe('');
});

test('cle : compte et flux du même compte donnent la même clé', () => {
  expect(cle('https://www.Mastodon.social/@a.rss')).toBe('mastodon.social/@a');
  expect(cle('https://mastodon.social/@a/')).toBe('mastodon.social/@a');
  expect(cle('pas une url')).toBe('');
});

test('estFlux', () => {
  expect(estFlux('<?xml version="1.0"?><rss version="2.0">')).toBe(true);
  expect(estFlux('<feed xmlns="http://www.w3.org/2005/Atom">')).toBe(true);
  expect(estFlux('<!DOCTYPE html><html>')).toBe(false);
});

describe('lireFlux', () => {
  test('RSS : garde les items valides, ignore lien non http et date invalide', () => {
    const xml = `<rss><channel>
      <item><title>Live &amp; direct</title><link>https://a.fr/1</link><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate></item>
      <item><title>Piège</title><link>javascript:alert(1)</link><pubDate>Mon, 01 Dec 2025 10:00:00 GMT</pubDate></item>
      <item><title>Sans date</title><link>https://a.fr/3</link><pubDate>n'importe quoi</pubDate></item>
      <item><description>&lt;p&gt;Pas de titre&lt;/p&gt;</description><guid>https://a.fr/4</guid><pubDate>Tue, 02 Dec 2025 10:00:00 GMT</pubDate></item>
    </channel></rss>`;
    expect(lireFlux(xml)).toEqual([
      { titre: 'Live & direct', url: 'https://a.fr/1', date: new Date('2025-12-01T10:00:00Z') },
      { titre: 'Pas de titre', url: 'https://a.fr/4', date: new Date('2025-12-02T10:00:00Z') },
    ]);
  });

  test('Atom : lien alternate, pas self', () => {
    const xml = `<feed><entry>
      <title>Mix</title>
      <link rel="self" href="https://a.fr/self"/>
      <link rel="alternate" href="https://a.fr/mix?a=1&amp;b=2"/>
      <updated>2025-12-03T20:00:00Z</updated>
    </entry></feed>`;
    expect(lireFlux(xml)).toEqual([{ titre: 'Mix', url: 'https://a.fr/mix?a=1&b=2', date: new Date('2025-12-03T20:00:00Z') }]);
  });
});

test('trouverFlux : auto-découverte relative au profil', () => {
  const html = `<link rel="stylesheet" href="/s.css"><link rel="alternate" type="application/rss+xml" href="/@a.rss">`;
  expect(trouverFlux(html, 'https://mastodon.social/@a')).toBe('https://mastodon.social/@a.rss');
  expect(trouverFlux('<link rel="alternate" type="text/html" href="/x">', 'https://a.fr/')).toBeNull();
});

test('RSS 1.0 (RDF) : items et dc:date', () => {
  const xml = `<?xml version="1.0"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://a.fr/"><title>Blog</title><link>https://a.fr/</link></channel>
  <item rdf:about="https://a.fr/1"><title>Billet</title><link>https://a.fr/1</link><dc:date>2025-12-04T10:00:00Z</dc:date></item>
</rdf:RDF>`;
  expect(estFlux(xml)).toBe(true);
  expect(lireFlux(xml)).toEqual([{ titre: 'Billet', url: 'https://a.fr/1', date: new Date('2025-12-04T10:00:00Z') }]);
});

// Extraits réels des pages (décembre 2026), raccourcis
test('SoundCloud : identifiant numérique lu dans la page de profil', () => {
  const page = '<meta property="twitter:app:url:googleplay" content="soundcloud://users:8962073"><meta property="twitter:app:url:ipad" content="soundcloud://users:8962073">';
  expect(idSoundcloud(page)).toBe('8962073');
  expect(idSoundcloud('<html></html>')).toBeNull();
});

describe('Bandcamp', () => {
  test('estBandcamp', () => {
    expect(estBandcamp('https://i-jordan.bandcamp.com/')).toBe(true);
    expect(estBandcamp('https://bandcamp.com/')).toBe(false);
    expect(estBandcamp('https://music.artiste.fr/')).toBe(false);
  });

  test('sorties de la page /music : absolues, sans doublon, ordre de la page, hôtes Bandcamp seulement', () => {
    const page = [
      '<a href="/album/this-new-love">',
      '<a href="/track/lose-my-mind?from=grid">',
      '<a href="/album/this-new-love">',
      '<a href="https://fcukers.bandcamp.com/album/2?label=1785560224&amp;tab=music">',
      '<a href="https://music.amontobin.com/album/chaos-theory?label=1&amp;tab=music">',
      '<a href="/merch">',
    ].join(' ');
    expect(sortiesBandcamp(page, 'https://i-jordan.bandcamp.com/music')).toEqual([
      'https://i-jordan.bandcamp.com/album/this-new-love',
      'https://i-jordan.bandcamp.com/track/lose-my-mind',
      'https://fcukers.bandcamp.com/album/2',
    ]);
  });

  test('page d’une sortie : titre og:title et datePublished', () => {
    const page = '<meta property="og:title" content="This New Love, by I. JORDAN &amp; co">'
      + '<script type="application/ld+json">{"@type":"MusicAlbum","name":"This New Love","dateModified":"19 Nov 2026 10:00:00 GMT","datePublished":"18 Nov 2026 15:01:14 GMT"}</script>';
    const url = 'https://i-jordan.bandcamp.com/album/this-new-love';
    expect(sortieBandcamp(page, url)).toEqual({ titre: 'This New Love, by I. JORDAN & co', url, date: new Date('2026-11-18T15:01:14Z') });
    expect(sortieBandcamp('<meta property="og:title" content="Sans date">', url)).toBeNull();
  });
});

test('melanger : la plus récente de chaque projet d’abord, puis la suivante de chacun', () => {
  const p = (projet: string, jour: number) => ({ projet, date: new Date(2026, 0, jour) });
  const l = [p('a', 10), p('a', 9), p('a', 8), p('a', 7), p('b', 3), p('c', 5), p('c', 1)];
  expect(melanger(l, (x) => x.projet).map((x) => `${x.projet}${x.date.getDate()}`)).toEqual(['a10', 'c5', 'b3', 'a9', 'c1', 'a8', 'a7']);
  expect(melanger([], (x: { date: Date }) => '')).toEqual([]);
});
