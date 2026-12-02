# Dashboard · Multiverso do Empreendedorismo

Painel de resultados do **Multiverso do Empreendedorismo**, o estande do **Sebrae na CCXP 26**.
Identidade visual e animações baseadas no app [multiversoempreendedorismo.com.br](https://www.multiversoempreendedorismo.com.br/)
e nos KVs do evento (`public/ccxp/kv-*.webp`).

## Rodando

```bash
npm install --legacy-peer-deps
npm run dev        # http://localhost:3000
npm run build && npm start
```

Variável (ver `.env.example`):

| Variável | Padrão |
|---|---|
| `CCXP_API_BASE` | `https://api-rac-n-play.vercel.app/api` (o evento `ccxp_sebrae` é fixo no código) |

Para desenvolver com a API local (`api-rac-n-play`, porta 5000), crie um `.env.local`:

```
CCXP_API_BASE=http://localhost:5000/api
```

## Como funciona

```
API (/api/data/<tabela>?event=ccxp_sebrae — só as 17 tabelas usadas, inclui dados pessoais)
        │  fetch no servidor, 6 em paralelo, até 3 tentativas por tabela, cache de 20 s
        ▼
app/api/dashboard/route.ts  ──  app/lib/sanitize.ts
        │  dataset enxuto, SEM dados pessoais, enviado em gzip
        ▼
navegador: app/dashboard-page.tsx
        │  computeDashboard(dataset, filtros)  ← app/utils/dashboard.utils.ts
        ▼
cards e gráficos (app/components/dashboard)  · atualização automática a cada 60 s
```

- **Nada de dado pessoal chega ao navegador**: nome, username, e-mail, CPF, telefone, senha,
  dados bancários, o nome digitado na Miniatura, fotos/artes e ids de sessão ou dispositivo ficam no
  servidor. A data de nascimento vira faixa etária antes de sair.
- **Contas de equipe** (promotor, supervisor, resgate, totem) são excluídas de todas as métricas.
- **Strapi v5**: registros com rascunho/publicado aparecem duas vezes; usamos só o publicado.
- Datas e horários no fuso `America/Sao_Paulo`.
- **Por que não `/data/all`**: ele lê as ~100 tabelas do Strapi uma a uma e leva ~30 s (o limite da função
  na Vercel). Buscando só as tabelas usadas, em paralelo, leva ~1–5 s. Se o painel passar a usar uma
  tabela nova, inclua-a em `TABELAS` (`app/api/dashboard/route.ts`).

## Games

As ativações têm nome interno no Strapi; o painel mostra o nome público do game (mesmo mapeamento do app),
com logo e cor fixos em `GAMES` (`app/lib/evento.ts`):

| Ativação no Strapi | Game | Cor |
|---|---|---|
| Paper Toy | Trilha Games Starter (Miniatura) | verde `#7aa812` |
| Mistura Empreendedora | Desafio Liga Jovem | magenta `#e0409f` |
| Horda Empreendedora | Trilha Games Pro | ciano `#10aade` |

Ativação nova que não case com nenhum padrão aparece com o nome interno e a cor violeta `#8f6bff`.

## Métricas

| Bloco | Origem |
|---|---|
| Participantes | `up_users` com papel *authenticated* |
| Partidas jogadas | `partidas` (score, duração, modo totem/celular) |
| Check-ins | `checkins.status` (validado / pendente / recusado), feitos nas estações dos games |
| Miniaturas | `paper_toys` (criadas; retiradas = `entregue_em` preenchido); estilos em `configuracao` |
| Pontos distribuídos | soma dos `transacoes_pontos.delta` positivos; partidas só geram pontos ao bater o recorde pessoal |
| Recordes pessoais | transações cuja descrição contém "recorde" |
| Placar | melhor partida de cada pessoa em cada game (top 10), sem identificação |
| Funil | Cadastro → Criou a Miniatura → Jogou um game → Jogou todos os games → Retirou a Miniatura (cada etapa em % do cadastro; etapas não são aninhadas) |
| Público | faixa etária (`data_usuario`), opt-in de SMS (`aceita_sms`), aceite do regulamento |
| Bastidores | `postos_staff` ativos, `exclusoes_validacao` (validações desfeitas pela equipe) |

A pesquisa de satisfação do app é um formulário externo (Salesforce) e não está no banco, por isso não aparece aqui.

## Filtros globais

- **Dia** (horário de Brasília) e **Game**. Com filtro ativo, "participantes" são as pessoas com atividade no
  recorte. Miniaturas não pertencem a um game e seguem só o filtro de dia. Os gráficos por dia mostram sempre
  todos os dias.

## Visual

- Fonte **Lexend** e tokens de cor `--mv-*` do app; botões inclinados com brilho, cards de vidro com borda neon.
- Animações vindas do CSS do app: `glitchIn`/`pnGlitchA/B` (título), `pnKenBurns` (KVs), `scan`, `pnCorre`
  (grade do chão), `pnSobe` (partículas), `pnOrbX/Y`, `pnAcende` (hover dos games), `rkVarre` (pódio),
  `totemDigito` (KPIs), `svRespira` (ao vivo). Tudo é desligado com `prefers-reduced-motion`.
- Paleta dos gráficos validada para daltonismo e contraste sobre a superfície `#0b1650`:
  ciano `#10aade` · magenta `#e0409f` · verde `#7aa812` · violeta `#8f6bff`;
  rampa ordinal `#1f7fbf → #a6e6ff`; status `#9bd22a` · `#ffc531` · `#ff4d6a` (sempre com ícone + rótulo).
  Todo gráfico tem o botão **Tabela** com os valores exatos.
