# Pausa · Café filtrado

Aplicación web para calcular vertidos de café filtrado y acompañar la preparación con un temporizador. La receta inicial es **20 g de café, 300 ml de agua, 1:15**. Puedes cambiar la dosis o la proporción; los volúmenes se escalan con el agua total.

## Recetas

Elige el balance de sabor y el cuerpo de forma independiente. Los dos primeros vertidos siempre suman el 40 % del agua. El 60 % restante se distribuye en dos, tres o cuatro vertidos según el cuerpo elegido. Hay nueve combinaciones posibles.

| Perfil | Vertidos con 300 ml | Metas acumuladas |
| --- | --- | --- |
| Equilibrada | 60 + 60 + 60 + 60 + 60 | 60, 120, 180, 240, 300 g |
| Más acidez | 70 + 50 + 60 + 60 + 60 | 70, 120, 180, 240, 300 g |
| Más dulzor | 50 + 70 + 60 + 60 + 60 | 50, 120, 180, 240, 300 g |
| Cuerpo ligero | 60 + 60 + 90 + 90 | 60, 120, 210, 300 g |
| Cuerpo intenso | 60 + 60 + 45 + 45 + 45 + 45 | 60, 120, 165, 210, 255, 300 g |
| Acidez + ligero | 70 + 50 + 90 + 90 | 70, 120, 210, 300 g |
| Acidez + intenso | 70 + 50 + 45 + 45 + 45 + 45 | 70, 120, 165, 210, 255, 300 g |
| Dulzor + ligero | 50 + 70 + 90 + 90 | 50, 120, 210, 300 g |
| Dulzor + intenso | 50 + 70 + 45 + 45 + 45 + 45 | 50, 120, 165, 210, 255, 300 g |

Las variaciones de sabor describen la intención del método 4:6, no garantizan el mismo resultado con cada café. Molienda, filtro, temperatura, agitación y drenaje también influyen. Las funciones antiguas de `calculadoraRatio.py` conservan sus fórmulas y ratio 1:16 originales.

## Preparación guiada

Elige V60, Chemex u Otro, ajusta los gramos y el ratio, y pulsa **Ver receta**. El método identifica tu receta. Los tiempos se basan en el mismo método 4:6 para las tres opciones. En la vista previa puedes ajustar el balance y el cuerpo, y alternar entre apariencia clara, oscura o del sistema.

Pulsa **Iniciar preparación** para ver la meta acumulada, la cantidad que debes añadir y el tiempo hasta el siguiente vertido. El anillo y el nivel del fondo representan el tiempo de la etapa. Puedes pausar, revisar los pasos o avanzar manualmente. Tras el último vertido, pulsa **Terminar** cuando haya drenado el café. El resumen permite repetir la preparación o guardar la receta con nombre en este navegador.

Al cambiar café, ratio, balance o cuerpo, la receta se recalcula automáticamente tras 250 ms sin más cambios. La receta anterior queda visible mientras llega el resultado. Si el cálculo tarda más de 450 ms, aparece un indicador de carga sobre la tarjeta. Con movimiento reducido activado, las transiciones se omiten. Si un valor es inválido, permanece visible la última receta válida y las acciones de preparación y copia se desactivan hasta corregirlo.

El tiempo es una referencia: si el agua no ha drenado lo suficiente, pausa y reanuda al verter. La preparación real no se mide automáticamente.

## Ejecutar

Con Python 3.11 o posterior:

```powershell
python app.py
```

Abre http://127.0.0.1:8080. Para las pruebas de cálculo:

```powershell
python -m unittest discover -s tests -v
```

`docs/` contiene la aplicación web completa. `docs/recetas.js` calcula la receta en el navegador y `docs/app.js` y `docs/app.css` controlan la guía y el diseño. `app.py` sirve los mismos archivos en local. `recetas.py` y `calculadoraRatio.py` contienen la edición de Python.

## GitHub Pages

En **Settings → Pages**, selecciona **Deploy from a branch**, rama **main** y carpeta **/docs**. Guarda la configuración. GitHub publica el sitio en [srjevs.github.io/calculadora_ratio_cafe](https://srjevs.github.io/calculadora_ratio_cafe/) cuando termina el despliegue. Los cambios posteriores en `main` se publican automáticamente.

Referencia del método: [entrevista y receta de Tetsu Kasuya](https://jp.kurasu.kyoto/en/blogs/kurasu-journal/2016-world-brewers-cup-champion-tetsu-kasuya).
