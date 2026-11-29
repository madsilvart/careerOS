// =========================================
// CareerOS — JavaScript da aplicação
//
// Navegação, progresso, competências, objetivos e funcionalidades de IA.
// A chave da OpenAI nunca está aqui: os pedidos vão para a Netlify Function
// em /.netlify/functions/chat, que guarda a chave no servidor.
// =========================================


// =========================================
// 1. NAVEGAÇÃO ENTRE PÁGINAS
// =========================================

function showPage(pageId) {

    // Esconde todas as páginas
    document.querySelectorAll(".page-content").forEach(page => {
        page.classList.remove("active");
    });

    // Mostra a página selecionada
    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    // Atualiza o botão ativo do menu
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");

        if (button.dataset.page === pageId) {
            button.classList.add("active");
        }
    });

}


// Ativar navegação do menu lateral

document.querySelectorAll(".nav-item").forEach(button => {

    button.addEventListener("click", () => {

        const pageId = button.dataset.page;

        showPage(pageId);

    });

});


// =========================================
// 2. PROGRESSO DAS PRÓXIMAS AÇÕES
// =========================================

const actionList = document.getElementById("actionList");

function updateProgress() {

    // Lê as ações no momento do cálculo, porque a lista pode ser
    // substituída por sugestões da IA.
    const checkboxes = document.querySelectorAll(".action-check");

    // Conta o total de ações
    const totalActions = checkboxes.length;

    // Conta as ações selecionadas
    const completedActions = document.querySelectorAll(
        ".action-check:checked"
    ).length;

    // Calcula a percentagem de conclusão
    const percentage = Math.round(
        (completedActions / totalActions) * 100
    );

    // Atualiza o círculo de progresso
    document.getElementById("progressValue").textContent =
        percentage + "%";

    document.getElementById("progressCircle").style.background =
        `conic-gradient(
                    var(--lime) 0% ${percentage}%,
                    #EAECE7 ${percentage}% 100%
                )`;

    // Atualiza os textos
    document.getElementById("completedCount").textContent =
        completedActions + " ações concluídas";

    document.getElementById("pendingCount").textContent =
        (totalActions - completedActions) + " ações por concluir";

    // Atualiza o aspeto visual de cada ação
    checkboxes.forEach(checkbox => {

        const actionItem = checkbox.closest(".action-item");

        actionItem.classList.toggle(
            "done",
            checkbox.checked
        );

    });

}


// Ouvir alterações nas caixas de seleção.
// A delegação de eventos no contentor mantém isto a funcionar mesmo
// quando a lista é substituída por sugestões da IA.

actionList.addEventListener("change", event => {

    if (event.target.classList.contains("action-check")) {
        updateProgress();
    }

});


// =========================================
// 3. COMPETÊNCIAS E OBJETIVOS
// Os dados ficam guardados neste navegador.
// =========================================

const STORAGE_KEYS = {
    skills: "careeros_skills",
    objectives: "careeros_objectives"
};

function loadEntries(key) {
    try {
        const saved = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(saved) ? saved : [];
    } catch (error) {
        return [];
    }
}

let skills = loadEntries(STORAGE_KEYS.skills);
let objectives = loadEntries(STORAGE_KEYS.objectives);
let activeAssessment = null;

function saveEntries(key, entries) {
    localStorage.setItem(key, JSON.stringify(entries));
}

function createEntryText(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value;
    return element;
}

function createActionButton(label, className, callback) {
    const button = createEntryText("button", className, label);
    button.type = "button";
    button.addEventListener("click", callback);
    return button;
}

