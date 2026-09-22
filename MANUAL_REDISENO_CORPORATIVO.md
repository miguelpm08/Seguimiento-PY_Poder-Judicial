# MANUAL DE IMPLEMENTACIÓN: REDISEÑO CORPORATIVO TIPO NETSUITE / ZOHO
> **Rol para Claude:** Eres un Ingeniero de Software Frontend Senior y Diseñador UI/UX especializado en aplicaciones empresariales y ERPs de alta densidad (estilo NetSuite, Zoho, SAP). Tu misión es refactorizar el diseño de esta aplicación para pasar de un estilo "SaaS moderno/vistoso" a una interfaz "Corporativa, Sobria, Operativa y de Alta Densidad", sin romper ninguna funcionalidad existente.
> **Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide React.

---

## 📐 1. REGLAS MAESTRAS DEL SISTEMA DE DISEÑO CORPORATIVO

1. **Radios de esquina (Border-radius):**
   - Reducir drásticamente de `rounded-2xl` (16px) y `rounded-xl` (12px) a un estándar de **4px a 6px** (`rounded-md` o `rounded-sm`).
   - Celdas y filas de tablas: esquinas rectas (`rounded-none`).
   - Chips y badges de estado: cambiar de píldoras circulares (`rounded-full`) a etiquetas rectangulares con esquinas sutiles (`rounded-sm` o `rounded-md`).
2. **Eliminación de Sombras y Resplandores (Shadows & Glow):**
   - Suprimir por completo: `shadow-xl`, `shadow-lg`, `shadow-md`, sombras internas y el resplandor (`shadow-red-600/20` o glow).
   - Los elementos se delimitan **exclusivamente por bordes finos de 1px** (`border border-slate-200` o `border-slate-300`) y contraste de fondos limpios (`bg-white`, `bg-slate-50`).
3. **Jerarquía del Color de Marca (Rojo Institucional):**
   - El rojo institucional se reserva **únicamente como acento funcional** (botón primario de acción, indicador de pestaña activa o alertas de riesgo).
   - No usar rojo en áreas extensas de fondo ni en textos informativos secundarios.
4. **Tipografía y Monoespaciado:**
   - Tipografía sans-serif uniforme para toda la interfaz.
   - Monospace (`font-mono`) reservado **estrictamente** para: Código PJ (`codigoSede`) y montos numéricos. "Sin fecha" y textos auxiliares deben ser sans-serif regular (`text-slate-400 not-italic font-normal`).

---

## 🛠️ 2. TAREAS DE CAMBIO ARCHIVO POR ARCHIVO

### TAREA 1: Barra Lateral Sobria y Neutra
📁 **Archivo:** `src/components/Sidebar.tsx`

* **Problema actual:** Es 100% roja con degradado brillante (`bg-gradient-to-b from-[#9b1c28]...`), tarjeta de logo con radio 12px inflada, y la opción activa es una pastilla blanca flotante con sombra (`shadow-lg shadow-black/20`) y flecha.
* **Instrucciones:**
  1. Contenedor `<aside>` (línea ~32):
     - Reemplazar el degradado rojo por un tono carbón/pizarra oscuro corporativo: `bg-[#1e222d]` (o `bg-slate-900`) con borde derecho `border-r border-slate-800`.
     - Eliminar `shadow-xl`.
  2. Tarjeta del logo (líneas ~38-49):
     - Eliminar el contenedor blanco flotante con sombra `shadow-lg shadow-black/15`.
     - Integrar el logo directamente sobre el fondo oscuro o dentro de un contenedor sobrio con `rounded-md`, borde `border border-slate-800` y fondo `bg-slate-950/40`.
  3. Ítems de navegación (Dashboards y Sedes, líneas ~71-98):
     - **Eliminar:** Pastilla blanca flotante, sombra `shadow-lg`, texto rojo y el icono `ChevronRight`.
     - **Aplicar:** Estilo NetSuite/Zoho plano pegado al borde:
       - **Ítem Activo:** Fondo neutro sutil (`bg-slate-800/90`), texto blanco `font-semibold text-white`, borde izquierdo marcado de acento rojo institucional de 3px (`border-l-3 border-red-600 rounded-none rounded-r-md`), sin sombra.
       - **Ítem Inactivo:** `text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 rounded-r-md border-l-3 border-transparent`.
  4. Pie de Sidebar (Usuario / Logout, líneas ~103-122):
     - Cambiar de `rounded-2xl` a `rounded-md`.
     - Quitar `shadow-inner` y usar borde sobrio `border border-slate-800 bg-slate-950/40`.

