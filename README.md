# 📖 Filosofía Cotidiana

**Conceptos de la filosofía occidental y oriental, con su fuente, explorables por corriente, época y autor, y con el linaje de maestros y discípulos.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Pure JS](https://img.shields.io/badge/Vanilla-JS-blue.svg)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Demo Live](https://img.shields.io/badge/Demo-Live_App-orange.svg)](https://damdavidprieto.github.io/FilosofiaCotidiana/)

![Vista previa](assets/preview.png)

## ✨ Qué ofrece

- **152 conceptos** de 100 autores y 36 corrientes (Grecia, Roma, China, India, Edad Media, Moderna y Contemporánea). Cada uno incluye **autor, fuente concreta, aplicación práctica y pregunta de reflexión**.
- **Explorar por corriente, época o autor**: fichas con descripción, autores en orden cronológico y conceptos; selectores en la lista de conceptos y enlaces compartibles (`#/autor/kant`, `#/corriente/estoicismo`, `#/epoca/moderna`, `#/linaje/platon`) que funcionan con el botón «atrás».
- **Obras de cada autor**: ~230 obras principales con fecha y enlace de consulta (Google Libros; Proyecto Gutenberg para autores en dominio público). Se indica cuándo un autor no escribió (Sócrates, Buda), cuándo solo hay fragmentos (presocráticos) o cuándo sus lecciones las recogieron discípulos (Epicteto).
- **Mapa de linaje**: quién fue maestro directo (línea continua) o influencia (línea discontinua) de quién, con cadena de maestros por autor.
- **Concepto del día** (el mismo durante todo el día) y **recordatorio diario** que se añade al calendario del móvil (archivo `.ics`, sin instalar nada).
- **Detalle navegable**: pasa al concepto anterior o siguiente deslizando en el móvil, con las flechas o con el teclado, dentro de la lista filtrada.
- **Linaje en mapa (escritorio) o árbol vertical (móvil)**.
- **Lista de lectura**: marca obras como «quiero leer» o «leída» desde la ficha de cada autor.
- **19 paradojas** con su fuente real y notas cuando la atribución popular es errónea.
- **«¿Quién lo dijo?»**: juego de citas textuales (nunca ideas resumidas) con cuatro autores verosímiles (misma tradición, misma época, otra época). Usa **repetición espaciada** tipo Leitner: lo que fallas vuelve hoy; lo que aciertas, a los 1, 3, 7 y 16 días, hasta que lo dominas. Teclas 1–4 e Intro.
- **Test «¿Qué corriente va contigo?»**: 12 preguntas; la puntuación de cada corriente se normaliza por su máximo posible (ninguna sale favorecida) y el validador comprueba que todas pueden salir. Muestra afinidades, conceptos para empezar y un enlace para compartir el resultado (`#/test/estoicismo`).
- **Progreso y 13 logros**: corrientes y autores explorados (marcados con ✓), insignias con su avance y un aviso accesible al desbloquearlas.
- **Enlaces a cada capa**: `#/concepto/<id>`, `#/paradoja/<id>`, `#/jugar`, `#/test`. El botón «atrás» del móvil cierra el detalle en lugar de salir de la web.
- **«¿Ves un error?»** en cada concepto y paradoja: abre una incidencia de GitHub ya rellenada con el texto, la fuente y el enlace.
- **Bilingüe ES / PT** sin recargar la página; todo el contenido está en ambos idiomas.
- **Bitácora de reflexión** privada: los datos se guardan solo en tu navegador (`localStorage`).
- **4 paletas de color** en modo claro y oscuro, todas con contraste AA; accesible con teclado y lector de pantalla (auditado con axe-core: sin infracciones).
- Sin dependencias ni compilación: HTML + CSS + JavaScript, **sin peticiones a terceros** (las fuentes se sirven desde la propia web).

## 🔍 Criterio de fuentes (leer antes de citar)

Cada concepto es de uno de dos tipos, y la interfaz lo indica:

| Tipo | Qué es |
| --- | --- |
| **Cita** | Texto de una obra concreta (se indica pasaje o edición), **traducido por el proyecto**. |
| **Idea resumida** | Paráfrasis de una idea del autor. Nunca se entrecomilla ni se presenta como cita literal. |

En diciembre de 2026 se contrastaron 30 de las citas más delicadas con Wikiquote, Wikisource y textos canónicos; las que no pudieron localizarse literalmente se pasaron a «idea resumida» con una nota (p. ej. Schopenhauer y Alain).

Cuando una frase famosa se atribuye mal (p. ej. «solo sé que no sé nada», «somos lo que hacemos repetidamente», la «navaja de Ockham» o la tesis–antítesis–síntesis de Hegel) el concepto lleva una **nota de atribución**. Las traducciones no sustituyen a la obra original; el contenido se ha escrito a partir de fuentes y manuales de referencia, pero **no ha pasado una revisión por pares externa**. Si encuentras un error, abre una incidencia.

## 🚀 Uso

Abre `index.html` en el navegador (funciona con `file://`). Para desarrollar con un servidor local:

```bash
python3 -m http.server 8765      # y abre http://localhost:8765
```

## 📁 Estructura

```
index.html                    Marcado declarativo (data-i18n, data-view, data-action)
css/style.css                 Tokens, temas claro/oscuro, componentes
js/
  core/                       Componentes reutilizables, sin lógica de dominio
    utils.js                    Store (localStorage seguro) y esc() (escapado HTML)
    i18n.js                     Idioma, t(), I18n.pick(), data-i18n
    atlas.js                    Índices y consultas de linaje sobre los datos
    collection-view.js          Búsqueda + filtros + rejilla paginada (conceptos y paradojas)
    overlay.js                  Diálogos con URL propia e historial («atrás» cierra)
  data/                       Contenido bilingüe { es, pt }
    taxonomy.js                 Épocas, carriles del mapa y corrientes
    philosophers.js             Autores con maestros e influencias
    works.js                    Obras principales de cada autor
    concepts/                   Conceptos por periodo (antigua, oriental, medieval, moderna…)
    paradoxes.js                Paradojas
    school-test.js              Preguntas y perfiles del test de corrientes
  features/                   Una responsabilidad por archivo
    explorer.js                 Corrientes · épocas · autores · ficha de contexto
    lineage.js                  Mapa de linaje (SVG)
    dialogs.js                  Detalle de concepto y de paradoja (<dialog>)
    quiz.js                     «¿Quién lo dijo?» con repetición espaciada
    school-test.js              Test «¿Qué corriente va contigo?»
    progress.js                 Visitas, logros y avisos (Toast)
    favorites.js · journal.js · reading-list.js · theme.js
  i18n/ui.js                  Textos de la interfaz
  app.js                      Punto de entrada: configura y conecta los componentes
tools/
  check-data.js               Valida datos: referencias, maestros, fechas, bilingüismo,
                              equilibrio del test y textos de interfaz (es = pt)
  e2e.js                      Pruebas en navegador real (Playwright), escritorio y móvil
assets/fonts/                 Fraunces, Inter y Cotidiana Serif (Source Serif 4 modificada), OFL
```

Orden de carga de los scripts: `core/utils` → `i18n/ui` → `core/i18n` → `data/*` → `core/atlas` → `core/collection-view` → `features/*` → `app`.

## ➕ Añadir contenido

**Un concepto** (en `js/data/concepts/<periodo>.js`):

```js
C('id-unico', 'autor-id', 'corriente-id', 'Obra, capítulo/pasaje', 'q',   // 'q' cita · 'i' idea resumida
  ['Título', 'Cita o idea en español', 'Aplicación', 'Pregunta de reflexión'],
  ['Título', 'Citação ou ideia em português', 'Aplicação', 'Pergunta de reflexão'],
  ['etiqueta1', 'etiqueta2'], 2,          // nivel: 1 principiante · 2 intermedio · 3 avanzado
  ['Nota de atribución en español (opcional)', 'Nota em português']);
```

**Un autor** (en `js/data/philosophers.js`): `_p(id, nombre, nacimiento, muerte, [corrientes], [maestros directos], [influencias], [bio es, bio pt], { approx, label })`.
Usa **`teachers`** solo si el maestro enseñó personalmente al autor; para el resto usa **`influences`**. Un maestro o influencia debe ser anterior al autor (lo comprueba el validador).

**Sus obras** (en `js/data/works.js`): `W(id, estado, [[fecha, título es, título pt], …], nota?)`, con estado `books`, `fragments`, `compiled` o `none`.

**Después, valida:**

```bash
node tools/check-data.js                       # integridad y bilingüismo
python3 -m http.server 8765 &                  # y, con playwright instalado:
node tools/e2e.js                              # pruebas en navegador
```

## 🧭 Decisiones de diseño

- **Corrientes y épocas, no categorías sueltas.** Cada concepto pertenece a una corriente y a un autor; la época se deduce del año de nacimiento del autor (antigua < 300, medieval < 1450, moderna < 1770, contemporánea).
- **Los eventos usan delegación** (`data-action`, `data-pick`, `data-pager`): no hay `onclick` inline ni funciones globales expuestas.
- **Todo texto insertado con `innerHTML` pasa por `esc()`.**
- **Solo se pinta la página actual** de cada lista (5 / 8 / 10 elementos según el ancho).
- **Rendimiento** (medido en móvil con red «4G lenta» y CPU 4× más lenta): FCP ≈ 0,95 s, LCP ≈ 2,1 s, CLS ≈ 0,004 y ninguna petición a terceros.
  - Tipografías propias recortadas a los pesos usados y con el tamaño óptico fijado (la mitad de peso), `font-display: optional` y precarga de las tres principales.
  - Tema, paleta e idioma se aplican antes del primer pintado (sin destellos), y un esqueleto evita saltos mientras llega el JavaScript.
  - Las secciones lejanas no se maquetan hasta después del primer fotograma (`content-visibility`, solo durante la carga para que los saltos a `#secciones` sean exactos).
  - Sin animaciones de entrada que retrasen el contenido, sin `backdrop-filter` ni fondos fijos costosos al desplazarse.
- **Juego y test, solo en tu navegador**: los aciertos, el progreso y los logros se guardan en `localStorage`; no hay cuentas ni analítica.

## 🤝 Contribuir

Las contribuciones son bienvenidas: conceptos, paradojas, correcciones de atribución o de traducción. Toda aportación debe indicar la **fuente concreta** y pasar `node tools/check-data.js`.

## 📜 Licencia

Código y contenido: MIT. Tipografías: SIL Open Font License 1.1 (`assets/fonts/OFL.txt`). Source Serif 4 se distribuye modificada con el nombre «Cotidiana Serif», como exige su nombre reservado «Source».

*"La filosofía no es solo para académicos. Es para todos los que se hacen preguntas."*