function renderSkills() {
    const list = document.getElementById("skillList");
    const count = document.getElementById("skillCount");
    list.replaceChildren();
    count.textContent = `${skills.length} ${skills.length === 1 ? "competência" : "competências"}`;

    if (!skills.length) {
        list.append(createEntryText("p", "empty-state", "Ainda não adicionaste competências. Usa o formulário acima para começares."));
        return;
    }

    skills.forEach(skill => {
        const item = createEntryText("div", "entry-item");
        const main = createEntryText("div", "entry-main");
        main.append(createEntryText("strong", "", skill.name));
        main.append(createEntryText("p", "", skill.area || "Área não especificada"));
        const level = skill.level || "Por avaliar";
        const levelClass = level === "Avançado" ? "completed" : "progress";
        const actions = createEntryText("div", "entry-actions");
        actions.append(createEntryText("span", `status-pill ${levelClass}`, `Nível: ${level}`));
        if (Number.isFinite(skill.score) && Number.isFinite(skill.total)) {
            main.append(createEntryText("p", "skill-feedback", `Resultado: ${skill.score}/${skill.total} respostas certas`));
        }
        if (skill.feedback) {
            main.append(createEntryText("p", "skill-feedback", skill.feedback));
        }
        if (skill.nextStep) {
            main.append(createEntryText("p", "skill-feedback", `Próximo passo: ${skill.nextStep}`));
        }
        const reassessButton = createActionButton("Avaliar nível", "small-action", () => {
            startSkillAssessment(skill, reassessButton);
        });
        actions.append(reassessButton);
        actions.append(createActionButton("Remover", "small-action delete", () => {
            skills = skills.filter(entry => entry.id !== skill.id);
            saveEntries(STORAGE_KEYS.skills, skills);
            renderSkills();
        }));
        item.append(main, actions);
        list.append(item);
    });
}

function renderObjectives() {
    const list = document.getElementById("objectiveList");
    const count = document.getElementById("objectiveCount");
    list.replaceChildren();
    const completed = objectives.filter(objective => objective.completed).length;
    count.textContent = `${completed} de ${objectives.length} concluídos`;

    if (!objectives.length) {
        list.append(createEntryText("p", "empty-state", "Ainda não adicionaste objetivos. Regista acima aquilo que queres alcançar."));
        return;
    }

    objectives.forEach(objective => {
        const item = createEntryText("div", "entry-item");
        const main = createEntryText("div", "entry-main");
        main.append(createEntryText("strong", "", objective.name));
        if (objective.description) main.append(createEntryText("p", "", objective.description));
        const actions = createEntryText("div", "entry-actions");
        actions.append(createEntryText("span", `status-pill ${objective.completed ? "completed" : "progress"}`, objective.completed ? "Concluído" : "Em curso"));
        actions.append(createActionButton(objective.completed ? "Reabrir" : "Marcar concluído", "small-action", () => {
            objective.completed = !objective.completed;
            saveEntries(STORAGE_KEYS.objectives, objectives);
            renderObjectives();
        }));
        actions.append(createActionButton("Remover", "small-action delete", () => {
            objectives = objectives.filter(entry => entry.id !== objective.id);
            saveEntries(STORAGE_KEYS.objectives, objectives);
            renderObjectives();
        }));
        item.append(main, actions);
        list.append(item);
    });
}

const skillForm = document.getElementById("skillForm");
const skillNameInput = document.getElementById("skillName");
const skillAreaInput = document.getElementById("skillArea");
const startSkillAssessmentButton = document.getElementById("startSkillAssessmentButton");
const skillAssessment = document.getElementById("skillAssessment");
const assessmentTitle = document.getElementById("assessmentTitle");
const assessmentStatus = document.getElementById("assessmentStatus");
const assessmentForm = document.getElementById("assessmentForm");
const assessmentQuestions = document.getElementById("assessmentQuestions");
const cancelAssessmentButton = document.getElementById("cancelAssessmentButton");
const assessmentResult = document.getElementById("assessmentResult");

function normalizeQuizQuestions(value) {
    if (!Array.isArray(value) || value.length !== 4) {
        throw new Error("Não foi possível criar o teste. Tenta novamente.");
    }

    const questions = value.map(question => ({
        question: question && question.question ? String(question.question).trim() : "",
        options: Array.isArray(question && question.options)
            ? question.options.map(option => String(option).trim())
            : [],
        correctIndex: Number(question && question.correctIndex),
        explanation: question && question.explanation
            ? String(question.explanation).trim()
            : ""
    }));

    if (questions.some(question =>
        !question.question ||
        question.options.length !== 4 ||
        question.options.some(option => !option) ||
        !Number.isInteger(question.correctIndex) ||
        question.correctIndex < 0 ||
        question.correctIndex > 3
    )) {
        throw new Error("A IA devolveu perguntas incompletas. Tenta gerar o teste novamente.");
    }

    return questions;
}

