// Publie les libellés des axes pour le curseur du CMS (public/admin/curseur.js)
import axes from '../data/axes.json';

export const GET = () => new Response(JSON.stringify(axes), { headers: { 'Content-Type': 'application/json' } });
