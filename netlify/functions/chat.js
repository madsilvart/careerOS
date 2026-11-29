// Netlify Function: ponte segura entre o frontend e a API da OpenAI.
//
// A chave é lida de process.env.OPENAI_API_KEY, ou seja, fica apenas no
// servidor da Netlify e nunca é enviada para o browser.
// Configura-a em: Netlify > Site configuration > Environment variables.

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_MODEL = "gpt-5.4-mini";

// Resposta JSON normalizada, para o frontend poder tratar tudo da mesma forma.
function json(statusCode, payload) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}

exports.handler = async event => {
  if (event.httpMethod !== "POST") {
    return json(405, { error: "Método não permitido. Usa POST." });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return json(500, {
      error:
        "OPENAI_API_KEY não está configurada nas variáveis de ambiente da Netlify.",
    });
  }

  // Lê a conversa enviada pelo frontend.
  let messages;

  try {
    const body = JSON.parse(event.body || "{}");
    messages = body.messages;
  } catch (error) {
    return json(400, { error: "Corpo do pedido inválido: era esperado JSON." });
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return json(400, {
      error: "É necessário enviar 'messages' como um array não vazio.",
    });
  }

  // Chama a API da OpenAI.
  try {
    const response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        messages,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return json(response.status, {
        error:
          data?.error?.message || "Erro ao contactar a API da OpenAI.",
      });
    }

    return json(200, {
      reply: data.choices?.[0]?.message?.content ?? "",
    });
  } catch (error) {
    return json(502, {
      error: "Falha de rede ao contactar a API da OpenAI. Tenta novamente.",
    });
  }
};
