# ma-front

Interface Vue 3, TypeScript e Vite do MVP de mapeamento. A API Bun em `../ma-api` deve estar ativa em `127.0.0.1:3000`.

```sh
bun install
bun run dev
```

Acesse `http://127.0.0.1:5173`. O servidor Vite encaminha `/api` para a API. A interface permite enviar e excluir PDFs, acompanhar processamentos, ver o PDF por página, marcar cada tópico como certo ou errado com descrição do erro, reprocessar e exportar JSON. `bun run build` executa a checagem de tipos e compila o frontend.
