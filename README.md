# ui-moto — Censo MOTO 2026 · Control de mototaxi

Frontend del **Sistema de Censo “MOTO 2026”** de la Secretaría de Movilidad del Estado de Oaxaca (SEMOVI): padrón y verificación pública de mototaxis.

> Parte del trabajo de José Gerardo Luis Valencia en SEMOVI (jul 2025 – jul 2026). El backend es [ws-moto](https://github.com/josegerardolv/ws-moto) (NestJS, repositorio privado).

## Qué hace

- Valida identidades y consulta concesiones oficiales.
- Administra entidades operativas del padrón de mototaxis.
- Genera alertas de riesgo para supervisión y toma de decisiones.
- Emite constancias con control antifraude.
- Verificación ciudadana con lectura de códigos QR en tiempo real.
- Autocompletado geográfico por código postal.

## Stack

`Angular 20` `TypeScript` `Tailwind CSS` `Angular Material` `REST API` `Docker` `nginx`

- Frontend en Angular 20 / TypeScript, con Tailwind CSS y Angular Material.
- Lectura de QR con `@zxing/ngx-scanner` y generación con `qrcode`.
- Despliegue contenerizado con `Dockerfile` y `nginx.conf`.
- Integración con IAM documentada en `INSTRUCCIONES-INTEGRACION-IAM-FRONT.md`.
- Requisitos: Node >= 18.13, npm >= 8.19.

## Cómo correrlo

```bash
# Instalar dependencias
npm install

# Desarrollo
npm start

# Build de producción
npm run build:prod
```

El build se sirve con nginx según `nginx.conf`, y se puede contenerizar con el `Dockerfile` incluido. También hay `npm test` y `npm run lint`.

## Estructura

```
src/            # Código fuente Angular
angular.json    # Configuración del proyecto
tailwind.config.js
nginx.conf      # Servidor de producción
Dockerfile      # Imagen de despliegue
INSTRUCCIONES-INTEGRACION-IAM-FRONT.md
```

## Proyecto relacionado

- **ws-moto** — Backend en NestJS / TypeScript (privado, SEMOVI).
- **Perfil de GitHub:** [github.com/josegerardolv](https://github.com/josegerardolv) · **Perfil público:** https://muse.ai/s/perfil-de-programador-x0x06xs0xhqcxgxgxh/nvnysT3hrJR1eWUBFgBmADeXk3y7LZGCEaAP2d5Qk0U
