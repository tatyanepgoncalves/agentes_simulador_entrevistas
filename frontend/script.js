const API_URL = "http://localhost:3333";
const N8N_WEBHOOK_URL = "http://localhost:5678/webhook/entrevista-fullstack";
const CARGO = "Desenvolvedor(a) Full-Stack";

const VIDEOS_SILVIO = {
  abertura: "videos/Silvio Fala 1 - Abertura.mp4",
  trocas: [
    "videos/Silvio Fala 2 - Troca de Agente.mp4",
    "videos/Silvio Fala 2.1 - Proxima Pergunta.mp4",
    "videos/Silvio Fala 2.2 - Proxima Questao.mp4",
  ],
  encerramento: "videos/Silvio Fala 3 - Encerramento.mp4",
};

const PERGUNTAS = [
  {
    id: 1,
    entrevistador: "Professor A (Tech Lead)",
    video: "videos/pergunta_1.mp4",
    texto:
      "Qual a diferença prática entre gerenciar estado global no cliente (ex.: Zustand/Redux) e gerenciar cache de servidor (ex.: React Query)?",
  },
  {
    id: 2,
    entrevistador: "Professor B (Arquitetura & RH)",
    video: "videos/pergunta_2.mp4",
    texto:
      "Conte sobre um bug difícil que você enfrentou em produção ou projeto. Como você isolou a causa raiz?",
  },
  {
    id: 3,
    entrevistador: "Professor A (Tech Lead)",
    video: "videos/pergunta_3.mp4",
    texto:
      "Quando você escolheria um banco relacional (PostgreSQL) em vez de um NoSQL (MongoDB/Firebase) para uma nova aplicação?",
  },
  {
    id: 4,
    entrevistador: "Professor B (Arquitetura & RH)",
    video: "videos/pergunta_4.mp4",
    texto:
      "Se uma API REST começar a ficar lenta sob alto volume de requisições, quais são os três primeiros gargalos que você investiga?",
  },
  {
    id: 5,
    entrevistador: "Professor A (Tech Lead)",
    video: "videos/pergunta_5.mp4",
    texto:
      "Explique como funciona a autenticação com JWT e onde você armazenaria o token no front-end para evitar ataques XSS e CSRF.",
  },
  {
    id: 6,
    entrevistador: "Professor B (Arquitetura & RH)",
    video: "videos/pergunta_6.mp4",
    texto:
      "Como você lida quando recebe um prazo curto para entregar uma feature cujo requisito ainda não está totalmente claro?",
  },
  {
    id: 7,
    entrevistador: "Professor A (Tech Lead)",
    video: "videos/pergunta_7.mp4",
    texto:
      "O que é o problema de consultas N+1 em ORMs e como você resolve isso na prática?",
  },
  {
    id: 8,
    entrevistador: "Professor B (Arquitetura & RH)",
    video: "videos/pergunta_8.mp4",
    texto:
      "Qual critério você usa para decidir se vale a pena criar uma abstração ou manter o código duplicado por mais tempo?",
  },
  {
    id: 9,
    entrevistador: "Professor A (Tech Lead)",
    video: "videos/pergunta_9.mp4",
    texto:
      "Como o CORS funciona no navegador e por que ele não bloqueia requisições feitas via Postman ou cURL?",
  },
  {
    id: 10,
    entrevistador: "Professor B (Arquitetura & RH)",
    video: "videos/pergunta_10.mp4",
    texto:
      "Se você pudesse refatorar uma decisão técnica do seu último projeto sabendo o que sabe hoje, o que mudaria?",
  },
];

// ================= Estado =================
let sessionId = null;
let total = PERGUNTAS.length;
let indice = 0;
let perguntasSessao = [];
let historico = [];
let filaVideosTroca = [];
let enviando = false;
let finalizada = false;

const $ = (id) => document.getElementById(id);
const conversa = $("conversa");
const input = $("resposta");
const btnEnviar = $("btnEnviar");