function renderQuizQuestions(questions) {
    assessmentQuestions.replaceChildren();

    questions.forEach((question, questionIndex) => {
        const fieldset = createEntryText("fieldset", "quiz-question");
        const legend = createEntryText("legend", "", `${questionIndex + 1}. ${question.question}`);
        const options = createEntryText("div", "quiz-options");

        question.options.forEach((option, optionIndex) => {
            const label = createEntryText("label", "quiz-option");
            const input = document.createElement("input");
            input.type = "radio";
            input.name = `answer-${questionIndex}`;
            input.value = String(optionIndex);
            input.required = true;
            label.append(input, document.createTextNode(option));
            options.append(label);
        });

        fieldset.append(legend, options);
        assessmentQuestions.append(fieldset);
    });
}

function startSkillAssessment(skill, triggerButton = startSkillAssessmentButton) {
    const skillName = String(skill.name || "").trim();
    const skillArea = String(skill.area || "").trim();

    if (!skillName) return;

    activeAssessment = {
        id: skill.id || null,
        name: skillName,
        area: skillArea,
        questions: []
    };

    skillAssessment.hidden = false;
    assessmentForm.hidden = true;
    assessmentResult.hidden = true;
    assessmentResult.replaceChildren();
    assessmentQuestions.replaceChildren();
    assessmentTitle.textContent = `Teste de nível: ${skillName}`;

    runAiTask({
        button: triggerButton,
        statusElement: assessmentStatus,
        loadingMessage: "A preparar quatro perguntas sobre esta competência…",
        messages: [
            { role: "system", content: AI_SYSTEM_PROMPT },
            {
                role: "user",
                content: `Cria um teste curto, em português de Portugal, para avaliar o nível de uma pessoa na competência "${skillName}"${skillArea ? `, na área "${skillArea}"` : ""}.

Gera exatamente 4 perguntas de escolha múltipla, com 4 opções cada e apenas uma resposta correta. A dificuldade deve progredir: fundamentos, compreensão, aplicação prática e um cenário avançado. Evita perguntas ambíguas.

Responde apenas com JSON neste formato:
{"questions":[{"question":"pergunta","options":["opção A","opção B","opção C","opção D"],"correctIndex":0,"explanation":"explicação curta da resposta correta"}]}`
            }
        ],
        onSuccess: data => {
            activeAssessment.questions = normalizeQuizQuestions(data.questions);
            renderQuizQuestions(activeAssessment.questions);
            assessmentForm.hidden = false;
        }
    });
}

function saveAssessmentResult(score) {
    const total = activeAssessment.questions.length;
    const level = score <= 1 ? "Iniciante" : score <= 3 ? "Intermédio" : "Avançado";
    const missedQuestions = activeAssessment.questions
        .filter((question, index) => {
            const selected = Number(new FormData(assessmentForm).get(`answer-${index}`));
            return selected !== question.correctIndex;
        })
        .map(question => question.explanation)
        .filter(Boolean);

    const levelGuidance = {
        Iniciante: "Consolida os fundamentos desta competência e volta a avaliar o teu nível depois de praticares.",
        Intermédio: "Aplica esta competência em projetos reais e aprofunda os temas que ainda geram dúvidas.",
        Avançado: "Procura desafios mais complexos e partilha o teu conhecimento através de mentoria ou liderança."
    };

    const result = {
        id: activeAssessment.id || Date.now().toString(),
        name: activeAssessment.name,
        area: activeAssessment.area,
        level,
        score,
        total,
        feedback: missedQuestions.length
            ? `Pontos a rever: ${missedQuestions.join(" ")}`
            : "Respondeste corretamente a todas as perguntas.",
        nextStep: levelGuidance[level],
        assessedAt: new Date().toISOString()
    };

    const existingIndex = skills.findIndex(skill => skill.id === result.id);
    if (existingIndex >= 0) {
        skills[existingIndex] = { ...skills[existingIndex], ...result };
    } else {
        skills.push(result);
    }

    saveEntries(STORAGE_KEYS.skills, skills);
    renderSkills();

    assessmentForm.hidden = true;
    assessmentResult.replaceChildren(
        createEntryText("h4", "", `Nível identificado: ${level}`),
        createEntryText("p", "skill-feedback", `Acertaste ${score} de ${total} perguntas.`),
        createEntryText("p", "skill-feedback", levelGuidance[level]),
        createActionButton("Fechar resultado", "small-action", () => {
            skillAssessment.hidden = true;
            assessmentStatus.textContent = "";
            activeAssessment = null;
        })
    );
    assessmentResult.hidden = false;

    if (!result.id || existingIndex < 0) {
        skillForm.reset();
    }
}

