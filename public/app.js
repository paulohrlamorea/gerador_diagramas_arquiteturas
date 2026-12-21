let lastMermaidCode = "";
let selectedType = "Arquitetura do sistema";

// Navegação entre abas
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// Seleção de pílulas de tipo
document.querySelectorAll("#diagram-type-pills .pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll("#diagram-type-pills .pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    selectedType = pill.dataset.type;
  });
});

// Contador de caracteres
const diagramInput = document.getElementById("diagram-input");
const charCount = document.getElementById("char-count");
diagramInput.addEventListener("input", () => {
  charCount.textContent = `${diagramInput.value.length} / 20000 caracteres`;
});

// Botões de modelo base / cenário de teste (Inteligência Artificial)
document.getElementById("btn-example-diagram").addEventListener("click", () => {
  diagramInput.value =
    "Pipeline de RAG (Retrieval-Augmented Generation) com API Gateway recebendo perguntas do usuário, módulo de embeddings que converte o texto em vetores, banco vetorial (Qdrant) para busca semântica nos documentos internos, orquestrador que monta o prompt com o contexto recuperado e envia para o LLM, além de um filtro de guardrails na saída para bloquear vazamento de dados e alucinações antes de responder ao cliente.";
  charCount.textContent = `${diagramInput.value.length} / 20000 caracteres`;
  document.getElementById("diagram-status").textContent = "Modelo base carregado. Pronto para gerar.";
});

document.getElementById("btn-example-fmea").addEventListener("click", () => {
  document.getElementById("fmea-input").value =
    "Agente autônomo de IA integrado a um ERP corporativo via API, utilizando um LLM com arquitetura RAG em banco vetorial de documentos internos. O sistema possui permissão de leitura e escrita para aprovar solicitações financeiras, executar consultas SQL geradas dinamicamente e disparar notificações por e-mail sem revisão humana obrigatória.";
  document.getElementById("fmea-status").textContent = "Cenário de teste carregado. Pronto para analisar.";
});

// --- PROJETO 1: GERADOR DE DIAGRAMA ---
document.getElementById("btn-diagram").addEventListener("click", async () => {
  const rawDesc = diagramInput.value.trim();
  const status = document.getElementById("diagram-status");
  const output = document.getElementById("diagram-output");
  const raw = document.getElementById("mermaid-raw");

  if (!rawDesc) return alert("Descreva o sistema primeiro.");

  status.textContent = "Gerando arquitetura com Gemini...";
  output.innerHTML = "<p style='color:#52525b'>Desenhando diagrama...</p>";
  raw.classList.add("hidden");

  try {
    const res = await fetch("/api/index.py?action=diagram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: `[Tipo: ${selectedType}] ${rawDesc}` }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro na API");

    if (!data.mermaid_code) {
      throw new Error(data.detail || "A API não retornou o código Mermaid.");
    }

    lastMermaidCode = data.mermaid_code;
    raw.textContent = lastMermaidCode;
    raw.classList.remove("hidden");

    const { svg } = await window.mermaid.render("generated-diagram", lastMermaidCode);
    output.innerHTML = svg;
    resetZoom();
    status.textContent = "Diagrama gerado com sucesso!";
  } catch (err) {
    status.textContent = "Erro: " + err.message;
    output.innerHTML = "<p style='color:#dc2626'>Não foi possível renderizar o diagrama.</p>";
  }
});

document.getElementById("btn-copy-mermaid").addEventListener("click", () => {
  if (!lastMermaidCode) return alert("Nenhum diagrama gerado ainda.");
  navigator.clipboard.writeText(lastMermaidCode);
  alert("Código Mermaid copiado!");
});

