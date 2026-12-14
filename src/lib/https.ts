import { z } from 'astro/zod';

// Liens : adresse complète en https, comme exigé par le CMS ; sans https://, « snd.click/x » deviendrait un lien interne.
// Le motif du CMS (*https dans public/admin/config.yml) ne doit rien accepter que ce schéma refuse (test admin-config)
export const https = z.url({ protocol: /^https$/, hostname: z.regexes.domain, error: 'Adresse complète commençant par https://' });
