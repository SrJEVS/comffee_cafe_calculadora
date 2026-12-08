"""Cálculo independiente de la consola y la interfaz web."""

import re
from dataclasses import dataclass, replace
from decimal import Decimal, InvalidOperation, ROUND_DOWN, ROUND_HALF_UP, localcontext
from enum import StrEnum
from itertools import accumulate

PRECISION_INTERNA = 96
TOLERANCIA_ML = Decimal(0)  # La aritmética decimal es exacta en el rango aceptado.
PATRON_NUMERO = re.compile(r"[+-]?(?:[0-9]+(?:[.,][0-9]*)?|[.,][0-9]+)(?:[eE][+-]?[0-9]+)?")


class Variante(StrEnum):
    EQUILIBRADA = "equilibrada"
    ACIDEZ = "acidez"
    DULZOR = "dulzor"
    CUERPO_LIGERO = "cuerpo_ligero"
    CUERPO_INTENSO = "cuerpo_intenso"
    ACIDEZ_LIGERO = "acidez_ligero"
    ACIDEZ_INTENSO = "acidez_intenso"
    DULZOR_LIGERO = "dulzor_ligero"
    DULZOR_INTENSO = "dulzor_intenso"
    ORIGINAL = "original"
    MEJORADA = "mejorada"

    @property
    def nombre(self) -> str:
        return {
            Variante.EQUILIBRADA: "Equilibrada", Variante.ACIDEZ: "Más acidez",
            Variante.DULZOR: "Más dulzor", Variante.CUERPO_LIGERO: "Cuerpo ligero",
            Variante.CUERPO_INTENSO: "Cuerpo intenso",
            Variante.ACIDEZ_LIGERO: "Más acidez · cuerpo ligero",
            Variante.ACIDEZ_INTENSO: "Más acidez · cuerpo intenso",
            Variante.DULZOR_LIGERO: "Más dulzor · cuerpo ligero",
            Variante.DULZOR_INTENSO: "Más dulzor · cuerpo intenso",
            Variante.ORIGINAL: "Original", Variante.MEJORADA: "Mejorada",
        }[self]

    @property
    def descripcion(self) -> str:
        return {
            Variante.EQUILIBRADA: "Cinco vertidos iguales: 60 + 60 + 60 + 60 + 60 g con la receta base.",
            Variante.ACIDEZ: "Primer vertido más grande (70 + 50 g); mantiene el 40 % inicial.",
            Variante.DULZOR: "Segundo vertido más grande (50 + 70 g); mantiene el 40 % inicial.",
            Variante.CUERPO_LIGERO: "Dos vertidos en el 60 % final: una taza más ligera.",
            Variante.CUERPO_INTENSO: "Cuatro vertidos en el 60 % final: una taza más intensa.",
            Variante.ACIDEZ_LIGERO: "Primer vertido más grande y dos vertidos finales.",
            Variante.ACIDEZ_INTENSO: "Primer vertido más grande y cuatro vertidos finales.",
            Variante.DULZOR_LIGERO: "Segundo vertido más grande y dos vertidos finales.",
            Variante.DULZOR_INTENSO: "Segundo vertido más grande y cuatro vertidos finales.",
            Variante.ORIGINAL: "Reparte el 40 % en los dos primeros vertidos y el 60 % en los dos últimos.",
            Variante.MEJORADA: "Usa al menos el doble de la dosis en el primer vertido. El segundo añade 40 ml más que el primero.",
        }[self]


class ErrorReceta(ValueError):
    def __init__(self, campo: str, mensaje: str):
        super().__init__(mensaje)
        self.campo = campo


@dataclass(frozen=True)
class Receta:
    cafe: Decimal
    ratio: Decimal
    variante: Variante
    agua_total: Decimal
    vertidos: tuple[Decimal, ...]

    @property
    def acumulados(self) -> tuple[Decimal, ...]:
        with localcontext() as contexto:
            contexto.prec = PRECISION_INTERNA
            return tuple(accumulate(self.vertidos))

    @property
    def tiempos(self) -> tuple[int, ...]:
        """Segundos desde el inicio de cada vertido; guía ajustable al drenaje real."""
        return tuple(indice * 45 for indice in range(len(self.vertidos)))

    def texto(self) -> str:
        lineas = [
            f"Receta de café · {self.variante.nombre}",
            f"Café: {formatear(self.cafe)} g | Proporción: 1:{formatear(self.ratio)}",
            f"Agua total: {formatear(self.agua_total)} ml",
        ]
        for paso, (cantidad, acumulado, segundo) in enumerate(
            zip(self.vertidos, self.acumulados, self.tiempos, strict=True), 1
        ):
            lineas.append(
                f"{paso}. {segundo // 60}:{segundo % 60:02d} · Añade {formatear(cantidad)} ml · La báscula debe marcar {formatear(acumulado)} g"
            )
        return "\n".join(lineas)


def numero_positivo(valor: object, campo: str) -> Decimal:
    try:
        texto = "" if valor is None else str(valor).strip()
    except ValueError as error:
        raise ErrorReceta(campo, "Escribe un número dentro del rango admitido.") from error
    if not texto:
        mensaje = "Escribe la cantidad de café en gramos." if campo == "cafe" else "Escribe el número después de 1:."
        raise ErrorReceta(campo, mensaje)
    if len(texto) > 32:
        raise ErrorReceta(campo, "Usa como máximo 32 caracteres.")
    if not PATRON_NUMERO.fullmatch(texto):
        raise ErrorReceta(campo, "Escribe un número finito, por ejemplo 16 o 16,5.")
    try:
        numero = Decimal(texto.replace(",", "."))
    except InvalidOperation as error:
        raise ErrorReceta(campo, "Escribe un número dentro del rango admitido.") from error
    if numero <= 0:
        raise ErrorReceta(campo, "El número debe ser mayor que cero.")
    if not Decimal("1e-12") <= numero <= Decimal("1e12"):
        raise ErrorReceta(campo, "Usa un valor entre 0,000000000001 y 1000000000000.")
    return numero


