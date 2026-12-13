/* Estado de esta pestaña. El cálculo de la receta vive en recetas.js. */
window.recetaUI = (() => {
    const buscar = (selector) => document.querySelector(selector);
    let revision = 0;
    let temporizador;
    let recalculo;
    let demoraCarga;
    let enfocarResultado = false;
    let textoReceta = "";
    let recetaActual = null;
    let reloj = null;
    let cuentaHasta = null;
    let inicio = 0;
    let transcurrido = 0;
    let desfaseGuia = 0;
    let pausado = false;
    let pasoAnterior = -1;
    let sesionActiva = false;
    let ajustesReceta = {};
    let guardadas = [];
    const temaDelSistema = window.matchMedia("(prefers-color-scheme: dark)");
    const drenajeMinimo = 30;
    const drenajeMaximo = 50;
    const movimientoReducido = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hora = (segundos) => `${Math.floor(segundos / 60)}:${String(Math.floor(segundos % 60)).padStart(2, "0")}`;

    function mostrarPantalla(pantalla, titulo) {
        const espacio = buscar("[data-stage]");
        espacio.dataset.stage = pantalla;
        buscar("[data-brew]").hidden = pantalla !== "brew";
        buscar("[data-finish]").hidden = pantalla !== "finish";
        document.getElementById(titulo).focus();
    }

    function configurar() {
        if (sesionActiva && !window.confirm("¿Salir de la preparación actual?")) return;
        detenerPreparacion();
        mostrarPantalla("config", "config-title");
    }

    function verPasos() {
        if (cuentaHasta !== null) detenerPreparacion();
        mostrarPantalla("review", "recipe-title");
    }

    function actualizarOpciones(selector, opciones) {
        if (CSS.supports("appearance", "base-select") && CSS.supports("selector(::picker(select))")) {
            const lista = document.createElement("div");
            lista.className = "select-options";
            lista.append(...opciones);
            selector.replaceChildren(lista);
        } else {
            selector.replaceChildren(...opciones);
        }
    }

    function cargarGuardadas() {
        const lista = buscar("[data-saved]");
        const opciones = [lista.options[0], ...guardadas.map((receta, i) => new Option(receta.nombre, i))];
        actualizarOpciones(lista, opciones);
        buscar("[data-saved-wrap]").hidden = guardadas.length === 0;
    }

    function inicializar() {
        try {
            const tema = localStorage.getItem("pausa-tema") || "system";
            if (tema === "light" || tema === "dark") document.documentElement.dataset.theme = tema;
            const datos = JSON.parse(localStorage.getItem("pausa-recetas") || "[]");
            if (Array.isArray(datos)) guardadas = datos;
        } catch { /* La sesión sigue disponible si el navegador bloquea el almacenamiento. */ }
        actualizarInterruptor();
        temaDelSistema.addEventListener("change", actualizarInterruptor);
        buscar("[data-theme-toggle]").addEventListener("click", alternarTema);
        cargarGuardadas();
        buscar("[data-receta-form]").requestSubmit();
    }

    function actualizarInterruptor() {
        const tema = document.documentElement.dataset.theme;
        const oscuro = tema === "dark" || (!tema && temaDelSistema.matches);
        buscar("[data-theme-toggle]").setAttribute("aria-checked", String(oscuro));
    }

    function alternarTema() {
        const oscuro = buscar("[data-theme-toggle]").getAttribute("aria-checked") === "true";
        const tema = oscuro ? "light" : "dark";
        document.documentElement.dataset.theme = tema;
        actualizarInterruptor();
        try { localStorage.setItem("pausa-tema", tema); } catch { /* Tema de esta sesión. */ }
    }

    function preferencias(evento) {
        if (evento.target.matches("[name=metodo]")) programarRecalculo();
        if (!evento.target.matches("[data-saved]") || evento.target.value === "") return;
        const { ajustes } = guardadas[Number(evento.target.value)];
        const form = buscar("[data-receta-form]");
        for (const campo of ["cafe", "ratio", "metodo", "variante", "cuerpo"]) {
            form.elements[campo].value = ajustes[campo];
        }
        form.elements.intervalo.value = ajustes.intervalo ?? "estandar";
        form.requestSubmit();
    }

    function ajustar(evento) {
        const boton = evento.target.closest("[data-step]");
        if (!boton) return;
        const [campo, paso] = boton.dataset.step.split(":");
        const entrada = document.getElementById(campo);
        const base = Number(entrada.value.trim().replace(",", "."));
        const siguiente = (Number.isFinite(base) && base > 0 ? base : Number(entrada.defaultValue)) + Number(paso);
        if (siguiente <= 0) return;
        entrada.value = String(Number(siguiente.toPrecision(12)));
        entrada.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function mostrarValor(elemento, nuevo, animar = true) {
        const anterior = elemento.dataset.valorActual ?? elemento.textContent;
        if (animar && anterior === nuevo && !movimientoReducido()) return;
        elemento.dataset.valorActual = nuevo;
        if (!animar || movimientoReducido() || !anterior) {
            elemento.textContent = nuevo;
            return;
        }

        elemento.replaceChildren();
        const contenido = document.createElement("span");
        contenido.className = "rolling-value";
        contenido.setAttribute("aria-hidden", "true");
        let vueltas = 0;
        if (anterior.length === nuevo.length) {
            for (let indice = 0; indice < nuevo.length; indice += 1) {
                const actual = nuevo[indice];
                const previo = anterior[indice];
                if (/^[0-9]$/.test(actual) && /^[0-9]$/.test(previo) && actual !== previo) {
                    const ventana = document.createElement("span");
                    ventana.className = "digit-window";
                    const rueda = document.createElement("span");
                    rueda.className = "digit-track";
                    rueda.style.animationDelay = `${Math.min(vueltas, 5) * 45}ms`;
                    vueltas += 1;
                    for (const digito of [previo, actual]) {
                        const linea = document.createElement("span");
                        linea.textContent = digito;
                        rueda.append(linea);
                    }
                    ventana.append(rueda);
                    contenido.append(ventana);
                } else {
                    contenido.append(document.createTextNode(actual));
                }
            }
        } else {
            const ventana = document.createElement("span");
            ventana.className = "digit-window digit-window-wide";
            const rueda = document.createElement("span");
            rueda.className = "digit-track";
            for (const valor of [anterior, nuevo]) {
                const linea = document.createElement("span");
                linea.textContent = valor;
                rueda.append(linea);
            }
            ventana.append(rueda);
            contenido.append(ventana);
            vueltas = 1;
        }
        if (!vueltas) {
            elemento.textContent = nuevo;
            return;
        }
        const lectura = document.createElement("span");
        lectura.className = "sr-only";
        lectura.textContent = nuevo;
        contenido.addEventListener("animationend", (evento) => {
            if (evento.animationName !== "digit-roll") return;
            vueltas -= 1;
            if (vueltas === 0 && contenido.parentNode === elemento) {
                elemento.textContent = nuevo;
            }
        });
        elemento.append(contenido, lectura);
    }

    function detenerPreparacion() {
        clearInterval(reloj);
        reloj = null;
        cuentaHasta = null;
        sesionActiva = false;
        const espacio = buscar("[data-stage]");
        delete espacio.dataset.session;
        espacio.style.removeProperty("--stage-progress");
        transcurrido = 0;
        desfaseGuia = 0;
        pausado = false;
        pasoAnterior = -1;
        buscar("[data-brew]").hidden = true;
        buscar("[data-start-label]").textContent = "Iniciar preparación";
        buscar("[data-brew-announcement]").textContent = "";
        buscar("[data-pour-rows] [aria-current]")?.removeAttribute("aria-current");
    }

    function bloquearAcciones(bloqueadas) {
        buscar("[data-start]").disabled = bloqueadas;
        buscar("[data-copy]").disabled = bloqueadas;
    }

    function quitarErrores() {
        document.querySelectorAll(".field-error").forEach((mensaje) => {
            mensaje.hidden = true;
            mensaje.textContent = "";
        });
        buscar("[data-receta-form]").querySelectorAll("[aria-invalid]").forEach((campo) => {
            campo.removeAttribute("aria-invalid");
        });
    }

    function esperando(pendiente) {
        const boton = buscar("[data-calcular]");
        boton.setAttribute("aria-disabled", String(pendiente));
        clearTimeout(demoraCarga);
        buscar(".recipe").classList.remove("is-loading");
        if (pendiente) {
            demoraCarga = setTimeout(() => buscar(".recipe").classList.add("is-loading"), 450);
        }
        clearTimeout(temporizador);
    }

    function editar(evento) {
        if (!evento.target.matches("input")) return;
        programarRecalculo();
    }

    function programarRecalculo() {
        revision += 1;
        clearTimeout(recalculo);
        esperando(false);
        quitarErrores();
        detenerPreparacion();
        bloquearAcciones(true);
        buscar("[data-copy-status]").textContent = "";
        buscar("[data-form-message]").textContent = "";
        recalculo = setTimeout(() => buscar("[data-receta-form]").requestSubmit(), 250);
    }

    function enviar(evento, emitir) {
        evento.preventDefault();
        if (buscar("[data-calcular]").getAttribute("aria-disabled") === "true") return;
        clearTimeout(recalculo);
        enfocarResultado = Boolean(evento.submitter);
        revision += 1;
        quitarErrores();
        if (!buscar("[data-brew]").hidden) detenerPreparacion();
        bloquearAcciones(true);
        buscar("[data-form-message]").textContent = "";
        esperando(true);
        temporizador = setTimeout(() => {
            revision += 1;
            esperando(false);
            buscar("[data-form-message]").textContent = "No se pudo obtener la receta. Intenta calcular de nuevo.";
        }, 8000);
        ajustesReceta = Object.fromEntries(new FormData(evento.currentTarget));
        emitir({ ...ajustesReceta, revision });
    }

    function recibir(datos) {
        if (datos.revision !== revision) return;
        esperando(false);
        if (datos.error) {
            const { campo, mensaje } = datos.error;
            const aviso = document.getElementById("error-" + campo);
            const entradas = buscar("[data-receta-form]").elements;
            const controles = ["variante", "cuerpo", "intervalo"].includes(campo)
                ? Array.from(entradas[campo]) : [entradas[campo]];
            aviso.textContent = mensaje;
            if (campo === "ratio") {
                buscar("[data-grind-value]").textContent = "Ingresa un ratio válido.";
                buscar("[data-grind-clicks]").textContent = "";
            }
            aviso.hidden = false;
            controles.forEach((control) => control.setAttribute("aria-invalid", "true"));
            buscar("[data-form-message]").textContent = buscar("[data-resultado]").hidden
                ? mensaje : `${mensaje} Se muestra la última receta válida.`;
            if (enfocarResultado) controles[0].focus();
            return;
        }
        buscar("[data-form-message]").textContent = "";
        const habiaResultado = !buscar("[data-resultado]").hidden;
        for (const clave of ["total", "cafe", "ratio", "variante", "metodo"]) {
            const valor = clave === "cafe" ? datos.cafe + " g"
                : clave === "ratio" ? "1:" + datos.ratio : datos[clave];
            const destino = buscar("[data-" + clave + "]");
            if (clave === "variante" || clave === "metodo") {
                if (destino.textContent !== valor && habiaResultado) {
                    destino.classList.remove("label-refresh");
                    void destino.offsetWidth;
                    destino.classList.add("label-refresh");
                }
                destino.textContent = valor;
            } else {
                mostrarValor(destino, valor, habiaResultado);
            }
        }
        const cuerpo = buscar("[data-pour-rows]");
        datos.vertidos.forEach((cantidad, indice) => {
            let fila = cuerpo.children[indice];
            if (!fila) {
                fila = document.createElement("tr");
                const paso = document.createElement("th");
                paso.scope = "row";
                const titulo = document.createElement("span");
                titulo.textContent = indice === 0 ? "01 · Bloom" : String(indice + 1).padStart(2, "0") + " · Vertido";
                const cantidad = document.createElement("small");
                paso.append(titulo, cantidad);
                fila.append(paso, document.createElement("td"), document.createElement("td"));
                cuerpo.append(fila);
            }
            mostrarValor(fila.children[0].lastElementChild, "Añade " + cantidad + " g", habiaResultado);
            mostrarValor(fila.children[1], hora(datos.tiempos[indice]), habiaResultado);
            mostrarValor(fila.children[2], datos.acumulados[indice] + " g", habiaResultado);
        });
        while (cuerpo.children.length > datos.vertidos.length) cuerpo.lastElementChild.remove();
        buscar("[data-intervalo]").textContent = datos.notaIntervalo;
        recetaActual = datos;
        textoReceta = datos.texto;
        const { textura, micras, c40 } = datos.molienda;
        buscar("[data-grind-value]").textContent = `${textura} · ≈ ${micras} µm`;
        buscar("[data-grind-clicks]").textContent = `Comandante C40 estándar: ${c40} clics desde cero, como referencia.`;
        const notaMetodo = buscar("#method-note");
        notaMetodo.hidden = !["clever", "switch"].includes(ajustesReceta.metodo);
        notaMetodo.textContent = notaMetodo.hidden
            ? "" : "Mantén la válvula abierta durante la preparación para usarlo por goteo.";
        buscar("[data-preview]").textContent = datos.total;
        buscar("[data-empty]").hidden = true;
        const resultado = buscar("[data-resultado]");
        resultado.hidden = false;
        bloquearAcciones(false);
        if (enfocarResultado) verPasos();
        buscar("[data-recipe-status]").textContent =
            `Receta ${datos.variante} calculada. ${datos.total} mililitros en ${datos.vertidos.length} vertidos. ${datos.notaIntervalo}`;
    }

    function actualizarPreparacion() {
        if (!recetaActual) return;
        const reales = tiempoReal();
        const segundos = reales + desfaseGuia;
        const tiempos = recetaActual.tiempos;
        const indice = tiempos.reduce((actual, tiempo, i) => segundos >= tiempo ? i : actual, -1);
        const ultimo = tiempos.length - 1;
        buscar("[data-brew-clock]").textContent = hora(reales);
        if (indice !== pasoAnterior) {
            pasoAnterior = indice;
            buscar("[data-brew-target]").textContent = recetaActual.acumulados[indice] + " g";
            buscar("[data-brew-instruction]").textContent = `Añade ${recetaActual.vertidos[indice]} g en este vertido`;
            buscar("[data-brew-announcement]").textContent =
                `Vertido ${indice + 1}: añade ${recetaActual.vertidos[indice]} g hasta ${recetaActual.acumulados[indice]} g.`
                + (indice === ultimo - 1 ? " El siguiente es el último vertido." : "");
            const centro = buscar(".brew-center");
            centro.classList.remove("pour-change");
            void centro.offsetWidth;
            centro.classList.add("pour-change");
            [...buscar("[data-pour-rows]").rows].forEach((fila, i) => {
                if (i === indice) fila.setAttribute("aria-current", "step");
                else fila.removeAttribute("aria-current");
            });
        }
        buscar("[data-brew-progress]").textContent =
            `${indice === ultimo ? "Último vertido" : `Vertido ${indice + 1} de ${tiempos.length}`}${pausado ? " · En pausa" : ""}`;
        const proximo = indice + 1;
        buscar("[data-brew-advance]").hidden = indice === ultimo;
        const intervalo = indice === ultimo ? drenajeMaximo : tiempos[proximo] - tiempos[indice];
        const progreso = Math.min(1, (segundos - tiempos[indice]) / intervalo);
        buscar("[data-stage]").style.setProperty("--stage-progress", progreso);
        const aviso = indice >= ultimo - 1;
        buscar("[data-brew-next-card]").classList.toggle("is-last", aviso);
        buscar("[data-brew-cue]").textContent = indice === ultimo - 1 ? "El siguiente es el último vertido"
            : indice === ultimo ? "Drenaje final" : "";
        buscar("[data-brew-next]").textContent = indice < ultimo
            ? `${aviso ? "Empieza" : "Siguiente vertido"} en ${hora(Math.ceil(tiempos[proximo] - segundos))} · meta ${recetaActual.acumulados[proximo]} g`
            : "Pulsa Terminar cuando haya drenado el café.";
        const drenaje = buscar("[data-brew-drain]");
        drenaje.hidden = indice !== ultimo;
        drenaje.textContent = indice === ultimo
            ? `Drenaje estimado: ${drenajeMinimo}–${drenajeMaximo} s desde el inicio de este vertido.` : "";
    }

    function vistaDeCuenta(activa) {
        buscar("[data-brew-ready]").hidden = !activa;
        buscar(".brew-center").hidden = activa;
        buscar(".brew-controls").hidden = activa;
        buscar("[data-brew]").setAttribute("aria-labelledby", activa ? "brew-ready-title" : "brew-title");
    }

    function actualizarCuenta() {
        const ahora = performance.now();
        if (ahora < cuentaHasta) {
            const numero = String(Math.ceil((cuentaHasta - ahora) / 1000));
            const marcador = buscar("[data-brew-countdown]");
            if (marcador.textContent !== numero) marcador.textContent = numero;
            return;
        }
        inicio = cuentaHasta;
        cuentaHasta = null;
        vistaDeCuenta(false);
        actualizarPreparacion();
        document.getElementById("brew-title").focus();
    }

    function iniciar() {
        if (!recetaActual || buscar("[data-start]").disabled) return;
        if (sesionActiva) {
            mostrarPantalla("brew", cuentaHasta === null ? "brew-title" : "brew-ready-title");
            return;
        }
        sesionActiva = true;
        buscar("[data-stage]").dataset.session = "active";
        clearInterval(reloj);
        transcurrido = 0;
        desfaseGuia = 0;
        pausado = false;
        pasoAnterior = -1;
        cuentaHasta = performance.now() + 3000;
        buscar("[data-brew-meta]").textContent = `${recetaActual.metodo} · 1:${recetaActual.ratio}`;
        buscar("[data-brew-pause]").textContent = "Pausar";
        buscar("[data-start-label]").textContent = "Volver a la preparación";
        vistaDeCuenta(true);
        buscar("[data-brew-countdown]").textContent = "3";
        buscar("[data-brew-announcement]").textContent = "La preparación comienza en tres segundos.";
        mostrarPantalla("brew", "brew-ready-title");
        reloj = setInterval(() => {
            if (cuentaHasta === null) actualizarPreparacion();
            else actualizarCuenta();
        }, 50);
    }

    function pausar() {
        if (cuentaHasta !== null || !recetaActual || (!reloj && !pausado)) return;
        if (pausado) {
            pausado = false;
            inicio = performance.now();
            reloj = setInterval(actualizarPreparacion, 100);
            buscar("[data-brew-pause]").textContent = "Pausar";
            actualizarPreparacion();
            buscar("[data-brew-announcement]").textContent = "Preparación reanudada.";
        } else {
            transcurrido += (performance.now() - inicio) / 1000;
            clearInterval(reloj);
            reloj = null;
            pausado = true;
            buscar("[data-brew-pause]").textContent = "Continuar";
            actualizarPreparacion();
            buscar("[data-brew-announcement]").textContent = "Preparación en pausa.";
        }
    }

    function tiempoReal() {
        return transcurrido + (reloj && !pausado ? (performance.now() - inicio) / 1000 : 0);
    }

    function avanzar() {
        if (!sesionActiva || cuentaHasta !== null || !window.confirm("¿Quieres pasar al siguiente vertido?")) return;
        const reales = tiempoReal();
        const siguiente = recetaActual.tiempos.find((tiempo) => tiempo > reales + desfaseGuia);
        if (siguiente === undefined) return;
        desfaseGuia = siguiente - reales;
        actualizarPreparacion();
    }

    function terminar() {
        if (!sesionActiva) return;
        if (cuentaHasta !== null) {
            verPasos();
            return;
        }
        const duracion = tiempoReal();
        const anticipado = duracion + desfaseGuia < recetaActual.tiempos.at(-1);
        if (anticipado && !window.confirm("Aún quedan vertidos. ¿Quieres terminar la sesión?")) return;
        const detalle = buscar("[data-finish-details]");
        detalle.replaceChildren();
        const datos = [
            ["Método", recetaActual.metodo], ["Café", recetaActual.cafe + " g"],
            ["Agua planificada", recetaActual.total + " g"], ["Ratio", "1:" + recetaActual.ratio],
            ["Vertidos planificados", recetaActual.vertidos.length], ["Tiempo de sesión", hora(duracion)],
        ];
        for (const [nombre, valor] of datos) {
            const fila = document.createElement("div");
            const etiqueta = document.createElement("dt");
            const contenido = document.createElement("dd");
            etiqueta.textContent = nombre;
            contenido.textContent = valor;
            fila.append(etiqueta, contenido);
            detalle.append(fila);
        }
        const ajustada = desfaseGuia > 0;
        detenerPreparacion();
        document.getElementById("finish-title").textContent = anticipado ? "Sesión terminada." : "Tu café está listo.";
        buscar("[data-finish-note]").textContent = [
            anticipado ? "Terminaste antes del último vertido programado." : "",
            ajustada ? "Se ajustaron los tiempos durante la preparación." : "",
        ].filter(Boolean).join(" ") || "Un momento para disfrutarlo.";
        buscar("[data-save-status]").textContent = "";
        mostrarPantalla("finish", "finish-title");
    }

    function guardar() {
        const nombre = window.prompt("Nombre de la receta", `${recetaActual.metodo} · ${recetaActual.cafe} g · 1:${recetaActual.ratio}`)?.trim();
        if (!nombre) return;
        const nuevas = [...guardadas.filter((receta) => receta.nombre !== nombre), { nombre, ajustes: ajustesReceta }];
        try {
            localStorage.setItem("pausa-recetas", JSON.stringify(nuevas));
            guardadas = nuevas;
            cargarGuardadas();
            buscar("[data-save-status]").textContent = "Receta guardada en este dispositivo.";
        } catch {
            buscar("[data-save-status]").textContent = "No se pudo guardar la receta en este dispositivo.";
        }
    }

    function restaurar() {
        revision += 1;
        clearTimeout(recalculo);
        esperando(false);
        const formulario = buscar("[data-receta-form]");
        formulario.reset();
        quitarErrores();
        detenerPreparacion();
        bloquearAcciones(true);
        formulario.elements.cafe.focus();
        recalculo = setTimeout(() => formulario.requestSubmit(), 0);
    }

    async function copiar() {
        if (!textoReceta || buscar("[data-copy]").disabled) return;
        const solicitud = revision;
        const estado = buscar("[data-copy-status]");
        estado.textContent = "";
        try {
            await navigator.clipboard.writeText(textoReceta);
            if (solicitud === revision) estado.textContent = "Receta copiada.";
        } catch {
            if (solicitud === revision) {
                estado.textContent = "No se pudo copiar. Puedes seleccionar el texto de la receta y copiarlo manualmente.";
            }
        }
    }

    return { editar, enviar, recibir, restaurar, copiar, iniciar, pausar, avanzar, terminar, guardar,
        configurar, verPasos, ajustar, preferencias, inicializar, actualizarOpciones };
})();

