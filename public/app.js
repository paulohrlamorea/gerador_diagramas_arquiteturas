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
  charCount.textContent = `${diagramInput.value.length} / 5000 caracteres`;
});

// Botões de exemplo
document.getElementById("btn-example-diagram").addEventListener("click", () => {
  diagramInput.value =
    "O sistema de rastreamento solar (Solar Tracker) possui sensores de luminosidade e se comunica com uma estação meteorológica local. O controlador principal analisa os dados a cada 5 minutos. Em condições normais, aciona o motor elétrico para alinhar o painel ao sol. Se o vento ultrapassar 50 km/h, comanda o motor para colocar o painel na posição horizontal de segurança (stow). Caso falte energia, a bateria de backup garante o retorno à posição segura.";
  charCount.textContent = `${diagramInput.value.length} / 5000 caracteres`;
});

document.getElementById("btn-example-fmea").addEventListener("click", () => {
  document.getElementById("fmea-input").value =
    "Sistema de rastreamento solar composto por painel fotovoltaico, motor elétrico de passo com redutor mecânico, controlador central, sensores de vento e chuva via rede sem fio (LoRaWAN) e bateria de backup para retorno à posição de segurança.";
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