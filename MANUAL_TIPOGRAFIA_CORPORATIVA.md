# MANUAL DE IMPLEMENTACIÓN: REDISEÑO DE TIPOGRAFÍA CORPORATIVA (ESTÁNDAR ERP INTER)
> **Rol para Claude:** Eres un Ingeniero de Software Frontend Senior especializado en diseño tipográfico para sistemas ERP de alta densidad (SAP, NetSuite, Odoo). Tu misión es integrar la tipografía corporativa **Inter** en la aplicación, configurando soporte para cifras tabulares (`tabular-nums`) y desambiguación de caracteres judiciales/técnicos, asegurando que no queden fuentes genéricas (como Arial) forzadas en el CSS.
> **Stack:** Next.js 16 (App Router), React 19, Tailwind CSS v4, `next/font/google`.

---

## 🎯 1. OBJETIVOS DEL REDISEÑO TIPOGRÁFICO

1. **Reemplazar Arial / Geist por `Inter`**: Migrar la fuente principal a **Inter** a través del optimizador nativo `next/font/google` para carga local con zero-layout-shift (CLS).
2. **Cifras Tabulares (`tabular-nums`)**: Garantizar que todos los montos en Soles (MRC), códigos numéricos y contadores de sedes tengan dígitos con ancho uniforme para que se alineen perfectamente al centavo en tablas y dashboards.
3. **Desambiguación de Caracteres**: Activar mediante OpenType la distinción clara entre `1` (uno), `l` (ele minúscula) e `I` (i mayúscula) en códigos judiciales alfanuméricos (`PJ-001`, circuitos `CIR-ON`).
4. **Depuración de CSS:** Eliminar la regla de [src/app/globals.css](file:///c:/Users/MiguelEdwinPandoMona/.gemini/antigravity/scratch/sp-sedes-poder-judicial/src/app/globals.css) que forzaba `font-family: Arial, Helvetica, sans-serif;` sobre el `body`.

---

## 🛠️ 2. TAREAS DE IMPLEMENTACIÓN ARCHIVO POR ARCHIVO

### TAREA 1: Configurar la Fuente Corporativa en el Layout Raíz
📁 **Archivo:** `src/app/layout.tsx`

* **Cambios requeridos:**
  1. Importar `Inter` y `JetBrains_Mono` desde `next/font/google` (en reemplazo de Geist):
     ```tsx
     import { Inter, JetBrains_Mono } from "next/font/google";
     ```
  2. Inicializar `inter` con soporte para conjuntos latinos y variable CSS:
     ```tsx
     const inter = Inter({
       variable: "--font-inter",
       subsets: ["latin"],
       display: "swap",
     });

     const jetBrainsMono = JetBrains_Mono({
       variable: "--font-mono",
       subsets: ["latin"],
       display: "swap",
     });
     ```
  3. En la etiqueta `<html>`, aplicar las variables CSS de ambas fuentes:
     ```tsx
     <html
       lang="es"
       className={`${inter.variable} ${jetBrainsMono.variable} h-full antialiased`}
     >
     ```

---

### TAREA 2: Integrar Tokens de Tipografía y Reglas OpenType en Tailwind v4
📁 **Archivo:** `src/app/globals.css`

* **Problema actual:**
  - Las líneas 22-26 fuerzan:
    ```css
    body {
      background: var(--background);
      color: var(--foreground);
      font-family: Arial, Helvetica, sans-serif; /* ❌ Eliminar esto */
    }
    ```
* **Cambios requeridos:**
  1. Actualizar el bloque `@theme inline` para registrar la nueva variable `--font-inter`:
     ```css
     @theme inline {
       --color-background: var(--background);
       --color-foreground: var(--foreground);
       --font-sans: var(--font-inter), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
       --font-mono: var(--font-mono), monospace;
     }
     ```
  2. En la regla `body`, utilizar `--font-sans` y activar la optimización de legibilidad de texto:
     ```css
     body {
       background: var(--background);
       color: var(--foreground);
       font-family: var(--font-sans);
       text-rendering: optimizeLegibility;
       -webkit-font-smoothing: antialiased;
       -moz-osx-font-smoothing: grayscale;
     }
     ```
  3. Agregar soporte global para cifras tabulares y desambiguación de caracteres en el ERP:
     ```css
     /* Números tabulares para alineación financiera perfecta */
     .tabular-nums {
       font-variant-numeric: tabular-nums;
     }

     /* Desambiguación técnica: 'l' con curva inferior para no confundir con '1' o 'I' */
     .font-sans {
       font-feature-settings: "cv05" 1, "cv08" 1, "calt" 1;
     }
     ```

---

### TAREA 3: Aplicar Cifras Tabulares en la Tabla de Sedes
📁 **Archivo:** `src/components/SedesTable.tsx`

* **Cambios requeridos:**
  1. **Celda de Monto MRC (línea ~382):**
     - Añadir la clase `tabular-nums` para que los importes decimales se alineen al milímetro verticalmente:
     ```tsx
     <td className="py-2 px-3 whitespace-nowrap font-mono text-xs font-semibold text-slate-900 text-right tabular-nums">
       {formatMRC(sede.mrc ?? getMRCForSede(sede.codigoSede))}
     </td>
     ```
  2. **Celda de Código PJ (línea ~315):**
     - Asegurar `tabular-nums font-mono font-semibold tracking-tight text-slate-900`.
  3. **Celda de Circuito ON (línea ~338):**
     - Mantener `font-mono text-xs text-slate-700 font-medium whitespace-nowrap tracking-tight`.

---

### TAREA 4: Aplicar Cifras Tabulares en KPIs y Métricas Financieras
📁 **Archivos:** `src/components/KPICards.tsx` y `src/components/DashboardPage.tsx`

* **Cambios requeridos en `src/components/KPICards.tsx`:**
  - En el valor numérico principal (línea ~73):
    ```tsx
    <span className="text-3xl font-bold text-slate-900 tracking-tight tabular-nums">
      {card.value}
    </span>
    ```
* **Cambios requeridos en `src/components/DashboardPage.tsx`:**
  - En todas las tarjetas de montos totales de facturación (Total MRC, MRC Validado, MRC Pendiente):
    - Agregar `tabular-nums` a los contenedores numéricos grandes y porcentajes para evitar saltos o desalineación visual durante renders.
  - En las barras de ranking de Cortes Superiores por facturación (línea ~415):
    - Asegurar que `{formatMRC(amount)}` incluya `tabular-nums` en su `<span>`.

---

## ✅ 3. CHECKLIST DE VERIFICACIÓN POST-EJECUCIÓN

- [ ] ¿Se eliminó completamente la regla forzada de `Arial, Helvetica, sans-serif` en `globals.css`?
- [ ] ¿`next/font/google` importa `Inter` y `JetBrains_Mono` sin warnings ni errores de compilación?
- [ ] ¿El texto del cuerpo de la aplicación muestra `Inter` en el inspector de fuentes de las DevTools?
- [ ] ¿Los montos en Soles de la tabla se alinean verticalmente al decimal con `tabular-nums`?
- [ ] ¿El comando `npx next build` compila al 100% sin errores de TypeScript?
