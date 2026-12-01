# GTA News Brasil — versão 2

Portal independente de notícias sobre GTA e videogames, com identidade visual editorial inspirada em estética cinematográfica urbana (sem utilizar logos, imagens ou marcas oficiais como identidade própria).

## Recursos
- Feed de notícias sobre GTA 5, GTA Online, GTA 6, Rockstar Games, PlayStation, Xbox, Nintendo, PC e games em geral.
- Coleta programada a cada três horas pelo GitHub Actions.
- Deduplicação por URL, filtro de idade da notícia e mínimo de descrição.
- Resumos editoriais com OpenAI opcional.
- Publicação automática somente quando a IA está configurada e gera texto suficiente; casos incompletos ficam em revisão (`status: review`).
- Busca e filtros no portal.
- Páginas institucionais, página individual da notícia e espaços reservados para anúncios.

## Rodar localmente (Windows)
1. Instale Node.js 20+: https://nodejs.org/
2. Extraia o ZIP.
3. Execute `INICIAR-SITE-WINDOWS.bat`.
4. Acesse http://localhost:3000.

## Configurar automação
1. Envie o projeto a um repositório GitHub.
2. No repositório, abra Settings > Secrets and variables > Actions.
3. Adicione `OPENAI_API_KEY` como secret (necessário para resumos gerados por IA e publicação automática).
4. Em Actions, habilite os workflows.
5. O workflow roda a cada três horas ou manualmente.

Sem `OPENAI_API_KEY`, os itens não serão publicados automaticamente: ficam em revisão para não publicar descrições de feed como se fossem matérias completas. A coleta RSS é descoberta de pautas, não verificação jornalística independente. Revise amostras regularmente.

## Hospedagem
Configure uma hospedagem Node.js com:
- Build: `npm install`
- Start: `npm start`
- Node 20+
- `ADMIN_TOKEN` com pelo menos 24 caracteres aleatórios
- `SITE_URL` com o domínio real

## AdSense e conformidade
Os espaços de anúncios são apenas marcadores. Após criar conteúdo editorial útil, páginas institucionais reais e domínio próprio, solicite avaliação do AdSense. A aprovação e a receita não são garantidas. Não clique nos próprios anúncios nem incentive cliques.
Atualize a política de privacidade para refletir cookies, análise, publicidade e fornecedores efetivamente usados. Implemente mecanismo de consentimento adequado às regiões atendidas. Não reutilize imagens de terceiros sem licença. Não copie artigos: use links, atribuição e sínteses originais.

## Identidade visual
O layout utiliza paleta escura, dourado envelhecido, tipografia editorial e linguagem visual cinematográfica genérica. Não é afiliado à Rockstar Games, Take-Two, Sony, Microsoft ou Nintendo.
