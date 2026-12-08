(function () {
    const storageKey = "yasa-theme";
    const root = document.documentElement;
    let savedTheme = root.dataset.theme === "dark" ? "dark" : "light";

    if (!root.hasAttribute("data-theme")) {
        try {
            const storedTheme = localStorage.getItem(storageKey);
            if (storedTheme === "light" || storedTheme === "dark") {
                savedTheme = storedTheme;
            }
        } catch (error) {
            console.warn("No se pudo leer la preferencia del tema.", error);
        }
    }

    function initializeWhatsAppContact() {
        const contactTriggers = document.querySelectorAll(".desktop-whatsapp-fixed, .sidebar-nav-quote");
        if (!contactTriggers.length) return;

        const confirmationKey = "yasa-whatsapp-confirmed-v2";
        const mustChooseCatalogDesign = document.body.classList.contains("catalog-page");
        const calculatorLink = document.getElementById("quote-whatsapp");
        const presets = {
            general: "Hola YASA Sports, quisiera cotizar uniformes personalizados para mi equipo.",
            basics: "Hola YASA Sports, quisiera cotizar la línea Básicos para mi equipo. ¿Me comparten precios y opciones?",
            pro: "Hola YASA Sports, quisiera cotizar la línea Pro para mi equipo. ¿Me comparten precios y opciones?",
            doubleFace: "Hola YASA Sports, quisiera cotizar uniformes Doble-faz para mi equipo.",
            neon: "Hola YASA Sports, quisiera cotizar uniformes con estilo Neón.",
            sublimation: "Hola YASA Sports, quisiera información sobre la sublimación de uniformes.",
            catalog: "Hola YASA Sports, quisiera consultar los diseños disponibles en el catálogo.",
            quality: "Hola YASA Sports, quisiera conocer más sobre la calidad y las pruebas de sus uniformes.",
            order: "Hola YASA Sports, quisiera consultar el estado de mi pedido.",
            news: "Hola YASA Sports, quisiera conocer las novedades y nuevos diseños disponibles.",
            process: "Hola YASA Sports, quisiera conocer los pasos y tiempos para producir un pedido de uniformes."
        };

        function includeWebsiteSource(message) {
            const websiteSource = "Hola, YASA SPORTS. Llego desde su página web.";
            const cleanedMessage = message.trim();
            const sourcePrefix = websiteSource + "\n\n";
            if (cleanedMessage.indexOf(sourcePrefix) === 0) return cleanedMessage;

            const request = cleanedMessage.replace(/^Hola YASA Sports(?:,|\.)\s*/i, "");
            return websiteSource + "\n\n" + request;
        }

        function readMessage(link) {
            if (!link || !link.href) return "";
            return new URL(link.href, document.baseURI).searchParams.get("text") || "";
        }

        function currentSection() {
            const catalogItems = Array.from(document.querySelectorAll("main.page .catalog-item"));
            const isAtPageEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
            if (catalogItems.length && isAtPageEnd) {
                for (let index = catalogItems.length - 1; index >= 0; index -= 1) {
                    const rect = catalogItems[index].getBoundingClientRect();
                    if (rect.bottom > 0 && rect.top < window.innerHeight) return catalogItems[index];
                }
            }

            const candidates = Array.from(document.querySelectorAll(
                "main.page > section, main.page .catalog-item, main.page .home-stat, " +
                "main.page .home-service-card, main.page .news-card"
            ));
            const viewportCenter = window.innerHeight * 0.48;
            let current = null;
            let bestScore = Infinity;

            const visibleCandidates = candidates.map(function (element) {
                const rect = element.getBoundingClientRect();
                return { element: element, rect: rect };
            }).filter(function (candidate) {
                return candidate.rect.bottom > 0 && candidate.rect.top < window.innerHeight;
            });
            const specificCandidates = visibleCandidates.filter(function (candidate) {
                return !visibleCandidates.some(function (other) {
                    return candidate.element !== other.element && candidate.element.contains(other.element);
                });
            });

            specificCandidates.forEach(function (candidate) {
                const element = candidate.element;
                const rect = candidate.rect;

                const visibleTop = Math.max(0, rect.top);
                const visibleBottom = Math.min(window.innerHeight, rect.bottom);
                const visibleCenter = (visibleTop + visibleBottom) / 2;
                const score = Math.abs(visibleCenter - viewportCenter) + Math.min(rect.height, 2000) * .0005;

                if (score < bestScore) {
                    current = element;
                    bestScore = score;
                }
            });

            return current;
        }

        function messageForLine(line) {
            const normalizedLine = (line || "").toLowerCase();
            if (normalizedLine.indexOf("básic") !== -1) return presets.basics;
            if (normalizedLine.indexOf("pro") !== -1) return presets.pro;
            if (normalizedLine.indexOf("doble") !== -1) return presets.doubleFace;
            if (normalizedLine.indexOf("neón") !== -1) return presets.neon;
            if (normalizedLine.indexOf("sublim") !== -1) return presets.sublimation;
            return presets.general;
        }

        function suggestedMessage() {
            if (calculatorLink) return readMessage(calculatorLink) || presets.general;

            const section = currentSection();
            if (!section) return presets.general;

            if (section.matches(".catalog-card")) return presets.catalog;
            if (section.matches(".home-stats, .home-services")) return presets.general;

            const catalogItem = section.closest(".catalog-item");
            if (catalogItem) return presets.catalog;

            if (section.matches(".home-stat")) {
                const heading = section.querySelector("strong");
                const benefit = heading ? heading.textContent.trim().toLowerCase() : "";
                if (benefit.indexOf("neón") !== -1) return presets.neon;
                if (benefit.indexOf("2 en 1") !== -1) return presets.doubleFace;
                if (benefit.indexOf("$0") !== -1) {
                    return "Hola YASA Sports, quisiera información sobre el diseño personalizado sin costo adicional.";
                }
                return presets.general;
            }

            if (section.matches(".home-service-card")) {
                const heading = section.querySelector("h3");
                return messageForLine(heading ? heading.textContent : "");
            }

            if (section.matches(".home-comparator")) {
                const activeOption = section.querySelector(".comparator-option.active");
                return messageForLine(activeOption ? activeOption.dataset.line : "");
            }

            if (section.matches(".home-hero") || section.matches(".home-contact")) {
                return presets.general;
            }

            if (section.matches(".home-process")) {
                return presets.process;
            }

            if (section.matches(".home-social")) return presets.quality;

            const sectionMessage = readMessage(
                section.matches(".btn-whatsapp")
                    ? section
                    : section.querySelector(".btn-whatsapp:not(.product-whatsapp-fixed)")
            );
            if (sectionMessage) return sectionMessage;

            const pageMessage = readMessage(document.querySelector(".btn-whatsapp:not(.product-whatsapp-fixed)"));
            return pageMessage || presets.general;
        }

        const options = [
            { value: "context", label: "Sugerencia para esta sección" },
            {
                label: "Cotización",
                options: [
                    { value: "calculator", label: "Calculadora — valores y anticipo" },
                    { value: "general", label: "Cotización general — precios y opciones" }
                ]
            },
            {
                label: "Uniformes",
                options: [
                    { value: "basics", label: "Básicos — cómodo y funcional" },
                    { value: "pro", label: "Pro — acabado premium" },
                    { value: "doubleFace", label: "Doble-faz — dos estilos en una prenda" },
                    { value: "neon", label: "Neón — impresión en tonos disponibles" }
                ]
            },
            {
                label: "Catálogo",
                options: [
                    { value: "catalog", label: "Consultar todos los diseños" }
                ].concat(Array.from({ length: 71 }, function (_, index) {
                    const designCode = String(index + 1).padStart(3, "0");
                    return {
                        value: "catalogDesign-" + designCode,
                        label: "Diseño " + designCode
                    };
                }))
            },
            {
                label: "Información y pedidos",
                options: [
                    { value: "sublimation", label: "Sublimación — impresión personalizada" },
                    { value: "quality", label: "Calidad — materiales y acabados" },
                    { value: "news", label: "Novedades — nuevos diseños" },
                    { value: "process", label: "Proceso — aprobación, producción y entrega" },
                    { value: "order", label: "Pedido — consultar estado" }
                ]
            }
        ];

        const dialog = document.createElement("dialog");
        dialog.className = "whatsapp-message-dialog";
        dialog.setAttribute("aria-labelledby", "whatsapp-dialog-title");
        dialog.innerHTML =
            '<div class="whatsapp-dialog-content">' +
                '<button class="whatsapp-dialog-close" type="button" aria-label="Cerrar">×</button>' +
                '<span class="home-eyebrow">CONTACTO YASA SPORTS</span>' +
                '<h2 id="whatsapp-dialog-title">¿Te sirve este mensaje?</h2>' +
                '<p>Revisa la sugerencia para esta página o elige otro motivo.</p>' +
                '<label class="whatsapp-dialog-label" for="whatsapp-message-preview">Mensaje sugerido</label>' +
                '<textarea class="whatsapp-message-preview" id="whatsapp-message-preview" rows="5" readonly aria-live="polite"></textarea>' +
                '<span class="whatsapp-dialog-label">Si prefieres otro mensaje, elige una sección</span>' +
                '<div class="whatsapp-message-picker">' +
                    '<button class="whatsapp-message-picker-toggle" id="whatsapp-message-picker-toggle" type="button" aria-expanded="false" aria-controls="whatsapp-message-picker-menu">' +
                        '<span id="whatsapp-message-picker-label">Sugerencia para esta sección</span>' +
                    '</button>' +
                    '<div class="whatsapp-message-picker-menu" id="whatsapp-message-picker-menu" hidden></div>' +
                '</div>' +
                '<label class="whatsapp-dialog-remember">' +
                    '<input id="whatsapp-remember-choice" type="checkbox">' +
                    '<span>No volver a preguntar; usar la sugerencia de cada página en adelante.</span>' +
                '</label>' +
                '<p class="whatsapp-dialog-note">WhatsApp se abrirá con el texto listo. Podrás revisarlo y editarlo antes de enviarlo.</p>' +
                '<div class="whatsapp-dialog-actions">' +
                    '<a class="btn-yellow" id="whatsapp-message-send" href="#" target="_blank" rel="noopener noreferrer">SÍ, ABRIR WHATSAPP</a>' +
                    '<button class="whatsapp-dialog-cancel" type="button">Cancelar</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(dialog);

        const preview = dialog.querySelector("#whatsapp-message-preview");
        const choicePicker = dialog.querySelector(".whatsapp-message-picker");
        const choiceToggle = dialog.querySelector("#whatsapp-message-picker-toggle");
        const choiceLabel = dialog.querySelector("#whatsapp-message-picker-label");
        const choiceMenu = dialog.querySelector("#whatsapp-message-picker-menu");
        const sendLink = dialog.querySelector("#whatsapp-message-send");
        const rememberChoice = dialog.querySelector("#whatsapp-remember-choice");
        if (mustChooseCatalogDesign) {
            rememberChoice.closest(".whatsapp-dialog-remember").hidden = true;
        }
        let selectedValue = "context";

        function createMessageOption(option) {
            const button = document.createElement("button");
            button.className = "whatsapp-message-picker-option";
            button.type = "button";
            button.dataset.messageValue = option.value;
            button.textContent = option.label;
            return button;
        }

        options.forEach(function (option) {
            if (option.options) {
                const group = document.createElement("details");
                group.className = "whatsapp-message-picker-group";
                const summary = document.createElement("summary");
                summary.textContent = option.label;
                const groupOptions = document.createElement("div");
                groupOptions.className = "whatsapp-message-picker-options";
                option.options.forEach(function (groupOption) {
                    groupOptions.appendChild(createMessageOption(groupOption));
                });
                group.appendChild(summary);
                group.appendChild(groupOptions);
                choiceMenu.appendChild(group);
            } else {
                choiceMenu.appendChild(createMessageOption(option));
            }
        });

        function closeMessagePicker() {
            choiceMenu.hidden = true;
            choiceToggle.setAttribute("aria-expanded", "false");
            choiceMenu.querySelectorAll("details").forEach(function (group) {
                group.open = false;
            });
        }

        function selectMessageOption(option) {
            selectedValue = option.dataset.messageValue;
            choiceLabel.textContent = option.textContent.trim();
            closeMessagePicker();
            updateMessagePreview();
            choiceToggle.focus();
        }

        choiceToggle.addEventListener("click", function () {
            const isOpen = choiceToggle.getAttribute("aria-expanded") === "true";
            choiceToggle.setAttribute("aria-expanded", String(!isOpen));
            choiceMenu.hidden = isOpen;
        });

        choiceMenu.addEventListener("click", function (event) {
            const option = event.target.closest("[data-message-value]");
            if (option) selectMessageOption(option);
        });

        function handlePickerEscape(event) {
            if (event.key !== "Escape" || choiceMenu.hidden) return;
            event.preventDefault();
            event.stopPropagation();
            closeMessagePicker();
            choiceToggle.focus();
        }

        choiceToggle.addEventListener("keydown", handlePickerEscape);
        choiceMenu.addEventListener("keydown", handlePickerEscape);

        function selectedChoice() {
            if (selectedValue === "context") {
                return { action: "whatsapp", message: includeWebsiteSource(suggestedMessage()) };
            }

            if (selectedValue === "calculator") {
                const calculatorMessage = readMessage(calculatorLink);
                if (calculatorMessage) return { action: "whatsapp", message: includeWebsiteSource(calculatorMessage) };
                return {
                    action: "calculator",
                    message: "Abre la calculadora para elegir la línea, cantidad y destino; allí verás el valor y el mensaje completo antes de enviarlo."
                };
            }

            if (selectedValue.indexOf("catalogDesign-") === 0) {
                const designCode = selectedValue.slice("catalogDesign-".length);
                return {
                    action: "whatsapp",
                    message: includeWebsiteSource("Hola YASA Sports, me interesa el diseño " + designCode + " del catálogo. Quisiera cotizarlo.")
                };
            }

            return { action: "whatsapp", message: includeWebsiteSource(presets[selectedValue]) };
        }

        function updateMessagePreview() {
            const selected = selectedChoice();
            preview.value = selected.message;

            if (selected.action === "calculator") {
                sendLink.href = "cotizacion.html";
                sendLink.target = "_self";
                sendLink.removeAttribute("rel");
                sendLink.textContent = "ABRIR CALCULADORA";
                return;
            }

            sendLink.href = "https://wa.me/573238382435/?text=" + encodeURIComponent(selected.message);
            sendLink.target = "_blank";
            sendLink.rel = "noopener noreferrer";
            sendLink.textContent = "SÍ, ABRIR WHATSAPP";
        }

        updateMessagePreview();

        function confirmationWasSaved() {
            try {
                return localStorage.getItem(confirmationKey) === "yes";
            } catch (error) {
                console.warn("No se pudo leer la preferencia de confirmación de WhatsApp.", error);
                return false;
            }
        }

        sendLink.addEventListener("click", function () {
            if (rememberChoice.checked) {
                try {
                    localStorage.setItem(confirmationKey, "yes");
                } catch (error) {
                    console.warn("No se pudo guardar la preferencia de confirmación de WhatsApp.", error);
                }
            }
            dialog.close();
        });

        dialog.querySelector(".whatsapp-dialog-close").addEventListener("click", function () {
            dialog.close();
        });
        dialog.querySelector(".whatsapp-dialog-cancel").addEventListener("click", function () {
            dialog.close();
        });
        dialog.addEventListener("keydown", function (event) {
            if (event.key !== "Escape") return;
            event.preventDefault();
            dialog.close();
        });
        dialog.addEventListener("click", function (event) {
            if (event.target === dialog) dialog.close();
            else if (!choicePicker.contains(event.target)) closeMessagePicker();
        });

        contactTriggers.forEach(function (contactTrigger) {
            contactTrigger.addEventListener("click", function (event) {
                if (confirmationWasSaved() && !mustChooseCatalogDesign) {
                    contactTrigger.href = "https://wa.me/573238382435/?text=" + encodeURIComponent(includeWebsiteSource(suggestedMessage()));
                    return;
                }

                event.preventDefault();
                selectedValue = "context";
                choiceLabel.textContent = "Sugerencia para esta sección";
                closeMessagePicker();
                rememberChoice.checked = false;
                updateMessagePreview();
                if (typeof dialog.showModal === "function") {
                    dialog.showModal();
                }
            });
        });
    }

    function initializeQuoteAttention() {
        const callouts = document.querySelectorAll(".subtle-quote-cta");
        const quoteButtons = document.querySelectorAll(".desktop-whatsapp-fixed, .sidebar-nav-quote");
        if (!callouts.length || !quoteButtons.length || !("IntersectionObserver" in window)) return;

        const observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                quoteButtons.forEach(function (button) {
                    if (entry.isIntersecting) {
                        button.classList.add("quote-attention");
                    } else {
                        button.classList.remove("quote-attention");
                    }
                });
            });
        }, { threshold: 0.35 });

        callouts.forEach(function (callout) {
            observer.observe(callout);
        });
    }

    root.dataset.theme = savedTheme;

    document.addEventListener("DOMContentLoaded", function () {
        const toggle = document.getElementById("theme-toggle");

        if (toggle) {
            function updateToggle(theme) {
                const isDark = theme === "dark";
                toggle.setAttribute("aria-pressed", String(isDark));
                toggle.textContent = isDark ? "☀️ Modo claro" : "🌙 Modo oscuro";
            }

            updateToggle(root.dataset.theme);

            toggle.addEventListener("click", function () {
                const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
                root.dataset.theme = nextTheme;
                updateToggle(nextTheme);

                try {
                    localStorage.setItem(storageKey, nextTheme);
                } catch (error) {
                    console.warn("No se pudo guardar la preferencia del tema.", error);
                }
            });
        }

        initializeWhatsAppContact();
        initializeQuoteAttention();
    });
})();
