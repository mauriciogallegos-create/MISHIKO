@echo off
setlocal enabledelayedexpansion
title MISHIKO - Sistema de Pedidos Inteligente
echo ========================================================
echo   MISHIKO - Sistema de Pedidos y Mascota Virtual 3D
echo   Base de Datos: H2 Integrada (Sin necesidad de XAMPP)
echo ========================================================
echo.

:: Detectar y configurar Java 21 automáticamente
if not defined JAVA_HOME (
    if exist "C:\Users\Usuario\.jdks\jbr-21.0.11" (
        set "JAVA_HOME=C:\Users\Usuario\.jdks\jbr-21.0.11"
        set "PATH=!JAVA_HOME!\bin;!PATH!"
    )
) else (
    if exist "C:\Users\Usuario\.jdks\jbr-21.0.11" (
        "%JAVA_HOME%\bin\java" -version 2>&1 | findstr /i "1.8" >nul
        if not errorlevel 1 (
            set "JAVA_HOME=C:\Users\Usuario\.jdks\jbr-21.0.11"
            set "PATH=!JAVA_HOME!\bin;!PATH!"
        )
    )
)

:: 1. Iniciar Backend Spring Boot con Base de Datos H2 integrada
echo [1/2] Iniciando Backend Spring Boot en el puerto 8080...
echo.
echo    Cuando el servidor arranque correctamente, abre en tu navegador:
echo    ----------------------------------------------------------------
echo    * Menu Cliente (QR Mesa 1):  http://localhost:8080/api/menu.html?restauranteId=1^&mesa=1^&mesaId=1
echo    * Pagina de Inicio / QR:     http://localhost:8080/api/index.html
echo    * Panel de Administracion:   http://localhost:8080/api/admin/dashboard.html
echo                                 (Usuario: admin@mishiko.com  /  Clave: admin123)
echo    * Gestion de Mesas y QR:     http://localhost:8080/api/admin/mesas.html
echo    * Gestion de Categorias:     http://localhost:8080/api/admin/categorias.html
echo    * Consola de Cocina:         http://localhost:8080/api/cocina/consola.html
echo    * Mascota Virtual Michi:     http://localhost:8080/api/mascota/michi.html
echo    * Consola BD H2:             http://localhost:8080/h2-console
echo    ----------------------------------------------------------------
echo.

cd backend
mvn spring-boot:run
