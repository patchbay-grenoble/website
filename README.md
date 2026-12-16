# Site du collectif Patchbay

Accès: https://collectif-patchbay.fr
Édition: https://collectif-patchbay.fr/admin/

## Contribuer

Tout se fait depuis l'administration du site, il faut juste un compte éditeur

Les comptes sont créés sur demande:
- Envoyer à un admin le username, le nom et l'email souhaités
- Le nom et l'email apparaissent comme auteur des modifications dans l'historique public du repo git

Il y a seulement trois types de contenu:
- Projets: les projets qui apparaissent sur la cartographie
- Profils (optionnel): une fiche artiste qui liste plusieurs projets, et qui permet de lier plusieurs artistes à un même projet
- Agenda: les events futurs et passés
- Le Flux est listé automatiquement à partir des infos renseignées dans les Projets (pas d'édition manuelle)

Pour publier les changements, une fois les contenus édités:
- "Save" enregistre sans mettre en ligne
- "Publish Changes" en haut à droite: le site est à jour en deux minutes environ

Si le site ne se met pas à jour après publication: Regardez ici https://github.com/patchbay-grenoble/website/actions (cliquer sur l'exécution en rouge pour voir l'erreur)

## Technique

- Site statique généré avec [Astro](https://astro.build), hébergé sur GitHub Pages (le repo doit être public pour ça)
- Tout le contenu vit dans le repo git (git as backend) en Markdown et JSON
- L'administration est [Sveltia CMS](https://github.com/sveltia/sveltia-cms) (`public/admin/config.yml`): chaque "Save" est un commit sur `main`
- La connexion sans compte GitHub est possible grâce à [Sveltia CMS Additions](https://github.com/sveltia/sveltia-cms-additions) déployé sur un Worker Cloudflare (repo `patchbay-grenoble/sveltia-cms-additions`): les comptes et mots de passe sont stockés dans la base du Worker, en dehors de git. Seuls le nom et l'email du compte sont écrits dans les commits (adresse noreply si le compte n'a pas d'email)
- "Publish Changes" lance le workflow CD (`.github/workflows/cd.yml`): CI (types, build avec validation du contenu, tests, HTML, liens internes) puis déploiement. Une CI en échec bloque la mise en ligne
- Pour republier le site suite à des changements via git, il faut créer et push un nouveau tag (qui va trigger le workflow de CD)
- Les fichiers étant stockés dans git (no hosting), il est préférable d'éviter l'upload de gros fichiers binaires (vidéo, audio, images lourdes) pour éviter les problèmes de performance lié à la taille du repo git. Il est recommandé de mettre des liens vers des plateformes externes pour l'audio et la vidéo