skillForm.addEventListener("submit", event => {
    event.preventDefault();
    startSkillAssessment({
        name: skillNameInput.value.trim(),
        area: skillAreaInput.value.trim()
    });
});

assessmentForm.addEventListener("submit", event => {
    event.preventDefault();

    if (!activeAssessment || activeAssessment.questions.length !== 4) {
        setAiStatus(assessmentStatus, "error", "O teste expirou. Gera um novo teste para continuar.");
        return;
    }

    const answers = new FormData(assessmentForm);
    let score = 0;

    activeAssessment.questions.forEach((question, index) => {
        if (Number(answers.get(`answer-${index}`)) === question.correctIndex) {
            score += 1;
        }
    });

    saveAssessmentResult(score);
});

cancelAssessmentButton.addEventListener("click", () => {
    activeAssessment = null;
    skillAssessment.hidden = true;
    assessmentForm.reset();
    assessmentQuestions.replaceChildren();
    assessmentStatus.textContent = "";
});

document.getElementById("objectiveForm").addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("objectiveName").value.trim();
    const description = document.getElementById("objectiveDescription").value.trim();
    if (!name) return;
    objectives.push({ id: Date.now().toString(), name, description, completed: false });
    saveEntries(STORAGE_KEYS.objectives, objectives);
    event.target.reset();
    renderObjectives();
});

renderSkills();
renderObjectives();


// =========================================
// 4. FUNCIONALIDADES DE IA
// =========================================

const AI_ENDPOINT = "/.netlify/functions/chat";

const AI_SYSTEM_PROMPT =
    "És um assistente de desenvolvimento de carreira. Escreves em português de " +
    "Portugal, de forma clara, prática e concreta. Respondes sempre apenas com " +
    "JSON válido, sem texto antes ou depois.";

// Faz o pedido à Netlify Function e devolve o texto da resposta.
async function callAi(messages) {
    let response;

    try {
        response = await fetch(AI_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ messages })
        });
    } catch (error) {
        throw new Error(
            "Não foi possível contactar o serviço de IA. Verifica a tua ligação e tenta novamente."
        );
    }

    let data = null;

    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }

    if (!response.ok) {
        throw new Error(
            (data && data.error) ||
            "O serviço de IA respondeu com um erro. Tenta novamente."
        );
    }

    const reply = data && typeof data.reply === "string" ? data.reply.trim() : "";

    if (!reply) {
        throw new Error("O serviço de IA não devolveu nenhuma resposta. Tenta novamente.");
    }

    return reply;
}

// A IA é instruída a responder em JSON. Aqui protegemo-nos caso venha
// texto extra à volta do objeto.
function parseJsonReply(reply) {
    const cleaned = reply.replace(/```json/gi, "").replace(/```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
        throw new Error("A IA devolveu uma resposta que não consigo interpretar. Tenta novamente.");
    }

    try {
        return JSON.parse(cleaned.slice(start, end + 1));
    } catch (error) {
        throw new Error("A IA devolveu uma resposta que não consigo interpretar. Tenta novamente.");
    }
}

