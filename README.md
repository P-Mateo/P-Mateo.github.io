# L'archipel

Le portfolio de Mateo Pereira : un monde 3D d'îles volantes à explorer dans le navigateur.

- **Une île par sujet** : profil, projets universitaires, projets personnels, expérience, compétences, formation, contact, et une île cachée qui s'ouvre une fois toutes les autres visitées.
- **Une luciole** suit la souris et éclaire vraiment le décor la nuit.
- **Mode jour et mode nuit**, avec aurore boréale, lampadaires et cristaux lumineux.
- **Des surprises au hasard** traversent le ciel derrière les îles : baleine, dragon, navire volant, ovni, étoiles filantes…
- **Une version rapide** sans 3D, affichée aussi quand le navigateur ne gère pas WebGL.

## Lancer le projet

```bash
npm install
npm run dev
```

## Où modifier quoi

| Je veux changer… | Fichier |
|---|---|
| Les textes, projets, compétences, liens | `src/data/content.ts` |
| Le CV | `public/cv-mateo-pereira.pdf` |
| La place des îles et les cadrages | `src/world/layout.ts` |
| Le décor des îles | `src/world/archipelago.ts` |
| Les surprises du ciel et leur fréquence | `src/world/events.ts` |
| Le ciel, l'eau, les nuages | `src/world/atmosphere.ts` |
| La photo du décor et le halo lumineux | `src/world/photo.ts` |

Pour ajouter une surprise, écris une fonction `build…` et ajoute une ligne dans la liste `SURPRISES`.

En développement, `__world.debug.surprise("baleine", 0.4)` dans la console déclenche une surprise à la demande.
