# Cardfolio

Portfolio public de Game Design construit avec Next.js et Supabase.

## 1. Prérequis
- Node.js 20+
- Un projet Supabase avec les tables `games`, `cards`, `card_versions`
- Un bucket Storage public nommé `card-images`

## 2. Configuration locale
Copier `.env.example` vers `.env.local`, puis renseigner l'URL du projet Supabase et la clé publique/anon (jamais la `service_role`).

```bash
npm install
npm run dev
```

## 3. Sécurité administrateur
L'écran `/admin` utilise Supabase Auth par email et mot de passe.
Dans Supabase > Authentication > Users, créer ton utilisateur.
Ensuite, attribuer le rôle `admin` à cet utilisateur dans SQL Editor :

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'TON_EMAIL';
```

Puis exécuter le SQL de `supabase/security.sql`. Les visiteurs peuvent lire les données publiques, mais seules les sessions ayant `app_metadata.role = admin` peuvent créer, modifier et supprimer les contenus.

## 4. Déploiement
Importer le dépôt GitHub dans Vercel, puis ajouter les deux variables d'environnement depuis `.env.example`.

## Important
Ne jamais exposer une clé `service_role` dans le navigateur ou dans un dépôt GitHub.
