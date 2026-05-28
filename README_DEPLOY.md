Deploying to Railway

Railway is a great free-friendly option that works well for Node + PostgreSQL apps and usually does not require a credit card for small projects.

Prerequisites
- Install `railway` CLI: https://docs.railway.com/develop/cli
- Docker installed locally for local test builds (optional)

Quick deploy steps

1. Login and create or link a Railway project

```bash
npm install -g @railway/cli
railway login
railway init
```

During `railway init`, choose:
- "Use an existing project" if you already have one
- or create a new project

2. Add Postgres

```bash
railway add postgres
```

Railway will output a `DATABASE_URL`. Set it as a Railway variable:

```bash
railway variables set DATABASE_URL="<your-database-url>"
```

3. Deploy

```bash
railway up --detach
```

4. Run migrations

```bash
database_url="$(railway variables get DATABASE_URL)" npm exec -- drizzle-kit push --config drizzle.config.ts
```

Notes
- The app uses port `5050`; Railway will route incoming traffic automatically.
- Store sensitive values like WhatsApp session data or group IDs as Railway variables:
  `railway variables set WHATSAPP_SESSION="..." GROUP_ID="..."`
- `Dockerfile` is already present, so Railway can build the service directly.

GitHub Actions CI (Railway)

1. Create a repository secret `RAILWAY_TOKEN` with your Railway API token.
2. The workflow `.github/workflows/deploy-railway.yml` will build the project and run `railway up --detach` on pushes to `main`.

---

Deploying to Fly.io

Prerequisites
- Install `flyctl`: https://fly.io/docs/hands-on/install-flyctl/
- Docker installed (for local build) and logged in if pushing images

Quick deploy steps

1. Login and create app

```bash
flyctl auth login
flyctl apps create daily-verse-bot
```

2. Provision Postgres (recommended via Fly Postgres)

```bash
flyctl postgres create --name dailyverse-db
# follow prompts, then attach to your app and set DATABASE_URL
flypg attach --app daily-verse-bot dailyverse-db
```

3. Set secrets (if using external DB)

```bash
flyctl secrets set DATABASE_URL="postgres://<user>:<pw>@<host>:5432/dailyverse"
```

4. Deploy

```bash
flyctl deploy
```

5. Run migrations

If you use drizzle-kit for migrations, run:

```bash
flyctl ssh console -C "DATABASE_URL=\"$DATABASE_URL\" npm exec -- drizzle-kit push --config drizzle.config.ts"
```

Notes
- The app listens on port 5050; Fly will map the internal port automatically.
- Store sensitive values (WhatsApp session tokens, group IDs) as Fly secrets: `flyctl secrets set KEY=value`.
- If you need persistent storage for uploads, configure Fly volumes or an external object store.

GitHub Actions CI

1. Create a repository secret `FLY_API_TOKEN` with your Fly API token.
2. The included workflow `.github/workflows/deploy-fly.yml` will build the project and run `flyctl deploy --remote-only` on pushes to `main`.

Make sure to update the `app` name in `fly.toml` and the workflow if you choose a different Fly app name.
