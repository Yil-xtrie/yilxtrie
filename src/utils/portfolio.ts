import { getEmDashCollection, getEmDashEntry } from 'emdash';
import seed from '../../seed/seed.json';

export type Media = { id?: string; src?: string; provider?: string; meta?: Record<string, unknown>; alt?: string; width?: number; height?: number };
export type Row = {
  title: string;
  body?: string;
  image?: Media;
  company?: string;
  type?: string;
  date?: string;
  alternative?: string;
  alternative_body?: string;
};
type Metadata = { seo_title?: string; seo_description?: string; seo_image?: Media };
export type Page = Metadata & {
  title: string;
  description?: string;
  eyebrow?: string;
  image?: Media;
  profile?: Media;
  intro_title?: string;
  intro_description?: string;
  about_title?: string;
  about?: Row[];
  skills?: Row[];
  experience?: Row[];
  process_title?: string;
  process_summary?: string;
  steps?: Row[];
  services_title?: string;
  services_summary?: string;
  services?: Row[];
  tools_title?: string;
  tools_summary?: string;
  tools?: Row[];
  latest_title?: string;
  benefits_title?: string;
  benefits_summary?: string;
  benefits?: Row[];
  faq_title?: string;
  faq_summary?: string;
  faq?: Row[];
  testimonial_author?: string;
  testimonial_company?: string;
  testimonial_body?: string;
  footer_title?: string;
  footer_body?: string;
  stats?: Row[];
  phone?: string;
};
export type Project = Metadata & {
  slug: string;
  title: string;
  description?: string;
  tags?: Row[];
  timeline?: string;
  value?: string;
  tools?: string;
  services?: string;
  live?: string;
  cover?: Media;
  card?: Media;
  gallery?: Row[];
  related?: Row[];
  display_order?: number;
};

// Only used while the local CMS is being set up, or for the shared shell on an empty deployment.
function seedMedia(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(seedMedia);
  if (!value || typeof value !== 'object') return value;
  if ('$media' in value) {
    const media = value.$media as { url: string; alt?: string };
    return { src: media.url, alt: media.alt };
  }
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, seedMedia(item)]));
}

export async function getPage(slug: string): Promise<Page> {
  const { entry } = await getEmDashEntry('pages', slug);
  if (entry) return entry.data as unknown as Page;
  return seedMedia(seed.content.pages.find(page => page.slug === slug)?.data) as Page;
}

const byOrder = (a: Project, b: Project) =>
  (a.display_order ?? Infinity) - (b.display_order ?? Infinity) || a.title.localeCompare(b.title);

export async function getProjects(): Promise<Project[]> {
  const { entries, error } = await getEmDashCollection('projects', { limit: 100 });
  if (error && import.meta.env.DEV) {
    return seed.content.projects.map(({ slug, data }) => ({ slug, ...seedMedia(data) as Omit<Project, 'slug'> }));
  }
  if (error) throw new Error('Could not query projects', { cause: error });
  return entries.map(({ id, data }) => ({ ...data, slug: id }) as unknown as Project).sort(byOrder);
}

export async function getProject(slug: string): Promise<Project | undefined> {
  const { entry, error } = await getEmDashEntry('projects', slug);
  if (entry) return { ...entry.data, slug: entry.id } as unknown as Project;
  if (error && import.meta.env.DEV) return (await getProjects()).find(project => project.slug === slug);
  if (error) throw new Error('Could not query project', { cause: error });
}

export function webLink(value?: string): string | undefined {
  return value && /^https?:\/\//i.test(value) ? value : undefined;
}
