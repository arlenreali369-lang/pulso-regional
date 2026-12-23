# Pulso Regional

> *O que move João Neiva, Ibiraçu e Aracruz — em um só clique.*

Plataforma regional de notícias, pautas coletivas, **Enquete da Semana patrocinada**, publicidades locais segmentadas e **Radar RSS diário** para **João Neiva, Ibiraçu e Aracruz (ES)**.

## O que já está incluído

- **Capa Pública (`/`)**: filtros por cidade (`Todas`, `João Neiva`, `Ibiraçu`, `Aracruz`) e tema, pauta em destaque com foto ou capa editorial automática em terracota, barra de meta de apoios, **Enquete da Semana (`Oferecimento`)**, publicidade local identificada com contador de cliques, **Card Stories PNG**, **Quero ser colaborador** (grupo de WhatsApp) e **Seja um parceiro** (Mini Mídia Kit + WhatsApp comercial).
- **Página da Pauta (`/pauta/[id]`)**: linha do tempo (`Em alta → Em análise → Encaminhada → Concluída`), apoio com trava anti-duplicidade, relatos comunitários com moderação no Adm, pautas relacionadas e metadados **Open Graph** para prévia bonita no WhatsApp.
- **Área Adm (`/admin`)**: protegida por **Supabase Auth** (e-mail + senha) e `ADMIN_EMAIL` obrigatório, com aba **Relatos** para aprovar/rejeitar antes de publicar, e:
  - **Enquetes** (geração automática de rascunho com base nas pautas mais apoiadas, edição de patrocinador, histórico e alternância Revisão / Automático c/ veto);
  - **Nova matéria** (upload real de fotos para Supabase Storage + crédito ou capa editorial automática);
  - **Fila do Radar** (varredura real de feeds RSS públicos de João Neiva, Ibiraçu e Aracruz + hook opcional para resumo com Gemini via `GEMINI_API_KEY`);
  - **Publicidades** (cadastro com banner, cidade, validade e contagem de cliques);
  - **Pautas & WhatsApp** (editar link do grupo de colaboradores, número/mensagem comercial, status e destaque das pautas).
- **Automação diária (`/api/cron/radar`)**: configurada via `vercel.json` para rodar todos os dias às 07h (BRT / 10h UTC).

---

## Como colocar no ar gratuitamente (Supabase + Vercel)

### Passo 1 — Criar o banco no Supabase (grátis)
1. Acesse [supabase.com](https://supabase.com) e crie um projeto gratuito chamado `pulso-regional`.
2. Vá em **SQL Editor** → **New query** → cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e clique em **Run**.
3. *(Opcional)* Rode [`supabase/seed.sql`](supabase/seed.sql) para carregar exemplos iniciais (você pode editar ou excluir tudo depois na Área Adm).
4. Vá em **Authentication** → **Users** → **Add user** e crie seu e-mail e senha de administrador. Desative o cadastro público em **Authentication → Providers → Email** para ninguém criar conta sozinho.
5. Vá em **Project Settings** → **API** e copie:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

### Passo 2 — Publicar na Vercel (grátis)
1. Acesse [vercel.com](https://vercel.com), entre com sua conta do GitHub e clique em **Add New → Project**.
2. Importe o repositório **`pulso-regional`**.
3. Em **Environment Variables**, cadastre:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_EMAIL` (o mesmo e-mail criado no passo 1.4)
   - `CRON_SECRET` (qualquer texto aleatório longo)
   - `NEXT_PUBLIC_SITE_URL` (ex.: `https://pulso-regional.vercel.app`)
   - *(Opcional)* `GEMINI_API_KEY` para resumos automáticos com IA no Radar
4. Clique em **Deploy**.

Pronto! Seu link público gratuito `https://...vercel.app` estará no ar com **todas as funcionalidades em ação**. Acesse o rodapé → **Área Adm** para publicar suas matérias, anúncios e trocar o link do grupo de WhatsApp de colaboradores.

## Rodar localmente

```bash
cp .env.example .env.local
# preencha as chaves do Supabase em .env.local
npm install
npm run dev
```
