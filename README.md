# Simulador de Entrevista Técnica com "Sombra" — Backend

Servidor responsável pelo gerenciamento de sessões, controle de turnos (até **10 perguntas** por entrevista), integração com agentes de avaliação via **n8n**, persistência em **PostgreSQL** e geração do **Boletim Oculto** em JSON e PDF ao final da simulação.

---

## Visão Geral

Em uma entrevista técnica, o candidato responde às perguntas enquanto agentes especialistas analisam nos bastidores a profundidade técnica e a clareza comportamental da resposta. Este backend centraliza o estado da sessão no PostgreSQL e organiza cada rodada contendo:

- **Quem perguntou (`askedBy`)**
- **Pergunta realizada (`question`)**
- **Resposta do candidato (`answer`)**
- **Pensamento oculto gerado pelos agentes (`thought`)**
- **Fala de transição (`transitionSpeech`) e veredito final (`finalVerdict`)**

Ao final da sessão (ao atingir o limite de perguntas ou ao encerrar antecipadamente), o servidor consolida os bastidores em um **Boletim Oculto** exportável em **JSON** e **PDF**.

---

## Stack Tecnológica

- **Runtime:** Node.js
- **Linguagem:** TypeScript
- **Framework HTTP:** Fastify + `fastify-type-provider-zod`
- **Validação de Schemas:** Zod
- **Banco de Dados:** PostgreSQL (via Docker)
- **ORM e Migrations:** Drizzle ORM + Drizzle Kit
- **Geração de PDF:** PDFKit
- **Orquestração de Agentes (integração externa):** n8n via Webhooks

---

## Estrutura do Projeto

```bash
src/
├── db/
│   ├── connection.ts       # Conexão com PostgreSQL e configuração do Drizzle
│   └── schema/             # Definição das tabelas de sessões e turnos
├── routes/
│   ├── health.routes.ts    # Endpoint de verificação da API
│   ├── bulletin             # Endpoints para boletins
│   └── session/            # Endpoints para sessões, turnos
├── schemas/
│   ├──  bulletin/            # Schemas Zod de validação da sessão e integração n8n
│   └── session/            # Schemas Zod de validação da sessão e integração n8n
├── services/
│   ├── bulletin/           # Consolidação e exportação do Boletim Oculto
│   └── session/            # Regras de negócio para sessões e turnos e comunicação com o webhook dos agentes
├── types/
│   └── session.ts          # Tipos de sessão, turno e boletim
└── server.ts               # Configuração e inicialização do servidor Fastify
```

---

## Como Executar o Projeto

### Pré-requisitos

- Node.js `v20+`
- Gerenciador de pacotes (`pnpm`)
- Docker e Docker Compose

### Instalação e Execução (Primeira vez ou após `git pull`)

> **Importante:** Abra o terminal na pasta `backend` antes de executar os comandos abaixo. Se estiver na raiz do projeto, use `cd backend`.

```bash
# 1. Instalar dependências
pnpm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Subir o banco PostgreSQL no Docker
docker compose up -d

# 4. Criar/atualizar as tabelas no banco com Drizzle
pnpm drizzle-kit push

# 5. Rodar em modo de desenvolvimento
pnpm dev
```

Para visualizar o front-end, abra a pasta correspondente no VS Code e inicie a extensão **Live Server**. Inicie também o **n8n** e, na interface dele, abra e ative o workflow configurado para o projeto.

> **Dica:** Para visualizar as tabelas e registros no navegador, execute `pnpm drizzle-kit studio`.

### Variáveis de Ambiente (`.env`)

```env
PORT=3333
HOST=0.0.0.0
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/simulador_entrevista"

DB_TIMEZONE='America/Sao_Paulo'
DB_TZ='America/Sao_Paulo'

N8N_WEBHOOK_URL="http://localhost:5678/webhook/seu-webhook"
```

*(Ajuste usuário, senha e nome do banco conforme o seu `docker-compose.yml`.)*

---

## Documentação das Rotas

### 1. Health Check

Verifica se a API está ativa.

- **Método:** `GET /health`
- **Resposta (`200 OK`):**

```json
{
  "status": "ok"
}
```

---

### 2. Criar Nova Sessão

Inicia uma nova sessão de entrevista no PostgreSQL com limite configurável (padrão de **10 perguntas**).

- **Método:** `POST /sessions`
- **Body (opcional):**

```json
{
  "role": "Desenvolvedor(a) Full-Stack",
  "maxTurns": 10
}
```

