// =========================================
// CareerOS — JavaScript da aplicação
//
// Navegação, progresso, competências, objetivos e funcionalidades de IA.
// A chave da OpenAI nunca está aqui: os pedidos vão para Netlify Functions,
// que guardam a chave no servidor.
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

    const checkboxes = document.querySelectorAll(".action-check");
    const totalActions = actions.length;
    const completedActions = actions.filter(action => action.completed).length;
    const percentage = totalActions
        ? Math.round((completedActions / totalActions) * 100)
        : 0;

    document.getElementById("progressValue").textContent =
        totalActions ? `${percentage}%` : "—";

    document.getElementById("progressCircle").style.background =
        `conic-gradient(
                    var(--lime) 0% ${percentage}%,
                    #EAECE7 ${percentage}% 100%
                )`;

    document.getElementById("completedCount").textContent =
        `${completedActions} ${completedActions === 1 ? "ação concluída" : "ações concluídas"}`;

    document.getElementById("pendingCount").textContent =
        totalActions
            ? `${totalActions - completedActions} ${totalActions - completedActions === 1 ? "ação por concluir" : "ações por concluir"}`
            : "Sem ações por concluir";

    checkboxes.forEach(checkbox => {
        const actionItem = checkbox.closest(".action-item");
        actionItem.classList.toggle("done", checkbox.checked);
    });
}


// Ouvir alterações nas caixas de seleção.
// A delegação de eventos no contentor mantém isto a funcionar mesmo
// quando a lista é substituída por sugestões da IA.

function handleActionCheckboxChange(event) {
    if (!event.target.classList.contains("action-check")) return;
    const action = actions.find(item => item.id === event.target.dataset.actionId);
    if (!action) return;

    action.completed = event.target.checked;
    saveEntries(STORAGE_KEYS.actions, actions);
    updateProgress();
    updateDashboard();
}

actionList.addEventListener("change", handleActionCheckboxChange);


// =========================================
// 3. COMPETÊNCIAS E OBJETIVOS
// Os dados ficam guardados neste navegador.
// =========================================

const STORAGE_KEYS = {
    skills: "careeros_skills",
    objectives: "careeros_objectives",
    actions: "careeros_actions"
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
let actions = loadEntries(STORAGE_KEYS.actions);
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
        updateDashboard();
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

    updateDashboard();
}

