# Documentación de Arquitectura y Flujo del Sistema
**Plataforma de Seguimiento de Sedes — Poder Judicial (ON Empresas)**

---

## 📌 1. Archivo Editable de Draw.io

El diagrama completo se encuentra almacenado en el repositorio en:
👉 [flujo_aplicacion.drawio](file:///c:/Users/MiguelEdwinPandoMona/.gemini/antigravity/scratch/sp-sedes-poder-judicial/docs/diagramas/flujo_aplicacion.drawio)

### ¿Cómo abrirlo y editarlo?

#### Opción A: Desde Draw.io Desktop (Tu app instalada)
1. Abre tu aplicación **Draw.io**.
2. Ve a **Archivo** → **Abrir** (o presiona `Ctrl + O`).
3. Selecciona el archivo `docs/diagramas/flujo_aplicacion.drawio` en la carpeta del proyecto.
4. *(O simplemente haz doble clic sobre el archivo en el Explorador de Windows).*

#### Opción B: Desde Visual Studio Code
1. Abre VS Code en esta carpeta.
2. Si tienes la extensión **Draw.io Integration** (`hediet.vscode-drawio`), simplemente haz clic en `flujo_aplicacion.drawio` dentro del explorador lateral de VS Code y se abrirá el editor visual integrado.

---

## 📊 2. Diagrama de Flujo Rápido (Mermaid)

Para previsualización directa en GitHub y visores de Markdown:

```mermaid
flowchart TD
    subgraph S1["1. Autenticación y Sesión"]
        Start([Usuario Ingresa]) --> CheckSession{¿Sesión en localStorage?}
        CheckSession -- No --> Login[LoginScreen.tsx]
        Login --> AuthUser[Ingreso de Credenciales]
        AuthUser --> SaveLocal[Guardar 'pj_user' en localStorage]
        CheckSession -- Sí --> AppReady[Sesión Activa: Layout & Sidebar]
        SaveLocal --> AppReady
        AppReady --> Logout[Cerrar Sesión -> Limpiar localStorage]
    end

    subgraph S2["2. Interfaz y Navegación (React / Frontend)"]
        AppReady --> NavChoice{Pestaña Activa en Sidebar}
        
        %% Vista Dashboard
        NavChoice -- Dashboard --> DashView[DashboardPage.tsx]
        DashView --> KPIs[KPICards.tsx: S/ 681k Facturación MRC, 745 Sedes]
        DashView --> Charts[Gráficos de avance y Cortes Superiores]

        %% Vista Sedes
        NavChoice -- Sedes --> TableView[SedesTable.tsx]
        TableView --> Filters[Filtros: Búsqueda, Depto, Corte, Estado, Responsable]
        TableView --> ExportXLS[Exportar a Excel / CSV]
        TableView --> BtnNew[Clic '+ Nueva Sede']
        TableView --> BtnEdit[Clic 'Editar' en fila]

        BtnNew --> ModalNew[NewSedeModal.tsx]
        BtnEdit --> SubDetail[SedeDetailSubScreen.tsx: Detalle & Observaciones]
    end

    subgraph S3["3. Capa Servidor (Next.js API Routes)"]
        FetchAll[/GET /api/sedes/]
        CreateSede[/POST /api/sedes/]
        UpdateSede[/PATCH /api/sedes/]
        
        ValidateInput{Validación de Datos: RegEx ID, Estados Válidos}
        ErrorResp[Respuestas de Error: 400 Bad Request / 502 Cloud Error]
        
        AppReady -->|Carga Inicial: loadData()| FetchAll
        ModalNew -->|Guardar Sede| CreateSede
        SubDetail -->|Actualizar Sede| UpdateSede
        
        CreateSede --> ValidateInput
        UpdateSede --> ValidateInput
        ValidateInput -- Inválido --> ErrorResp
    end

    subgraph S4["4. Persistencia (Supabase Cloud DB)"]
        SupaClient[Cliente Supabase: src/lib/supabase.ts]
        SupaTable[(Tabla 'sedes': 745 Registros)]
        
        FetchAll --> SupaClient
        ValidateInput -- Válido --> SupaClient
        SupaClient -->|SELECT / INSERT / UPDATE| SupaTable
        SupaTable -->|Retorno de Filas| SupaClient
    end

    SupaClient -->|JSON Response| Toast[Toast Notificación: showNotification]
    ErrorResp -->|Mensaje de Alerta| Toast
```

---

## 🏗️ 3. Resumen de Capas del Sistema

| Capa | Archivo(s) Clave | Responsabilidad |
|---|---|---|
| **Autenticación** | `src/components/LoginScreen.tsx`, `src/app/page.tsx` | Verificación de acceso y persistencia de sesión local (`pj_user`). |
| **Navegación & Layout** | `src/components/Sidebar.tsx`, `src/app/page.tsx` | Conmutador de vistas sobrio y de alta densidad corporativa. |
| **Dashboard** | `src/components/DashboardPage.tsx`, `src/components/KPICards.tsx` | Métricas agregadas: 745 Sedes y **S/ 681,359.16** de facturación mensual MRC. |
| **Gestión de Sedes** | `src/components/SedesTable.tsx`, `src/components/NewSedeModal.tsx`, `src/components/SedeDetailSubScreen.tsx` | Búsqueda multicriterio, exportación Excel/CSV, alta y edición de sedes y observaciones. |
| **API Backend** | `src/app/api/sedes/route.ts` | Endpoints `GET`, `POST`, `PATCH` con validación estricta de IDs y estados permitidos. |
| **Persistencia** | `src/lib/supabase.ts`, Supabase Cloud | Base de datos PostgreSQL en la nube como única fuente de verdad (cero copias locales obsoletas). |
