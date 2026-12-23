---
title: Descripción General de Sylvode
description: "Sylvode es una plataforma de gestión de proyectos de código abierto con gobernanza integrada, formularios de negocio universales, plugins WASM, páginas colaborativas de Flow y un servidor MCP para agentes de IA. Construida con Rust (Axum + SeaORM), SvelteKit y PostgreSQL."
---
# Sylvode

> Sylvode se llamaba antes OpenPR. Consulta [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr) para ver los nombres renombrados y el periodo de compatibilidad.

**Sylvode** es una plataforma de gestión de proyectos de código abierto y autoalojada para equipos que quieren gobernanza transparente, flujos de trabajo asistidos por IA y control total sobre los datos de sus proyectos. Combina seguimiento de incidencias, sprints, un tablero kanban y un centro de gobernanza -- propuestas, votación, puntuaciones de confianza, veto y escalación -- con un motor universal de formularios de negocio, plugins WASM y Flow, un espacio colaborativo de páginas, navegadores y Collections.

El backend está escrito en **Rust** (Axum + SeaORM), el frontend en **SvelteKit**, y los datos residen en **PostgreSQL**. Sylvode expone una API REST bajo `/api/v1` y un servidor MCP integrado con 189 herramientas sobre tres transportes (HTTP, stdio, SSE), de modo que asistentes de IA como Claude, Codex o Cursor pueden trabajar en él directamente.

## ¿Por Qué Sylvode?

- **Autoalojada y auditable.** Los datos de tus proyectos permanecen en tu infraestructura, y las acciones de gobernanza se escriben en un registro de auditoría.
- **Gobernanza integrada.** Las propuestas, las reglas de votación, los registros de decisiones, las puntuaciones de confianza, los vetos, las escalaciones, las apelaciones y las revisiones de impacto son módulos centrales con endpoints REST.
- **Nativa para IA.** Los tokens de bot del espacio de trabajo, los participantes de IA, el despacho de tareas de IA y un servidor MCP permiten que los agentes lean y escriban los mismos datos que las personas, y cada llamada de un bot se atribuye al bot que la hizo.
- **Un único archivo de configuración.** Los binarios `api`, `worker` y `mcp-server` leen toda su configuración de un archivo TOML y de ninguna variable de entorno.

## Características Principales

| Categoría | Características |
|-----------|-----------------|
| **Gestión de proyectos** | Espacios de trabajo, proyectos, incidencias (elementos de trabajo), tablero kanban, sprints, etiquetas, comentarios, subida de archivos, feed de actividad, notificaciones, búsqueda |
| **Gobernanza** | Propuestas, reglas de votación, registros de decisiones, veto y escalación, puntuaciones de confianza y apelaciones, plantillas de propuestas, revisiones de impacto, registros de auditoría |
| **Datos de negocio** | Formularios universales con registros, vistas, permisos, importación/exportación y adjuntos; tipos de proyecto y plantillas de escenario; plugins WASM |
| **Flow** | Páginas colaborativas, navegadores y Collections con registros, habilitados por espacio de trabajo |
| **Integración con IA** | Tokens de bot del espacio de trabajo (prefijo `opr_`), participantes de IA, tareas de IA, servidor MCP (189 herramientas, 3 transportes), webhooks firmados con HMAC |
| **Autenticación** | Tokens JWT de acceso y de refresco, tokens de bot, roles de sistema (`admin`, `user`), roles de espacio de trabajo (`owner`, `admin`, `member`) |
| **Despliegue** | Docker Compose o Podman, PostgreSQL 16, cualquier proxy inverso delante del frontend |

## Arquitectura

```mermaid
graph TB
    subgraph Client["Clients"]
        BROWSER["Browser"]
        AI["AI assistants<br/>Claude / Codex / Cursor"]
        CLI["sylvode CLI / scripts"]
    end

    subgraph Frontend["frontend (published :3000)"]
        SVELTE["SvelteKit SPA on nginx<br/>proxies /api to the API"]
    end

    subgraph Backend["Backend services"]
        API["api (published :8081)<br/>Rust · Axum · SeaORM"]
        MCP["mcp-server (published :8090)<br/>HTTP · stdio · SSE"]
        WORKER["worker<br/>background pipelines"]
    end

    subgraph Data["Data"]
        PG["PostgreSQL 16"]
        FS["Upload storage<br/>local directory or S3"]
    end

    BROWSER --> SVELTE
    AI --> MCP
    CLI --> API

    SVELTE --> API
    MCP --> API
    WORKER --> PG

    API --> PG
    API --> FS
```