function renderObjectives() {
    const list = document.getElementById("objectiveList");
    const count = document.getElementById("objectiveCount");
    list.replaceChildren();
    const completed = objectives.filter(objective => objective.completed).length;
    count.textContent = `${completed} de ${objectives.length} concluídos`;

    if (!objectives.length) {
        list.append(createEntryText("p", "empty-state", "Ainda não adicionaste objetivos. Regista acima aquilo que queres alcançar."));
        updateDashboard();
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

    updateDashboard();
}

function isAcquiredSkill(skill) {
    if (skill.level) {
        return skill.level === "Intermédio" || skill.level === "Avançado";
    }
    return skill.status === "acquired";
}

function getAcquiredSkills() {
    return skills.filter(isAcquiredSkill);
}

function updateDashboard() {
    const activeObjectives = objectives.filter(objective => !objective.completed);
    const completedObjectives = objectives.filter(objective => objective.completed);
    const acquiredSkills = getAcquiredSkills();
    const completedActions = actions.filter(action => action.completed).length;
    const focusObjective = activeObjectives[0];
    const heroLabel = document.querySelector(".hero-label");

    if (!actions.length) {
        const emptyMessage = activeObjectives.length
            ? "Ainda não há ações no plano. Gera sugestões a partir dos teus objetivos."
            : "Adiciona um objetivo para criares ações relevantes.";
        const emptyState = actionList.querySelector(".empty-state");
        if (emptyState) {
            emptyState.textContent = emptyMessage;
        } else {
            actionList.replaceChildren(createEntryText("p", "empty-state", emptyMessage));
        }
    }

    document.getElementById("activeObjectiveStat").textContent = activeObjectives.length;
    document.getElementById("completedObjectiveStat").textContent = completedObjectives.length;
    document.getElementById("acquiredSkillStat").textContent = acquiredSkills.length;

    document.getElementById("dashboardGoal").textContent =
        focusObjective ? focusObjective.name : "Ainda sem objetivo em curso";
    document.getElementById("dashboardGoalDescription").textContent =
        focusObjective?.description ||
        (focusObjective
            ? "Este objetivo orienta as tuas sugestões e pesquisas."
            : objectives.length
                ? "Todos os objetivos registados estão concluídos. Adiciona um novo para continuar."
                : "Adiciona um objetivo para orientar o teu plano.");
    heroLabel.textContent = focusObjective
        ? "Objetivo em foco"
        : completedObjectives.length
            ? "Objetivos concluídos"
            : "Começa o teu percurso";

    document.getElementById("welcomeMessage").textContent =
        objectives.length || skills.length
            ? `${activeObjectives.length} ${activeObjectives.length === 1 ? "objetivo" : "objetivos"} em curso · ${acquiredSkills.length} competências adquiridas.`
            : "Adiciona objetivos e competências para acompanhares o teu percurso.";

    document.getElementById("dashboardTimelineObjectives").textContent =
        `${activeObjectives.length} em curso · ${completedObjectives.length} concluídos`;
    document.getElementById("dashboardTimelineSkills").textContent =
        `${acquiredSkills.length} adquiridas · ${skills.length} registadas`;
    document.getElementById("dashboardTimelineActions").textContent =
        actions.length
            ? `${completedActions} de ${actions.length} concluídas`
            : "Ainda sem ações";

    const currentStage = !activeObjectives.length
        ? 0
        : !acquiredSkills.length
            ? 1
            : !actions.length || completedActions < actions.length
                ? 2
                : 3;
    [
        "dashboardTimelineObjectiveDot",
        "dashboardTimelineSkillDot",
        "dashboardTimelineActionDot",
        "dashboardTimelineNextDot"
    ].forEach((id, index) => {
        const dot = document.getElementById(id);
        const state = index < currentStage
            ? "complete"
            : index === currentStage
                ? "current"
                : "pending";
        dot.classList.remove("complete", "current", "pending");
        dot.classList.add(state);
        dot.textContent = state === "complete" ? "✓" : String(index + 1);
    });

    const nextStep = !objectives.length
        ? "Adiciona o teu primeiro objetivo."
        : !activeObjectives.length
            ? "Adiciona um novo objetivo para continuar."
            : !skills.length
                ? "Regista competências relacionadas com o objetivo."
                : acquiredSkills.length < skills.length
                    ? "Avalia as competências ainda por confirmar."
                    : !actions.length
                        ? "Gera ações com IA a partir dos teus objetivos."
                        : completedActions < actions.length
                            ? "Conclui uma das ações do teu plano."
                            : "Revê os objetivos ou gera novas ações.";
    document.getElementById("dashboardNextStep").textContent = nextStep;

    const suggestButton = document.getElementById("suggestActionsButton");
    if (suggestButton) suggestButton.disabled = activeObjectives.length === 0;
    const actionsHint = document.getElementById("actionsHint");
    if (actionsHint) actionsHint.hidden = activeObjectives.length > 0;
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
    const name = skillNameInput.value.trim();
    const area = skillAreaInput.value.trim();
    const level = document.getElementById("skillLevel").value;

    if (!name) return;

    if (level) {
        skills.push({
            id: Date.now().toString(),
            name,
            area,
            level,
            manuallySet: true,
            assessedAt: new Date().toISOString()
        });
        saveEntries(STORAGE_KEYS.skills, skills);
        skillForm.reset();
        renderSkills();
        return;
    }

    startSkillAssessment({ name, area });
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
    const activeObjective = objectives.find(objective => !objective.completed);
    return activeObjective ? activeObjective.name : "não definido";
}

function buildProfileContext() {
    const skillsText = skills.length
        ? skills.map(skill => `- ${skill.name}${skill.area ? ` (${skill.area})` : ""} — nível ${skill.level || "por avaliar"}`).join("\n")
        : "- (nenhuma competência registada)";

    const objectivesText = objectives.length
        ? objectives.map(objective => `- ${objective.name}${objective.completed ? " (concluído)" : " (em curso)"}`).join("\n")
        : "- (nenhum objetivo registado)";

    return `Objetivo em foco: ${getMainGoal()}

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

function createActionElement(action) {
    const item = createEntryText("label", "action-item");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "action-check";
    checkbox.dataset.actionId = action.id;
    checkbox.checked = Boolean(action.completed);
    const info = createEntryText("div", "action-info");
    info.append(createEntryText("strong", "action-title", action.title));
    if (action.detail) info.append(createEntryText("p", "", action.detail));
    const removeBtn = createActionButton("Remover", "small-action delete", event => {
        event.preventDefault();
        event.stopPropagation();
        actions = actions.filter(entry => entry.id !== action.id);
        saveEntries(STORAGE_KEYS.actions, actions);
        renderSavedActions();
    });
    item.append(checkbox, info, createEntryText("span", "action-icon", "✦"), removeBtn);
    return item;
}

function renderSavedActions() {
    const message = objectives.some(objective => !objective.completed)
        ? "Ainda não há ações no plano. Gera sugestões a partir dos teus objetivos."
        : "Adiciona um objetivo para criares ações relevantes.";

    [actionList, planList].forEach(container => {
        container.replaceChildren();
        if (!actions.length) {
            container.append(createEntryText("p", "empty-state", message));
        } else {
            container.append(...actions.map(createActionElement));
        }
    });

    updateProgress();
    updateDashboard();
}

suggestActionsButton.addEventListener("click", () => {
    if (!objectives.some(objective => !objective.completed)) return;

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
            const suggestions = toItems(data.actions).slice(0, 3);

            if (!suggestions.length) {
                throw new Error("A IA não devolveu sugestões. Tenta novamente.");
            }

            actions = suggestions.map((action, index) => ({
                id: `${Date.now()}-${index}`,
                ...action,
                completed: false
            }));
            saveEntries(STORAGE_KEYS.actions, actions);
            renderSavedActions();
        }
    });

});


// -----------------------------------------
// 4.2 Plano de desenvolvimento com IA
// -----------------------------------------

const generatePlanButton = document.getElementById("generatePlanButton");
const planStatus = document.getElementById("planStatus");
const planList = document.getElementById("planList");
planList.addEventListener("change", handleActionCheckboxChange);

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
    if (!objectives.some(objective => !objective.completed)) {
        setAiStatus(planStatus, "error", "Adiciona ou reabre um objetivo em curso para gerar um plano.");
        return;
    }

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

            actions = steps.map((step, index) => ({
                id: `${Date.now()}-${index}`,
                title: step.title,
                detail: step.detail,
                completed: false
            }));
            saveEntries(STORAGE_KEYS.actions, actions);
            renderSavedActions();
        }
    });

});


// -----------------------------------------
// 4.3 Utilitários partilhados
// -----------------------------------------

function safeExternalUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" ? url.href : "";
    } catch (error) {
        return "";
    }
}


renderSkills();
renderObjectives();
renderSavedActions();


// =========================================
// 5. ONBOARDING — Questionário inicial
// =========================================

const ONBOARDING_FLAG = "careeros_onboarding_done";
const onboardingDialog = document.getElementById("onboardingDialog");
const onboardingSteps = onboardingDialog.querySelectorAll(".onboarding-step");
const onboardingStepLabel = document.getElementById("onboardingStepLabel");
const onboardingStepper = document.getElementById("onboardingStepper");
const onboardingNext = document.getElementById("onboardingNext");
const onboardingBack = document.getElementById("onboardingBack");
const onboardingFinish = document.getElementById("onboardingFinish");
const onboardingSkip = document.getElementById("onboardingSkip");
const onboardingAddSkill = document.getElementById("onboardingAddSkill");
const onboardingSkillRow = document.getElementById("onboardingSkillRow");

let currentOnboardingStep = 1;
const TOTAL_ONBOARDING_STEPS = 3;

function showOnboardingStep(step) {
    onboardingSteps.forEach(s => {
        s.hidden = Number(s.dataset.step) !== step;
    });

    // Atualiza stepper
    const dots = onboardingStepper.querySelectorAll(".step-dot");
    dots.forEach(dot => {
        const dotStep = Number(dot.dataset.step);
        dot.classList.toggle("active", dotStep === step);
        dot.classList.toggle("done", dotStep < step);
    });

    onboardingStepLabel.textContent = `Passo ${step} de ${TOTAL_ONBOARDING_STEPS}`;

    // Controlo de botões
    onboardingBack.hidden = step === 1;
    onboardingNext.hidden = step === TOTAL_ONBOARDING_STEPS;
    onboardingFinish.hidden = step !== TOTAL_ONBOARDING_STEPS;
    // O passo 3 (competências) é opcional
    onboardingSkip.hidden = step !== 3;

    currentOnboardingStep = step;
}

function validateOnboardingStep(step) {
    if (step === 1) {
        const name = document.getElementById("onboardingName").value.trim();
        return Boolean(name);
    }
    if (step === 2) {
        const goal = document.getElementById("onboardingGoal").value.trim();
        return Boolean(goal);
    }
    return true; // passo 3 é opcional
}

function collectOnboardingSkills() {
    const fields = onboardingSkillRow.querySelectorAll(".onboarding-skill-field");
    const collected = [];
    fields.forEach(field => {
        const nameInput = field.querySelector(".ob-skill-name");
        const levelSelect = field.querySelector(".ob-skill-level");
        const name = nameInput.value.trim();
        if (!name) return;
        collected.push({
            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
            name,
            area: "",
            level: levelSelect.value || "Por avaliar",
            manuallySet: Boolean(levelSelect.value),
            assessedAt: levelSelect.value ? new Date().toISOString() : null
        });
    });
    return collected;
}

function saveOnboardingData() {
    const name = document.getElementById("onboardingName").value.trim();
    const title = document.getElementById("onboardingTitle").value.trim();
    const area = document.getElementById("onboardingArea").value.trim();
    const goal = document.getElementById("onboardingGoal").value.trim();
    const goalDesc = document.getElementById("onboardingGoalDesc").value.trim();

    // Atualizar perfil (nome, título, área)
    const profileKey = "careeros_profile_cv";
    try {
        const profile = JSON.parse(localStorage.getItem(profileKey) || "{}");
        if (name) profile.fullName = name;
        if (title) profile.title = title;
        if (area) {
            profile.specialties = profile.specialties ? `${profile.specialties}, ${area}` : area;
        }
        localStorage.setItem(profileKey, JSON.stringify(profile));
    } catch (e) { /* ignora */ }

    // Adicionar objetivo principal
    if (goal) {
        const objectives = loadEntries(STORAGE_KEYS.objectives);
        const alreadyExists = objectives.some(o => o.name.toLowerCase() === goal.toLowerCase());
        if (!alreadyExists) {
            objectives.push({
                id: Date.now().toString(),
                name: goal,
                description: goalDesc,
                completed: false
            });
            saveEntries(STORAGE_KEYS.objectives, objectives);
        }
    }

    // Adicionar competências
    const collectedSkills = collectOnboardingSkills();
    if (collectedSkills.length) {
        const skills = loadEntries(STORAGE_KEYS.skills);
        collectedSkills.forEach(skill => {
            const alreadyExists = skills.some(s => s.name.toLowerCase() === skill.name.toLowerCase());
            if (!alreadyExists) skills.push(skill);
        });
        saveEntries(STORAGE_KEYS.skills, skills);
    }

    // Marcar onboarding como concluído
    localStorage.setItem(ONBOARDING_FLAG, "true");
}

function closeOnboarding() {
    saveOnboardingData();
    onboardingDialog.close();
    // Re-renderizar dados da app
    skills = loadEntries(STORAGE_KEYS.skills);
    objectives = loadEntries(STORAGE_KEYS.objectives);
    renderSkills();
    renderObjectives();
    renderSavedActions();
    updateDashboard();
}

onboardingNext.addEventListener("click", () => {
    if (!validateOnboardingStep(currentOnboardingStep)) {
        alert("Por favor, preenche o campo obrigatório antes de continuar.");
        return;
    }
    if (currentOnboardingStep < TOTAL_ONBOARDING_STEPS) {
        showOnboardingStep(currentOnboardingStep + 1);
    }
});

onboardingBack.addEventListener("click", () => {
    if (currentOnboardingStep > 1) {
        showOnboardingStep(currentOnboardingStep - 1);
    }
});

onboardingFinish.addEventListener("click", closeOnboarding);
onboardingSkip.addEventListener("click", closeOnboarding);

// Impedir fecho do dialog com ESC ou clique no backdrop durante o onboarding
onboardingDialog.addEventListener("cancel", event => {
    event.preventDefault();
});

onboardingAddSkill.addEventListener("click", () => {
    const field = document.createElement("div");
    field.className = "onboarding-skill-field";
    field.innerHTML = `
        <input type="text" class="ob-skill-name" placeholder="Competência (ex.: Figma)">
        <select class="ob-skill-level">
            <option value="">Nível</option>
            <option value="Iniciante">Iniciante</option>
            <option value="Intermédio">Intermédio</option>
            <option value="Avançado">Avançado</option>
        </select>
    `;
    onboardingSkillRow.append(field);
});

// Inicializar onboarding na primeira visita
function initOnboarding() {
    const done = localStorage.getItem(ONBOARDING_FLAG);
    if (!done) {
        // Preencher nome do perfil se existir
        try {
            const profile = JSON.parse(localStorage.getItem("careeros_profile_cv") || "{}");
            if (profile.fullName) {
                document.getElementById("onboardingName").value = profile.fullName;
            }
        } catch (e) { /* ignora */ }

        showOnboardingStep(1);
        onboardingDialog.showModal();
    }
}

// Expor função para reabrir onboarding (útil para testes)
window.resetOnboarding = function () {
    localStorage.removeItem(ONBOARDING_FLAG);
    showOnboardingStep(1);
    onboardingDialog.showModal();
};

initOnboarding();
