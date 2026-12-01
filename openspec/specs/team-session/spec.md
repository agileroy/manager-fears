# team-session Specification

## Purpose
Les séances de groupe (equipe.html) : « entre managers » (atelier 1 en variante, atelier 6 à distance) et « regards croisés » (atelier 3). Firebase Realtime Database, branche managerFears du projet partagé avec Moving Motivators.

## Requirements

### Requirement: Créer une séance
L'animateur SHALL choisir un nom, un format (entre managers ou regards croisés), le sujet (entre managers seulement) ou le prénom du manager (regards croisés), et nominatif ou anonyme. Le format SHALL ne plus pouvoir changer ensuite.

### Requirement: Partager volontairement
Chaque participant SHALL choisir au débrief de partager son classement (prénom en nominatif, rôle, ordre, positions), jamais ses actions ni ses notes, et pouvoir le retirer. En regards croisés, il indique à l'étape 1 s'il est le manager ou un collaborateur.

### Requirement: Vue entre managers
L'animateur SHALL voir le tableau du groupe (une colonne par crainte, rangée par force moyenne, un point par personne et la position moyenne), les questions de débat, les plus fortes (avec le nombre de top 3), celles en hausse (nombre de personnes pour qui elle est forte et monte) et celles qui s'apaisent.

### Requirement: Vue regards croisés
L'animateur SHALL voir, crainte par crainte, la force ressentie par le manager et la force perçue par l'équipe (moyenne et classement de chacun), puis les écarts d'au moins 2 places : « plus forte que ce qui se voit » et « plus visible que ce qui est ressenti », et ce qui est « vu de la même façon ».

#### Scenario: En attente du manager
- **GIVEN** des collaborateurs ont partagé, pas le manager
- **WHEN** l'animateur regarde la séance
- **THEN** les craintes sont rangées selon l'équipe et un message indique l'attente du manager

### Requirement: Sécurité
Les règles SHALL limiter chaque participant à son propre classement, réserver la lecture de tous les classements aux animateurs présentant la clé, refuser tout prénom en séance anonyme et tout rôle « miroir » hors regards croisés.

### Requirement: Garder une trace
L'animateur SHALL pouvoir copier une synthèse, imprimer, enregistrer la séance en .json et la relire sans connexion à Firebase.