def calcular_receta(cafe: object, ratio: object = 16, variante: Variante | str = Variante.ORIGINAL,
                   cuerpo: str | None = None) -> Receta:
    dosis = numero_positivo(cafe, "cafe")
    proporcion = numero_positivo(ratio, "ratio")
    try:
        variante = Variante(variante)
    except ValueError as error:
        raise ErrorReceta("variante", "Elige una receta disponible.") from error
    if cuerpo is not None:
        perfiles = {
            (Variante.EQUILIBRADA, "medio"): Variante.EQUILIBRADA,
            (Variante.EQUILIBRADA, "ligero"): Variante.CUERPO_LIGERO,
            (Variante.EQUILIBRADA, "intenso"): Variante.CUERPO_INTENSO,
            (Variante.ACIDEZ, "medio"): Variante.ACIDEZ,
            (Variante.ACIDEZ, "ligero"): Variante.ACIDEZ_LIGERO,
            (Variante.ACIDEZ, "intenso"): Variante.ACIDEZ_INTENSO,
            (Variante.DULZOR, "medio"): Variante.DULZOR,
            (Variante.DULZOR, "ligero"): Variante.DULZOR_LIGERO,
            (Variante.DULZOR, "intenso"): Variante.DULZOR_INTENSO,
        }
        try:
            variante = perfiles[(variante, cuerpo)]
        except (KeyError, TypeError) as error:
            raise ErrorReceta("cuerpo", "Elige una combinación de sabor y cuerpo disponible.") from error

    with localcontext() as contexto:
        contexto.prec = PRECISION_INTERNA
        total = dosis * proporcion
        quinto = total * Decimal("0.2")
        if variante in (Variante.EQUILIBRADA, Variante.ACIDEZ, Variante.DULZOR,
                        Variante.CUERPO_LIGERO, Variante.CUERPO_INTENSO,
                        Variante.ACIDEZ_LIGERO, Variante.ACIDEZ_INTENSO,
                        Variante.DULZOR_LIGERO, Variante.DULZOR_INTENSO):
            inicio = total * Decimal("0.4")
            ajuste = total / Decimal(30)  # 10 g con 300 g: 70/50 o 50/70.
            primero = quinto + (ajuste if variante in (Variante.ACIDEZ, Variante.ACIDEZ_LIGERO,
                                                       Variante.ACIDEZ_INTENSO) else
                                -ajuste if variante in (Variante.DULZOR, Variante.DULZOR_LIGERO,
                                                       Variante.DULZOR_INTENSO) else Decimal(0))
            finales = (2 if variante in (Variante.CUERPO_LIGERO, Variante.ACIDEZ_LIGERO,
                                         Variante.DULZOR_LIGERO) else
                       4 if variante in (Variante.CUERPO_INTENSO, Variante.ACIDEZ_INTENSO,
                                         Variante.DULZOR_INTENSO) else 3)
            vertidos = (primero, inicio - primero) + (total * Decimal("0.6") / finales,) * finales
            mensaje = "La combinación no permite vertidos positivos. Ajusta la proporción."
        elif variante == Variante.ORIGINAL:
            mitad_final = total * Decimal("0.3")
            vertidos = (quinto - 20, quinto + 20, mitad_final, mitad_final)
            mensaje = "La variante Original necesita más de 100 ml. Aumenta el café o la proporción."
        else:
            primero = max(dosis * 2, quinto - 20)
            segundo = primero + 40
            mitad_final = (total - primero - segundo) / 2
            vertidos = (primero, segundo, mitad_final, mitad_final)
            mensaje = "La variante Mejorada se queda sin agua para los últimos vertidos. Aumenta la proporción."
        if any(cantidad <= 0 for cantidad in vertidos):
            raise ErrorReceta("ratio", mensaje)

        receta = Receta(dosis, proporcion, variante, total, vertidos)
        if abs(receta.acumulados[-1] - total) > TOLERANCIA_ML:
            raise ArithmeticError("La suma de los vertidos difiere del agua total.")
        return receta


def preparar_presentacion(receta: Receta) -> Receta:
    """Redondea el total y reparte las unidades sobrantes por restos mayores."""
    with localcontext() as contexto:
        contexto.prec = PRECISION_INTERNA
        exponente = min(-2, min(receta.vertidos).adjusted())
        unidad = Decimal(1).scaleb(exponente)
        total_visible = receta.agua_total.quantize(unidad, rounding=ROUND_HALF_UP)
        vertidos = [cantidad.quantize(unidad, rounding=ROUND_DOWN) for cantidad in receta.vertidos]
        orden = sorted(
            range(len(vertidos)), key=lambda indice: receta.vertidos[indice] - vertidos[indice], reverse=True,
        )
        sobrantes = int((total_visible - sum(vertidos)) / unidad)
        for indice in orden[:sobrantes]:
            vertidos[indice] += unidad
        return replace(receta, agua_total=total_visible, vertidos=tuple(vertidos))


def formatear(numero: Decimal) -> str:
    entero, _, decimal = format(numero, "f").partition(".")
    decimal = decimal.rstrip("0")
    return f"{entero},{decimal}" if decimal else entero

