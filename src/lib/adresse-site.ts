import { getCollection } from 'astro:content';
import { adresses } from './adresse';

// Adresses des pages, calculées une fois par collection pour que deux Noms de même adresse ne cassent pas le build
const cartes = {
  projets: adresses(await getCollection('projets')),
  profils: adresses(await getCollection('profils')),
  tags: adresses(await getCollection('tags')),
};

export const adresse = (e: { collection: keyof typeof cartes; id: string }): string => cartes[e.collection].get(e.id)!;
