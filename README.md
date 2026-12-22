# ✦ SysEng AI Studio

Aplicação web full-stack em produção que transforma **especificações técnicas em texto livre** (até 20.000 caracteres) em **diagramas de arquitetura (Mermaid.js)** e **matrizes de risco FMEA estruturadas** utilizando **Python (FastAPI)**, **Pydantic** e **Google Gemini API**.

🔗 **Demo em produção:** [geradordiagramasarquiteturas.vercel.app](https://geradordiagramasarquiteturas.vercel.app/)

---

## 🎯 Funcionalidades

### 1. Gerador de Diagramas de Arquitetura
* Converte descrições de sistemas, APIs, pipelines de dados/IA e microsserviços em código **Mermaid.js** renderizado em tempo real.
* Suporte a categorias de arquitetura (*Arquitetura do sistema*, *IA / rede neural*, *Arquitetura em camadas* e *Microsserviços e nuvem*).
* **Visualização interativa:** zoom via scroll do mouse, botões de controle (`−`, `100%`, `+`), arraste (pan) e gesto de pinça no mobile.
* Exibição do código-fonte Mermaid com botão de cópia rápida.

### 2. Advogado do Diabo (FMEA Estruturado)
* Atua como engenheiro de segurança de sistemas identificando de 4 a 6 modos de falha críticos, cenários combinados e falhas silenciosas.
* Retorna dados estritamente tipados via **JSON Schema (`Structured Outputs`)** contendo:
  * Componente / Subsistema
  * Modo de Falha e Efeito em Cascata
  * Métricas numéricas (Severidade, Ocorrência e Detecção de `1` a `10`)
  * Cálculo de **RPN** (*Risk Priority Number*) com destaque visual para riscos críticos
  * Pergunta provocativa (*Advogado do Diabo*) para cenários de borda
  * Recomendação técnica de mitigação

---

## 🛠️ Stack Tecnológica

* **Backend / API:** Python, FastAPI, Pydantic, `google-genai` (`gemini-3.5-flash-lite`)
* **Frontend:** HTML5, CSS3 (design responsivo split-view/empilhado), JavaScript Vanilla
* **Visualização:** Mermaid.js v11 (renderização dinâmica de SVG)
* **Deploy & Infraestrutura:** Vercel (Serverless Functions)

---

## 📂 Estrutura do Projeto

```text
.
├── api/
│   └── index.py        # Backend FastAPI com rota unificada (?action=diagram | ?action=fmea)
├── public/
│   ├── index.html      # Interface web (2 abas: Diagramas e FMEA)
│   ├── style.css       # Estilização customizada e layout responsivo
│   └── app.js          # Integração com a API, Mermaid.js e controles de zoom/pan
└── README.md