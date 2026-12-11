# Links de parceiros

Link para divulgar: https://lp.portesnegocios.com.br/everaldo
Também aceita /everaldo/ e mantém as UTMs da campanha. A página usa o mesmo HTML,
formulário e destino no ClickUp. Não há cópia da landing page.

## Identificação

- /everaldo/ registra Everaldo, independentemente das UTMs.
- A identificação acompanha a navegação até /analise/ na mesma sessão.
- O último link explícito de parceiro prevalece na sessão.
- Acesso direto ao domínio atual, em sessão nova: Portes.
- Acesso direto ao novo domínio, em sessão nova: Sem parceiro identificado.
- Canal (campo Origem: Meta/Orgânico) e parceiro continuam separados.
- Os dados aparecem na descrição de cada novo lead, incluindo domínio e página de entrada.
- Links do diagnóstico levam a identificação e as UTMs na URL para funcionar também
  quando o navegador bloqueia sessionStorage. Não há identificação entre dispositivos.

## Configurar ClickUp

Na lista que já recebe os leads, crie um campo **Texto** (texto curto ou longo),
com o nome exato **Parceiro de origem**. Deixe opcional e aplicável às tarefas comuns.
Depois, exiba essa coluna na visualização e filtre por Everaldo, Portes ou
Sem parceiro identificado. Preserve o campo existente Origem.

O servidor procura esse campo na lista configurada em CLICKUP_LIST_ID e descobre
o ID automaticamente. Não é necessário alterar tokens, IDs de lista ou variáveis
do Dokploy. A descoberta é feita no envio: resultados ausentes/erros ficam em cache
por até 60 segundos; campos encontrados por até cinco minutos.
Se o campo não existir ou não puder ser consultado, a descrição continua recebendo
a identificação e a criação do lead prossegue. Não há preenchimento retroativo.
Não crie dois campos com esse nome; nesse caso o preenchimento da coluna é omitido.

## Novos parceiros

Adicionar um registro em portes-partners.js com id/slug, name e link: true.
Publicar e divulgar /slug. Os valores do campo Texto não exigem novas opções.
Os identificadores são uma atribuição de marketing, não uma autenticação de pessoas.

## Verificação

node tests/partner-attribution.cjs
node tests/tracking-mvp.cjs
node tests/clickup-fields.cjs
node tests/construidas-integration.cjs

Os testes simulam o ClickUp; não criam leads reais.
