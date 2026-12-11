import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleContact, type ContactConfig } from '../../utils/contact-service';
import captured from '../../data/framer.json';

export const POST: APIRoute = ({ request, url }) => handleContact(request, url, env as ContactConfig, captured.contact.budgets);
