import os
from typing import List
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

app = FastAPI(title="SysEng AI Studio")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="GEMINI_API_KEY não configurada.")
    return genai.Client(api_key=api_key)

# --- MODELOS DE DADOS ---

class FMEAItem(BaseModel):
    componente: str = Field(description="Nome do componente ou subsistema")
    modo_falha: str = Field(description="Como o componente pode falhar")
    efeito_cascata: str = Field(description="Impacto no sistema geral ou segurança")
    severidade: int = Field(description="Nota de 1 a 10 (10 = catastrófico)")
    ocorrencia: int = Field(description="Nota de 1 a 10 (10 = muito frequente)")
    deteccao: int = Field(description="Nota de 1 a 10 (10 = quase impossível detectar antes)")
    rpn: int = Field(description="Severidade x Ocorrencia x Deteccao")
    pergunta_advogado_diabo: str = Field(description="Pergunta provocativa de cenário extremo/borda")
    mitigacao: str = Field(description="Ação recomendada de engenharia para mitigar o risco")

class FMEAResponse(BaseModel):
    resumo_risco: str
    itens: List[FMEAItem]

# --- ROTA UNIFICADA DA API ---

@app.post("/api/index.py")
@app.post("/api/diagram")
@app.post("/api/fmea")
async def handle_api(request: Request):
    body = await request.json()
    action = request.query_params.get("action") or body.get("action")

    if not action:
        action = "fmea" if "system_description" in body else "diagram"

    client = get_client()

    if action == "diagram":
        description = body.get("description", "").strip()
        if not description:
            raise HTTPException(status_code=400, detail="Descrição vazia.")
        prompt = f"""
        Você é um Engenheiro de Sistemas Sênior especialista em MBSE (Model-Based Systems Engineering).
        Converta a descrição abaixo em um diagrama Mermaid.js claro, técnico e bem estruturado.
        Use 'flowchart TD' ou 'flowchart LR' (ou 'sequenceDiagram' se fizer mais sentido).

        Regras estritas:
        - Retorne APENAS o código Mermaid puro.
        - NÃO inclua blocos de markdown como ```mermaid ou ```.
        - Use nomes de nós curtos e sem caracteres especiais problemáticos entre aspas duplas quando necessário.
        - Em textos de setas (|texto|), SEMPRE coloque o texto entre aspas duplas se houver parênteses, barras ou caracteres especiais, ou evite parênteses. Ex: E -->|"Posição Horizontal (Stow)"| F
        
        Descrição do sistema:
        {description}
        """
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
            )
            code = response.text.strip().replace("```mermaid", "").replace("```", "").strip()
            return {"mermaid_code": code}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    elif action == "fmea":
        system_description = body.get("system_description", "").strip()
        if not system_description:
            raise HTTPException(status_code=400, detail="Descrição do sistema vazia.")
        prompt = f"""
        Você é um Engenheiro de Segurança de Sistemas (System Safety / ARP4761 / FMEA) atuando como 'Advogado do Diabo'.
        Analise a descrição do sistema abaixo e identifique de 4 a 6 modos de falha críticos, incluindo cenários combinados e falhas silenciosas.

        Sistema para análise:
        {system_description}
        """
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=FMEAResponse,
                    temperature=0.3,
                ),
            )
            return FMEAResponse.model_validate_json(response.text)
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

    raise HTTPException(status_code=400, detail="Ação inválida.")

@app.get("/api/health")
@app.get("/health")
def health():
    return {"status": "ok"}