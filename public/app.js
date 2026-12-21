let lastMermaidCode = "";

// Navegação entre abas
document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

// --- PROJETO 1: GERADOR DE DIAGRAMA ---
document.getElementById("btn-diagram").addEventListener("click", async () => {
  const description = document.getElementById("diagram-input").value.trim();
  const status = document.getElementById("diagram-status");
  const output = document.getElementById("diagram-output");
  const raw = document.getElementById("mermaid-raw");

  if (!description) return alert("Descreva o sistema primeiro.");

  status.textContent = "Gerando arquitetura com Gemini...";
  output.innerHTML = "";
  raw.classList.add("hidden");

  try {
    const res = await fetch("/api/diagram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Erro na API");

    lastMermaidCode = data.mermaid_code;
    raw.textContent = lastMermaidCode;
    raw.classList.remove("hidden");

    const { svg } = await window.mermaid.render("generated-diagram", lastMermaidCode);
    output.innerHTML = svg;
    status.textContent = "Diagrama gerado com sucesso!";
  } catch (err) {
    status.textContent = "Erro: " + err.message;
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
  const table = document.getElementById("fmea-table");
  const tbody = table.querySelector("tbody");

  if (!system_description) return alert("Descreva o sistema para análise.");

  status.textContent = "Analisando falhas em cascata com Gemini...";
  summary.classList.add("hidden");
  table.classList.add("hidden");
  tbody.innerHTML = "";

  try {
    const res = await fetch("/api/fmea", {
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
  }
});