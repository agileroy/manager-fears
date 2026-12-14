# Managers Fears

Outil en ligne (français et anglais) pour le jeu de cartes **Managers Fears** de [Jean-Christophe Pagès](https://www.linkedin.com/in/jcpages/) : dix cartes qui nomment les craintes des managers face au lâcher-prise. Seul, en coaching ou en groupe : classer ses craintes, voir comment elles évoluent, en tirer des actions concrètes.

**Ouvrir l'outil :** https://agileroy.github.io/manager-fears/ · **Les ateliers :** https://agileroy.github.io/manager-fears/ateliers.html

Construit sur la base de [Moving Motivators](https://github.com/agileroy/moving-motivators) (même architecture, même projet Firebase).

## Les dix craintes

Utilité, Capacité, Contrôle, Légitimité, Maîtrise, Posture, Recul, Réputation, Responsabilité, Arbitrage. Chaque carte porte la crainte et la phrase « Je crains… » du jeu, et, ajoutés par l'outil, des pièges fréquents, des pas de côté à essayer et deux questions.

## Exercice seul

1. **Découvrir** : les dix cartes, puis le sujet : *Mes craintes aujourd'hui* (par défaut) ou *L'effet d'un changement* (passage en agile, réorganisation…).
2. **Classer** : on pioche les cartes une à une et on les pose de la moins présente (à gauche) à la plus forte (à droite) ; glisser-déposer, boutons ‹ › ou clavier.
3. **Situer** : chaque carte monte si la crainte s'est renforcée ces derniers temps (ou si le changement l'augmente), descend si elle s'est atténuée.
4. **Débriefer** : questions générales, puis les **trois craintes les plus fortes** avec les questions d'auto-diagnostic et un « pas de côté » (piège, intention cachée, comportement à tester), les craintes en hausse et en baisse, les **actions** (une situation concrète, cette semaine, avec qui, quand) et des notes. Compte rendu copié, impression / PDF ou fichier `.json` (rouvrable depuis l'étape 1).

Aucune donnée ne quitte le navigateur.

## Séance de groupe

`…/manager-fears/equipe.html` (lien « Animer une séance de groupe »). Deux formats :

- **Entre managers** (ateliers 1 et 6 du guide) : chacun classe et situe ses craintes, puis partage. L'animateur voit le tableau du groupe, les craintes les plus fortes (et dans combien de top 3), celles qui montent, celles qui s'apaisent, et les questions de débat.
- **Regards croisés** (atelier 3) : on indique le prénom du manager. Au début, chacun dit s'il est le manager ou un collaborateur ; le manager classe ses craintes, les collaborateurs celles qu'ils perçoivent chez lui (classement seul, pas d'étape « Situer »). L'animateur voit, crainte par crainte, la force ressentie et la force perçue, et les écarts : *plus forte que ce qui se voit*, *plus visible que ce qui est ressenti*, *vue de la même façon*.

Nominatif ou anonyme, partage volontaire (jamais les actions ni les notes), retrait possible, séance fermable, synthèse, impression, fichier `.json` relisible hors connexion : comme Moving Motivators. Le VPN de l'entreprise (Zscaler) bloque Firebase : ouvrir la séance hors VPN ou depuis un téléphone.

## Les ateliers

`ateliers.html` reprend les six idées d'ateliers du guide de facilitation de Jean-Christophe Pagès (texte d'origine) et dit, pour chacune, ce que l'outil apporte.

## Tuto vidéo

Un tuto de 1 min 30 (bouton « Voir le tuto vidéo » à l'étape Découvrir, en français) montre l'exercice seul de bout en bout (découvrir, classer, situer, débriefer), puis la séance de groupe et les six formats d'atelier. Fichiers : `site/video/tuto.mp4`, aperçu `.jpg`, sous-titres `.vtt` ; composant `site/js/tuto-video.js` (rien n'est chargé avant le clic).

## Architecture

Thème aux couleurs du jeu : cramoisi de la couverture, cartes reproduites avec leur bandeau de couleur, titres en Bebas Neue et texte en Nunito (polices auto-hébergées dans `site/fonts`, licence SIL OFL), thème clair et sombre.


Site statique (HTML, CSS, JavaScript en modules, sans build), publié sur GitHub Pages.

- `site/js/core.js` : logique pure (classement, positions, top 3, compte rendu, fichiers), testée avec Node.js ;
- `site/js/i18n.js` : textes et contenu des cartes, en français et en anglais (bouton FR / EN, ou `?lang=en`) ;
- `site/js/icons.js` et `site/img/cards/` : illustrations officielles des cartes (vignettes, et cartes entières sur la page des ateliers) ;
- `site/js/app.js` : exercice ; `site/js/shared.js` : briques communes ; `site/js/guide.js` : page des ateliers ;
- `site/js/team-core.js` : séances de groupe, logique pure (dont la comparaison des regards croisés) ;
- `site/js/team-store.js` : seul module qui parle à Firebase ; `site/js/team-participant.js` ; `site/js/facilitator.js`.

### Firebase : projet partagé avec Moving Motivators

Même projet (`moving-motivators-vleroy`), même configuration web, branche **`managerFears`** :

```
managerFears/
  keys/<séance>                      clé d'animation (jamais lisible)
  sessions/<séance>/
    meta                             title, kind (peers | mirror), mode, change, manager, named, closed, createdAt
    owners/<uid>                     clé présentée par chaque animateur
    participants/<uid>               name, role (self | mirror), order, levels, updatedAt
```

Les règles d'une Realtime Database se publient **d'un seul bloc** : publier le `database.rules.json` d'un outil seul effacerait la branche de l'autre. Chaque dépôt garde donc sa branche, et le job `rules` du workflow lit le fichier de Moving Motivators dans son dépôt, fusionne les deux (`scripts/merge-rules.mjs`) puis publie. Si le fichier de Moving Motivators est illisible, rien n'est publié.

Moving Motivators et [Fearless Teams](https://github.com/agileroy/fearless-teams) (branche `fearlessTeams`) partagent aussi le projet : le job lit les règles des deux autres dépôts et les fusionne avec les nôtres, et ils font de même : un push sur l'un des trois dépôts publie toujours les trois branches.

**Secret** : ajouter `FIREBASE_SERVICE_ACCOUNT` (le même compte de service que Moving Motivators) dans les secrets du dépôt ; sans lui, le job est sauté avec un avertissement.

## Développer

```sh
npm test        # tests du cœur métier et des règles
npm run serve   # http://localhost:8080
```

## Méthode

Développement piloté par les spécifications avec [OpenSpec](https://github.com/Fission-AI/OpenSpec) : `openspec/specs/` décrit le comportement attendu. Commandes Claude Code : `/opsx:explore`, `/opsx:propose`, `/opsx:apply`, `/opsx:archive`.

## Droits

Managers Fears est un jeu de cartes de [Jean-Christophe Pagès](https://www.linkedin.com/in/jcpages/). Ses illustrations (`site/img/cards/`), les textes des cartes et les ateliers de son guide de facilitation sont reproduits avec son accord écrit (page des ateliers : texte d'origine en français, traduit en anglais). Pièges, pas de côté et questions propres à chaque carte, ainsi que le code : ajouts de cet outil.
