import type { APIRoute } from 'astro';
import { getProjects } from '../utils/portfolio';

export const GET: APIRoute = async () => {
  const projects = await getProjects();
  const paths = ['/', '/projects', '/contact', ...projects.map(project => '/projects/' + encodeURIComponent(project.slug))];
  const xml = '<?xml version="1.0" encoding="utf-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths.map(path => '<url><loc>https://yilxtrie.com' + path + '</loc></url>').join('') + '</urlset>';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
