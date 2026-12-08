import subprocess
import sys
import unittest
from decimal import Decimal, localcontext
from pathlib import Path

from calculadoraRatio import calcular_ratio_mejorado, calcular_ratio_tetsu
from recetas import PRECISION_INTERNA, ErrorReceta, Variante, calcular_receta, preparar_presentacion


class PruebasReceta(unittest.TestCase):
    def test_sabor_y_cuerpo_se_combinan_independientemente(self):
        primeros = {
            Variante.EQUILIBRADA: (60, 60),
            Variante.ACIDEZ: (70, 50),
            Variante.DULZOR: (50, 70),
        }
        finales = {
            "ligero": (90, 90),
            "medio": (60, 60, 60),
            "intenso": (45, 45, 45, 45),
        }
        for sabor, apertura in primeros.items():
            for cuerpo, cierre in finales.items():
                with self.subTest(sabor=sabor, cuerpo=cuerpo):
                    receta = calcular_receta(20, 15, sabor, cuerpo)
                    self.assertEqual(receta.vertidos, apertura + cierre)
                    self.assertEqual(receta.acumulados[1], 120)
                    self.assertEqual(receta.acumulados[-1], 300)
                    self.assertEqual(len(receta.tiempos), len(receta.vertidos))
                    vista = preparar_presentacion(calcular_receta("17,3", "15.725", sabor, cuerpo))
                    self.assertEqual(sum(vista.vertidos), vista.agua_total)

    def test_cuerpo_desconocido_no_se_acepta(self):
        with self.assertRaises(ErrorReceta) as error:
            calcular_receta(20, 15, Variante.DULZOR, "otro")
        self.assertEqual(error.exception.campo, "cuerpo")

    def test_perfiles_46_con_20_gramos_y_300_de_agua(self):
        casos = {
            Variante.EQUILIBRADA: (60, 60, 60, 60, 60),
            Variante.ACIDEZ: (70, 50, 60, 60, 60),
            Variante.DULZOR: (50, 70, 60, 60, 60),
            Variante.CUERPO_LIGERO: (60, 60, 90, 90),
            Variante.CUERPO_INTENSO: (60, 60, 45, 45, 45, 45),
        }
        for variante, esperado in casos.items():
            with self.subTest(variante=variante):
                receta = calcular_receta(20, 15, variante)
                self.assertEqual(receta.vertidos, esperado)
                self.assertEqual(receta.acumulados[-1], 300)
                self.assertEqual(receta.acumulados[1], 120)
                self.assertEqual(receta.tiempos, tuple(range(0, len(esperado) * 45, 45)))

    def test_original(self):
        receta = calcular_receta(20, 16, Variante.ORIGINAL)
        self.assertEqual(receta.agua_total, 320)
        self.assertEqual(receta.vertidos, (44, 84, 96, 96))
        self.assertEqual(receta.acumulados, (44, 128, 224, 320))

    def test_mejorada(self):
        receta = calcular_receta(20, 16, Variante.MEJORADA)
        self.assertEqual(receta.agua_total, 320)
        self.assertEqual(receta.vertidos, (44, 84, 96, 96))
        self.assertEqual(receta.acumulados, (44, 128, 224, 320))

    def test_las_variantes_difieren_cuando_elige_el_doble_de_la_dosis(self):
        original = calcular_receta(15, 15, Variante.ORIGINAL)
        mejorada = calcular_receta(15, 15, Variante.MEJORADA)
        self.assertEqual(original.vertidos, (25, 65, Decimal("67.5"), Decimal("67.5")))
        self.assertEqual(mejorada.vertidos, (30, 70, Decimal("62.5"), Decimal("62.5")))

    def test_mejorada_aplica_el_minimo_o_el_valor_original(self):
        self.assertEqual(calcular_receta(20, 12, Variante.MEJORADA).vertidos[0], 40)
        self.assertEqual(calcular_receta(50, 16, Variante.MEJORADA).vertidos[0], 140)

    def test_entrada_invalida_en_ambos_campos(self):
        for valor in ("", "   ", None, "café", "1:16", "1,2.3", "1_000", 0, -5,
                      float("nan"), float("inf"), "NaN", "-Infinity", True, "1e-13", "1e13"):
            for campo in ("cafe", "ratio"):
                with self.subTest(valor=valor, campo=campo), self.assertRaises(ErrorReceta) as error:
                    calcular_receta(valor if campo == "cafe" else 20,
                                    valor if campo == "ratio" else 16)
                self.assertEqual(error.exception.campo, campo)

    def test_variante_desconocida(self):
        with self.assertRaises(ErrorReceta) as error:
            calcular_receta(20, 16, "otra")
        self.assertEqual(error.exception.campo, "variante")

    def test_vertidos_cero_o_negativos(self):
        casos = ((10, 10, Variante.ORIGINAL), (10, 9, Variante.ORIGINAL),
                 (20, 6, Variante.MEJORADA), (20, 5, Variante.MEJORADA))
        for cafe, ratio, variante in casos:
            with self.subTest(cafe=cafe, ratio=ratio, variante=variante), self.assertRaises(ErrorReceta):
                calcular_receta(cafe, ratio, variante)

    def test_decimales_acumulados_y_redondeo(self):
        for variante in Variante:
            with self.subTest(variante=variante), localcontext() as contexto:
                contexto.prec = PRECISION_INTERNA
                receta = calcular_receta("17,3", "15.725", variante)
                vista = preparar_presentacion(receta)
                self.assertEqual(receta.agua_total, Decimal("272.0425"))
                self.assertEqual(vista.agua_total, Decimal("272.04"))
                self.assertEqual(sum(vista.vertidos), vista.agua_total)
                for datos in (receta, vista):
                    acumulado = Decimal(0)
                    for cantidad, marca in zip(datos.vertidos, datos.acumulados, strict=True):
                        self.assertGreater(cantidad, 0)
                        acumulado += cantidad
                        self.assertEqual(acumulado, marca)
                    self.assertEqual(acumulado, datos.agua_total)
                self.assertIn("272,04 ml", vista.texto())

    def test_precision_adaptativa_mantiene_vertidos_positivos(self):
        vista = preparar_presentacion(calcular_receta("10", "10.0001"))
        self.assertEqual(vista.vertidos[0], Decimal("0.0002"))
        self.assertEqual(sum(vista.vertidos), vista.agua_total)

    def test_redondea_mitad_hacia_arriba_y_desempata_en_orden(self):
        vista = preparar_presentacion(calcular_receta(20, "16.00025"))
        self.assertEqual(vista.agua_total, Decimal("320.01"))
        self.assertEqual(vista.vertidos, (44, 84, Decimal("96.01"), 96))

    def test_api_de_consola_conserva_las_claves_y_el_ratio_predeterminado(self):
        esperado = {
            "Café (g)": 20,
            "Agua total (ml)": 320,
            "Vertidos": {"1er vertido": 44, "2do vertido": 84, "3er vertido": 96, "4to vertido": 96},
        }
        self.assertEqual(calcular_ratio_tetsu(20), esperado)
        self.assertEqual(calcular_ratio_mejorado(20), esperado)

    def test_importacion_silenciosa(self):
        raiz = Path(__file__).resolve().parents[1]
        proceso = subprocess.run(
            [sys.executable, "-c", "import recetas; import calculadoraRatio"],
            cwd=raiz, stdin=subprocess.DEVNULL, capture_output=True, text=True, timeout=5,
        )
        self.assertEqual(proceso.returncode, 0, proceso.stderr)
        self.assertEqual(proceso.stdout, "")
        self.assertEqual(proceso.stderr, "")


if __name__ == "__main__":
    unittest.main()

