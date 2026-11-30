# InvestView

> Seu mercado em perspectiva.

Aplicativo mobile em **React Native (Expo)** para acompanhar os principais indicadores do mercado financeiro brasileiro: **dólar**, **Ibovespa** e **taxa Selic**, com histórico, ranking de ações da B3 e login de usuários.

## Funcionalidades

- **Login e cadastro** com e-mail e senha (Supabase Auth). A sessão fica salva no aparelho.
- **Início:** três cards com os valores atuais de Dólar comercial (USD/BRL), Ibovespa (último fechamento) e Taxa Selic.
- **Mercado:** ranking Top 10 das ações da B3 que mais **subiram** e que mais **caíram** no último pregão.
- **Histórico:** gráficos com valores sobre a curva, máxima, mínima, primeiro e último ponto, e seletor de período:
  - Ibovespa: 1S, 1M e 3M
  - Dólar (venda): 1S, 1M e 3M
  - Taxa Selic (meta): 3M, 1A e 2A
- **Conta:** ícone de perfil no topo abre nome, e-mail e o botão "Sair da conta".

## Tecnologias

| Camada | Uso |
| --- | --- |
| Expo SDK 58 / React Native 0.88 | Aplicativo mobile |
| TypeScript | Tipagem |
| `react-native-svg` | Gráficos |
| `@supabase/supabase-js` | Autenticação, banco de dados e Edge Functions |
| `@react-native-async-storage/async-storage` | Guarda a sessão do login no aparelho |
| `react-native-safe-area-context` | Respeita a barra de status e a barra de botões do Android |

## Estrutura do projeto

```
App.tsx                      Raiz do app: login, abas e layout
src/
  components/
    HistoryCard.tsx          Card de histórico genérico (gráfico + períodos)
    HistoricalChart.tsx      Histórico do Ibovespa (usa o HistoryCard)
    MarketRanking.tsx        Aba Mercado (Top 10 altas e baixas)
    AccountSettings.tsx      Tela da conta (nome, e-mail, sair)
  contexts/
    AuthContext.tsx          Estado de login (entrar, criar conta, sair)
  lib/
    supabase.ts              Cliente do Supabase com sessão persistida
    authErrors.ts            Mensagens de erro de login em português
  screens/
    LoginScreen.tsx          Tela de entrar / criar conta
  services/
    market.ts                Dólar, Selic e históricos do dólar e da Selic
    ibovespa.ts              Histórico do Ibovespa (Edge Function market-history)
    ranking.ts               Ranking de ações (Edge Function market-ranking)
supabase/
  functions/market-ranking/  Edge Function do ranking de ações
  migrations/                SQL da tabela de perfis dos usuários
```

## Fontes de dados

| Dado | Fonte |
| --- | --- |
| Dólar atual | [AwesomeAPI](https://docs.awesomeapi.com.br) (`/json/last/USD-BRL`) |
| Histórico do dólar | Banco Central, série SGS 1 (dólar americano, venda, diário) |
| Selic atual e histórico | Banco Central, série SGS 432 (meta Selic) |
| Histórico do Ibovespa | Edge Function `market-history` no Supabase |
| Ranking de ações | Edge Function `market-ranking` no Supabase, que consulta a [brapi](https://brapi.dev) (`/api/quote/list`) |

A Edge Function `market-history` não está versionada neste repositório.

## Como rodar

### Pré-requisitos

- Node.js (versão LTS) e npm
- App **Expo Go** no celular, ou um emulador Android/iOS
- Um projeto no [Supabase](https://supabase.com)

### 1. Instalar as dependências

```bash
npm install
npx expo install @react-native-async-storage/async-storage react-native-safe-area-context
```

Use sempre `npx expo install` para adicionar bibliotecas, assim o Expo escolhe a versão compatível com o SDK.

### 2. Configurar as variáveis de ambiente

Crie um arquivo `.env` na raiz do projeto:

```env
EXPO_PUBLIC_SUPABASE_URL=https://SEU_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxxxxxx
```

Use apenas a chave **publishable** do Supabase. Nunca coloque chaves secretas (como o token da brapi) dentro do app: as variáveis `EXPO_PUBLIC_*` ficam visíveis no aplicativo. O `.env` não deve ser enviado ao Git.

### 3. Configurar o Supabase

**a) Banco de usuários.** No SQL Editor do Supabase, execute o arquivo `supabase/migrations/20261129000000_profiles.sql`. Ele cria a tabela `profiles` (com segurança por linha: cada usuário só acessa o próprio perfil), um gatilho que cria o perfil no cadastro e o perfil de quem já tinha conta.

**b) Login por e-mail.** Em Authentication → Sign In / Providers, deixe o provedor **Email** ativo. Se a confirmação de e-mail estiver ligada, quem cria a conta precisa confirmar pelo e-mail antes de entrar. Para testes, você pode desligá-la.

**c) Edge Functions.** Publique as funções `market-history` e `market-ranking` no projeto (pelo painel em Edge Functions ou pela Supabase CLI):

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase functions deploy market-ranking
```

A `market-ranking` usa o token da brapi como segredo opcional, guardado no servidor:

```bash
npx supabase secrets set BRAPI_TOKEN=seu_token_aqui
```

Se o app receber erro 401 ao chamar uma função, desligue a verificação de JWT dessa função no painel (ou use `--no-verify-jwt` no deploy), pois o app envia a chave publishable no cabeçalho `apikey`.

### 4. Iniciar o app

```bash
npx expo start -c
```

Escaneie o QR code com o Expo Go (Android) ou a câmera (iOS). O `-c` limpa o cache do Metro.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm start` | Inicia o servidor de desenvolvimento |
| `npm run android` | Inicia e abre no Android |
| `npm run ios` | Inicia e abre no iOS |
| `npx tsc --noEmit` | Verifica os tipos |

## Observações

- **Ranking de ações:** a função ignora ações com menos de 100 mil papéis negociados (constante `MIN_VOLUME`), para evitar distorções de papéis quase sem negociação, e guarda o resultado em memória por 10 minutos para economizar a cota da brapi. O plano gratuito da brapi tem limite de requisições.
- **Histórico do dólar:** usa a cotação de venda oficial do Banco Central, que só existe em dias úteis e pode diferir levemente da cotação em tempo real do card do Início.
- **Botão de engrenagem flutuante:** o ícone de engrenagem que aparece no canto da tela durante o desenvolvimento é o botão "Tools" do Expo, não faz parte do app e não aparece em versões de produção. Para escondê-lo, abra o menu de desenvolvedor (sacuda o celular) e desative a opção "Tools button".

## Próximos passos

- Recuperação de senha ("esqueci minha senha")
- Login com Google
- Favoritos e alertas de preço

## Licença

Consulte o arquivo [LICENSE](./LICENSE).