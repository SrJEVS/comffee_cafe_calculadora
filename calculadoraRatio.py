"""Entrada de consola y funciones originales de la calculadora."""

from recetas import ErrorReceta, Receta, Variante, calcular_receta, preparar_presentacion

NOMBRES_VERTIDOS = ("1er vertido", "2do vertido", "3er vertido", "4to vertido")


def formato_original(receta: Receta) -> dict:
    return {
        "Café (g)": float(receta.cafe),
        "Agua total (ml)": float(receta.agua_total),
        "Vertidos": dict(zip(NOMBRES_VERTIDOS, map(float, receta.vertidos), strict=True)),
    }


def calcular_ratio_tetsu(cafe_gramos, ratio=16):
    return formato_original(calcular_receta(cafe_gramos, ratio, Variante.ORIGINAL))


def calcular_ratio_mejorado(cafe_gramos, ratio=16):
    return formato_original(calcular_receta(cafe_gramos, ratio, Variante.MEJORADA))


def main() -> int:
    try:
        cafe = input("Cantidad de café (g): ")
        ratio = input("Proporción café-agua (ejemplo: 16 para 1:16): ")
        modo = input("Variante (1 = Original, 2 = Mejorada): ").strip()
        opciones = {"1": Variante.ORIGINAL, "2": Variante.MEJORADA}
        if modo not in opciones:
            print("Opción no válida. Selecciona 1 o 2.")
            return 2
        receta = calcular_receta(cafe, ratio, opciones[modo])
    except ErrorReceta as error:
        print(f"Error: {error}")
        return 2
    except (EOFError, KeyboardInterrupt):
        print("\nCálculo cancelado.")
        return 1

    print()
    print(preparar_presentacion(receta).texto())
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

