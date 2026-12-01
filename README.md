# Recipe Sketchbook

Caderno digital de receitas com pixel art autoral. Escolha uma receita no catálogo para ver a ilustração e os ingredientes sem medidas. Use **Confirmar** para abrir a receita completa, com quantidades e passo a passo.

## Recursos

- Catálogo com cinco receitas e busca por nome, com ou sem acentos.
- Favoritos com uma estrela na miniatura e filtro na barra de navegação.
- Lista editável de ingredientes disponíveis em casa, exibida em um post-it ao lado do livro. No celular, a lista abre pela barra.
- Livro com duas páginas em telas largas e leitura em uma coluna no celular.

O frontend usa React, TypeScript e Vite. A API usa Python e FastAPI.

## Rodar no Windows

Com Python 3.12 e Node.js 24 instalados, abra dois terminais na raiz do projeto. No primeiro, crie o ambiente virtual, instale as dependências e inicie a API.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

No segundo terminal, instale as dependências do frontend e inicie o Vite.

```powershell
npm.cmd ci
npm.cmd run dev
```

Abra o endereço mostrado pelo Vite, normalmente `http://127.0.0.1:5173`. O Vite encaminha as chamadas de `/api` ao FastAPI na porta `8000`. A documentação interativa da API fica em `http://127.0.0.1:8000/docs`.

Para verificar o TypeScript e gerar o frontend compilado em `dist/`, rode `npm.cmd run build`.

## Dados e ilustrações

As receitas ficam em `backend/main.py`. Favoritos e ingredientes são armazenados em memória no backend e associados à sessão do navegador. Eles continuam disponíveis ao atualizar a página enquanto o servidor estiver rodando e são apagados ao reiniciá-lo.

Os PNGs ficam em `assets/`. O frontend procura a arte pelo identificador da receita, com os nomes alternativos definidos em `src/main.tsx`. Para incluir as próximas artes, use `assets/bolo-de-banana.png` e `assets/mochi-de-sorvete.png`. Até lá, essas receitas exibem **Arte em breve**.
