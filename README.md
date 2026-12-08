# Trainee → Dev Jr

Guía interactiva para pasar de trainee a **Dev Jr fullstack** en el ecosistema Azure:
Angular / Next.js, C# y .NET, SQL Server, Git y GitHub, Azure e IA con Microsoft Foundry.
Incluye una sección sobre cómo programar con IA (Claude, Copilot) **sin ser un vibecoder**.

**👉 Abrir la guía: https://guppy07.github.io/trainee-to-jr/**

## Qué tiene

- Roadmap en 9 fases con objetivos, recursos oficiales, videos en español y un “listo cuando…”.
- Checks para marcar el avance, notas por fase y autoevaluaciones con respuesta.
- Progreso guardado en el navegador (`localStorage`), con opción de exportar e importar.
- Checklist mínima para entrar, preguntas de entrevista, proyecto integrador y glosario.
- Versión PDF: [`guia-dev-jr.pdf`](guia-dev-jr.pdf).

## Estructura

```
index.html          contenido de la guía
assets/styles.css   estilos (pantalla, modo oscuro e impresión)
assets/app.js       checks, notas, autoevaluaciones y progreso
guia-dev-jr.pdf     versión imprimible, generada desde la misma página
```

Es un sitio estático, sin dependencias ni build: se publica con GitHub Pages desde la rama `main`.

## Regenerar el PDF

Servir la carpeta en local (por ejemplo `python -m http.server 8765`) e imprimir con Edge o Chrome sin encabezados:

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --no-pdf-header-footer --virtual-time-budget=5000 --print-to-pdf="$PWD\guia-dev-jr.pdf" http://localhost:8765/
```

También sirve abrir la página y usar **Imprimir → Guardar como PDF** sin encabezados ni pies de página.
