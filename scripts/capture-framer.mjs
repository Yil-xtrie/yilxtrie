import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { load } from 'cheerio';

const directory = process.argv[2];
if (!directory) throw new Error('Pass the directory containing the Framer HTML and sitemap.xml.');
const read = async name => load(await readFile(join(directory, name + '.html'), 'utf8'));
const manifest = load(await readFile(join(directory, 'sitemap.xml'), 'utf8'), { xml: true });
const routes = manifest('loc').map((_, node) => new URL(manifest(node).text()).pathname).get();
const unique = values => [...new Set(values.filter(Boolean))];
const clean = value => value.replace(/\s+/g, ' ').trim();
const desktop = $ => $('#main > .ssr-variant').first();
const named = (root, name) => root.find(`[data-framer-name="${name}"]`);
const texts = ($, root, selector = 'h1,h2,h3,h4,h5,p') =>
  unique(root.find(selector).map((_, el) => clean($(el).text())).get());
const images = ($, root) => {
  const seen = new Set();
  return root.find('img').map((_, el) => {
    const source = $(el).attr('src');
    if (!source?.startsWith('https://framerusercontent.com/')) return;
    const url = new URL(source);
    const alt = $(el).attr('alt') || '';
    url.search = '';
    if (seen.has(url.href)) return;
    seen.add(url.href);
    return { url: url.href, alt };
  }).get();
};
const seo = $ => ({
  title: $('title').text(),
  description: $('meta[name=description]').attr('content') || '',
  image: $('meta[property="og:image"]').attr('content') || '',
});
const links = ($, root) => root.find('a[href]').map((_, a) => $(a).attr('href')).get();
const anchors = ($, root) => unique(root.find('[id]').map((_, node) => $(node).attr('id')).get())
  .filter(id => !id.startsWith('framer') && id !== 'overlay');
const $home = await read('home');
const home = desktop($home);
const $index = await read('projects');
const index = desktop($index);
const $contact = await read('contact');
const contact = named(desktop($contact), 'Contact section').first();
const $missing = await read('404');
const projects = [];
for (const path of routes.filter(path => path.startsWith('/projects/'))) {
  const slug = path.split('/').pop();
  const $ = await read('projects--' + slug);
  const doc = desktop($);
  const detail = doc.find('#project-detailed').first();
  const title = clean(detail.find('h1').first().text());
  const copy = texts($, detail);
  const facts = Object.fromEntries(['Services', 'Tools', 'Value', 'Timeline'].map(label => {
    const at = copy.indexOf(label);
    const value = at >= 0 ? copy[at + 1] : '';
    return [label.toLowerCase(), ['Services', 'Tools', 'Value', 'Timeline', 'Showcase'].includes(value) ? '' : value || ''];
  }));
  const lead = named(detail, 'left div').first();
  const description = texts($, lead, 'p').find(value => !['Contact Me', 'Site Preview'].includes(value)) || '';
  const gallery = images($, detail);
  const cover = gallery.shift();
  const card = index.find(`a[href*="/${slug}#"]`).first();
  const tags = texts($index, named(card, 'tags').first(), 'p');
  const related = unique(links($, doc.find('#projects').first()).map(href => href.match(/([^/#]+)#project-detailed$/)?.[1]));
  const live = lead.find('a').filter((_, node) => clean($(node).text()) === 'Site Preview').first().attr('href');
  if (!title || !cover) throw new Error('Missing project title or cover: ' + slug);
  projects.push({ slug, title, description, ...facts, tags, cover, card: images($index, card)[0] || cover,
    gallery, live: /^https?:\/\//.test(live || '') ? live : '', related, seo: seo($), anchors: anchors($, doc) });
}

const about = named(home, 'About-Me').first();
const processSection = named(home, 'Process section').first();
const services = named(home, 'Services').first();
const benefits = named(home, 'Benefits').first();
const faq = named(home, 'FAQs').first();
const hero = named(home, 'Hero').first();
const footer = home.find('#contact').last();
const heroSlugs = unique(links($home, hero).map(href => href.match(/\.\/projects\/([^/#]+)/)?.[1]));
const homeData = {
  hero: texts($home, hero),
  heroSlugs,
  heroBackground: images($home, named(hero, 'bg animation').first())[0],
  logo: images($home, named(home, 'logo').first())[0],
  about: texts($home, about),
  profile: images($home, named(about, 'Profile-picture').first())[0],
  experience: named(about, 'JobTitle').map((_, node) => {
    const row = $home(node).closest('[data-framer-name="Dekstop"]');
    return row.length ? {
      title: clean($home(node).text()),
      company: clean(named(row, 'CompanyName').first().text()),
      type: clean(named(row, 'JobType').first().text()),
      date: clean(named(row, 'date').first().text()),
      image: images($home, row)[0],
    } : null;
  }).get().filter((row, i, all) => row.title && all.findIndex(other => other.title === row.title) === i),
  process: texts($home, processSection),
  services: texts($home, services),
  serviceImages: images($home, named(services, 'Services Bento ').first()),
  tools: ['Tools1', 'Tools2'].flatMap(name => images($home, named(services, name).first())),
  benefits: texts($home, benefits),
  faq: texts($home, faq),
  footer: texts($home, footer),
  seo: seo($home),
  anchors: anchors($home, home),
};
const data = {
  routes,
  projects,
  home: homeData,
  index: { copy: texts($index, named(index, 'projects section').first()), seo: seo($index), anchors: anchors($index, index) },
  contact: { copy: texts($contact, contact), budgets: $contact(contact.find('select').first()).find('option').map((_, el) => clean($contact(el).text())).get().slice(1),
    phone: links($contact, contact).find(link => link.startsWith('tel:')) || '', seo: seo($contact) },
  missing: { copy: texts($missing, desktop($missing)), seo: seo($missing) },
};
await mkdir('src/data', { recursive: true });
await writeFile('src/data/framer.json', JSON.stringify(data, null, 2) + '\n');
console.log(`Captured ${projects.length} projects and ${routes.length} sitemap routes.`);
