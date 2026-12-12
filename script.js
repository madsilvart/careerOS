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

const PAGE_TITLES = {
    dashboard: "Dashboard",
    perfil: "Perfil",
    objetivos: "Objetivos",
    competencias: "Competências",
    plano: "Plano"
};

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

    // Atualiza o título da barra de topo
    const title = document.getElementById("topbarTitle");
    if (title) {
        title.textContent = PAGE_TITLES[pageId] || "CareerOS";
    }

    updatePersonalization();

}


// =========================================
// 1.1 PERSONALIZAÇÃO (nome do utilizador)
// =========================================

function getProfileName() {
    try {
        const profile = JSON.parse(localStorage.getItem("careeros_profile_cv") || "{}");
        return String(profile.fullName || "").trim();
    } catch (error) {
        return "";
    }
}

function initialsFromName(name) {
    const parts = name.split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    const first = parts[0][0];
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (first + last).toUpperCase();
}

function updatePersonalization() {
    const name = getProfileName();

    const greeting = document.getElementById("dashboardGreeting");
    if (greeting) {
        greeting.textContent = name ? `Olá, ${name}! 👋` : "Olá! 👋";
    }

    const avatar = document.getElementById("topbarAvatar");
    if (avatar) {
        avatar.textContent = initialsFromName(name);
        avatar.setAttribute("aria-label", name ? `Perfil de ${name}` : "Perfil");
    }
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
                    rgba(255, 255, 255, 0.1) ${percentage}% 100%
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

    setActionCompleted(action, event.target.checked);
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

// Uma fase pode desenvolver várias competências; guarda-se sempre como lista.
const MAX_SKILLS_PER_STEP = 3;

function normalizeSkillNames(skillNames, fallbackName = "") {
    const source = Array.isArray(skillNames) ? skillNames : [fallbackName];
    const unique = [];
    source.forEach(value => {
        const name = String(value || "").trim();
        if (name && !unique.some(entry => entry.toLocaleLowerCase() === name.toLocaleLowerCase())) {
            unique.push(name);
        }
    });
    return unique.slice(0, MAX_SKILLS_PER_STEP);
}

function getActionSkillNames(action) {
    if (Array.isArray(action.skillNames) && action.skillNames.length) {
        return normalizeSkillNames(action.skillNames);
    }
    // Planos anteriores guardavam uma única competência em "skillName".
    return normalizeSkillNames(null, action.skillName);
}

function isPlanSkill(skill) {
    return String(skill.id || "").startsWith("plan-skill-");
}

// Uma competência criada pelo plano que já não tem evidência nem avaliação
// deixa de fazer sentido quando a fase é reaberta.
function isOrphanPlanSkill(skill) {
    if (!isPlanSkill(skill)) return false;
    if (Array.isArray(skill.practiceEvidenceIds) && skill.practiceEvidenceIds.length) return false;
    if (skill.manuallySet || skill.feedback || Number.isFinite(skill.score)) return false;
    return true;
}

function syncPlanSkillEvidence(action, completed) {
    const skillNames = getActionSkillNames(action);
    if (!skillNames.length) return;

    const actionId = String(action.id);

    skillNames.forEach((skillName, index) => {
        const normalizedName = skillName.toLocaleLowerCase();
        let skill = skills.find(entry => String(entry.name || "").trim().toLocaleLowerCase() === normalizedName);

        if (!skill) {
            if (!completed) return;
            skill = {
                id: `plan-skill-${action.id}-${index + 1}`,
                name: skillName,
                area: "",
                level: "Por avaliar",
                manuallySet: false,
                practiceEvidenceIds: []
            };
            skills.push(skill);
        }

        const evidenceIds = Array.isArray(skill.practiceEvidenceIds)
            ? skill.practiceEvidenceIds.map(String)
            : [];
        skill.practiceEvidenceIds = completed
            ? [...new Set([...evidenceIds, actionId])]
            : evidenceIds.filter(id => id !== actionId);
    });

    skills = skills.filter(skill => !isOrphanPlanSkill(skill));
    saveEntries(STORAGE_KEYS.skills, skills);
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
        if (skill.area) {
            main.append(createEntryText("p", "", skill.area));
        }
        const level = skill.level || "Por avaliar";
        const levelClass = level === "Avançado" ? "completed" : "progress";
        const actions = createEntryText("div", "entry-actions");
        actions.append(createEntryText("span", `status-pill ${levelClass}`, `Nível: ${level}`));
        if (Array.isArray(skill.practiceEvidenceIds) && skill.practiceEvidenceIds.length) {
            actions.append(createEntryText("span", "status-pill completed", "Prática concluída"));
        }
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
    if (Array.isArray(skill.practiceEvidenceIds) && skill.practiceEvidenceIds.length) {
        return true;
    }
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
        // Atualiza apenas a mensagem, para não apagar o botão do estado vazio.
        const emptyMessage = document.getElementById("actionListEmptyMessage");
        if (emptyMessage) emptyMessage.textContent = dashboardActionsMessage();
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

    // Passo progressivo: só sugere competências depois de existir um plano.
    const refineHint = document.getElementById("refinePlanHint");
    if (refineHint) refineHint.hidden = !(actions.length > 0 && skills.length === 0);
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
    const levelChoice = document.getElementById("skillLevel").value;

    if (!name) return;

    // O teste de IA só corre quando é escolhido explicitamente.
    if (levelChoice === "avaliar") {
        startSkillAssessment({ name, area });
        return;
    }

    // Caminho por defeito: guardar a competência diretamente.
    const hasLevel = levelChoice && levelChoice !== "sem-nivel";
    skills.push({
        id: Date.now().toString(),
        name,
        area,
        level: hasLevel ? levelChoice : "Por avaliar",
        manuallySet: hasLevel,
        assessedAt: new Date().toISOString()
    });
    saveEntries(STORAGE_KEYS.skills, skills);
    skillForm.reset();
    renderSkills();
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
    if (button) button.disabled = true;
    setAiStatus(statusElement, "loading", loadingMessage);

    try {
        const reply = await callAi(messages);
        onSuccess(parseJsonReply(reply));
        setAiStatus(statusElement, "", "");
    } catch (error) {
        setAiStatus(statusElement, "error", error.message || "Algo falhou. Tenta novamente.");
    } finally {
        if (button) button.disabled = false;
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
    const item = createEntryText("div", "action-item");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "action-check";
    checkbox.dataset.actionId = action.id;
    checkbox.checked = Boolean(action.completed);
    checkbox.setAttribute("aria-label", `${action.completed ? "Concluída" : "Concluir"}: ${action.title}`);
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

// Recursos de aprendizagem de uma fase: cursos, vídeos e formações.
const RESOURCE_LABELS = { curso: "Curso", video: "Vídeo", formacao: "Formação" };

function appendLearningResources(container, action) {
    const section = createEntryText("div", "plan-learning-content");
    section.append(createEntryText("strong", "", "Recursos para esta competência"));

    const results = Array.isArray(action.courseResults) ? action.courseResults : [];
    const selected = results.find(resource => resource.url === action.selectedCourseUrl);
    if (selected) {
        section.append(createEntryText("p", "plan-deliverable", `Escolhido: ${selected.title}`));
    }

    const status = createEntryText("p", "ai-status");
    status.hidden = true;
    status.setAttribute("aria-live", "polite");
    section.append(status);

    const searchButton = createActionButton(
        results.length ? "Procurar novamente" : "Procurar cursos, vídeos e formações",
        "small-action",
        () => findLearningResources(action, searchButton, status)
    );
    section.append(searchButton);

    if (action.courseSearchCompleted && !results.length && !status.textContent) {
        section.append(createEntryText("p", "plan-deliverable", "Não encontrei recursos verificáveis para esta competência. Podes tentar novamente."));
    }

    if (results.length) {
        const list = createEntryText("div", "resource-list");
        results.forEach(resource => {
            const item = createEntryText("article", "resource-item");
            item.append(createEntryText("span", `resource-type ${resource.type}`, RESOURCE_LABELS[resource.type] || "Recurso"));

            const info = createEntryText("div", "resource-info");
            const linkUrl = safeExternalUrl(resource.url);
            if (linkUrl) {
                const link = createEntryText("a", "resource-title", `${resource.title} ↗`);
                link.href = linkUrl;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                if (resource.description) link.title = resource.description;
                info.append(link);
            } else {
                info.append(createEntryText("strong", "resource-title", resource.title));
            }
            const meta = [resource.provider, resource.duration, resource.cost].filter(Boolean).join(" · ");
            if (meta) info.append(createEntryText("p", "resource-meta", meta));
            item.append(info);

            const isSelected = action.selectedCourseUrl === resource.url;
            const chooseButton = createActionButton(
                isSelected ? "Escolhido" : "Escolher",
                "small-action",
                () => {
                    action.selectedCourseUrl = resource.url;
                    saveEntries(STORAGE_KEYS.actions, actions);
                    refreshPlanActionView(action);
                }
            );
            chooseButton.disabled = isSelected;
            item.append(chooseButton);
            list.append(item);
        });
        section.append(list);
    }

    container.append(section);
}

async function findLearningResources(action, button, statusElement) {
    button.disabled = true;
    setAiStatus(statusElement, "loading", "A procurar cursos, vídeos e formações reais…");

    try {
        const response = await fetch("/.netlify/functions/trainings", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                careerGoal: getMainGoal(),
                objectives: [{ name: getActionSkillNames(action).join(", ") || action.title, description: action.detail || "" }],
                skills: skills.map(skill => ({ name: skill.name, level: skill.level || "Por avaliar" }))
            })
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || "Não foi possível pesquisar recursos. Tenta novamente.");
        }

        action.courseResults = Array.isArray(data.trainings)
            ? data.trainings.slice(0, 5).map(resource => ({
                type: RESOURCE_LABELS[resource.type] ? resource.type : "curso",
                title: String(resource.title || "").trim(),
                provider: String(resource.provider || "").trim(),
                description: String(resource.description || "").trim(),
                duration: String(resource.duration || "").trim(),
                cost: String(resource.cost || "").trim(),
                url: safeExternalUrl(resource.url)
            })).filter(resource => resource.title && resource.provider && resource.url)
            : [];
        action.courseSearchCompleted = true;
        saveEntries(STORAGE_KEYS.actions, actions);
        refreshPlanActionView(action);
    } catch (error) {
        setAiStatus(statusElement, "error", error.message || "Não foi possível pesquisar recursos. Tenta novamente.");
        button.disabled = false;
    }
}

