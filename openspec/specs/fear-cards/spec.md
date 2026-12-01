# fear-cards Specification

## Purpose
Les dix cartes du jeu Managers Fears de Jean-Christophe Pagès et le contenu que l'outil leur ajoute.

## Requirements

### Requirement: Dix craintes
L'outil SHALL proposer dix cartes, dans cet ordre d'identifiants : usefulness (Utilité), capability (Capacité), control (Contrôle), legitimacy (Légitimité), mastery (Maîtrise), posture (Posture), distance (Recul), reputation (Réputation), accountability (Responsabilité), arbitration (Arbitrage). Chaque carte SHALL porter le nom, la crainte et la phrase « Je crains… » du jeu d'origine, une teinte, l'illustration officielle de la carte, au moins deux pièges, deux pas de côté et deux questions rédigés pour l'outil.

#### Scenario: Détail d'une carte
- **GIVEN** une carte affichée
- **WHEN** l'utilisateur la touche
- **THEN** un panneau non modal montre la crainte, la phrase « Je crains… », les pièges et les pas de côté

### Requirement: Deux langues
L'interface, le contenu des cartes et la page des ateliers SHALL exister en français et en anglais, avec les mêmes clés de texte ; la langue se choisit par le bouton FR / EN (mémorisé) ou le paramètre `?lang=`.

### Requirement: Crédit
Chaque page SHALL créditer Jean-Christophe Pagès et lier son profil LinkedIn ; le pied de page SHALL distinguer ce qui vient du jeu de ce qui est une création de l'outil.
