# Simulador de Entrevista Técnica com "Sombra" — Backend

Servidor responsável pelo gerenciamento de sessões, controle de turnos (até **10 perguntas** por entrevista), armazenamento do histórico de interação entre candidato e agentes (n8n) e geração do **Boletim Oculto** em JSON e PDF ao final da simulação.

---

## Visão Geral

Em uma entrevista técnica, o candidato responde às perguntas enquanto agentes especialistas analisam nos bastidores a profundidade técnica e a clareza da resposta. Este backend centraliza o estado da sessão em memória e organiza cada rodada contendo:

- **Quem perguntou (`askedBy`)**
- **Pergunta realizada (`question`)**
- **Resposta do candidato (`answer`)**
- **Pensamento oculto gerado pelos agentes (`thought`)**

Ao final da sessão (ao atingir 10 perguntas ou ao encerrar antecipadamente), o servidor consolida os bastidores em um **Boletim Oculto** exportável em **PDF**.

---

## Stack Tecnológica

- **Runtime:** Node.js
- **Linguagem:** TypeScript
- **Framework HTTP:** Fastify
- **Validação de Schemas:** Zod
- **Armazenamento:** Estado em memória (`Map`)
- **Geração de PDF:** PDFKit
- **Orquestração de Agentes (integração externa):** n8n via Webhooks

---

## Estrutura Sugerida do Projeto

```bash
src/
├── types/
│   └── session.ts          # Tipagens da sessão, turnos e boletim
├── schemas/
│   └── turn.schema.ts      # Validação Zod dos payloads de entrada
├── store/
│   └── session.store.ts    # Gerenciamento do Map em memória e regra dos 10 turnos
├── services/
│   ├── bulletin.service.ts # Consolidação do Boletim Oculto
│   └── pdf.service.ts      # Geração do PDF do relatório final
├── routes/
│   ├── health.routes.ts    # Rota de healthcheck
│   └── session.routes.ts   # Rotas de sessão, turnos, boletim e PDF
└── server.ts               # Inicialização do servidor Fastify e plugins (CORS)
```

---

## Como Executar o Projeto

### Pré-requisitos

- Node.js `v20+`
- Gerenciador de pacotes (`pnpm`, `npm` ou `yarn`)

### Instalação e Execução

```bash
# 1. Instalar dependências
pnpm install

# 2. Configurar variáveis de ambiente
cp .env.example .env

# 3. Rodar em modo de desenvolvimento
pnpm dev
```

### Variáveis de Ambiente (`.env`)

```env
PORT=3333
HOST=0.0.0.0
```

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

Inicia uma nova sessão de entrevista em memória com limite máximo de **10 perguntas**.

- **Método:** `POST /sessions`
- **Body (opcional):**

```json
{
  "candidateName": "João Silva",
  "targetRole": "Desenvolvedor Backend Node.js"
}
```

- **Resposta (`201 Created`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "maxTurns": 10,
  "currentTurn": 0,
  "status": "active"
}
```

---

### 3. Consultar Estado da Sessão

Retorna os dados atuais da sessão e os turnos registrados até o momento.

- **Método:** `GET /sessions/:sessionId`
- **Resposta (`200 OK`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "maxTurns": 10,
  "currentTurn": 2,
  "status": "active",
  "turns": [
    {
      "turn": 1,
      "askedBy": "Tech Lead",
      "question": "Qual a diferença entre processamento síncrono e assíncrono no Node.js?",
      "answer": "No assíncrono o event loop não bloqueia enquanto aguarda operações de I/O.",
      "thought": "Resposta correta e objetiva, mas faltou mencionar exemplos práticos como Promises ou streams.",
      "createdAt": "2026-12-01T12:00:00.000Z"
    }
  ]
}
```

---

### 4. Registrar Turno (Pergunta, Resposta e Pensamento Oculto)

Recebe o resultado da interação (do frontend ou webhook do n8n) e salva na sessão. Bloqueia novas entradas caso o limite de **10 turnos** seja atingido.

- **Método:** `POST /sessions/:sessionId/turns`
- **Body (`application/json`):**

```json
{
  "askedBy": "Tech Lead",
  "question": "Como você evitaria condições de corrida ao atualizar saldo em uma API?",
  "answer": "Eu verificaria o saldo com um if antes de salvar no banco.",
  "thought": "O candidato ignorou concorrência simultânea; um 'if' em memória falha sem transação atômica ou lock no banco."
}
```

- **Resposta (`201 Created`):**

```json
{
  "turn": 2,
  "remainingTurns": 8,
  "isFinished": false
}
```

- **Erro ao ultrapassar 10 perguntas (`409 Conflict`):**

```json
{
  "message": "Limite máximo de 10 perguntas atingido para esta sessão.",
  "bulletinAvailable": true
}
```

---

### 5. Encerrar Sessão Antecipadamente

Permite finalizar a entrevista antes de completar as 10 perguntas e liberar o Boletim Oculto.

- **Método:** `POST /sessions/:sessionId/finish`
- **Resposta (`200 OK`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "completed",
  "totalTurns": 4
}
```

---

### 6. Obter Boletim Oculto (JSON)

Retorna o relatório consolidado com todas as perguntas, respostas e pensamentos ocultos gerados durante a entrevista.

- **Método:** `GET /sessions/:sessionId/bulletin`
- **Resposta (`200 OK`):**

```json
{
  "sessionId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "status": "completed",
  "totalTurns": 4,
  "maxTurns": 10,
  "report": [
    {
      "turn": 1,
      "askedBy": "Tech Lead",
      "question": "...",
      "answer": "...",
      "hiddenThought": "..."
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

- **Persistência em Memória:** Como os dados ficam armazenados em memória (`Map`), reiniciar o servidor limpa as sessões ativas.
- **Limite de Rodadas:** Cada sessão aceita no máximo `10` registros em `/turns`. Ao registrar o 10º turno, o status da sessão muda automaticamente para `completed`.