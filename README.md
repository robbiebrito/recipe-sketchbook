# Recipe Sketchbook

Base local de um caderno de receitas ilustrado. A primeira página mostra uma receita de pudim de baunilha.

## Rodar no Windows

Na raiz do projeto, em um terminal PowerShell, instale as dependências e inicie a API:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

Em outro terminal, inicie o frontend:

```powershell
npm.cmd install
npm.cmd run dev
```

Abra o endereço local que o Vite exibir. O React consulta `/api/recipes/pudim` e o Vite encaminha esse pedido ao FastAPI. A documentação interativa da API fica em `http://127.0.0.1:8000/docs`.

## Ilustração

A página usa a ilustração em `assets/pudim.png`. O Vite inclui o PNG no build e o CSS preserva os contornos dos pixels ao redimensioná-lo.
