import { readFile, writeFile } from 'node:fs/promises';

const source = JSON.parse(await readFile('src/data/framer.json', 'utf8'));
const cms = new Map(JSON.parse(await readFile('src/data/framer-projects.json', 'utf8')).map(row => [row.Slug, row]));
const field = (slug, label, type = 'string', extra = {}) => ({ slug, label, type, ...extra });
const rows = (slug, label, subFields) => field(slug, label, 'repeater', { validation: { subFields } });
const title = field('title', 'Title', 'string', { required: true, searchable: true });
const description = field('description', 'Description', 'text');
const image = field('image', 'Image', 'image');
const body = field('body', 'Body', 'text');
const metadata = [field('seo_title', 'SEO title'), field('seo_description', 'SEO description', 'text'), field('seo_image', 'Social image', 'image')];
const archiveOrigin = process.env.FRAMER_MEDIA_ARCHIVE_URL;
if (archiveOrigin && new URL(archiveOrigin).protocol !== 'https:') {
  throw new Error('FRAMER_MEDIA_ARCHIVE_URL must be public HTTPS.');
}
const media = (item, alt = '') => item?.url
  ? { $media: {
    url: archiveOrigin ? new URL(new URL(item.url).pathname.split('/').pop(), archiveOrigin.replace(/\/?$/, '/')).href : item.url,
    alt: item.alt || alt,
  } }
  : undefined;
const meta = ({ title, description, image }) => ({
  seo_title: title, seo_description: description, seo_image: media({ url: image }),
});
const copy = (values, label) => values[values.indexOf(label) + 1];
const numbered = (values, first, count, width) => Array.from({ length: count }, (_, i) => values.slice(first + i * width, first + (i + 1) * width));
const { home, index, contact, missing } = source;
const serviceImages = [home.serviceImages[0], home.serviceImages[1], home.serviceImages[2],
  source.projects.find(project => project.slug === 'gamepad-ui-ps5-xbox')?.cover, undefined,
  source.projects.find(project => project.slug === 'interactive-3d-ocean-cube')?.cover];
