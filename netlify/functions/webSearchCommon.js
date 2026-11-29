const OPENAI_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODEL = "gpt-5.4-mini";

function json(statusCode, payload) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  };
}

function cleanText(value, maxLength = 500) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function secureHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : "";
  } catch (error) {
    return "";
  }
}

function getResponseText(data) {
  if (typeof data.output_text === "string") return data.output_text;

  return (data.output || [])
    .filter(item => item.type === "message" && item.role === "assistant")
    .flatMap(item => item.content || [])
    .filter(item => item.type === "output_text")
    .map(item => item.text || "")
    .join("\n");
}

function getSources(output) {
  const candidates = [];

  for (const item of output || []) {
    if (item.type === "web_search_call") {
      candidates.push(...(item.action?.sources || []));
    }

    if (item.type === "message") {
      for (const content of item.content || []) {
        for (const annotation of content.annotations || []) {
          if (annotation.type === "url_citation") {
            candidates.push(annotation);
          }
        }
      }
    }
  }

  const seen = new Set();
  return candidates
    .map(source => ({
      title: cleanText(source.title, 180),
      url: secureHttpsUrl(source.url),
    }))
    .filter(source => {
      if (!source.url || seen.has(source.url)) return false;
      seen.add(source.url);
      return true;
    })
    .slice(0, 12);
}

async function performWebSearch({ apiKey, schemaName, schema, systemPrompt, userPrompt }) {
  let response;
  try {
    response = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: OPENAI_MODEL,
        reasoning: { effort: "low" },
        tools: [
          {
            type: "web_search",
            search_context_size: "medium",
            user_location: { type: "approximate", country: "PT" },
          },
        ],
        tool_choice: "required",
        include: ["web_search_call.action.sources"],
        input: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        text: {
          format: {
            type: "json_schema",
            name: schemaName,
            strict: true,
            schema,
          },
        },
      }),
    });
  } catch (error) {
    throw Object.assign(
      new Error("Falha de rede ao pesquisar na web. Verifica a ligação e tenta novamente."),
      { statusCode: 502 }
    );
  }

  let data;
  try {
    data = await response.json();
  } catch (error) {
    throw Object.assign(
      new Error("O serviço de pesquisa devolveu uma resposta inválida."),
      { statusCode: 502 }
    );
  }

  if (!response.ok) {
    const message = response.status === 401
      ? "A OpenAI rejeitou a chave configurada. Confirma OPENAI_API_KEY na Netlify."
      : data?.error?.message || "Não foi possível pesquisar na web agora.";
    throw Object.assign(new Error(message), {
      statusCode: response.status < 500 ? response.status : 502,
    });
  }

  let result;
  try {
    result = JSON.parse(getResponseText(data));
  } catch (error) {
    throw Object.assign(
      new Error("A pesquisa não devolveu resultados num formato válido. Tenta novamente."),
      { statusCode: 502 }
    );
  }

  return {
    result,
    sources: getSources(data.output),
    searchedAt: new Date().toISOString(),
  };
}

module.exports = { cleanText, json, performWebSearch, secureHttpsUrl };
