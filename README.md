# Puntos Directivos Ciegos

Aplicación web modular para entrenamiento ejecutivo en detección de puntos ciegos cognitivos aplicados a la toma de decisiones empresariales.

El objetivo del sistema es ayudar a directivos, líderes y equipos de alta responsabilidad a mejorar su percepción del entorno, evaluar evidencia crítica y reducir sesgos en decisiones estratégicas.

---

## Estado del proyecto

Versión inicial:

- Frontend estático con HTML, CSS y JavaScript modular.
- Dos módulos funcionales:
  - Sesgo de confirmación.
  - Efecto anclaje.
- Evaluación local en navegador.
- Persistencia de progreso en `localStorage`.
- Preparado para despliegue gratuito en Vercel.
- Backend Python reservado para futuras evaluaciones avanzadas.

---

## Estructura del proyecto

```txt
PDC/
│
├── README.md
├── crear_estructura.bat
│
├── frontend/
│   ├── index.html
│   ├── css/
│   │   ├── styles.css
│   │   ├── layout.css
│   │   └── components.css
│   │
│   ├── js/
│   │   ├── app.js
│   │   ├── router.js
│   │   ├── state.js
│   │   ├── scoring.js
│   │   ├── dashboard.js
│   │   │
│   │   └── modules/
│   │       ├── index.js
│   │       ├── sesgo-confirmacion.js
│   │       └── efecto-anclaje.js
│   │
│   └── assets/
│       ├── icons/
│       └── images/
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── app/
│   └── data/
│
└── docs/