// --- PROJETO 2: ANALISADOR FMEA ---
document.getElementById("btn-fmea").addEventListener("click", async () => {
  const system_description = document.getElementById("fmea-input").value.trim();
  const status = document.getElementById("fmea-status");
  const summary = document.getElementById("fmea-summary");
  const empty = document.getElementById("fmea-empty");
  const table = document.getElementById("fmea-table");
  const tbody = table.querySelector("tbody");

  if (!system_description) return alert("Descreva o sistema para análise.");

  status.textContent = "Analisando falhas em cascata com Gemini...";
  summary.classList.add("hidden");
  empty.classList.add("hidden");
  table.classList.add("hidden");
  tbody.innerHTML = "";

  try {
    const res = await fetch("/api/index.py?action=fmea", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system_description }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro na API");

    summary.textContent = data.resumo_risco;
    summary.classList.remove("hidden");

    data.itens.forEach((item) => {
      const tr = document.createElement("tr");
      const rpnClass = item.rpn >= 150 ? "rpn-high" : "";
      tr.innerHTML = `
        <td><strong>${item.componente}</strong></td>
        <td>${item.modo_falha}</td>
        <td>${item.efeito_cascata}</td>
        <td>${item.severidade}</td>
        <td>${item.ocorrencia}</td>
        <td>${item.deteccao}</td>
        <td class="${rpnClass}">${item.rpn}</td>
        <td>${item.pergunta_advogado_diabo}</td>
        <td>${item.mitigacao}</td>
      `;
      tbody.appendChild(tr);
    });

    table.classList.remove("hidden");
    status.textContent = "Análise FMEA concluída!";
  } catch (err) {
    status.textContent = "Erro: " + err.message;
    empty.classList.remove("hidden");
  }
});

// --- ZOOM & PAN NA PRÉ-VISUALIZAÇÃO ---
const previewBox = document.getElementById("diagram-preview-box");
const diagramOutput = document.getElementById("diagram-output");
const btnZoomIn = document.getElementById("btn-zoom-in");
const btnZoomOut = document.getElementById("btn-zoom-out");
const btnZoomReset = document.getElementById("btn-zoom-reset");

let scale = 1;
let panX = 0;
let panY = 0;
let isDragging = false;
let startX = 0;
let startY = 0;
let initialPinchDist = null;
let initialPinchScale = 1;

function applyTransform() {
  diagramOutput.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  if (btnZoomReset) {
    btnZoomReset.textContent = `${Math.round(scale * 100)}%`;
  }
}

function resetZoom() {
  scale = 1;
  panX = 0;
  panY = 0;
  applyTransform();
}

// Botões
btnZoomIn?.addEventListener("click", () => {
  scale = Math.min(4, +(scale + 0.25).toFixed(2));
  applyTransform();
});

btnZoomOut?.addEventListener("click", () => {
  scale = Math.max(0.4, +(scale - 0.25).toFixed(2));
  applyTransform();
});

btnZoomReset?.addEventListener("click", resetZoom);

// Scroll do mouse (Zoom)
previewBox?.addEventListener("wheel", (e) => {
  e.preventDefault();
  const delta = e.deltaY < 0 ? 0.15 : -0.15;
  scale = Math.min(4, Math.max(0.4, +(scale + delta).toFixed(2)));
  applyTransform();
}, { passive: false });

// Arrastar com o mouse
previewBox?.addEventListener("mousedown", (e) => {
  isDragging = true;
  startX = e.clientX - panX;
  startY = e.clientY - panY;
});

window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;
  panX = e.clientX - startX;
  panY = e.clientY - startY;
  applyTransform();
});

window.addEventListener("mouseup", () => {
  isDragging = false;
});

// Celular: arrastar com 1 dedo e pinça com 2 dedos
previewBox?.addEventListener("touchstart", (e) => {
  if (e.touches.length === 1) {
    isDragging = true;
    startX = e.touches[0].clientX - panX;
    startY = e.touches[0].clientY - panY;
  } else if (e.touches.length === 2) {
    isDragging = false;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    initialPinchDist = Math.hypot(dx, dy);
    initialPinchScale = scale;
  }
}, { passive: false });

previewBox?.addEventListener("touchmove", (e) => {
  e.preventDefault();
  if (e.touches.length === 1 && isDragging) {
    panX = e.touches[0].clientX - startX;
    panY = e.touches[0].clientY - startY;
    applyTransform();
  } else if (e.touches.length === 2 && initialPinchDist) {
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const currentDist = Math.hypot(dx, dy);
    scale = Math.min(4, Math.max(0.4, initialPinchScale * (currentDist / initialPinchDist)));
    applyTransform();
  }
}, { passive: false });

previewBox?.addEventListener("touchend", () => {
  isDragging = false;
  initialPinchDist = null;
});