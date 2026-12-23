# Liste de cadeaux (famille Delamare)

Petite appli web familiale pour gérer des listes de Noël : chacun a sa liste, la famille réserve des cadeaux, propose des idées et commente, sans que la personne concernée ne le voie.

Vite + React + TypeScript + Mantine, Supabase (Postgres + Auth), hébergée sur Cloudflare Workers (assets statiques) : https://kdo.delamare.eu

## Lancer en local

Prérequis : Node 20+ et Docker.

```bash
npm install
npx supabase start      # Postgres + Auth locaux, migrations appliquées
npx supabase db reset   # rejoue migrations + données de test (supabase/seed.sql)
cp .env.example .env.local   # puis y mettre l'URL locale et la clé anon (npx supabase status)
npm run dev             # http://localhost:5173
```

Comptes de test (local uniquement) : `marie@local.test`, `paul@local.test`, `lea@local.test`, mot de passe `cadeaux-local`.

## Documentation

- [docs/BESOINS.md](docs/BESOINS.md) : fonctionnalités, schéma de base de données et règles RLS
- [docs/DESIGN.md](docs/DESIGN.md) : charte visuelle et règles d'ergonomie
- [docs/EXPLOITATION.md](docs/EXPLOITATION.md) : sauvegarde, restauration et anti-pause de Supabase
- [CLAUDE.md](CLAUDE.md) : stack, contraintes techniques, déploiement et plan d'action
