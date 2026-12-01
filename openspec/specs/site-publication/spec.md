# site-publication Specification

## Purpose
Publication du site statique et des règles Firebase.

## Requirements

### Requirement: Publication
Chaque push sur main SHALL lancer les tests ; s'ils passent, publier les règles Firebase puis site/ sur GitHub Pages (https://agileroy.github.io/manager-fears/), avec les fichiers versionnés (__VERSION__).

### Requirement: Règles d'un projet partagé
Les règles de la base étant publiées d'un seul bloc, le job SHALL fusionner database.rules.json (branche managerFears) avec celui de Moving Motivators lu dans son dépôt (branche movingMotivators), et SHALL ne rien publier si ce fichier est illisible ou si une branche manque.