---

### TAREA 2: Header Principal y Badges Informativos
📁 **Archivo:** `src/app/page.tsx`

* **Problema actual:** El elemento informativo `"Gestión de Sedes (745 Sedes)"` (línea ~294) tiene apariencia de botón interactivo por su borde y fondo (`px-3.5 py-1.5 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs`).
* **Instrucciones:**
  1. Cambiar el indicador por una etiqueta informativa sobria:
     - Usar un badge plano y compacto: `px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium border border-slate-200` o simplemente texto descriptivo sin aspecto de botón clicable.
  2. En el `<header>` (línea ~282):
     - Cambiar `shadow-2xs` por una delimitación limpia con `border-b border-slate-200`.

---

### TAREA 3: Barra de Filtros, Búsqueda y Botón "Nueva Sede"
📁 **Archivo:** `src/components/SedesTable.tsx`

* **Problemas actuales:**
  - Tarjeta de filtros con esquinas excesivas (`rounded-2xl p-5 shadow-xs`).
  - Buscador con fondo gris (`bg-slate-50`) mientras los filtros tienen fondo diferente.
  - Botón "Nueva Sede" con resplandor rojo llamativo (`shadow-md shadow-red-600/20`).
  - El selector de estado dice `"ESTADO: Todos"` en negrita y mayúsculas, rompiendo la armonía con los otros selectores (`"Región: Todas"`, `"Corte: Todas"`).
* **Instrucciones:**
  1. Contenedor de filtros (línea ~164):
     - Cambiar `rounded-2xl p-5 shadow-xs` a `rounded-md p-3.5 border border-slate-200 bg-white shadow-none`.
  2. Buscador (`input`, línea ~175):
     - Cambiar `rounded-xl` por `rounded-md`.
     - Homogeneizar a fondo blanco: `bg-white border border-slate-300 focus:border-slate-500 focus:ring-1 focus:ring-slate-400 text-slate-900`.
  3. Botón "Nueva Sede" (línea ~191):
     - **Eliminar glow:** Suprimir `shadow-md shadow-red-600/20`.
     - Usar botón corporativo plano: `px-4 py-2 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors`.
  4. Botón "Exportar Excel" (línea ~183):
     - Cambiar de `rounded-xl shadow-2xs` a `rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium`.
  5. Selectores de filtro (líneas ~208-257):
     - Corregir el texto y peso: cambiar `<option value="Todos">ESTADO: Todos</option>` por `<option value="Todos">Estado: Todos</option>`.
     - Quitar `font-bold` exclusivo de ese select. Todos los selects deben tener consistencia: `text-xs font-normal text-slate-700 bg-white border border-slate-300 rounded-md py-1.5 px-2.5`.

---

### TAREA 4: Alta Densidad y Ergonomía de la Tabla (NetSuite Style)
📁 **Archivo:** `src/components/SedesTable.tsx`

* **Problemas actuales:**
  - Filas de ~60px con padding `py-3.5 px-4`. NetSuite usa filas compactas para maximizar datos visibles.
  - Columna "Sede Judicial" deja un espacio muerto excesivo frente a "Corte Superior".
  - Montos en Soles se quiebran en 2 líneas (ej: "S/\n2,989.83").
  - Circuito ON en rojo negrita compite con los botones primarios.
  - Estado "Validado" en morado (fuera de paleta institucional).
  - Ícono de calendario en rojo chillón.
  - "Sin fecha" en monospace y cursiva.