function setAiStatus(element, state, message) {
    element.textContent = message || "";
    element.className = state ? `ai-status ${state}` : "ai-status";
    element.hidden = !message;
}

// Executa um pedido à IA com loading state, bloqueio do botão e erro legível.
async function runAiTask({ button, statusElement, messages, loadingMessage, onSuccess }) {
    button.disabled = true;
    setAiStatus(statusElement, "loading", loadingMessage);

    try {
        const reply = await callAi(messages);
        onSuccess(parseJsonReply(reply));
        setAiStatus(statusElement, "", "");
    } catch (error) {
        setAiStatus(statusElement, "error", error.message || "Algo falhou. Tenta novamente.");
    } finally {
        button.disabled = false;
    }
}

// Contexto do utilizador que é enviado à IA em todos os pedidos.
function getMainGoal() {
    const title = document.querySelector(".hero h2");
    const text = title ? title.textContent.trim() : "";
    return text || "o meu objetivo profissional";
}

function buildProfileContext() {
    const skillsText = skills.length
        ? skills.map(skill => `- ${skill.name}${skill.area ? ` (${skill.area})` : ""} — nível ${skill.level || "por avaliar"}`).join("\n")
        : "- (nenhuma competência registada)";

    const objectivesText = objectives.length
        ? objectives.map(objective => `- ${objective.name}${objective.completed ? " (concluído)" : ""}`).join("\n")
        : "- (nenhum objetivo registado)";

    return `Objetivo profissional: ${getMainGoal()}

Competências:
${skillsText}

Objetivos registados:
${objectivesText}`;
}

// Normaliza listas de texto vindas da IA.
function toTextList(value) {
    if (!Array.isArray(value)) return [];
    return value.map(item => String(item).trim()).filter(Boolean);
}

// Normaliza listas de { title, detail } vindas da IA.
function toItems(value) {
    if (!Array.isArray(value)) return [];

    return value
        .map(item => ({
            title: item && item.title ? String(item.title).trim() : "",
            detail: item && item.detail ? String(item.detail).trim() : ""
        }))
        .filter(item => item.title);
}


// -----------------------------------------
// 4.1 Próximas ações sugeridas com IA
// -----------------------------------------

const suggestActionsButton = document.getElementById("suggestActionsButton");
const actionsStatus = document.getElementById("actionsStatus");

function createActionElement(title, detail) {
    const item = createEntryText("label", "action-item");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "action-check";
    const info = createEntryText("div", "action-info");
    info.append(createEntryText("strong", "action-title", title));
    if (detail) info.append(createEntryText("p", "", detail));
    item.append(checkbox, info, createEntryText("span", "action-icon", "✦"));
    return item;
}

suggestActionsButton.addEventListener("click", () => {

    runAiTask({
        button: suggestActionsButton,
        statusElement: actionsStatus,
        loadingMessage: "A gerar sugestões…",
        messages: [
            { role: "system", content: AI_SYSTEM_PROMPT },
            {
                role: "user",
                content: `Perfil atual do utilizador:

${buildProfileContext()}

Sugere exatamente 3 próximas ações práticas que o aproximem do objetivo profissional. Cada ação deve ser específica e realizável num prazo curto.

Responde apenas com JSON neste formato:
{"actions":[{"title":"nome curto da ação","detail":"descrição breve e prática"}]}`
            }
        ],
        onSuccess: data => {
            const actions = toItems(data.actions).slice(0, 3);

            if (!actions.length) {
                throw new Error("A IA não devolveu sugestões. Tenta novamente.");
            }

            actionList.replaceChildren(
                ...actions.map(action => createActionElement(action.title, action.detail))
            );

            updateProgress();
        }
    });

});


// -----------------------------------------
// 4.2 Plano de desenvolvimento com IA
// -----------------------------------------

const generatePlanButton = document.getElementById("generatePlanButton");
const planStatus = document.getElementById("planStatus");
const planList = document.getElementById("planList");

