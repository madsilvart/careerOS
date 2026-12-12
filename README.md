# CareerOS

O CareerOS é uma aplicação web que transforma dois dados simples — o teu nome e o teu objetivo de carreira — num plano de desenvolvimento concreto. É para quem quer mudar de área, crescer na função atual ou preparar uma entrevista, mas não sabe por onde começar. Em vez de conselhos genéricos, devolve fases, exercícios práticos e recursos reais (cursos, vídeos e formações), atualizando as competências à medida que avanças.

**Ver online:** https://careeros-01.netlify.app/

## Pitch e motion

- Pitch (30 s): [pitch.mp4](https://careeros-01.netlify.app/pitch.mp4) (no repositório: [pitch.mp4](https://github.com/madsilvart/careerOS/blob/main/pitch.mp4))
- Motion da app: [video.html](https://madsilvart.github.io/careerOS/video.html) (no repositório: [video.html](https://github.com/madsilvart/careerOS/blob/main/video.html))

## O problema

Quem quer evoluir na carreira perde-se: os cursos estão dispersos, os conselhos são vagos e não há um caminho claro entre "quero isto" e "o que faço esta semana". O resultado é procrastinação e aprendizagem sem direção. O CareerOS fecha essa lacuna ligando um objetivo a um plano faseado, com prática e recursos verificáveis.

## Como funciona (input → IA → output, em 3 passos)

1. **Input** — No primeiro acesso respondes a duas perguntas (nome + objetivo), com campos opcionais para detalhe.
2. **IA** — O frontend envia esse contexto para as Netlify Functions: a `chat` gera o plano (fases, competências e tarefas) e a `trainings` pesquisa, na web, cursos/vídeos/formações atuais.
3. **Output** — O plano aparece na aba **Plano**. Concluir uma fase adiciona automaticamente as competências dessa fase, que se refletem em **Competências**, no **Perfil** e no **CV**.

## Stack e decisões técnicas

- **Frontend:** HTML + CSS + JavaScript puro, sem framework nem build. Escolha por simplicidade e arranque imediato.
- **Dados:** `localStorage` (chaves `careeros_*`). Decisão de protótipo: os dados ficam no dispositivo, sem base de dados nem contas.
- **API:** Netlify Functions (Node) como ponte segura para a OpenAI. As funções `chat`, `trainings` e `opportunities` usam o modelo definido no servidor; as duas últimas usam web search com JSON schema estrito e só aceitam URLs HTTPS.
- **Deploy:** Netlify, com a chave da API apenas em variáveis de ambiente.

## Como correr localmente

```bash
# 1) Servir os ficheiros estáticos
python3 -m http.server 8000
# abrir http://localhost:8000

# 2) (Opcional) Funções de IA com a Netlify CLI
npm install -g netlify-cli
netlify dev   # define a variável de ambiente OPENAI_API_KEY
```

Sem a `OPENAI_API_KEY` configurada, a app funciona (onboarding, plano manual, competências, perfil e CV), mas as funcionalidades de IA não respondem. A chave nunca é escrita no código.

## Testes e próximos passos

**Notas de testes**
- Sintaxe do JavaScript sem erros; HTML validado.
- Percurso testado ponta a ponta: onboarding → dashboard → objetivos → plano → competências → perfil/CV.
- Motion e logótipo do vídeo revistos por capturas (Chrome headless).
- As Netlify Functions só correm com `netlify dev` ou em deploy; no servidor estático simples não é possível testar as chamadas de IA.

**Próximos passos**
- Fazer deploy na Netlify com a `OPENAI_API_KEY` configurada.
- Rever custos e limites da pesquisa web.
- Adicionar o link do deploy neste README.

## Autor

Madalena Silva — [github.com/madsilvart](https://github.com/madsilvart)