// ================= Sorteio Inteligente (Shuffle Bag) =================
function embaralhar(itens) {
  const embaralhados = [...itens];
  for (let i = embaralhados.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [embaralhados[i], embaralhados[j]] = [
      embaralhados[j],
      embaralhados[i],
    ];
  }
  return embaralhados;
}

function sortearPerguntas(quantidade) {
  const perguntasEmbaralhadas = embaralhar(PERGUNTAS);
  if (quantidade <= 2) return perguntasEmbaralhadas.slice(0, quantidade);

  const entrevistadores = [
    ...new Set(PERGUNTAS.map((pergunta) => pergunta.entrevistador)),
  ];
  const perguntasGarantidas = entrevistadores
    .map((entrevistador) =>
      perguntasEmbaralhadas.find(
        (pergunta) => pergunta.entrevistador === entrevistador,
      ),
    )
    .filter(Boolean)
    .slice(0, quantidade);

  const perguntasRestantes = perguntasEmbaralhadas.filter(
    (pergunta) => !perguntasGarantidas.includes(pergunta),
  );

  return embaralhar([
    ...perguntasGarantidas,
    ...perguntasRestantes.slice(0, quantidade - perguntasGarantidas.length),
  ]);
}

function obterProximoVideoTroca() {
  if (filaVideosTroca.length === 0) {
    filaVideosTroca = embaralhar(VIDEOS_SILVIO.trocas);
  }
  return filaVideosTroca.pop();
}

// ================= Interface =================
function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

// Substitui o conteúdo da conversa (remove a pergunta anterior e exibe apenas a atual)
function exibirCardAtual({ autor, transicao, pergunta, numeroPergunta, parecer }) {
  conversa.textContent = "";
  let tipoClasse = "silvio";
  if (autor.includes("Professor A")) tipoClasse = "prof-a";
  else if (autor.includes("Professor B")) tipoClasse = "prof-b";

  const art = el("article", `msg banca ${tipoClasse}`);
  art.appendChild(el("span", "autor", autor));

  if (transicao) {
    art.appendChild(el("p", "transicao", transicao));
  }

  if (pergunta) {
    const p = el("p", "pergunta");
    const ordem = numeroPergunta ?? indice + 1;
    p.appendChild(
      el("span", "contagem", `Pergunta ${ordem} de ${total}`),
    );
    p.appendChild(document.createTextNode(pergunta.texto));
    art.appendChild(p);
  }

  if (parecer) {
    const d = el("div", "parecer");
    d.appendChild(el("strong", "", "Parecer final"));
    d.appendChild(el("p", "", parecer));
    art.appendChild(d);
  }

  conversa.appendChild(art);
}

function mostrarErro(msg) {
  const e = $("erro");
  if (!e) return;
  e.textContent = msg || "";
  e.hidden = !msg;
}

function atualizarProgresso(respondidas) {
  const pct = total ? Math.round((respondidas / total) * 100) : 0;
  $("barra").style.width = pct + "%";
  $("trilho").setAttribute("aria-valuemax", total);
  $("trilho").setAttribute("aria-valuenow", respondidas);
  $("textoProgresso").textContent = finalizada
    ? "Entrevista concluída"
    : `${respondidas} de ${total} respondidas`;
}

function definirCampos(ativo) {
  input.disabled = !ativo;
  btnEnviar.disabled = !ativo;
  const btnEncerrar = $("btnEncerrar");
  if (btnEncerrar) btnEncerrar.disabled = !ativo;
}

// Reproduz um vídeo automaticamente e executa callback ao terminar (ou se falhar)
function reproduzirVideo(caminho, legenda, aoTerminar) {
  const box = $("videoBox");
  const video = $("video");

  if (!caminho) {
    box.hidden = true;
    if (aoTerminar) aoTerminar();
    return;
  }

  box.hidden = false;
  $("videoLegenda").textContent = legenda;

  let concluiu = false;
  const finalizar = () => {
    if (concluiu) return;
    concluiu = true;
    video.onended = null;
    video.onerror = null;
    if (aoTerminar) aoTerminar();
  };

  video.onended = finalizar;
  video.onerror = () => {
    if (!aoTerminar) box.hidden = true;
    finalizar();
  };

  video.src = encodeURI(caminho);
  video.load();
  const promessaPlay = video.play();
  if (promessaPlay !== undefined) {
    promessaPlay.catch(() => {
      if (!aoTerminar) {
        definirCampos(true);
      }
    });
  }
}

