/* La edición web calcula la receta con enteros para conservar el reparto decimal. */
(() => {
    const nombres = { equilibrada: "Equilibrada", acidez: "Más acidez", dulzor: "Más dulzor" };
    const nombresCuerpo = { ligero: "Cuerpo ligero", medio: "", intenso: "Cuerpo intenso" };
    const finales = { ligero: 2, medio: 3, intenso: 4 };
    const intervalos = {
        estandar: [45, 45],
        "bloom-largo": [45, 30],
        "bloom-30": [30, 30],
    };
    const metodos = {
        v60: "Hario V60",
        suiren: "Hario Suiren",
        chemex: "Chemex",
        "origami-conico": "Origami · filtro cónico",
        "origami-plano": "Origami · filtro plano",
        kalita: "Kalita · filtro trapezoidal",
        "kalita-wave": "Kalita Wave",
        melitta: "Melitta",
        vandola: "Vandola",
        april: "April Dripper",
        "solo-dripper": "Solo Dripper",
        ufo: "UFO Dripper",
        graycano: "Graycano",
        orea: "OREA",
        "fellow-stagg": "Fellow Stagg",
        clever: "Clever · válvula abierta",
        switch: "Hario Switch · válvula abierta",
        otro: "Otro método de goteo",
    };
    const potencia = (n) => 10n ** BigInt(n);

    function mostrar(unidades, decimales) {
        if (decimales <= 0) return String(unidades * potencia(-decimales));
        const digitos = String(unidades).padStart(decimales + 1, "0");
        const fraccion = digitos.slice(-decimales).replace(/0+$/, "");
        return digitos.slice(0, -decimales) + (fraccion ? "," + fraccion : "");
    }

    function decimal(entrada, campo) {
        const error = (mensaje) => { throw { campo, mensaje }; };
        const texto = String(entrada ?? "").trim();
        if (!texto) error(campo === "cafe" ? "Escribe la cantidad de café en gramos." : "Escribe el número después de 1:.");
        if (texto.length > 32) error("Usa como máximo 32 caracteres.");
        const partes = /^([+-]?)(\d*)(?:[.,](\d*))?(?:[eE]([+-]?\d+))?$/.exec(texto);
        if (!partes || !(partes[2] || partes[3])) error("Escribe un número finito, por ejemplo 16 o 16,5.");
        const [, signo, entero, fraccion = "", exponente = "0"] = partes;
        const coeficiente = BigInt(entero + fraccion);
        if (signo === "-" || coeficiente === 0n) error("El número debe ser mayor que cero.");
        const escala = fraccion.length - Number(exponente);
        const orden = String(coeficiente).length - escala - 1;
        if (orden < -12 || orden > 12 || (orden === 12 && coeficiente !== potencia(escala + 12))) {
            error("Usa un valor entre 0,000000000001 y 1000000000000.");
        }
        return { coeficiente, escala };
    }

    function sugerirMolienda(ratio) {
        // Distribuye la escala visual entre 1:13 y 1:17 para cubrir más ratios de filtrado.
        const limite = Math.max(13, Math.min(17, Number(ratio.replace(",", "."))));
        const micras = limite <= 15 ? 1200 - (limite - 13) * 100 : 1000 - (limite - 15) * 150;
        const tamaño = Math.round(micras / 50) * 50;
        const textura = tamaño >= 1150 ? "Gruesa" : tamaño >= 1050 ? "Media a gruesa"
            : tamaño >= 800 ? "Media" : "Media a fina";
        // El C40 publica 18–35 clics para filtrado. Esta es una guía de partida de Comffee.
        const centroC40 = Math.round(30 - (limite - 13) * 2.5);
        return { textura, micras: tamaño, c40: `${centroC40 - 2}–${centroC40 + 2}` };
    }

    function calcular({ revision, cafe, ratio, variante, cuerpo, metodo, intervalo = "estandar" }) {
        try {
            const dosis = decimal(cafe, "cafe");
            const proporcion = decimal(ratio, "ratio");
            if (!Object.hasOwn(nombres, variante)) throw { campo: "variante", mensaje: "Elige una receta disponible." };
            if (!Object.hasOwn(finales, cuerpo)) throw { campo: "cuerpo", mensaje: "Elige un cuerpo disponible." };
            if (!Object.hasOwn(intervalos, intervalo)) throw { campo: "intervalo", mensaje: "Elige un intervalo disponible." };
            const [bloom, siguientes] = intervalos[intervalo];

            // Cada peso representa una fracción del total con denominador 60.
            const primero = { equilibrada: 12, acidez: 14, dulzor: 10 }[variante];
            const pesos = [primero, 24 - primero, ...Array(finales[cuerpo]).fill(36 / finales[cuerpo])];
            const producto = dosis.coeficiente * proporcion.coeficiente;
            const escala = dosis.escala + proporcion.escala;
            let decimales = 2;
            const minimo = BigInt(Math.min(...pesos));
            while (producto * minimo * potencia(Math.max(0, decimales - escala)) < 60n * potencia(Math.max(0, escala - decimales))) {
                decimales += 1;
            }

            const numerador = producto * potencia(Math.max(0, decimales - escala));
            const divisor = 60n * potencia(Math.max(0, escala - decimales));
            const totalFraccion = numerador * 60n;
            const total = (totalFraccion + divisor / 2n) / divisor;
            const cuotas = pesos.map((peso) => numerador * BigInt(peso));
            const partes = cuotas.map((cuota) => cuota / divisor);
            const sobrantes = Number(total - partes.reduce((suma, parte) => suma + parte, 0n));
            const orden = cuotas.map((cuota, i) => ({ i, resto: cuota % divisor }));
            orden.sort((a, b) => a.resto === b.resto ? a.i - b.i : a.resto > b.resto ? -1 : 1);
            for (const { i } of orden.slice(0, sobrantes)) partes[i] += 1n;

            let marca = 0n;
            const acumulados = partes.map((parte) => {
                marca += parte;
                return mostrar(marca, decimales);
            });
            const vertidos = partes.map((parte) => mostrar(parte, decimales));
            const perfil = variante === "equilibrada" && cuerpo !== "medio"
                ? nombresCuerpo[cuerpo]
                : [nombres[variante], nombresCuerpo[cuerpo].toLowerCase()].filter(Boolean).join(" · ");
            const tiempos = vertidos.map((_, i) => i === 0 ? 0 : bloom + (i - 1) * siguientes);
            const notaIntervalo = bloom === siguientes
                ? `${bloom} s entre los inicios de los vertidos.`
                : `${bloom} s del bloom al segundo vertido y ${siguientes} s entre los demás inicios.`;
            const datos = {
                revision, variante: perfil, metodo: Object.hasOwn(metodos, metodo) ? metodos[metodo] : "V60",
                cafe: mostrar(dosis.coeficiente, dosis.escala), ratio: mostrar(proporcion.coeficiente, proporcion.escala),
                total: mostrar(total, decimales), vertidos, acumulados, tiempos, notaIntervalo,
            };
            datos.molienda = sugerirMolienda(datos.ratio);
            datos.texto = [
                `Comffee · ${datos.metodo} · ${perfil}`,
                `Café: ${datos.cafe} g | Proporción: 1:${datos.ratio} | Agua: ${datos.total} g`,
                `Molienda sugerida: ${datos.molienda.textura.toLowerCase()} (≈ ${datos.molienda.micras} µm)`,
                notaIntervalo,
                ...vertidos.map((parte, i) => {
                    const segundos = datos.tiempos[i];
                    const inicio = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, "0")}`;
                    return `${inicio} · Añade ${parte} g · Meta ${acumulados[i]} g`;
                }),
            ].join("\n");
            return datos;
        } catch (error) {
            if (!error.campo) throw error;
            return { revision, error };
        }
    }

    if (typeof module !== "undefined" && module.exports) {
        module.exports = calcular;
        return;
    }
    const form = document.querySelector("[data-receta-form]");
    recetaUI.actualizarOpciones(form.elements.metodo, Object.entries(metodos).map(([valor, titulo]) => new Option(titulo, valor)));
    form.addEventListener("input", recetaUI.editar);
    form.addEventListener("click", recetaUI.ajustar);
    form.addEventListener("change", recetaUI.preferencias);
    form.addEventListener("submit", (evento) => recetaUI.enviar(evento, (valores) => {
        recetaUI.recibir(calcular(valores));
    }));
    recetaUI.inicializar();
})();

