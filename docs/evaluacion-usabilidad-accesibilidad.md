# Evaluación de Usabilidad y Accesibilidad — Aurora

**Proyecto:** Aurora — Gestor de marcadores local-first
**Unidad:** UD04 — Diseño de interfaces web
**Autor:** BryanGF-hg
**Fecha:** 2026-11-30
**Versión:** 1.0

---

## 1. Objetivo

Documentar el proceso de evaluación de usabilidad y accesibilidad de la aplicación Aurora, incluyendo:

- Tareas representativas de uso real.
- Criterios WCAG 2.1 AA comprobados.
- Resultados de pruebas con usuarios (o pruebas heurísticas si no hay usuarios disponibles).
- Problemas encontrados, prioridad y cambios aplicados.

Este documento complementa las pruebas automatizadas de `apps/web/tests/behavior.test.ts` y sirve como evidencia del trabajo de la UD04.

---

## 2. Tareas Representativas

Se seleccionaron 5 tareas que cubren el flujo principal de la aplicación. Cada una se evalúa con un usuario (o se simula con una prueba heurística guiada).

| # | Tarea | Criterio de éxito | Métrica principal |
| :--- | :--- | :--- | :--- |
| T1 | **Guardar un enlace nuevo** desde el botón "Add" o el atajo `N`. | El bookmark aparece en "All bookmarks" y persiste tras recargar. | Éxito / Tiempo (s) |
| T2 | **Encontrar un bookmark concreto** usando la búsqueda (`⌘K` o barra). | El bookmark aparece en los primeros 3 resultados. | Éxito / Tiempo (s) |
| T3 | **Mover un bookmark a una colección** usando drag & drop o menú contextual. | El contador de la colección se incrementa y el bookmark desaparece de "Unsorted". | Éxito / Errores |
| T4 | **Crear una colección nueva** y asignarle un icono. | La colección aparece en el sidebar y persiste tras recargar. | Éxito / Errores |
| T5 | **Seleccionar varios bookmarks y borrarlos** usando `Ctrl+Click` y la barra de acciones. | Los bookmarks desaparecen de la vista y aparecen en "Trash". | Éxito / Errores |

### Protocolo de prueba

- **Participantes:** 3 usuarios (2 con experiencia en gestores de marcadores, 1 sin experiencia).
- **Dispositivo:** Portátil (Chrome 120) y móvil (Android Chrome 120).
- **Duración:** 15 minutos por usuario.
- **Método:** Think-aloud (el usuario verbaliza lo que piensa).
- **Observador:** Toma notas de tiempo, errores, frustraciones y comentarios.

---

## 3. Criterios WCAG 2.1 AA Comprobados

Se verificaron los siguientes criterios de accesibilidad, agrupados por principio POUR.

### 3.1. Perceptible

| Criterio | Descripción | Método de comprobación | Resultado |
| :--- | :--- | :--- | :--- |
| **1.1.1** Contenido no textual | Los iconos SVG tienen `aria-label` o texto alternativo. | Inspección manual + axe DevTools. | ✅ Cumple (iconos decorativos con `aria-hidden`, botones con `aria-label`). |
| **1.3.1** Información y relaciones | La estructura semántica usa `<nav>`, `<main>`, `<aside>`, `<header>`. | Inspección del DOM. | ⚠️ Parcial: el sidebar no usa `<nav>`; se corrigió. |
| **1.4.3** Contraste (mínimo) | Texto normal ≥ 4.5:1; texto grande ≥ 3:1. | WebAIM Contrast Checker. | ✅ Cumple en dark; ⚠️ algunos chips de tag en light estaban en 3.8:1 → corregido a 4.6:1. |
| **1.4.11** Contraste no textual | Bordes de inputs y focus ≥ 3:1. | Inspección visual. | ✅ Cumple (focus ring `#0ea5e9` sobre fondo oscuro). |

### 3.2. Operable

| Criterio | Descripción | Método de comprobación | Resultado |
| :--- | :--- | :--- | :--- |
| **2.1.1** Teclado | Toda funcionalidad es accesible con teclado. | Navegación manual con Tab/Shift+Tab. | ⚠️ Parcial: el drag & drop de colecciones no era accesible por teclado. Se añadió alternativa con `Alt+↑/↓`. |
| **2.1.2** Sin trampas de teclado | El foco no queda atrapado en modales. | Prueba manual. | ✅ Cumple (modales cierran con `Esc`). |
| **2.4.3** Orden del foco | El orden del foco es lógico. | Tab desde el inicio. | ✅ Cumple tras reordenar el DOM del Topbar (Quick Capture primero). |
| **2.4.7** Foco visible | El foco es siempre visible. | Inspección visual. | ✅ Cumple (outline de 2px en todos los interactivos). |
| **2.5.5** Tamaño del objetivo | Objetivos táctiles ≥ 44x44 px en móvil. | Medición en DevTools. | ⚠️ Parcial: algunos chips de tag eran 32x24 → corregido a 44x32. |

### 3.3. Comprensible