* **Instrucciones:**
  1. **Aumentar la densidad operativa (Filas de ~40-44px):**
     - En cabeceras `<thead> tr th`: cambiar `py-3.5 px-4` a `py-2.5 px-3 text-[11px] font-semibold text-slate-600 bg-slate-100 border-b border-slate-200 uppercase tracking-wider`.
     - En celdas `<tbody> tr td`: cambiar `py-3.5 px-4` a `py-2 px-3`.
  2. **Definir anchos de columna equilibrados en `<th>`:**
     - Código PJ: `w-28`
     - Sede Judicial: `min-w-[200px] max-w-[280px]`
     - Corte Superior: `w-44`
     - Circuito ON: `w-36`
     - Región / Ubicación: `w-32`
     - Estado: `w-28`
     - Fecha Programada: `w-32`
     - Coordinador Responsable: `w-40`
     - MRC (Soles): `w-32 text-right`
  3. **Solución a saltos de línea en montos (línea ~382):**
     - En la celda de MRC: agregar `whitespace-nowrap font-mono text-xs font-semibold text-slate-900 text-right`. Usar un tono sobrio `text-slate-900` o `text-emerald-800`.
  4. **Corrección de paleta de estados (`getStatusBadge`, línea ~143):**
     - Eliminar el morado de `Validado`.
     - Aplicar semántica corporativa estándar en chips rectangulares planos (`rounded-sm text-[11px] px-2 py-0.5 font-medium border`):
       - `Validado` y `Migrado`: Verde sobrio (`bg-emerald-50 text-emerald-800 border-emerald-300`).
       - `Programado`: Azul corporativo (`bg-blue-50 text-blue-800 border-blue-300`).
       - `Pendiente`: Ámbar/Gris suave (`bg-amber-50 text-amber-800 border-amber-300` o `bg-slate-100 text-slate-700 border-slate-300`).
       - `Observado`: Rojo tenue de advertencia (`bg-red-50 text-red-800 border-red-300`).
  5. **Limpieza tipográfica y de iconos en celdas:**
     - **Circuito ON (línea ~338):** Cambiar de `font-mono text-xs font-bold text-red-600` a `font-mono text-xs text-slate-700 font-medium`.
     - **Ícono de calendario (línea ~368):** Cambiar de `text-red-600` a `text-slate-400`.
     - **"Sin fecha" (línea ~372):** Cambiar de `font-mono text-xs italic text-slate-400` a `text-slate-400 font-normal not-italic text-xs`.
  6. **Contenedor exterior de la tabla (línea ~281):**
     - Cambiar `rounded-2xl shadow-xs` a `rounded-md border border-slate-200 shadow-none`.

---

### TAREA 5: Tarjetas de Resumen y KPIs
📁 **Archivos:** `src/components/KPICards.tsx` y `src/components/DashboardPage.tsx`

* **Instrucciones:**
  1. En `src/components/KPICards.tsx`:
     - Reemplazar `rounded-2xl shadow-xs` por `rounded-md border border-slate-200 shadow-none`.
     - Reemplazar contenedor de ícono `rounded-xl shadow-2xs` por `rounded-md border border-slate-200 bg-slate-50`.
     - Cambiar badge numérico de `rounded-full` a `rounded-sm text-[11px] font-semibold`.
  2. En `src/components/DashboardPage.tsx`:
     - Reducir todas las tarjetas de métricas, contenedores y paneles de gráficos de `rounded-2xl` a `rounded-md`.
     - Retirar sombras difusas; delimitar exclusivamente con bordes finos `border border-slate-200`.

---

## ✅ 3. CHECKLIST DE VERIFICACIÓN FINAL

- [ ] ¿Los radios de esquinas en toda la aplicación son de 4px a 6px (`rounded-md` / `rounded-sm`)?
- [ ] ¿Se eliminaron sombras difusas y el glow del botón "Nueva Sede" (`shadow-red-600/20`)?
- [ ] ¿La barra lateral tiene un fondo neutro oscuro y solo resalta con rojo el ítem activo?
- [ ] ¿El ítem activo del menú está pegado al borde y dejó de ser una pastilla flotante con flecha?
- [ ] ¿Las filas de la tabla miden ~40-44px permitiendo ver un 40% más de sedes en pantalla?
- [ ] ¿La columna de montos MRC tiene `whitespace-nowrap` y nunca baja de renglón?
- [ ] ¿El estado "Validado" es verde y se eliminó el morado?
- [ ] ¿El código de Circuito ON y el icono del calendario dejaron de ser rojos chillones?
- [ ] ¿Los filtros y el buscador tienen el mismo estilo visual con fondo blanco uniforme?
