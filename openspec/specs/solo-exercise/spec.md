# solo-exercise Specification

## Purpose
L'exercice seul (atelier 1 du guide, qui contient le top 3 de l'atelier 2 et le pas de côté de l'atelier 4) : découvrir, classer, situer, débriefer. Aucune donnée ne quitte le navigateur.

## Requirements

### Requirement: Découvrir et choisir le sujet
L'étape 1 SHALL présenter les dix cartes et le sujet : « Mes craintes aujourd'hui » (par défaut) ou « L'effet d'un changement » (avec le changement décrit). Un prénom facultatif SHALL pouvoir être saisi.

### Requirement: Classer en piochant
L'étape 2 SHALL partir d'une pioche mélangée ; l'utilisateur pose chaque carte de la moins présente (à gauche) à la plus forte (à droite), à la souris, au toucher ou au clavier. L'étape suivante SHALL n'être accessible qu'une fois toutes les cartes posées.

### Requirement: Situer chaque crainte
L'étape 3 SHALL placer chaque carte sur 5 positions autour d'une ligne : de « Nettement atténuée » à « Nettement renforcée » (ces derniers temps), ou de « Fortement atténuée » à « Fortement augmentée » (effet du changement). Vers le haut, la crainte augmente.

### Requirement: Débriefer
L'étape 4 SHALL montrer le tableau, des questions générales, les trois craintes les plus fortes avec les questions d'auto-diagnostic, les questions de la carte et un « pas de côté » dépliable, les craintes en hausse et en baisse, des actions (quoi, crainte, avec qui, quand) et des notes. Le compte rendu SHALL pouvoir être copié, imprimé et enregistré en .json, puis rouvert.

#### Scenario: Top 3
- **GIVEN** un classement terminé
- **WHEN** l'utilisateur arrive au débrief
- **THEN** les trois cartes les plus à droite sont présentées, la plus forte d'abord

### Requirement: Classement seul
Dans une séance « regards croisés », le parcours SHALL sauter l'étape 3 (étapes affichées 1, 2, 3 : Découvrir, Classer, Débriefer) et les positions SHALL rester sur la ligne. Un collaborateur SHALL classer les craintes qu'il perçoit chez le manager (de la moins visible à la plus visible), sans section actions.