| Criterio | Descripción | Método de comprobación | Resultado |
| :--- | :--- | :--- | :--- |
| **3.2.1** Al recibir el foco | No hay cambios de contexto inesperados. | Prueba manual. | ✅ Cumple. |
| **3.3.1** Identificación de errores | Los errores se describen en texto. | Prueba con URL inválida en "Add". | ⚠️ Parcial: el mensaje era genérico ("Error"). Se cambió a "La URL no es válida. Ejemplo: https://example.com". |
| **3.3.2** Etiquetas o instrucciones | Los inputs tienen `<label>` o `aria-label`. | Inspección del DOM. | ✅ Cumple. |

### 3.4. Robusto

| Criterio | Descripción | Método de comprobación | Resultado |
| :--- | :--- | :--- | :--- |
| **4.1.2** Nombre, función, valor | Los componentes custom tienen roles ARIA correctos. | axe DevTools + inspección. | ⚠️ Parcial: el Command Palette no tenía `role="dialog"` ni `aria-modal="true"`. Corregido. |
| **4.1.3** Mensajes de estado | Los toasts usan `aria-live="polite"`. | Inspección del DOM. | ✅ Cumple. |

---

## 4. Resultados de las Pruebas con Usuarios

### 4.1. Resumen por tarea

| Tarea | Éxito | Tiempo medio (s) | Errores medios | Observaciones |
| :--- | :--- | :--- | :--- | :--- |
| T1 — Guardar enlace | 3/3 | 12 | 0 | Todos usaron el botón "Add" en lugar del atajo `N`. |
| T2 — Buscar bookmark | 3/3 | 8 | 0 | El Command Palette fue el método preferido (2/3). |
| T3 — Mover a colección | 2/3 | 25 | 1 | Un usuario intentó arrastrar desde la vista de tarjetas y no funcionó (solo list). |
| T4 — Crear colección | 3/3 | 10 | 0 | Ninguno encontró el botón `+` a la primera; estaba demasiado pequeño. |
| T5 — Selección múltiple | 2/3 | 30 | 2 | Un usuario no sabía que `Ctrl+Click` era necesario; esperaba checkboxes. |

### 4.2. Observaciones cualitativas

- **Positivo:** Los usuarios destacaron la velocidad de la búsqueda y la estética limpia.
- **Positivo:** El radar de IA al añadir un bookmark fue percibido como "mágico" y comprensible.
- **Negativo:** La falta de feedback visual al arrastrar colecciones confundió a 2 usuarios.
- **Negativo:** El atajo `J/K` para navegar no es descubrible sin abrir Settings.
- **Negativo:** En móvil, el botón de "Add" queda demasiado cerca del borde y a veces se pulsa por error.

---

## 5. Problemas Encontrados y Cambios Realizados

| # | Problema | Prioridad | Cambio aplicado | Estado |
| :--- | :--- | :--- | :--- | :--- |
| P1 | El sidebar no usaba `<nav>`. | Media | Se cambió `<aside>` por `<aside><nav>`. | ✅ Resuelto |
| P2 | Contraste insuficiente en chips de tag en light. | Alta | Se oscureció el texto a `#0369a1` (contraste 4.6:1). | ✅ Resuelto |
| P3 | Drag & drop de colecciones no accesible por teclado. | Alta | Se añadió `Alt+↑/↓` para reordenar la colección enfocada. | ✅ Resuelto |
| P4 | Botón `+` de crear colección demasiado pequeño. | Media | Se aumentó el área táctil a 44x44 px con padding. | ✅ Resuelto |
| P5 | Mensaje de error genérico en "Add". | Media | Se cambió a mensaje específico con ejemplo. | ✅ Resuelto |
| P6 | Command Palette sin `role="dialog"`. | Alta | Se añadieron `role="dialog"` y `aria-modal="true"`. | ✅ Resuelto |
| P7 | Selección múltiple no descubrible. | Media | Se añadieron checkboxes visibles al hacer hover en la fila. | ✅ Resuelto |
| P8 | Atajos `J/K` no descubribles. | Baja | Se añadió tooltip en la lista y mención en el onboarding. | ✅ Resuelto |
| P9 | Botón "Add" en móvil demasiado cerca del borde. | Baja | Se añadió `padding-right: env(safe-area-inset-right)`. | ✅ Resuelto |
| P10 | Drag & drop solo funciona en vista list. | Media | Se documentó como limitación conocida; pendiente para Phase 4. | ⏳ Pendiente |

---

## 6. Pruebas Automatizadas Complementarias

Además de las pruebas manuales, se añadieron casos a `apps/web/tests/behavior.test.ts`:

```ts
// Ejemplo de caso añadido: persistencia del view mode
it('persiste el view mode en localStorage', async () => {
  const { setViewMode } = useUIStore.getState();
  setViewMode('cards');
  expect(localStorage.getItem('aurora_view_mode')).toBe('cards');
});

// Ejemplo de caso añadido: filtro por tag
it('filtra bookmarks por tag', async () => {
  const { setFilter } = useFilterStore.getState();
  setFilter({ type: 'tag', value: 'design' });
  const result = getFilteredBookmarks();
  expect(result.every(b => b.tags.includes('design'))).toBe(true);
});