- **Resposta (`201 Created`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "role": "Desenvolvedor(a) Full-Stack",
  "maxTurns": 10,
  "currentTurn": 0,
  "status": "active",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "turns": []
}
```

---

### 3. Consultar Estado da Sessão

Retorna os dados atuais da sessão e os turnos registrados em ordem cronológica.

- **Método:** `GET /sessions/:sessionId`
- **Resposta (`200 OK`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "role": "Desenvolvedor(a) Full-Stack",
  "maxTurns": 10,
  "currentTurn": 1,
  "status": "active",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "turns": [
    {
      "turn": 1,
      "askedBy": "Tech Lead",
      "question": "Qual a diferença entre processamento síncrono e assíncrono no Node.js?",
      "answer": "No assíncrono o event loop não bloqueia enquanto aguarda operações de I/O.",
      "thought": [
        {
          "agent": "Especialista Técnico",
          "comment": "Resposta correta e objetiva, mas faltou mencionar exemplos práticos como Promises ou streams."
        },
        {
          "agent": "Especialista Comportamental",
          "comment": "Boa clareza e objetividade na comunicação."
        }
      ],
      "transitionSpeech": "Ótimo ponto. Vamos aprofundar um pouco mais...",
      "finalVerdict": null,
      "createdAt": "2026-12-01T12:01:00.000Z"
    }
  ]
}
```

---

### 4. Registrar Turno (Pergunta, Resposta e Avaliação dos Agentes)

Envia a resposta do candidato para o webhook do **n8n**, recebe os pareceres ocultos dos agentes e salva o turno no PostgreSQL.

- **Método:** `POST /sessions/:sessionId/turns`
- **Body (`application/json`):**

```json
{
  "askedBy": "Staff Engineer",
  "question": "Se o Redis ficar indisponível durante um pico de tráfego, como você protege o banco principal?",
  "answer": "Aplicaria circuit breaker, rate limiting e fallback com cache local curto.",
  "nextInterviewer": "Tech Lead"
}
```

- **Resposta (`201 Created`):**

```json
{
  "turn": {
    "turn": 1,
    "askedBy": "Staff Engineer",
    "question": "Se o Redis ficar indisponível durante um pico de tráfego, como você protege o banco principal?",
    "answer": "Aplicaria circuit breaker, rate limiting e fallback com cache local curto.",
    "thought": [
      {
        "agent": "Especialista Técnico",
        "comment": "Cobre os conceitos essenciais de resiliência..."
      },
      {
        "agent": "Especialista Comportamental",
        "comment": "Demonstrou segurança e clareza técnica..."
      }
    ],
    "transitionSpeech": "Excelente abordagem...",
    "finalVerdict": null,
    "createdAt": "2026-12-01T12:01:00.000Z"
  },
  "remainingTurns": 9,
  "isFinished": false,
  "session": { "..." }
}
```

---

### 5. Encerrar Sessão Antecipadamente

Finaliza a entrevista antes de atingir `maxTurns` e marca a sessão como `completed`.

- **Método:** `PATCH /sessions/:sessionId/finish`
- **Resposta (`200 OK`):** Retorna o objeto completo da sessão com `"status": "completed"` e `finishedAt` preenchido.

---

### 6. Obter Boletim Oculto (JSON)

Retorna o relatório consolidado com todas as perguntas, respostas, pensamentos ocultos e veredito final.

- **Método:** `GET /sessions/:sessionId/bulletin`
- **Resposta (`200 OK`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "role": "Desenvolvedor(a) Full-Stack",
  "status": "completed",
  "totalTurns": 4,
  "maxTurns": 10,
  "createdAt": "2026-12-01T12:00:00.000Z",
  "finishedAt": "2026-12-01T12:15:00.000Z",
  "shadowReport": [
    {
      "turn": 1,
      "askedBy": "Tech Lead",
      "question": "...",
      "answer": "...",
      "hiddenThought": [],
      "transitionSpeech": "...",
      "finalVerdict": null,
      "recordedAt": "2026-12-01T12:01:00.000Z"
    }
  ]
}
```

---

### 7. Exportar Boletim Oculto em PDF

Gera e realiza o download do relatório final da entrevista formatado em PDF.

- **Método:** `GET /sessions/:sessionId/bulletin/pdf`
- **Resposta (`200 OK`):** Arquivo binário (`Content-Type: application/pdf`) para download direto.

---

## ⚠️ Observações Importantes

- **Persistência com Docker:** Os dados das sessões e turnos ficam salvos no volume do PostgreSQL. Para parar o banco sem apagar os dados, use `docker compose stop` (evite `docker compose down -v`, que remove os volumes).
- **Limite de Rodadas:** Cada sessão aceita no máximo `maxTurns` (até `10`) registros em `/turns`. Ao registrar o último turno, o status da sessão muda automaticamente para `completed`.