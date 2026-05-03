@echo off
REM crear_estructura.bat
REM Crea la arquitectura base del proyecto "Puntos Directivos Ciegos"

echo Creando estructura del proyecto Puntos Directivos Ciegos...

REM =========================
REM Carpetas principales
REM =========================

mkdir frontend
mkdir frontend\css
mkdir frontend\js
mkdir frontend\js\modules
mkdir frontend\assets
mkdir frontend\assets\icons
mkdir frontend\assets\images

mkdir backend
mkdir backend\app
mkdir backend\app\routes
mkdir backend\app\services
mkdir backend\app\models
mkdir backend\data

mkdir docs

REM =========================
REM Archivos raiz
REM =========================

type nul > README.md

REM =========================
REM Frontend
REM =========================

type nul > frontend\index.html

type nul > frontend\css\styles.css
type nul > frontend\css\layout.css
type nul > frontend\css\components.css

type nul > frontend\js\app.js
type nul > frontend\js\router.js
type nul > frontend\js\state.js
type nul > frontend\js\scoring.js
type nul > frontend\js\dashboard.js

type nul > frontend\js\modules\index.js
type nul > frontend\js\modules\sesgo-confirmacion.js
type nul > frontend\js\modules\efecto-anclaje.js

REM =========================
REM Backend Python opcional
REM =========================

type nul > backend\main.py
type nul > backend\requirements.txt

type nul > backend\app\__init__.py
type nul > backend\app\routes\__init__.py
type nul > backend\app\routes\evaluations.py

type nul > backend\app\services\__init__.py
type nul > backend\app\services\scoring_service.py

type nul > backend\app\models\__init__.py
type nul > backend\app\models\evaluation_model.py

type nul > backend\data\evaluations.json

REM =========================
REM Documentacion
REM =========================

type nul > docs\arquitectura.md
type nul > docs\modulos_puntos_ciegos.md

echo.
echo Estructura creada correctamente.
echo Proyecto listo en la carpeta PDC.
echo.

pause