const faqAnswers = [
  home.faq.find(value => value.startsWith('I specialize')),
  'Simply reach out through my contact page, and we’ll discuss your project, goals, and timeline before getting started',
  'I primarily use Framer, Figma for UIUX. Photoshop, illustrator for Graphic design and Blender and Unreal Engine for 3D design',
  'Timelines vary based on project complexity, but most designs take 3 weeks, while full websites take 3–6 weeks',
  'Yes! I offer three free rounds of revisions to ensure the final design meets your vision perfectly. Additional revisions are available if needed',
  'I’ve designed for tech startups, agencies, e-commerce, personal brands, and more—but I’m open to working with any industry',
  'Pricing depends on the project scope. Contact me for a custom quote based on your needs and budget',
];
const homeEntry = {
  title: home.hero[1], eyebrow: home.hero[0], description: home.hero[2],
  image: media(home.heroBackground), profile: media(home.profile, 'Illustrated profile of Yil Xtrie'),
  intro_title: 'Hello I am Mahilan Manuel D', intro_description: copy(home.about, 'Hello I am Mahilan Manuel D'),
  about_title: home.about[0],
  about: home.about.filter(value => /^(Aspiring 3D Modeller|My experience spans unreal|I'm currently)/.test(value)).map(body => ({ body })),
  skills: ['Product Design', 'UX Design', 'UI Design', 'Framer', 'Branding', 'Animations', 'Interaction Design', 'Webflow', 'UX Research', 'Front-End Development', 'No-Code', 'Figma'].map(title => ({ title })),
  experience: home.experience.map(row => ({ ...row, image: media(row.image) })),
  process_title: home.process[1], process_summary: home.process[2],
  steps: Array.from({ length: 4 }, (_, i) => {
    const at = home.process.indexOf(String(i + 1));
    return { title: home.process[at + 1], body: home.process[at + 2] };
  }),
  services_title: home.services[0], services_summary: home.services[1],
  services: numbered(home.services, home.services.indexOf('Website Design'), 6, 2)
    .map(([title, body], i) => ({ title, body, image: media(serviceImages[i], title) })),
  tools: home.tools.map(item => ({ image: media(item) })),
  tools_title: 'Toolstack Expertise', tools_summary: copy(home.services, 'Toolstack Expertise'),
  latest_title: 'Our Latest Projects', benefits_title: home.benefits[1], benefits_summary: home.benefits[2],
  benefits: numbered(home.benefits, 3, 4, 4).map(([title, body, alternative, alternative_body]) => ({ title, body, alternative, alternative_body })),
  faq_title: home.faq[1], faq_summary: home.faq[2],
  faq: home.faq.filter(value => /\?$/.test(value)).map((title, i) => ({ title, body: faqAnswers[i] })),
  testimonial_author: 'Dharmar R', testimonial_company: 'Texsonics', testimonial_body: copy(home.faq, 'Texsonics'),
  footer_title: home.footer[1], footer_body: home.footer[2],
  ...meta(home.seo),
};
const framerImage = value => {
  const name = value?.match(/^data:framer\/asset-reference,([^?]+)/)?.[1];
  return name ? { url: 'https://framerusercontent.com/images/' + name } : undefined;
};
const projectEntries = source.projects.map((project, order) => {
  const row = cms.get(project.slug);
  if (!row) throw new Error('Missing Framer CMS record for ' + project.slug);
  const showcase = [
    ...['Image 2', 'Image 3'].map(key => ({ image: framerImage(row[key]) })),
    ...(row.Gallery ?? []).map(value => ({ image: framerImage(value) })),
    ...['Image 4', 'Image 7', 'Image 8'].map((key, index) => ({
      image: framerImage(row[key]), title: row[`Topic ${index + 1} heading`], body: row[`Topic ${index + 1} Content`],
    })),
  ].filter(item => item.image || item.body || item.title);
  return {
  id: 'project-' + project.slug, slug: project.slug, status: 'published',
  data: {
    title: project.title, description: row.Description || '',
    tags: [row['Tag 1'], row['Tag 2']].filter(Boolean).map(title => ({ title })),
    timeline: row.Timeline, value: row['Value Proposition/Type'], tools: row.Tools, services: row.Services,
    live: project.live, display_order: order,
    cover: media(framerImage(row['Image 1']) ?? project.cover, project.title), card: media(project.card, project.title),
    gallery: showcase.map((item, i) => ({ ...item, image: media(item.image, `${project.title} — showcase image ${i + 1}`) })),
    related: project.related.map(title => ({ title })),
    ...meta(project.seo),
  },
  };
});
const page = (slug, data) => ({ id: 'page-' + slug, slug, status: 'published', data });
const menu = (name, entries) => ({ name, label: name === 'primary' ? 'Primary Navigation' : 'Social & Contact', items: entries.map(([label, url]) => ({ type: 'custom', label, url })) });
const seed = {
  $schema: 'https://emdashcms.com/seed.schema.json', version: '1',
  meta: { name: 'Yil Xtrie', description: 'Design portfolio of Mahilan Manuel D' },
  settings: { title: 'Yil Xtrie', tagline: home.hero[2] },
  collections: [
    { slug: 'pages', label: 'Pages', labelSingular: 'Page', urlPattern: '/{slug}',
      supports: ['drafts', 'revisions', 'preview', 'seo'],
      fields: [
        title, field('eyebrow', 'Eyebrow'), description, image, field('profile', 'Profile image', 'image'),
        field('intro_title', 'Profile heading'), field('intro_description', 'Profile description'),
        field('about_title', 'About heading'), rows('about', 'About paragraphs', [body]), rows('skills', 'Skills', [title]),
        rows('experience', 'Experience', [title, field('company', 'Company'), field('type', 'Type'), field('date', 'Date'), image]),
        field('process_title', 'Process heading'), field('process_summary', 'Process introduction'), rows('steps', 'Process steps', [title, body]),
        field('services_title', 'Services heading'), field('services_summary', 'Services introduction'), rows('services', 'Services', [title, body, image]),
        field('tools_title', 'Toolstack heading'), field('tools_summary', 'Toolstack introduction'), rows('tools', 'Tool icons', [image]),
        field('latest_title', 'Latest projects heading'),
        field('benefits_title', 'Benefits heading'), field('benefits_summary', 'Benefits introduction'),
        rows('benefits', 'Benefits comparisons', [title, body, field('alternative', 'Comparison heading'), field('alternative_body', 'Comparison text', 'text')]),
        field('faq_title', 'FAQ heading'), field('faq_summary', 'FAQ introduction'), rows('faq', 'FAQ entries', [title, body]),
        field('testimonial_author', 'Testimonial author'), field('testimonial_company', 'Testimonial company'), field('testimonial_body', 'Testimonial', 'text'),
        field('footer_title', 'Footer heading'), field('footer_body', 'Footer text', 'text'),
        rows('stats', 'Contact statistics', [title, body]), field('phone', 'Telephone link'),
        ...metadata,
      ] },
    { slug: 'projects', label: 'Projects', labelSingular: 'Project', urlPattern: '/projects/{slug}',
      supports: ['drafts', 'revisions', 'preview', 'seo'],
      fields: [title, description, rows('tags', 'Tags', [title]), field('timeline', 'Timeline'), field('value', 'Project type'),
        field('tools', 'Tools'), field('services', 'Services'), field('live', 'Live site'), field('display_order', 'Display order', 'integer'),
        field('cover', 'Cover image', 'image'), field('card', 'Listing image', 'image'), rows('gallery', 'Showcase', [image, title, body]),
        rows('related', 'Related project slugs', [title]), ...metadata] },
  ],
  menus: [
    menu('primary', [['Services', '/#services'], ['Projects', '/projects'], ['Contact', '/contact'], ['Resume', 'https://drive.google.com/file/d/1sieQVdIwavPpPFYnB3krBDcVNjzebXgc/view?usp=sharing']]),
    menu('social', [['LinkedIn', 'https://www.linkedin.com/in/yil-xtrie/'], ['Instagram', 'https://www.instagram.com/yilxtrie/'],
      ['X', 'https://x.com/yilxtrie'], ['ArtStation', 'https://www.artstation.com/yilxtrie'], ['Behance', 'https://www.behance.net/yilxtrie'], ['Email', 'mailto:yilxtrie@gmail.com']]),
  ],
  content: {
    pages: [
      page('home', homeEntry),
      page('projects', { title: index.copy[1], eyebrow: index.copy[0], ...meta(index.seo) }),
      page('contact', { title: contact.copy[0], description: contact.copy[1], phone: contact.phone,
        stats: numbered(contact.copy, 2, 3, 2).map(([title, body]) => ({ title, body })),
        testimonial_author: contact.copy[10], testimonial_company: contact.copy[11], testimonial_body: contact.copy[12], ...meta(contact.seo) }),
      page('404', { title: 'Whoa! That didn’t work out.', description: missing.copy.find(value => value.includes('looking for')) || 'The page you are looking for either doesn’t exist or is currently unavailable.', ...meta(missing.seo) }),
    ],
    projects: projectEntries,
  },
};
await writeFile('seed/seed.json', JSON.stringify(seed, null, 2) + '\n');
