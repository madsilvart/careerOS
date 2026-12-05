// Perfil CV: edição local, integração com competências/objetivos e exportação imprimível.
(function initializeCareerProfile() {
    "use strict";

    const PROFILE_STORAGE_KEY = "careeros_profile_cv";
    const emptyProfile = {
        fullName: "Madalena",
        location: "",
        email: "",
        phone: "",
        linkedIn: "",
        website: "",
        title: "",
        yearsExperience: "",
        specialties: "",
        interests: "",
        summary: "",
        photo: "",
        skillCategories: {},
        experiences: [],
        education: [],
        certifications: [],
        languages: [],
        projects: []
    };

    function loadProfile() {
        try {
            const saved = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || "{}");
            const loaded = { ...emptyProfile, ...(saved && typeof saved === "object" ? saved : {}) };
            ["experiences", "education", "certifications", "languages", "projects"].forEach(key => {
                if (!Array.isArray(loaded[key])) loaded[key] = [];
            });
            if (!loaded.skillCategories || typeof loaded.skillCategories !== "object" || Array.isArray(loaded.skillCategories)) {
                loaded.skillCategories = {};
            }
            return loaded;
        } catch (error) {
            return { ...emptyProfile };
        }
    }

    let profile = loadProfile();
    let draftPhoto = profile.photo;
    let activeEntry = null;

    const detailsDialog = document.getElementById("profileDetailsDialog");
    const detailsForm = document.getElementById("profileDetailsForm");
    const entryDialog = document.getElementById("profileEntryDialog");
    const entryForm = document.getElementById("profileEntryForm");
    const entryFields = document.getElementById("profileEntryFields");
    const exportDialog = document.getElementById("cvExportDialog");
    const cvPreview = document.getElementById("cvPreviewDocument");
    const sectionOptions = document.getElementById("cvSectionOptions");
    const exportStatus = document.getElementById("cvExportStatus");
    const photoInput = document.getElementById("profilePhotoInput");
    const entrySchemas = {
        experiences: {
            title: "experiência",
            fields: [
                { key: "role", label: "Cargo", required: true },
                { key: "company", label: "Empresa", required: true },
                { key: "startDate", label: "Data de início", type: "month" },
                { key: "endDate", label: "Data de fim", type: "month" },
                { key: "location", label: "Localização" },
                { key: "current", label: "Trabalho atualmente nesta função", type: "checkbox", wide: true },
                { key: "description", label: "Responsabilidades", type: "textarea", wide: true },
                { key: "highlights", label: "Projetos e resultados (um por linha)", type: "textarea", wide: true }
            ]
        },
        education: {
            title: "formação",
            fields: [
                { key: "institution", label: "Instituição", required: true },
                { key: "degree", label: "Curso ou grau académico", required: true },
                { key: "field", label: "Área de estudo" },
                { key: "startDate", label: "Data de início", type: "month" },
                { key: "endDate", label: "Data de conclusão", type: "month" },
                { key: "additional", label: "Formação complementar relevante", type: "textarea", wide: true }
            ]
        },
        certifications: {
            title: "curso ou certificação",
            fields: [
                { key: "name", label: "Nome do curso ou certificação", required: true, wide: true },
                { key: "provider", label: "Entidade formadora" },
                { key: "completionDate", label: "Data de conclusão", type: "month" },
                { key: "url", label: "Link ou comprovativo (opcional)", type: "url", wide: true }
            ]
        },
        languages: {
            title: "idioma",
            fields: [
                { key: "language", label: "Idioma", required: true },
                {
                    key: "proficiency",
                    label: "Nível de proficiência",
                    type: "select",
                    required: true,
                    options: [
                        ["", "Seleciona um nível"],
                        ["Básico", "Básico"],
                        ["Intermédio", "Intermédio"],
                        ["Avançado", "Avançado"],
                        ["Fluente", "Fluente"],
                        ["Nativo", "Nativo"]
                    ]
                },
                { key: "certification", label: "Certificação (opcional)", wide: true }
            ]
        },
        projects: {
            title: "projeto",
            fields: [
                { key: "name", label: "Nome do projeto", required: true },
                { key: "role", label: "Papel desempenhado" },
                { key: "description", label: "Descrição", type: "textarea", wide: true },
                { key: "skills", label: "Competências utilizadas (seleciona as já registadas)", type: "skills", wide: true },
                { key: "url", label: "Link para o projeto", type: "url", wide: true }
            ]
        }
    };

    const exportSections = [
        ["personal", "Informação pessoal"],
        ["summary", "Resumo profissional"],
        ["experiences", "Experiência profissional"],
        ["education", "Formação académica"],
        ["skills", "Competências"],
        ["certifications", "Certificações e cursos"],
        ["languages", "Idiomas"],
        ["projects", "Projetos e portefólio"],
        ["objectives", "Objetivos profissionais"]
    ];

    const sectionNames = {
        pt: {
            personal: "Contactos",
            summary: "Resumo profissional",
            experiences: "Experiência profissional",
            education: "Formação académica",
            skills: "Competências",
            certifications: "Certificações e cursos",
            languages: "Idiomas",
            projects: "Projetos e portefólio",
            objectives: "Objetivos profissionais",
            experience: "Experiência",
            present: "Presente",
            completed: "Concluído",
            inProgress: "Em curso",
            years: "anos de experiência",
            specialties: "Especializações",
            interests: "Interesses e objetivos"
        },
        en: {
            personal: "Contact",
            summary: "Professional summary",
            experiences: "Professional experience",
            education: "Education",
            skills: "Skills",
            certifications: "Certifications and courses",
            languages: "Languages",
            projects: "Projects and portfolio",
            objectives: "Career objectives",
            experience: "Experience",
            present: "Present",
            completed: "Completed",
            inProgress: "In progress",
            years: "years of experience",
            specialties: "Specialisms",
            interests: "Interests and goals"
        }
    };

    function persistProfile() {
        try {
            localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
            return true;
        } catch (error) {
            return false;
        }
    }

    function makeText(tag, className, text) {
        return createEntryText(tag, className || "", text || "");
    }

    function setStatus(element, message) {
        element.textContent = message || "";
        element.hidden = !message;
    }

    function setImageState(image, placeholder, source) {
        image.hidden = !source;
        placeholder.hidden = Boolean(source);
        if (source) image.src = source;
        else image.removeAttribute("src");
    }

    function initials(name) {
        return String(name || "M")
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(part => part[0])
            .join("")
            .toUpperCase();
    }

    function profileSkillKey(skill) {
        return String(skill.id ?? skill.name ?? "");
    }

    function skillCategoryName(category, language = "pt") {
        const labels = language === "en"
            ? {
                technical: "Technical skill",
                interpersonal: "Interpersonal skill",
                tools: "Tool or technology",
                uncategorized: "Uncategorized"
            }
            : {
                technical: "Competência técnica",
                interpersonal: "Competência interpessoal",
                tools: "Ferramenta ou tecnologia",
                uncategorized: "Por classificar"
            };
        return labels[category] || labels.uncategorized;
    }

    function projectSkillNames(entry) {
        if (Array.isArray(entry.skills)) {
            const selected = new Set(entry.skills.map(String));
            return skills
                .filter(skill => selected.has(profileSkillKey(skill)))
                .map(skill => skill.name)
                .filter(Boolean);
        }
        return String(entry.skills || "").split(",").map(value => value.trim()).filter(Boolean);
    }

    function loadPlanActions() {
        try {
            const saved = JSON.parse(localStorage.getItem("careeros_actions") || "[]");
            return Array.isArray(saved) ? saved.filter(action => action && action.completed) : [];
        } catch (error) {
            return [];
        }
    }

    function safeUrl(value) {
        if (!value) return "";
        try {
            const url = new URL(value);
            return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
        } catch (error) {
            return "";
        }
    }

    function formatMonth(value, language) {
        if (!value || !/^\d{4}-\d{2}$/.test(value)) return "";
        const [year, month] = value.split("-").map(Number);
        return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "pt-PT", {
            month: "short",
            year: "numeric"
        }).format(new Date(year, month - 1, 1));
    }

    function profileDateRange(entry, language, endKey = "endDate") {
        const labels = sectionNames[language];
        const start = formatMonth(entry.startDate, language);
        const end = entry.current ? labels.present : formatMonth(entry[endKey], language);
        return [start, end].filter(Boolean).join(" – ");
    }

    function renderOverview() {
        document.getElementById("profileOverviewName").textContent =
            profile.fullName.trim() || "Nome por preencher";
        document.getElementById("profileOverviewTitle").textContent =
            profile.title.trim() || "Adiciona o teu título profissional";
        const contact = [
            profile.location,
            profile.email,
            profile.phone,
            profile.linkedIn,
            profile.website
        ].filter(Boolean);
        document.getElementById("profileOverviewContact").textContent =
            contact.join(" · ") || "Adiciona a tua localização e contactos.";

        const photo = document.getElementById("profileOverviewPhoto");
        const placeholder = document.getElementById("profileOverviewPhotoPlaceholder");
        placeholder.textContent = initials(profile.fullName);
        setImageState(photo, placeholder, profile.photo);

        const completedAreas = [
            Boolean(profile.fullName.trim()),
            Boolean(profile.location.trim()),
            Boolean(profile.email.trim()),
            Boolean(profile.title.trim()),
            Boolean(profile.summary.trim()),
            profile.experiences.length > 0,
            profile.education.length > 0,
            skills.length > 0,
            profile.certifications.length > 0,
            profile.languages.length > 0,
            profile.projects.length > 0
        ].filter(Boolean).length;
        const totalAreas = 11;
        const percentage = Math.round((completedAreas / totalAreas) * 100);
        document.getElementById("profileCompletionText").textContent = `${percentage}%`;
        document.getElementById("profileCompletionDetail").textContent =
            `${completedAreas} de ${totalAreas} áreas preenchidas`;
        document.getElementById("profileProgressValue").style.width = `${percentage}%`;
        const progressTrack = document.getElementById("profileProgressTrack");
        progressTrack.setAttribute("aria-valuenow", String(percentage));
    }

    function renderSummary() {
        const view = document.getElementById("profileSummaryView");
        view.replaceChildren();
        const values = [];
        if (profile.summary.trim()) values.push(makeText("p", "profile-item-description", profile.summary.trim()));
        if (profile.yearsExperience !== "" && Number(profile.yearsExperience) >= 0) {
            const years = Number(profile.yearsExperience);
            values.push(makeText("p", "profile-item-meta", `${years} ${years === 1 ? "ano" : "anos"} de experiência`));
        }
        if (profile.specialties.trim()) {
            values.push(makeText("p", "profile-item-meta", `Especializações: ${profile.specialties.trim()}`));
        }
        if (profile.interests.trim()) {
            values.push(makeText("p", "profile-item-description", `Interesses e objetivos: ${profile.interests.trim()}`));
        }
        if (values.length) view.append(...values);
        else view.append(makeText("p", "empty-state", "Adiciona uma breve apresentação profissional, áreas de especialização e objetivos."));
    }

    function addSafeLink(container, value, label) {
        const url = safeUrl(value);
        if (!url) return;
        const link = makeText("a", "profile-item-link", label || value);
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        container.append(link);
    }

    function describeEntry(collection, entry) {
        const meta = [];
        let title = "";
        let description = "";
        let link = "";
        let linkLabel = "";

        if (collection === "experiences") {
            title = entry.role || entry.company || "Experiência";
            if (entry.company && entry.company !== title) meta.push(entry.company);
            const dates = profileDateRange(entry, "pt");
            if (dates) meta.push(dates);
            if (entry.location) meta.push(entry.location);
            description = [entry.description, entry.highlights ? `Projetos e resultados:\n${entry.highlights}` : ""]
                .filter(Boolean).join("\n\n");
        } else if (collection === "education") {
            title = entry.degree || entry.institution || "Formação";
            if (entry.institution && entry.institution !== title) meta.push(entry.institution);
            if (entry.field) meta.push(entry.field);
            const dates = profileDateRange(entry, "pt");
            if (dates) meta.push(dates);
            description = entry.additional || "";
        } else if (collection === "certifications") {
            title = entry.name || "Curso ou certificação";
            if (entry.provider) meta.push(entry.provider);
            const date = formatMonth(entry.completionDate, "pt");
            if (date) meta.push(`Concluído em ${date}`);
            link = entry.url;
        } else if (collection === "languages") {
            title = entry.language || "Idioma";
            if (entry.proficiency) meta.push(`Nível: ${entry.proficiency}`);
            if (entry.certification) description = `Certificação: ${entry.certification}`;
        } else if (collection === "projects") {
            title = entry.name || "Projeto";
            if (entry.role) meta.push(entry.role);
            const usedSkills = projectSkillNames(entry);
            if (usedSkills.length) meta.push(`Competências: ${usedSkills.join(", ")}`);
            description = entry.description || "";
            link = entry.url;
        }

        return { title, meta, description, link, linkLabel };
    }

    function renderCollection(collection, containerId) {
        const list = document.getElementById(containerId);
        list.replaceChildren();
        const entries = profile[collection];
        if (!entries.length) {
            const messages = {
                experiences: "Adiciona a tua experiência profissional para completares esta secção.",
                education: "Adiciona estudos ou formação complementar relevantes.",
                certifications: "Regista cursos concluídos e certificações.",
                languages: "Adiciona os idiomas que falas e o teu nível.",
                projects: "Mostra projetos e resultados do teu portefólio."
            };
            list.append(makeText("p", "empty-state", messages[collection]));
            return;
        }

        entries.forEach((entry, index) => {
            const item = makeText("article", "profile-item");
            const main = makeText("div", "profile-item-main");
            const described = describeEntry(collection, entry);
            main.append(makeText("h4", "", described.title));
            if (described.meta.length) {
                main.append(makeText("p", "profile-item-meta", described.meta.join(" · ")));
            }
            if (described.description) {
                main.append(makeText("p", "profile-item-description", described.description));
            }
            if (described.link) addSafeLink(main, described.link);

            const actions = makeText("div", "profile-item-actions");
            actions.append(createActionButton("Editar", "small-action", () => openEntryDialog(collection, index)));
            actions.append(createActionButton("Remover", "small-action delete", () => {
                const removed = profile[collection].splice(index, 1)[0];
                if (!persistProfile()) {
                    profile[collection].splice(index, 0, removed);
                    window.alert("Não foi possível guardar esta alteração no armazenamento local.");
                    return;
                }
                renderProfile();
            }));
            item.append(main, actions);
            list.append(item);
        });
    }

    function renderSkills() {
        const list = document.getElementById("profileSkills");
        list.replaceChildren();
        if (!skills.length) {
            list.append(makeText("p", "empty-state", "Ainda não há competências. Adiciona-as na aba Competências para as reutilizares aqui."));
            return;
        }
        skills.forEach(skill => {
            const item = makeText("div", "profile-competency");
            item.append(makeText("strong", "", skill.name || "Competência"));
            const details = [skill.area, skill.level || "Por avaliar"];
            if (Array.isArray(skill.practiceEvidenceIds) && skill.practiceEvidenceIds.length) {
                details.push("Prática concluída");
            }
            item.append(makeText("span", "", details.filter(Boolean).join(" · ")));
            const category = document.createElement("select");
            category.setAttribute("aria-label", `Categoria de ${skill.name || "competência"}`);
            category.dataset.skillCategory = profileSkillKey(skill);
            [
                ["", "Por classificar"],
                ["technical", "Técnica"],
                ["interpersonal", "Interpessoal"],
                ["tools", "Ferramenta / tecnologia"]
            ].forEach(([value, label]) => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = label;
                category.append(option);
            });
            category.value = profile.skillCategories[profileSkillKey(skill)] || "";
            item.append(category);
            list.append(item);
        });
    }

    function renderObjectives() {
        const list = document.getElementById("profileObjectives");
        list.replaceChildren();
        if (!objectives.length) {
            list.append(makeText("p", "empty-state", "Ainda não há objetivos. Os objetivos registados na respetiva aba aparecem aqui."));
            return;
        }
        objectives.forEach(objective => {
            const item = makeText("div", "profile-objective");
            item.append(makeText("strong", "", objective.name));
            item.append(makeText("span", `status-pill ${objective.completed ? "completed" : "progress"}`, objective.completed ? "Concluído" : "Em curso"));
            list.append(item);
        });
    }

    function renderPlanActions() {
        const list = document.getElementById("profilePlanActions");
        list.replaceChildren();
        const completedActions = loadPlanActions();
        if (!completedActions.length) {
            list.append(makeText("p", "empty-state", "As ações concluídas no Plano que possam integrar o teu CV aparecem aqui."));
            return;
        }

        completedActions.forEach(action => {
            const actionId = String(action.id || "");
            const linkedProject = profile.projects.find(project => project.planActionId === actionId);
            const item = makeText("article", "profile-item");
            const main = makeText("div", "profile-item-main");
            main.append(makeText("h4", "", action.title || "Ação concluída"));
            if (action.detail) main.append(makeText("p", "profile-item-description", action.detail));
            const actions = makeText("div", "profile-item-actions");
            if (linkedProject) {
                const status = makeText("span", "status-pill completed", "Adicionado aos projetos");
                actions.append(status);
            } else {
                actions.append(createActionButton("Adicionar aos projetos", "small-action", () => {
                    openEntryDialog("projects", null, {
                        name: action.title || "",
                        description: action.detail || "",
                        skills: [],
                        planActionId: actionId
                    });
                }));
            }
            item.append(main, actions);
            list.append(item);
        });
    }

    function renderProfile() {
        renderOverview();
        renderSummary();
        renderCollection("experiences", "profileExperiences");
        renderCollection("education", "profileEducation");
        renderSkills();
        renderCollection("certifications", "profileCertifications");
        renderCollection("languages", "profileLanguages");
        renderCollection("projects", "profileProjects");
        renderPlanActions();
        renderObjectives();
    }

    function fillDetailsForm() {
        const fields = {
            profileFullName: "fullName",
            profileLocation: "location",
            profileEmail: "email",
            profilePhone: "phone",
            profileLinkedIn: "linkedIn",
            profileWebsite: "website",
            profileTitle: "title",
            profileYearsExperience: "yearsExperience",
            profileSpecialties: "specialties",
            profileInterests: "interests",
            profileSummary: "summary"
        };
        Object.entries(fields).forEach(([elementId, key]) => {
            document.getElementById(elementId).value = profile[key] || "";
        });
        draftPhoto = profile.photo;
        document.getElementById("profileDialogPhotoPlaceholder").textContent = initials(profile.fullName);
        setImageState(
            document.getElementById("profileDialogPhoto"),
            document.getElementById("profileDialogPhotoPlaceholder"),
            draftPhoto
        );
        photoInput.value = "";
        setStatus(document.getElementById("profileDetailsStatus"), "");
    }

    function openDetailsDialog() {
        fillDetailsForm();
        detailsDialog.showModal();
    }

    function renderEntryFields(collection, entry = {}) {
        const schema = entrySchemas[collection];
        entryFields.replaceChildren();
        document.getElementById("profileEntryTitle").textContent =
            `${activeEntry.index === null ? "Adicionar" : "Editar"} ${schema.title}`;
        setStatus(document.getElementById("profileEntryStatus"), "");

        schema.fields.forEach(field => {
            const wrapper = makeText("div", `form-field${field.wide ? " wide" : ""}`);
            if (field.type === "checkbox") {
                const label = makeText("label", "profile-checkbox-field");
                const input = document.createElement("input");
                input.type = "checkbox";
                input.checked = Boolean(entry[field.key]);
                input.dataset.profileField = field.key;
                label.append(input, document.createTextNode(field.label));
                wrapper.append(label);
            } else {
                const id = `profileEntry-${field.key}`;
                const label = makeText("label", "", field.label);
                label.htmlFor = id;
                let control;
                if (field.type === "textarea") {
                    control = document.createElement("textarea");
                    control.rows = 3;
                } else if (field.type === "select") {
                    control = document.createElement("select");
                    field.options.forEach(([value, text]) => {
                        const option = document.createElement("option");
                        option.value = value;
                        option.textContent = text;
                        control.append(option);
                    });
                } else if (field.type === "skills") {
                    control = document.createElement("select");
                    control.multiple = true;
                    control.size = Math.min(Math.max(skills.length, 2), 5);
                    if (!skills.length) {
                        const option = document.createElement("option");
                        option.textContent = "Regista competências na aba Competências";
                        option.disabled = true;
                        control.append(option);
                    }
                    const selected = new Set(
                        Array.isArray(entry[field.key]) ? entry[field.key].map(String) : []
                    );
                    skills.forEach(skill => {
                        const option = document.createElement("option");
                        option.value = profileSkillKey(skill);
                        option.textContent = `${skill.name}${skill.level ? ` · ${skill.level}` : ""}`;
                        option.selected = selected.has(option.value) ||
                            (!Array.isArray(entry[field.key]) && String(entry[field.key] || "").split(",").map(value => value.trim()).includes(skill.name));
                        control.append(option);
                    });
                } else {
                    control = document.createElement("input");
                    control.type = field.type || "text";
                }
                control.id = id;
                if (!control.multiple) control.value = entry[field.key] || "";
                control.maxLength = field.maxLength || 500;
                control.required = Boolean(field.required);
                control.dataset.profileField = field.key;
                if (field.placeholder) control.placeholder = field.placeholder;
                wrapper.append(label, control);
            }
            entryFields.append(wrapper);
        });
    }

    function openEntryDialog(collection, index = null, initialEntry = null) {
        activeEntry = { collection, index, planActionId: initialEntry?.planActionId || "" };
        renderEntryFields(collection, index === null ? (initialEntry || {}) : profile[collection][index]);
        entryDialog.showModal();
    }

    function collectEntryFields() {
        const entry = {};
        entryFields.querySelectorAll("[data-profile-field]").forEach(field => {
            if (field.type === "checkbox") {
                entry[field.dataset.profileField] = field.checked;
            } else if (field.multiple) {
                entry[field.dataset.profileField] = [...field.selectedOptions].map(option => option.value);
            } else {
                entry[field.dataset.profileField] = field.value.trim();
            }
        });
        return entry;
    }

    async function resizePhoto(file) {
        if (!file || !file.type.startsWith("image/")) {
            throw new Error("Escolhe um ficheiro de imagem válido.");
        }
        if (file.size > 8 * 1024 * 1024) {
            throw new Error("A imagem deve ter menos de 8 MB.");
        }
        const objectUrl = URL.createObjectURL(file);
        try {
            const image = new Image();
            image.src = objectUrl;
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = () => reject(new Error("Não foi possível ler esta imagem."));
            });
            const scale = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
            canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
            const context = canvas.getContext("2d");
            context.fillStyle = "#FFFFFF";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            return canvas.toDataURL("image/jpeg", 0.82);
        } finally {
            URL.revokeObjectURL(objectUrl);
        }
    }

    exportSections.forEach(([key, label]) => {
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = true;
        checkbox.dataset.cvSection = key;
        const wrapper = makeText("label", "");
        wrapper.append(checkbox, document.createTextNode(label));
        sectionOptions.append(wrapper);
    });

    function selectedCvSections() {
        return new Set(
            [...sectionOptions.querySelectorAll("[data-cv-section]:checked")]
                .map(input => input.dataset.cvSection)
        );
    }

    function appendCvSection(doc, root, key, language, createContent) {
        const content = createContent();
        if (!content || !content.childNodes.length) return;
        const section = doc.createElement("section");
        section.className = "cv-document-section";
        const heading = doc.createElement("h2");
        heading.textContent = sectionNames[language][key];
        section.append(heading, content);
        root.append(section);
    }

    function cvEntry(doc, title, meta, description, extra) {
        const item = doc.createElement("article");
        item.className = "cv-document-entry";
        if (title) {
            const heading = doc.createElement("h3");
            heading.textContent = title;
            item.append(heading);
        }
        if (meta) {
            const metaLine = doc.createElement("p");
            metaLine.className = "cv-document-meta";
            metaLine.textContent = meta;
            item.append(metaLine);
        }
        if (description) {
            const paragraph = doc.createElement("p");
            paragraph.textContent = description;
            item.append(paragraph);
        }
        if (extra) item.append(extra);
        return item;
    }

    function buildCvDocument(doc, template, language, sections, includePhoto) {
        const labels = sectionNames[language];
        const root = doc.createElement("article");
        root.className = `cv-document template-${template}`;
        const header = doc.createElement("header");
        header.className = "cv-document-header";

        if (includePhoto && profile.photo && sections.has("personal")) {
            const image = doc.createElement("img");
            image.className = "cv-document-photo";
            image.src = profile.photo;
            image.alt = "";
            header.append(image);
        }

        const name = doc.createElement("h1");
        name.textContent = profile.fullName.trim() || (language === "en" ? "Name" : "Nome");
        header.append(name);
        if (profile.title.trim()) {
            const title = doc.createElement("p");
            title.className = "cv-document-title";
            title.textContent = profile.title;
            header.append(title);
        }
        root.append(header);

        if (sections.has("personal")) {
            const contacts = [
                profile.location,
                profile.email,
                profile.phone,
                profile.linkedIn,
                profile.website
            ].filter(Boolean);
            appendCvSection(doc, root, "personal", language, () => {
                const content = doc.createElement("p");
                content.textContent = contacts.join(" · ");
                return content;
            });
        }

        if (sections.has("summary")) {
            appendCvSection(doc, root, "summary", language, () => {
                const content = doc.createElement("div");
                if (profile.summary.trim()) content.append(cvEntry(doc, "", "", profile.summary.trim()));
                if (profile.yearsExperience !== "" && Number(profile.yearsExperience) >= 0) {
                    const years = Number(profile.yearsExperience);
                    content.append(cvEntry(doc, "", "", `${years} ${labels.years}`));
                }
                if (profile.specialties.trim()) content.append(cvEntry(doc, "", `${labels.specialties}: ${profile.specialties.trim()}`));
                if (profile.interests.trim()) content.append(cvEntry(doc, "", `${labels.interests}: ${profile.interests.trim()}`));
                return content;
            });
        }

        if (sections.has("experiences")) {
            appendCvSection(doc, root, "experiences", language, () => {
                const content = doc.createElement("div");
                [...profile.experiences]
                    .sort((a, b) => String(b.startDate || "").localeCompare(String(a.startDate || "")))
                    .forEach(entry => {
                        const meta = [
                            entry.company,
                            profileDateRange(entry, language),
                            entry.location
                        ].filter(Boolean).join(" · ");
                        const extra = entry.highlights
                            ? makeCvBullets(doc, entry.highlights)
                            : null;
                        content.append(cvEntry(doc, entry.role || entry.company, meta, entry.description, extra));
                    });
                return content;
            });
        }

        if (sections.has("education")) {
            appendCvSection(doc, root, "education", language, () => {
                const content = doc.createElement("div");
                [...profile.education]
                    .sort((a, b) => String(b.endDate || "").localeCompare(String(a.endDate || "")))
                    .forEach(entry => {
                        const meta = [
                            entry.institution,
                            entry.field,
                            profileDateRange(entry, language)
                        ].filter(Boolean).join(" · ");
                        content.append(cvEntry(doc, entry.degree || entry.institution, meta, entry.additional));
                    });
                return content;
            });
        }

        if (sections.has("skills")) {
            appendCvSection(doc, root, "skills", language, () => {
                const content = doc.createElement("div");
                [...skills]
                    .sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), language))
                    .forEach(skill => {
                        const meta = [skillCategoryName(profile.skillCategories[profileSkillKey(skill)], language), skill.area, skill.level]
                            .filter(Boolean).join(" · ");
                        content.append(cvEntry(doc, skill.name, meta));
                    });
                return content;
            });
        }

        if (sections.has("certifications")) {
            appendCvSection(doc, root, "certifications", language, () => {
                const content = doc.createElement("div");
                profile.certifications.forEach(entry => {
                    const meta = [
                        entry.provider,
                        formatMonth(entry.completionDate, language)
                    ].filter(Boolean).join(" · ");
                    const url = safeUrl(entry.url);
                    content.append(cvEntry(doc, entry.name, meta, url));
                });
                return content;
            });
        }

        if (sections.has("languages")) {
            appendCvSection(doc, root, "languages", language, () => {
                const content = doc.createElement("div");
                profile.languages.forEach(entry => {
                    content.append(cvEntry(
                        doc,
                        entry.language,
                        [entry.proficiency, entry.certification].filter(Boolean).join(" · ")
                    ));
                });
                return content;
            });
        }

        if (sections.has("projects")) {
            appendCvSection(doc, root, "projects", language, () => {
                const content = doc.createElement("div");
                profile.projects.forEach(entry => {
                    const meta = [entry.role, projectSkillNames(entry).join(", ")].filter(Boolean).join(" · ");
                    const description = [entry.description, safeUrl(entry.url)].filter(Boolean).join("\n");
                    content.append(cvEntry(doc, entry.name, meta, description));
                });
                return content;
            });
        }

        if (sections.has("objectives")) {
            appendCvSection(doc, root, "objectives", language, () => {
                const content = doc.createElement("div");
                objectives.forEach(objective => {
                    const status = objective.completed ? labels.completed : labels.inProgress;
                    content.append(cvEntry(doc, objective.name, status, objective.description));
                });
                return content;
            });
        }

        if (root.querySelectorAll(".cv-document-section").length === 0) {
            const empty = doc.createElement("p");
            empty.className = "cv-document-empty";
            empty.textContent = language === "en"
                ? "Choose a section or add information to your profile to preview your CV."
                : "Seleciona uma secção ou adiciona informação ao perfil para pré-visualizares o CV.";
            root.append(empty);
        }
        return root;
    }

    function makeCvBullets(doc, text) {
        const list = doc.createElement("ul");
        String(text).split(/\n+/).map(line => line.trim()).filter(Boolean).forEach(line => {
            const item = doc.createElement("li");
            item.textContent = line.replace(/^[-•]\s*/, "");
            list.append(item);
        });
        return list;
    }

    function currentTemplate() {
        return document.querySelector('input[name="cvTemplate"]:checked')?.value || "classic";
    }

    function currentLanguage() {
        return document.getElementById("cvLanguage").value;
    }

    function renderCvPreview() {
        const includePhoto = document.getElementById("cvIncludePhoto").checked;
        cvPreview.replaceChildren(buildCvDocument(
            document,
            currentTemplate(),
            currentLanguage(),
            selectedCvSections(),
            includePhoto
        ));
    }

    function openExportDialog() {
        document.getElementById("cvIncludePhoto").disabled = !profile.photo;
        if (!profile.photo) document.getElementById("cvIncludePhoto").checked = false;
        setStatus(exportStatus, "");
        renderCvPreview();
        exportDialog.showModal();
    }

    function printCv() {
        setStatus(exportStatus, "");

        const printRoot = document.createElement("div");
        printRoot.id = "cvPrintRoot";
        printRoot.append(buildCvDocument(
            document,
            currentTemplate(),
            currentLanguage(),
            selectedCvSections(),
            document.getElementById("cvIncludePhoto").checked
        ));

        const printStyle = document.createElement("style");
        printStyle.textContent = `
            #cvPrintRoot { display: none; }
            @media print {
                body * { visibility: hidden !important; }
                #cvPrintRoot, #cvPrintRoot * { visibility: visible !important; }
                #cvPrintRoot { display: block !important; position: absolute; left: 0; top: 0; width: 100%; }
                .cv-document { max-width: none; min-height: 0; margin: 0; padding: 15mm 17mm; background: #fff; color: #20242B; font: 10.5pt/1.42 Arial, Helvetica, sans-serif; box-shadow: none !important; }
                .cv-document-header { position: relative; margin-bottom: 16pt; }
                .cv-document-header h1 { margin: 0; font-size: 23pt; line-height: 1.2; }
                .cv-document-title { margin: 4pt 0 0; color: #333; font-size: 12pt; font-weight: bold; }
                .cv-document-contact { margin-top: 7pt; color: #333; font-size: 9pt; overflow-wrap: anywhere; }
                .cv-document-photo { float: right; width: 56pt; height: 56pt; margin: 0 0 8pt 12pt; border-radius: 50%; object-fit: cover; }
                .cv-document-section { margin-top: 13pt; }
                .cv-document-section h2 { margin: 0 0 5pt; padding-bottom: 3pt; border-bottom: 1px solid #999; font-size: 11pt; letter-spacing: .04em; text-transform: uppercase; }
                .template-modern .cv-document-header { padding-top: 9pt; border-top: 4pt solid #7865E8; }
                .template-modern .cv-document-section h2 { color: #5140B7; border-color: #B9B2E7; }
                .template-classic .cv-document-header { padding-bottom: 10pt; border-bottom: 1px solid #555; }
                .cv-document-entry { margin-top: 7pt; break-inside: avoid; }
                .cv-document-entry h3 { margin: 0; font-size: 10.5pt; }
                .cv-document-meta { margin: 1pt 0 0; color: #444; font-size: 9pt; }
                .cv-document-entry p { margin: 3pt 0 0; white-space: pre-line; }
                .cv-document-entry ul { margin: 3pt 0 0 17pt; padding: 0; }
                .cv-document-empty { font-size: 10pt; }
                @page { size: A4; margin: 0; }
            }
        `;

        document.head.append(printStyle);
        document.body.append(printRoot);

        const cleanup = () => {
            printRoot.remove();
            printStyle.remove();
            window.removeEventListener("afterprint", cleanup);
        };
        window.addEventListener("afterprint", cleanup);

        // Fallback para navegadores que não disparam afterprint.
        window.setTimeout(() => {
            if (document.body.contains(printRoot)) cleanup();
        }, 60000);

        window.print();
    }

    document.getElementById("editProfileButton").addEventListener("click", openDetailsDialog);
    document.getElementById("editSummaryButton").addEventListener("click", openDetailsDialog);
    document.getElementById("openCvExportButton").addEventListener("click", openExportDialog);
    document.getElementById("manageProfileSkills").addEventListener("click", () => showPage("competencias"));
    document.getElementById("manageProfileObjectives").addEventListener("click", () => showPage("objetivos"));
    document.querySelectorAll("[data-profile-add]").forEach(button => {
        button.addEventListener("click", () => openEntryDialog(button.dataset.profileAdd));
    });
    document.getElementById("profileSkills").addEventListener("change", event => {
        const select = event.target.closest("[data-skill-category]");
        if (!select) return;
        const key = select.dataset.skillCategory;
        const previous = profile.skillCategories[key] || "";
        if (select.value) profile.skillCategories[key] = select.value;
        else delete profile.skillCategories[key];
        if (!persistProfile()) {
            if (previous) profile.skillCategories[key] = previous;
            else delete profile.skillCategories[key];
            select.value = previous;
            window.alert("Não foi possível guardar a categoria no armazenamento local.");
        }
    });
    document.querySelectorAll("[data-dialog-close]").forEach(button => {
        button.addEventListener("click", () => {
            document.getElementById(button.dataset.dialogClose).close();
        });
    });
    [detailsDialog, entryDialog, exportDialog].forEach(dialog => {
        dialog.addEventListener("click", event => {
            if (event.target === dialog) dialog.close();
        });
    });

    detailsForm.addEventListener("submit", event => {
        event.preventDefault();
        const previous = profile;
        profile = {
            ...profile,
            fullName: document.getElementById("profileFullName").value.trim(),
            location: document.getElementById("profileLocation").value.trim(),
            email: document.getElementById("profileEmail").value.trim(),
            phone: document.getElementById("profilePhone").value.trim(),
            linkedIn: document.getElementById("profileLinkedIn").value.trim(),
            website: document.getElementById("profileWebsite").value.trim(),
            title: document.getElementById("profileTitle").value.trim(),
            yearsExperience: document.getElementById("profileYearsExperience").value,
            specialties: document.getElementById("profileSpecialties").value.trim(),
            interests: document.getElementById("profileInterests").value.trim(),
            summary: document.getElementById("profileSummary").value.trim(),
            photo: draftPhoto
        };
        if (!persistProfile()) {
            profile = previous;
            setStatus(document.getElementById("profileDetailsStatus"), "Não foi possível guardar os dados. Verifica o espaço disponível neste navegador.");
            return;
        }
        detailsDialog.close();
        renderProfile();
    });

    photoInput.addEventListener("change", async event => {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        setStatus(document.getElementById("profileDetailsStatus"), "");
        try {
            draftPhoto = await resizePhoto(file);
            setImageState(
                document.getElementById("profileDialogPhoto"),
                document.getElementById("profileDialogPhotoPlaceholder"),
                draftPhoto
            );
        } catch (error) {
            setStatus(document.getElementById("profileDetailsStatus"), error.message);
            photoInput.value = "";
        }
    });

    document.getElementById("removeProfilePhoto").addEventListener("click", () => {
        draftPhoto = "";
        photoInput.value = "";
        setImageState(
            document.getElementById("profileDialogPhoto"),
            document.getElementById("profileDialogPhotoPlaceholder"),
            ""
        );
    });

    entryForm.addEventListener("submit", event => {
        event.preventDefault();
        if (!activeEntry) return;
        const { collection, index } = activeEntry;
        const entry = collectEntryFields();
        const previous = index === null ? null : profile[collection][index];
        if (collection === "projects") {
            const linkedActionId = activeEntry.planActionId || previous?.planActionId;
            if (linkedActionId) entry.planActionId = linkedActionId;
        }
        if (index === null) profile[collection].push(entry);
        else profile[collection][index] = entry;

        if (!persistProfile()) {
            if (index === null) profile[collection].pop();
            else profile[collection][index] = previous;
            setStatus(document.getElementById("profileEntryStatus"), "Não foi possível guardar este registo no armazenamento local.");
            return;
        }
        entryDialog.close();
        activeEntry = null;
        renderProfile();
    });

    sectionOptions.addEventListener("change", renderCvPreview);
    document.querySelectorAll('input[name="cvTemplate"]').forEach(input => {
        input.addEventListener("change", renderCvPreview);
    });
    document.getElementById("cvLanguage").addEventListener("change", renderCvPreview);
    document.getElementById("cvIncludePhoto").addEventListener("change", renderCvPreview);
    document.getElementById("printCvButton").addEventListener("click", printCv);

    document.querySelectorAll(".nav-item").forEach(button => {
        button.addEventListener("click", () => {
            if (button.dataset.page === "perfil") renderProfile();
        });
    });
    window.addEventListener("storage", event => {
        if (event.key === "careeros_skills" || event.key === "careeros_objectives" || event.key === "careeros_actions") {
            renderProfile();
        }
    });

    // Permite que a aba Formação registe uma formação como concluída
    // e a adicione automaticamente às certificações do CV.
    window.addProfileCertification = function (training) {
        if (!training || !training.title) return false;
        const entry = {
            name: training.title,
            provider: training.provider || "",
            completionDate: new Date().toISOString().slice(0, 7),
            url: safeExternalUrl(training.url) || ""
        };
        profile.certifications.push(entry);
        if (!persistProfile()) {
            profile.certifications.pop();
            return false;
        }
        renderProfile();
        return true;
    };

    renderProfile();
})();