function atualizarBastidores(turns, veredito) {
  const lista = $("listaBastidores");
  lista.textContent = "";
  if (!turns || turns.length === 0) {
    lista.appendChild(
      el(
        "p",
        "vazio",
        "Responda a primeira pergunta para ver o que cada agente pensou.",
      ),
    );
    return;
  }
  turns.forEach((t) => {
    const sec = el("section", "registro");
    const h3 = el("h3", "", `Pergunta ${t.turn}`);
    h3.appendChild(el("span", "", t.askedBy));
    sec.appendChild(h3);
    const dl = el("dl");
    if (Array.isArray(t.thought)) {
      t.thought.forEach((item) => {
        dl.appendChild(el("dt", "", item.agent));
        dl.appendChild(el("dd", "", item.comment));
      });
    } else {
      dl.appendChild(el("dt", "", "Parecer dos agentes"));
      dl.appendChild(el("dd", "", String(t.thought)));
    }
    sec.appendChild(dl);
    lista.appendChild(sec);
  });
  if (veredito) {
    const sec = el("section", "registro veredito");
    sec.appendChild(el("h3", "", "Veredito do agente principal"));
    sec.appendChild(el("p", "", veredito));
    lista.appendChild(sec);
  }
}

function alternarBastidores(forcar) {
  const painel = $("painelBastidores");
  const mostrar = typeof forcar === "boolean" ? forcar : painel.hidden;
  painel.hidden = !mostrar;
  document.body.classList.toggle("com-bastidores", mostrar);
  const btn = $("btnBastidores");
  btn.setAttribute("aria-pressed", String(mostrar));
  btn.textContent = mostrar
    ? "Ocultar bastidores"
    : "Ver bastidores dos agentes";
}