// O dashboard mostra apenas as próximas ações, para não crescer sem limite.
const DASHBOARD_ACTION_LIMIT = 3;

function dashboardActionsMessage() {
    return objectives.some(objective => !objective.completed)
        ? "Ainda não há ações no plano. Gera sugestões a partir dos teus objetivos."
        : "Adiciona um objetivo para criares ações relevantes.";
}

function renderSavedActions() {
    const hasActiveObjective = objectives.some(objective => !objective.completed);

    actionList.replaceChildren();

    if (!actions.length) {
        const empty = createEntryText("div", "empty-state");
        const message = createEntryText("p", "", dashboardActionsMessage());
        message.id = "actionListEmptyMessage";
        empty.append(message);

        // No dashboard, o estado vazio ganha um botão que executa o próximo passo.
        if (hasActiveObjective) {
            let cta;
            cta = createActionButton("✦ Gerar sugestões com IA", "entry-button", () => suggestActionsFromObjectives(cta));
            empty.append(cta);
        }

        actionList.append(empty);
    } else {
        const pending = actions.filter(action => !action.completed);

        if (!pending.length) {
            actionList.append(createEntryText("p", "empty-state", "Concluíste todas as ações do plano. Gera novas sugestões para continuares."));
        } else {
            actionList.append(...pending.slice(0, DASHBOARD_ACTION_LIMIT).map(createActionElement));

            const remaining = pending.length - DASHBOARD_ACTION_LIMIT;
            if (remaining > 0) {
                actionList.append(createActionButton(
                    `Ver as outras ${remaining} no plano →`,
                    "text-button dashboard-more",
                    () => showPage("plano")
                ));
            }
        }
    }

    renderPlanSteps();
    updateProgress();
    updateDashboard();
}

