# site-publication Specification

## Purpose
Publication du site statique et des règles Firebase.

## Requirements

### Requirement: Publication
Chaque push sur main SHALL lancer les tests ; s'ils passent, publier les règles Firebase puis site/ sur GitHub Pages (https://agileroy.github.io/manager-fears/), avec les fichiers versionnés (__VERSION__).

### Requirement: Règles d'un projet partagé
Les règles de la base étant publiées d'un seul bloc, le job SHALL fusionner database.rules.json (branche managerFears) avec ceux de Moving Motivators (branche movingMotivators) et de Fearless Teams (branche fearlessTeams) lus dans leurs dépôts, et SHALL ne rien publier si l'un est illisible ou si une branche manque.