// ================= Comunicação =================
async function requestApi(caminho, metodo, corpo) {
  const options = { method: metodo };
  if (corpo !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(corpo);
  }
  const res = await fetch(API_URL + caminho, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(data.message || "O servidor recusou a requisição.");
  return data;
}

function formatarData(valor) {
  if (!valor) return "Não disponível";
  const data = new Date(valor);
  return Number.isNaN(data.getTime())
    ? valor
    : data.toLocaleString("pt-BR");
}

function adicionarCampoBoletim(container, titulo, valor) {
  const campo = el("section", "boletim-campo");
  campo.appendChild(el("h4", "", titulo));
  campo.appendChild(
    el(
      "p",
      "",
      valor === undefined || valor === null || valor === ""
        ? "Não informado"
        : String(valor),
    ),
  );
  container.appendChild(campo);
}

function renderizarBoletim(boletim) {
  const conteudo = $("conteudoBoletim");
  conteudo.textContent = "";

  const resumo = el("section", "boletim-resumo");
  resumo.appendChild(el("p", "", `Vaga / foco: ${boletim.role}`));
  resumo.appendChild(
    el(
      "p",
      "",
      `Status: ${boletim.status === "COMPLETED" ? "Encerrada" : "Em andamento"}`,
    ),
  );
  resumo.appendChild(
    el(
      "p",
      "",
      `Turnos registrados: ${boletim.totalTurns} de ${boletim.maxTurns}`,
    ),
  );
  resumo.appendChild(
    el("p", "", `Criada em: ${formatarData(boletim.createdAt)}`),
  );
  resumo.appendChild(
    el(
      "p",
      "",
      `Encerrada em: ${formatarData(boletim.finishedAt)}`,
    ),
  );
  conteudo.appendChild(resumo);

  if (!boletim.shadowReport || boletim.shadowReport.length === 0) {
    conteudo.appendChild(
      el("p", "vazio", "Nenhuma interação foi registrada nesta sessão."),
    );
    return;
  }

  boletim.shadowReport.forEach((turno) => {
    const artigo = el("article", "boletim-turno");
    artigo.appendChild(
      el("h3", "", `Turno ${turno.turn} — ${turno.askedBy}`),
    );
    adicionarCampoBoletim(artigo, "Pergunta", turno.question);
    adicionarCampoBoletim(artigo, "Resposta", turno.answer);

    const pensamento = Array.isArray(turno.hiddenThought)
      ? turno.hiddenThought
          .map((item) => `${item.agent}: ${item.comment}`)
          .join("\n\n")
      : turno.hiddenThought;
    adicionarCampoBoletim(
      artigo,
      "Pensamento oculto dos agentes",
      pensamento,
    );

    if (turno.transitionSpeech) {
      adicionarCampoBoletim(
        artigo,
        "Fala de transição",
        turno.transitionSpeech,
      );
    }
    if (turno.finalVerdict) {
      adicionarCampoBoletim(artigo, "Veredito final", turno.finalVerdict);
    }
    adicionarCampoBoletim(
      artigo,
      "Registrado em",
      formatarData(turno.recordedAt),
    );
    conteudo.appendChild(artigo);
  });
}

function mostrarErroBoletim(mensagem) {
  const erro = $("erroBoletim");
  if (!erro) return;
  erro.textContent = mensagem;
  erro.hidden = !mensagem;
}

async function abrirBoletim() {
  const dialogo = $("dialogBoletim");
  const conteudo = $("conteudoBoletim");
  if (!dialogo || !conteudo) return;

  mostrarErroBoletim("");
  conteudo.textContent = "Carregando boletim…";
  if (!dialogo.open) dialogo.showModal();

  try {
    const boletim = await requestApi(
      `/sessions/${sessionId}/bulletin`,
      "GET",
    );
    renderizarBoletim(boletim);
  } catch (e) {
    conteudo.textContent = "";
    mostrarErroBoletim(
      e instanceof TypeError
        ? "Não foi possível conectar ao back-end para carregar o boletim."
        : e.message,
    );
  }
}

async function baixarBoletimPdf() {
  const botao = $("btnBaixarBoletimPdf");
  if (botao) botao.disabled = true;
  mostrarErroBoletim("");

  try {
    const resposta = await fetch(
      `${API_URL}/sessions/${sessionId}/bulletin/pdf`,
    );
    if (!resposta.ok) {
      const erro = await resposta.json().catch(() => ({}));
      throw new Error(
        erro.message || `Não foi possível gerar o PDF (${resposta.status}).`,
      );
    }

    const arquivo = URL.createObjectURL(await resposta.blob());
    const link = document.createElement("a");
    link.href = arquivo;
    link.download = `boletim-${sessionId.slice(0, 8)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(arquivo), 1000);
  } catch (e) {
    mostrarErroBoletim(
      e instanceof TypeError
        ? "Não foi possível conectar ao back-end para baixar o PDF."
        : e.message,
    );
  } finally {
    if (botao) botao.disabled = false;
  }
}

async function consultarAgentes(payload) {
  const res = await fetch(N8N_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok)
    throw new Error("Falha na comunicação com o fluxo multiagente do n8n.");
  const data = await res.json().catch(() => null);
  const resultado = Array.isArray(data) ? data[0] : data;
  if (!resultado) throw new Error("O n8n respondeu em formato inesperado.");
  return resultado;
}

function texto(valor, padrao) {
  return typeof valor === "string" && valor.trim() && valor !== "null"
    ? valor
    : padrao;
}

function traduzirErro(e) {
  if (e instanceof TypeError) {
    return "Não consegui conectar. Confira se o back-end e o n8n estão rodando e se o CORS do webhook do n8n está liberado.";
  }
  return e.message;
}

// ================= Fluxo =================
const aguardar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function iniciar() {
  mostrarErro("");
  conversa.textContent = "";
  finalizada = false;
  indice = 0;
  historico = [];
  filaVideosTroca = [];
  $("telaInicio").hidden = true;
  $("fim").hidden = true;
  $("formResposta").hidden = false;
  alternarBastidores(false);
  atualizarBastidores([], null);
  definirCampos(false);

  try {
    const campoQtd = $("quantidadePerguntas");
    const quantidadePerguntas = campoQtd
      ? Number(campoQtd.value)
      : PERGUNTAS.length;

    if (
      !Number.isInteger(quantidadePerguntas) ||
      quantidadePerguntas < 1 ||
      quantidadePerguntas > PERGUNTAS.length
    ) {
      throw new Error("Selecione uma quantidade válida de perguntas.");
    }

    const sessao = await requestApi("/sessions", "POST", {
      role: CARGO,
      maxTurns: quantidadePerguntas,
    });
    sessionId = sessao.sessionId;
    total = Math.min(sessao.maxTurns, PERGUNTAS.length);
    perguntasSessao = sortearPerguntas(total);
    atualizarProgresso(0);

    // Pré-carrega o primeiro quadro do vídeo do Silvio e dá um respiro de 1.2s antes do som começar
    const box = $("videoBox");
    const video = $("video");
    box.hidden = false;
    $("videoLegenda").textContent = "Apresentador — Preparando...";
    video.src = encodeURI(VIDEOS_SILVIO.abertura);
    video.load();

    exibirCardAtual({
      autor: "Apresentador (Silvio)",
      transicao:
        "Preparando o estúdio... a entrevista vai começar em instantes.",
    });

    await aguardar(1200);

    const p = perguntasSessao[0];
    exibirCardAtual({
      autor: "Apresentador (Silvio)",
      transicao:
        "Abertura da entrevista — aguarde o início da primeira pergunta...",
    });

    // 1) Toca Silvio Fala 1 - Abertura.mp4 -> 2) Pausa 1s -> 3) Inicia Pergunta 1
    reproduzirVideo(
      VIDEOS_SILVIO.abertura,
      "Apresentador — Abertura",
      async () => {
        $("videoLegenda").textContent =
          `Passando a palavra para ${p.entrevistador}...`;
        await aguardar(1000);

        exibirCardAtual({
          autor: p.entrevistador,
          pergunta: p,
          numeroPergunta: 1,
        });
        reproduzirVideo(p.video, p.entrevistador, () => {
          definirCampos(true);
          input.focus();
        });
        definirCampos(true);
      },
    );
  } catch (e) {
    mostrarErro(traduzirErro(e));
    $("telaInicio").hidden = false;
    $("formResposta").hidden = true;
  }
}

async function enviar(evento) {
  if (evento) evento.preventDefault();
  const resposta = input.value.trim();
  if (!resposta || enviando || finalizada) return;

  mostrarErro("");
  enviando = true;
  definirCampos(false);
  btnEnviar.textContent = "Enviando…";

  const atual = perguntasSessao[indice];
  const proxima = perguntasSessao[indice + 1] || null;
  const ehUltima = indice === total - 1;

  input.value = "";
  conversa.textContent = "";
  const aguardando = el(
    "div",
    "digitando",
    "Os agentes estão avaliando sua resposta…",
  );
  aguardando.setAttribute("role", "status");
  conversa.appendChild(aguardando);

  try {
    const agentes = await consultarAgentes({
      sessionId,
      pergunta_id: atual.id,
      entrevistador: atual.entrevistador,
      pergunta_texto: atual.texto,
      resposta_candidato: resposta,
      proxima_pergunta_texto: proxima ? proxima.texto : null,
      proximo_entrevistador: proxima ? proxima.entrevistador : null,
      is_ultima: ehUltima,
      historico_anterior: historico,
    });

    const tecnico = texto(
      agentes.pensamento_tecnico,
      "Sem observações técnicas.",
    );
    const comportamental = texto(
      agentes.pensamento_comportamental,
      "Sem observações comportamentais.",
    );
    const thought = [
      { agent: "Especialista técnico", comment: tecnico },
      { agent: "Especialista comportamental", comment: comportamental },
    ];
    if (agentes.nota_rodada !== undefined && agentes.nota_rodada !== null) {
      thought.push({
        agent: "Nota da rodada",
        comment: String(agentes.nota_rodada),
      });
    }

    const resultado = await requestApi(
      `/sessions/${sessionId}/turns`,
      "POST",
      {
        askedBy: atual.entrevistador,
        question: atual.texto,
        answer: resposta,
        thought,
      },
    );

    historico.push({
      pergunta_id: atual.id,
      entrevistador: atual.entrevistador,
      pergunta_texto: atual.texto,
      resposta_candidato: resposta,
      pensamento_agentes: {
        especialista_tecnico: tecnico,
        especialista_comportamental: comportamental,
        nota_rodada: agentes.nota_rodada ?? null,
      },
    });
    indice += 1;

    const transicao = texto(agentes.fala_transicao, "Entendido. Vamos seguir.");
    const veredito = texto(agentes.veredito_final, "Entrevista concluída.");
    atualizarBastidores(
      resultado.session.turns,
      resultado.isFinished ? veredito : null,
    );

    if (resultado.isFinished || !proxima) {
      finalizada = true;
      atualizarProgresso(total);
      $("formResposta").hidden = true;
      $("fim").hidden = false;

      exibirCardAtual({
        autor: "Banca avaliadora",
        transicao,
        parecer: veredito,
      });
      alternarBastidores(true);

      // Encerramento: reproduz Silvio Fala 3 - Encerramento.mp4 automaticamente
      reproduzirVideo(
        VIDEOS_SILVIO.encerramento,
        "Apresentador — Encerramento",
      );
    } else {
      atualizarProgresso(indice);
      exibirCardAtual({
        autor: "Apresentador (Silvio)",
        transicao,
      });

      // Troca de agente: sorteia 1 dos 3 vídeos sem repetir até acabar o ciclo
      reproduzirVideo(
        obterProximoVideoTroca(),
        "Apresentador — Troca de Entrevistador",
        () => {
          exibirCardAtual({
            autor: proxima.entrevistador,
            transicao,
            pergunta: proxima,
            numeroPergunta: indice + 1,
          });
          reproduzirVideo(proxima.video, proxima.entrevistador);
          definirCampos(true);
          input.focus();
        },
      );
    }
  } catch (e) {
    input.value = resposta;
    exibirCardAtual({
      autor: atual.entrevistador,
      pergunta: atual,
      numeroPergunta: indice + 1,
    });
    mostrarErro(traduzirErro(e));
    definirCampos(true);
  } finally {
    enviando = false;
    btnEnviar.textContent = "Enviar resposta";
  }
}

async function encerrar() {
  if (!sessionId || enviando || finalizada) return;

  mostrarErro("");
  enviando = true;
  definirCampos(false);

  try {
    await requestApi(`/sessions/${sessionId}/finish`, "PATCH");
    finalizada = true;
    atualizarProgresso(indice);
    $("textoProgresso").textContent = "Entrevista encerrada";
    $("formResposta").hidden = true;
    $("fim").hidden = false;
    exibirCardAtual({
      autor: "Entrevista encerrada",
      transicao: "A entrevista foi encerrada antes de todas as perguntas.",
    });
    alternarBastidores(true);
    reproduzirVideo(
      VIDEOS_SILVIO.encerramento,
      "Apresentador — Encerramento",
    );
  } catch (e) {
    mostrarErro(traduzirErro(e));
    definirCampos(true);
  } finally {
    enviando = false;
  }
}

// ================= Eventos =================
$("btnComecar")?.addEventListener("click", iniciar);
$("formResposta")?.addEventListener("submit", enviar);
$("btnEncerrar")?.addEventListener("click", encerrar);
input?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) enviar(e);
});
$("btnBastidores")?.addEventListener("click", () => alternarBastidores());
$("btnNova")?.addEventListener("click", iniciar);
$("btnBoletim")?.addEventListener("click", abrirBoletim);
$("btnFecharBoletim")?.addEventListener("click", () => {
  $("dialogBoletim")?.close();
});
$("btnBaixarBoletimPdf")?.addEventListener("click", baixarBoletimPdf);