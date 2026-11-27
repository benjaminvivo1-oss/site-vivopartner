# Site vivopartner.com (Vivo Partner · Aplomb)

Site statique construit avec [Astro](https://astro.build), hébergé sur Vercel.
Les pages sont générées automatiquement depuis la maquette Aplomb (15 pages + page 404).

## Organisation

| Dossier | Contenu |
|---|---|
| `tools/src/` | Copie des pages de la maquette (format `.dc.html`) |
| `tools/convert.mjs` | Transforme la maquette en pages du site (`npm run convert`) |
| `tools/head-par-page.html` | Balises SEO de chaque page (titre, description, données structurées) |
| `src/pages/`, `src/components/gen/` | Pages générées : ne pas modifier à la main, modifier la maquette puis reconvertir |
| `src/components/Header.astro`, `src/pages/404.astro` | Écrits à la main |
| `src/scripts/site.js` | Menu mobile, accordéon, recherches, calculateur, animations, envoi des formulaires |
| `api/contact.js` | Fonction Vercel : envoie les demandes des formulaires par e-mail via Brevo |
| `vercel.json` | Redirections des anciennes adresses et en-têtes de sécurité (CSP) |
| `scripts/check-csp.mjs` | Lancé à chaque build : bloque la mise en ligne si un script serait refusé par la CSP |
| `public/` | Images, polices Satoshi, icônes, `robots.txt`, `llms.txt` |

## Commandes

```powershell
npm install          # une seule fois
npm run convert      # maquette -> pages du site
npm run build        # construit le site dans dist/ et vérifie la CSP
npm run preview      # affiche le site construit sur http://localhost:4321
npm run check        # vérifie les liens et images du site construit
```

## Vercel

- Variables d'environnement (Settings > Environment Variables) : `BREVO_API_KEY` (obligatoire pour les formulaires),
  `CONTACT_FROM` et `CONTACT_TO` (facultatives), `PUBLIC_PLAUSIBLE_DOMAIN` (facultative, mesure d'audience sans cookie).
- Chaque branche envoyée sur GitHub donne une adresse de test ; la branche `main` est le site en ligne.

## Redirections

`/aplomb/` et l'ancienne page `/visibilite-locale/` renvoient vers l'accueil (redirections permanentes dans `vercel.json`).