function createPlanElement(index, title, detail) {
    const item = createEntryText("div", "entry-item");
    const main = createEntryText("div", "entry-main");
    main.append(createEntryText("strong", "", title));
    if (detail) main.append(createEntryText("p", "", detail));
    const actions = createEntryText("div", "entry-actions");
    actions.append(createEntryText("span", "status-pill progress", `Passo ${index + 1}`));
    item.append(main, actions);
    return item;
}

generatePlanButton.addEventListener("click", () => {

    runAiTask({
        button: generatePlanButton,
        statusElement: planStatus,
        loadingMessage: "A gerar o teu plano…",
        messages: [
            { role: "system", content: AI_SYSTEM_PROMPT },
            {
                role: "user",
                content: `Perfil atual do utilizador:

${buildProfileContext()}

Cria um plano de desenvolvimento com 4 a 6 passos ordenados que levem o utilizador do estado atual até ao objetivo profissional. Cada passo deve ter um nome curto e a descrição do que fazer.

Responde apenas com JSON neste formato:
{"steps":[{"title":"nome do passo","detail":"o que fazer neste passo"}]}`
            }
        ],
        onSuccess: data => {
            const steps = toItems(data.steps).slice(0, 6);

            if (!steps.length) {
                throw new Error("A IA não devolveu passos para o plano. Tenta novamente.");
            }

            planList.replaceChildren(
                ...steps.map((step, index) => createPlanElement(index, step.title, step.detail))
            );
        }
    });

});


// -----------------------------------------
// 4.3 Correspondência com uma vaga
// -----------------------------------------

const jobForm = document.getElementById("jobForm");
const jobDescription = document.getElementById("jobDescription");
const matchButton = document.getElementById("matchButton");
const matchStatus = document.getElementById("matchStatus");
const matchResult = document.getElementById("matchResult");

function createMatchBlock(title, items, isGap) {
    const block = createEntryText("div", "match-block");
    block.append(createEntryText("h4", "", title));

    const list = createEntryText("ul", "match-list");

    items.forEach(text => {
        list.append(createEntryText("li", isGap ? "gap" : "", text));
    });

    block.append(list);
    return block;
}

function renderMatchResult(data) {
    const match = Number(data.match);
    const summary = data.summary ? String(data.summary).trim() : "";
    const strengths = toTextList(data.strengths);
    const gaps = toTextList(data.gaps);

    if (!Number.isFinite(match) && !summary && !strengths.length && !gaps.length) {
        throw new Error("A IA devolveu uma análise vazia. Tenta novamente.");
    }

    matchResult.replaceChildren();

    if (Number.isFinite(match)) {
        const score = createEntryText("div", "match-score");
        const percentage = Math.max(0, Math.min(100, Math.round(match)));
        score.append(createEntryText("strong", "", `${percentage}%`));
        score.append(createEntryText("span", "", "de correspondência com o perfil"));
        matchResult.append(score);
    }

    if (summary) {
        matchResult.append(createEntryText("p", "", summary));
    }

    if (strengths.length) {
        matchResult.append(createMatchBlock("Pontos fortes", strengths, false));
    }

    if (gaps.length) {
        matchResult.append(createMatchBlock("Lacunas a trabalhar", gaps, true));
    }
}

jobForm.addEventListener("submit", event => {
    event.preventDefault();

    const description = jobDescription.value.trim();

    if (!description) {
        setAiStatus(matchStatus, "error", "Cola a descrição da vaga antes de analisar.");
        return;
    }

    runAiTask({
        button: matchButton,
        statusElement: matchStatus,
        loadingMessage: "A analisar a vaga…",
        messages: [
            { role: "system", content: AI_SYSTEM_PROMPT },
            {
                role: "user",
                content: `Perfil atual do utilizador:

${buildProfileContext()}

Descrição da vaga:

${description}

Avalia a correspondência entre o perfil e a vaga. Indica uma percentagem de 0 a 100, um resumo curto, os pontos fortes e as lacunas a trabalhar.

Responde apenas com JSON neste formato:
{"match":0,"summary":"resumo em 1 a 2 frases","strengths":["..."],"gaps":["..."]}`
            }
        ],
        onSuccess: renderMatchResult
    });

});
