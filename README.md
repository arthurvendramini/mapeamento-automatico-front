# ma-front

Interface Vue 3, TypeScript e Vite do MVP de mapeamento. A API Bun em `../ma-api` deve estar ativa em `127.0.0.1:3000`.

```sh
bun install
bun run dev
```

Acesse `http://127.0.0.1:5173`. O servidor Vite encaminha `/api` para a API. A interface permite selecionar vários PDFs e enviá-los em paralelo, mostrando o resultado de cada arquivo, além de excluir PDFs, acompanhar processamentos, ver o PDF por página, marcar cada tópico como certo ou errado com descrição do erro, reprocessar e exportar JSON. Na lista inicial, cada PDF concluído mostra quantos tópicos foram avaliados; `Revisado` aparece quando todos os tópicos do processamento mais recente receberam uma avaliação. `bun run build` executa a checagem de tipos e compila o frontend.

A navegação separa **Documentos** e **Validação**. Em `/regression`, selecione vários PDFs que estejam 100% revisados e corretos e clique em **Adicionar selecionados**. O sistema salva o mapeamento atual como referência. Quando quiser conferir o parser após uma mudança, clique em **Validar todos novamente**: os PDFs com diferenças ou falhas mostram o resultado na própria lista; os demais permanecem sem aviso. A página de cada caso permite consultar o PDF e sua referência. Para a mesma verificação pelo terminal, rode `bun run regression:check` em `../ma-api`. Os PDFs e referências ficam no Supabase configurado pela API; as páginas e componentes Vue estão em `src/pages` e `src/components`.

Na página Documentos, **Selecionar para excluir** ativa caixas de seleção e a exclusão de vários PDFs com uma única confirmação. Falhas individuais são mostradas após a operação. Tópicos contextuais sem conteúdo próprio, excluídos automaticamente pelo parser, não aparecem na revisão e não contam para a avaliação; seus subtópicos continuam visíveis.
