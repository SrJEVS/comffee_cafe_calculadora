# Comffee · Café filtrado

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

Elige tu dripper, ajusta los gramos y el ratio, y pulsa **Ver receta**. La guía 4:6 conserva el mismo programa para todos los métodos. Para Clever o Hario Switch, usa la válvula abierta. El interruptor de apariencia sigue el tema del sistema hasta que eliges uno y conserva tu elección en este navegador.

La molienda sugerida amplía la escala visual entre 1:13 y 1:17. Como punto de partida, 1:13 es gruesa (≈ 1200 µm), 1:14 es media a gruesa (≈ 1100 µm), 1:15 y 1:16 son medias (≈ 1000 y 850 µm) y 1:17 es media a fina (≈ 700 µm). Los ratios intermedios se interpolan y los valores fuera de la escala conservan la sugerencia del extremo más cercano. Los clics orientativos del Comandante C40 estándar usan como referencia [el rango de filtrado del fabricante](https://comandantegrinder.com/pages/faq). Ajusta según el sabor y el drenaje.

Pulsa **Iniciar preparación** para ver una cuenta regresiva de tres segundos antes de que empiece el reloj. El anillo, el nivel del fondo y la barra de la fila activa representan el mismo avance de la etapa. Puedes pausar, revisar los pasos o avanzar manualmente. El penúltimo paso avisa que viene el último vertido. El último muestra una estimación de drenaje de 30–50 segundos desde su inicio. Pulsa **Terminar** cuando haya drenado el café. El resumen permite repetir la preparación o guardar la receta con nombre en este navegador.

En **Balance y cuerpo → Tiempo entre vertidos**, elige **Estándar** (45 s entre inicios), **Bloom largo** (45 s hasta el segundo vertido y luego 30 s) o **Bloom de 30 s** (30 s entre inicios). La selección se guarda con la receta. Las recetas guardadas antes de este ajuste usan Estándar.

Al cambiar café, ratio, balance, cuerpo o tiempo entre vertidos, la receta se recalcula automáticamente tras 250 ms sin más cambios. La receta anterior queda visible mientras llega el resultado. Si el cálculo tarda más de 450 ms, aparece un indicador de carga sobre la tarjeta. Con movimiento reducido activado, las transiciones se omiten. Si un valor es inválido, permanece visible la última receta válida y las acciones de preparación y copia se desactivan hasta corregirlo.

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

En **Settings → Pages**, selecciona **Deploy from a branch**, rama **main** y carpeta **/docs**. Guarda la configuración. GitHub publica el sitio en [srjevs.github.io/comffee_cafe_calculadora/](https://srjevs.github.io/comffee_cafe_calculadora/) cuando termina el despliegue. Los cambios posteriores en `main` se publican automáticamente.

Referencia del método: [entrevista y receta de Tetsu Kasuya](https://jp.kurasu.kyoto/en/blogs/kurasu-journal/2016-world-brewers-cup-champion-tetsu-kasuya).

Jekyll usa la revisión del despliegue para versionar el CSS, JavaScript y el icono. En local, `python app.py` genera la versión a partir del contenido de esos archivos. Las URL de los recursos se actualizan automáticamente sin editar `docs/index.html`.