function suggestActionsFromObjectives(triggerButton = suggestActionsButton) {
    if (!objectives.some(objective => !objective.completed)) return;

    runAiTask({
        button: triggerButton,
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
}

suggestActionsButton.addEventListener("click", () => suggestActionsFromObjectives(suggestActionsButton));

// Atalho progressivo: leva o utilizador a competências para afinar o plano.
const refinePlanHint = document.getElementById("refinePlanHint");
if (refinePlanHint) {
    refinePlanHint.addEventListener("click", () => showPage("competencias"));
}


// -----------------------------------------
// 4.2 Plano de desenvolvimento com IA
// -----------------------------------------

const generatePlanButton = document.getElementById("generatePlanButton");
const planStatus = document.getElementById("planStatus");
const planList = document.getElementById("planList");
planList.addEventListener("change", handleActionCheckboxChange);

// -----------------------------------------
// Plano: lista compacta + detalhe numa janela
// -----------------------------------------

const planStepDialog = document.getElementById("planStepDialog");
const planStepBadge = document.getElementById("planStepBadge");
const planStepTitle = document.getElementById("planStepTitle");
const planStepMeta = document.getElementById("planStepMeta");
const planStepDetail = document.getElementById("planStepDetail");
const planStepBody = document.getElementById("planStepBody");
const planStepToggle = document.getElementById("planStepToggle");
const planStepRemove = document.getElementById("planStepRemove");
const planSummary = document.getElementById("planSummary");
const planSummaryText = document.getElementById("planSummaryText");
const planSummaryBar = document.getElementById("planSummaryBar");
let activePlanStepId = null;

function getPhaseNumber(action) {
    const index = actions.findIndex(item => String(item.id) === String(action.id));
    return index === -1 ? 1 : index + 1;
}

function setActionCompleted(action, completed) {
    action.completed = completed;
    syncPlanSkillEvidence(action, completed);
    saveEntries(STORAGE_KEYS.actions, actions);
    renderSavedActions();
    renderSkills();
    updateProgress();
    updateDashboard();
}

// Redesenha a lista e, se a janela estiver aberta nesta fase, atualiza também
// o seu conteúdo (cursos encontrados ou curso escolhido).
function refreshPlanActionView(action) {
    renderSavedActions();
    if (planStepDialog.open && String(activePlanStepId) === String(action.id)) {
        renderPlanStepDialog(action);
    }
}

function createPlanStepRow(action) {
    const row = createEntryText("div", "action-item plan-step-row");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "action-check";
    checkbox.dataset.actionId = action.id;
    checkbox.checked = Boolean(action.completed);
    checkbox.setAttribute("aria-label", `${action.completed ? "Concluída" : "Concluir"}: ${action.title}`);

    const main = createEntryText("div", "plan-step-main");
    main.append(createEntryText("strong", "action-title", action.title));

    const meta = createEntryText("div", "plan-step-meta");
    meta.append(createEntryText("span", "plan-meta-chip", `Fase ${getPhaseNumber(action)}`));
    getActionSkillNames(action).forEach(skillName => {
        meta.append(createEntryText("span", "plan-meta-chip", skillName));
    });
    if (action.estimatedTime) meta.append(createEntryText("span", "plan-meta-chip muted", action.estimatedTime));
    main.append(meta);

    row.append(checkbox, main, createActionButton("Detalhes", "small-action", () => openPlanStepDialog(action.id)));
    return row;
}

function renderPlanSteps() {
    planList.replaceChildren();

    if (!actions.length) {
        const empty = createEntryText("div", "empty-state");
        empty.append(createEntryText("p", "", "Ainda não há um plano. Gera um plano a partir do teu objetivo e das competências que registaste."));
        planList.append(empty);
        updatePlanSummary();
        return;
    }

    const pending = actions.filter(action => !action.completed);
    const completed = actions.filter(action => action.completed);

    if (pending.length) {
        planList.append(...pending.map(createPlanStepRow));
    } else {
        planList.append(createEntryText("p", "plan-all-done", "Concluíste todas as fases. Podes gerar um novo plano."));
    }

    // As fases concluídas saem da lista principal e ficam agrupadas no fim.
    if (completed.length) {
        const group = document.createElement("details");
        group.className = "plan-done-group";
        group.append(createEntryText("summary", "", `Concluídas (${completed.length})`));
        group.append(...completed.map(createPlanStepRow));
        planList.append(group);
    }

    updatePlanSummary();
}

function updatePlanSummary() {
    if (!planSummary) return;
    const total = actions.length;
    const done = actions.filter(action => action.completed).length;
    planSummary.hidden = !total;
    if (!total) return;
    planSummaryText.textContent = `${done} de ${total} ${total === 1 ? "fase concluída" : "fases concluídas"}`;
    planSummaryBar.style.width = `${Math.round((done / total) * 100)}%`;
}

function appendExercise(container, action) {
    if (!action.exercise) return;
    const section = createEntryText("div", "plan-learning-content");
    section.append(createEntryText("strong", "", "Exercício prático"));
    section.append(createEntryText("p", "", action.exercise));
    if (action.deliverable) {
        section.append(createEntryText("p", "plan-deliverable", `Para concluir: ${action.deliverable}`));
    }
    container.append(section);
}

function renderPlanStepDialog(action) {
    planStepBadge.textContent = `Fase ${getPhaseNumber(action)}`;
    planStepTitle.textContent = action.title;

    const meta = [];
    const skillNames = getActionSkillNames(action);
    if (skillNames.length) {
        meta.push(`${skillNames.length === 1 ? "Competência" : "Competências"}: ${skillNames.join(", ")}`);
    }
    if (action.estimatedTime) meta.push(`Duração estimada: ${action.estimatedTime}`);
    planStepMeta.textContent = meta.join(" · ");
    planStepMeta.hidden = !meta.length;

    planStepDetail.textContent = action.detail || "";
    planStepDetail.hidden = !action.detail;

    planStepBody.replaceChildren();
    if (action.learningType === "course") {
        appendLearningResources(planStepBody, action);
    } else {
        appendExercise(planStepBody, action);
    }

    planStepToggle.textContent = action.completed ? "Reabrir fase" : "Marcar como concluída";
    planStepToggle.classList.toggle("is-secondary", Boolean(action.completed));
}

function openPlanStepDialog(actionId) {
    const action = actions.find(item => String(item.id) === String(actionId));
    if (!action) return;
    activePlanStepId = action.id;
    renderPlanStepDialog(action);
    if (!planStepDialog.open) planStepDialog.showModal();
}

planStepToggle.addEventListener("click", () => {
    const action = actions.find(item => String(item.id) === String(activePlanStepId));
    if (!action) return;
    setActionCompleted(action, !action.completed);
    renderPlanStepDialog(action);
});

planStepRemove.addEventListener("click", () => {
    if (activePlanStepId === null) return;
    actions = actions.filter(entry => String(entry.id) !== String(activePlanStepId));
    saveEntries(STORAGE_KEYS.actions, actions);
    activePlanStepId = null;
    planStepDialog.close();
    renderSavedActions();
});

// Clicar fora da janela fecha-a.
planStepDialog.addEventListener("click", event => {
    if (event.target === planStepDialog) planStepDialog.close();
});

planStepDialog.addEventListener("close", () => {
    activePlanStepId = null;
});

// Gera o plano de desenvolvimento. Reutilizado pelo botão da página Plano
// e pela geração automática logo após o onboarding.
function requestPlan({ button, statusElement }) {
    if (!objectives.some(objective => !objective.completed)) {
        setAiStatus(statusElement, "error", "Adiciona ou reabre um objetivo em curso para gerar um plano.");
        return;
    }

    runAiTask({
        button,
        statusElement,
        loadingMessage: "A gerar o teu plano…",
        messages: [
            { role: "system", content: AI_SYSTEM_PROMPT },
            {
                role: "user",
                content: `Perfil atual do utilizador:

${buildProfileContext()}

Cria um plano de desenvolvimento com 4 a 6 fases progressivas que levem o utilizador do estado atual até ao objetivo profissional. Cada fase deve estar ligada a competências concretas (existentes no perfil ou necessárias para o objetivo) e ser realizável.

Indica em "skillNames" as competências que a fase desenvolve: uma a três, com nomes curtos e distintos. Usa apenas as que a fase realmente trabalha, sem repetir entre fases quando não for adequado.

Escolhe para cada fase uma modalidade. O valor de "learningType" tem de ser exatamente "exercise" ou "course":
- "exercise": cria um exercício prático original, com instruções específicas e um resultado observável para a pessoa produzir.
- "course": indica as competências a aprender através de formação. Não inventes nomes, fornecedores nem URLs de cursos; a aplicação vai pesquisar opções reais depois.
Prefere exercícios práticos quando forem uma forma credível de desenvolver a competência. Inclui uma estimativa realista de tempo.

Responde apenas com JSON neste formato:
{"steps":[{"title":"nome da fase","detail":"objetivo desta fase","skillNames":["competência desenvolvida","segunda competência"],"learningType":"exercise ou course","exercise":"instruções do exercício ou string vazia para course","deliverable":"resultado verificável ou string vazia para course","estimatedTime":"tempo estimado"}]}`
            }
        ],
        onSuccess: data => {
            const steps = Array.isArray(data.steps)
                ? data.steps
                    .map(step => ({
                        title: String(step?.title || "").trim(),
                        detail: String(step?.detail || "").trim(),
                        skillNames: normalizeSkillNames(step?.skillNames, step?.skillName),
                        learningType: step?.learningType === "course" ? "course" : "exercise",
                        exercise: String(step?.exercise || "").trim(),
                        deliverable: String(step?.deliverable || "").trim(),
                        estimatedTime: String(step?.estimatedTime || "").trim()
                    }))
                    .filter(step => step.title && step.skillNames.length)
                    .slice(0, 6)
                : [];

            if (!steps.length) {
                throw new Error("A IA não devolveu passos para o plano. Tenta novamente.");
            }

            actions = steps.map((step, index) => ({
                id: `${Date.now()}-${index}`,
                ...step,
                completed: false
            }));
            saveEntries(STORAGE_KEYS.actions, actions);
            renderSavedActions();
        }
    });
}

generatePlanButton.addEventListener("click", () => {
    requestPlan({ button: generatePlanButton, statusElement: planStatus });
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
const onboardingForm = document.getElementById("onboardingForm");
const onboardingFinish = document.getElementById("onboardingFinish");
const onboardingExplore = document.getElementById("onboardingExplore");
const onboardingStatus = document.getElementById("onboardingStatus");
const onboardingGoalChips = document.getElementById("onboardingGoalChips");
const onboardingMoreToggle = document.getElementById("onboardingMoreToggle");
const onboardingMoreFields = document.getElementById("onboardingMoreFields");

// Clicar numa sugestão preenche o objetivo (resolve a "página em branco").
onboardingGoalChips.addEventListener("click", event => {
    const chip = event.target.closest(".chip");
    if (!chip) return;
    const goalInput = document.getElementById("onboardingGoal");
    goalInput.value = chip.dataset.goal;
    goalInput.focus();
});

// Mostrar/ocultar os campos extra (opcionais).
onboardingMoreToggle.addEventListener("click", () => {
    const willShow = onboardingMoreFields.hidden;
    onboardingMoreFields.hidden = !willShow;
    onboardingMoreToggle.setAttribute("aria-expanded", String(willShow));
    onboardingMoreToggle.textContent = willShow
        ? "− Ocultar detalhes"
        : "+ Adicionar mais detalhes (opcional)";
});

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

    // Marcar onboarding como concluído
    localStorage.setItem(ONBOARDING_FLAG, "true");
}

// Fecha o onboarding e atualiza a app com os dados guardados.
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

// "Criar o meu plano": exige nome e objetivo, fecha e gera o primeiro plano.
function finishOnboarding() {
    const name = document.getElementById("onboardingName").value.trim();
    const goal = document.getElementById("onboardingGoal").value.trim();

    if (!name || !goal) {
        setAiStatus(onboardingStatus, "error", "Precisamos do teu nome e de um objetivo para criar o plano.");
        (name ? document.getElementById("onboardingGoal") : document.getElementById("onboardingName")).focus();
        return;
    }

    closeOnboarding();
    // Valor imediato: mostra o dashboard e gera o primeiro plano com IA.
    showPage("dashboard");
    requestPlan({ button: null, statusElement: actionsStatus });
}

onboardingFinish.addEventListener("click", finishOnboarding);
onboardingExplore.addEventListener("click", closeOnboarding);
onboardingForm.addEventListener("submit", event => {
    event.preventDefault();
    finishOnboarding();
});

// Impedir fecho do dialog com ESC ou clique no backdrop durante o onboarding
onboardingDialog.addEventListener("cancel", event => {
    event.preventDefault();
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

        onboardingDialog.showModal();
    }
}

// Expor função para reabrir onboarding (útil para testes)
window.resetOnboarding = function () {
    localStorage.removeItem(ONBOARDING_FLAG);
    onboardingDialog.showModal();
};

initOnboarding();
