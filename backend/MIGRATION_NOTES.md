# Notes de migration pour la production

## ✅ FK CASCADE résolu (Session 8.7)

Les FK des tables enfants ont maintenant `ON DELETE CASCADE` au niveau DB.
Migration `db7b822d50b9_add_cascade_delete_to_fks.py` appliquée (2026-05-13).

### Chaîne de cascade complète

| Table enfant | Colonne | Référence | on_delete |
|---|---|---|---|
| `community_members` | `community_id` | `communities.id` | CASCADE |
| `community_members` | `user_id` | `users.id` | CASCADE |
| `prayer_sessions` | `community_id` | `communities.id` | CASCADE |
| `prayer_sessions` | `created_by` | `users.id` | SET NULL |
| `contributions` | `session_id` | `prayer_sessions.id` | CASCADE |
| `contributions` | `user_id` | `users.id` | CASCADE |

### Ce qui se passe lors d'un `DELETE communities`

```
communities → community_members (CASCADE)
           → prayer_sessions (CASCADE) → contributions (CASCADE)
```

### Contexte de la dette

La table `community_members` avait été créée dans la migration initiale
(`8fcfc40bf415`) sans `ON DELETE CASCADE`, alors que les modèles SQLAlchemy
avaient déjà `ondelete="CASCADE"`. Les autres tables (`prayer_sessions`,
`contributions`) avaient déjà la FK CASCADE en DB.

### Technique de migration

SQLite ne supporte pas `ALTER TABLE DROP/ADD CONSTRAINT`. La migration
`db7b822d50b9` utilise une récréation manuelle de la table via `op.execute()` :
CREATE TABLE new → INSERT SELECT → DROP TABLE → RENAME.

### Compatibilité PostgreSQL

Le mapping `ondelete="CASCADE"` dans les modèles SQLAlchemy fonctionne
identiquement avec PostgreSQL. La migration suivante en prod utilisera
un `ALTER TABLE ... DROP CONSTRAINT ... ADD CONSTRAINT` natif (pas besoin
de batch mode).

### PRAGMA foreign_keys en prod

`app/db/session.py` active `PRAGMA foreign_keys=ON` via un event listener
SQLAlchemy pour chaque connexion SQLite. Ce pragma est ignoré silencieusement
par les autres dialectes (PostgreSQL, MySQL).