Los puertos mostrados son los puertos del host que el `docker-compose.yml` incluido publica en `127.0.0.1` por defecto. La CLI `sylvode` habla directamente con la API para sus comandos de Flow y a través de la capa de herramientas MCP para sus comandos de espacio de trabajo.

## Stack Tecnológico

| Capa | Tecnología |
|------|------------|
| **Backend** | Rust (edición 2024), Axum, SeaORM, PostgreSQL 16 |
| **Frontend** | SvelteKit 2, Svelte 5, Tailwind CSS 4, compilado con Bun |
| **MCP** | JSON-RPC 2.0 sobre HTTP, stdio y SSE |
| **Autenticación** | JWT (acceso + refresco) y tokens de bot del espacio de trabajo (`opr_`) |
| **Despliegue** | Docker Compose o Podman, nginx en la imagen del frontend |

## Inicio Rápido

```bash
git clone https://github.com/sylvode/sylvode.git
cd sylvode
bash scripts/start.sh
```

`scripts/start.sh` genera los archivos de configuración en la primera ejecución, compila los binarios de release e inicia el stack con `docker compose`. Cuando indica que todos los servicios responden, quedan publicados en:

- Frontend: `http://localhost:3000`
- API: `http://localhost:8081`
- Servidor MCP: `http://localhost:8090`

La interfaz web no tiene página de registro. Crea la primera cuenta, que se convierte en administrador del sistema, con la API como se muestra en el [Inicio Rápido](/es/sylvode/getting-started/installation#quickstart).

Consulta la [Guía de Instalación](/es/sylvode/getting-started/installation) para todos los métodos de despliegue.

## Secciones de la Documentación

| Sección | Descripción |
|---------|-------------|
| [Instalación](/es/sylvode/getting-started/installation) | Docker Compose, Podman y compilación desde el código fuente |
| [Inicio Rápido](/es/sylvode/getting-started/installation#quickstart) | Primer administrador, espacio de trabajo, proyecto e incidencias |
| [Migrar desde OpenPR](/es/sylvode/getting-started/installation#migrating-from-openpr) | Nombres renombrados, periodo de compatibilidad y pasos de actualización |
| [Gestión de Espacios de Trabajo](/es/sylvode/workspace/) | Espacios de trabajo, proyectos, miembros y tokens de bot |
| [Incidencias y Seguimiento](/es/sylvode/issues/) | Incidencias, estados del flujo de trabajo, sprints y etiquetas |
| [Centro de Gobernanza](/es/sylvode/governance/) | Propuestas, votación, decisiones y puntuaciones de confianza |
| [API REST](/es/sylvode/api/) | Autenticación, endpoints y formato de respuesta |
| [Servidor MCP](/es/sylvode/mcp-server/) | Transportes, autenticación, herramientas y recursos |
| [CLI](/es/sylvode/cli/) | La herramienta de línea de comandos `sylvode` |
| [Configuración](/es/sylvode/configuration/) | El archivo de configuración TOML |
| [Despliegue](/es/sylvode/deployment/#docker) | Despliegue con Docker y en producción |
| [Resolución de Problemas](/es/sylvode/troubleshooting/) | Problemas comunes y soluciones |

## Proyectos Relacionados

| Repositorio | Descripción |
|-------------|-------------|
| [sylvode](https://github.com/sylvode/sylvode) | Plataforma central de Sylvode (este proyecto) |
| [openpr-webhook](https://github.com/sylvode/sylvode) | Sylvode Webhook, un receptor que despacha a agentes las entregas de webhooks de Sylvode |
| [prx](https://github.com/sylvode/prx) | Marco de trabajo de asistente de IA |
| [memory](https://github.com/sylvode/memory) | Memoria MCP local para agentes de codificación |

## Información del Proyecto

- **Licencia:** MIT OR Apache-2.0
- **Lenguaje:** Rust (edición 2024)
- **Repositorio:** [github.com/sylvode/sylvode](https://github.com/sylvode/sylvode)
- **Toolchain de Rust:** fijada en 1.100.1 por `rust-toolchain.toml`
- **Frontend:** SvelteKit, compilado con Bun
