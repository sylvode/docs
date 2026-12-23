---
title: Instalación
description: "Instala WAF usando Docker Compose, Cargo o compilando desde el código fuente. Incluye requisitos previos, notas de plataforma y verificación post-instalación."
---
# Instalación

WAF admite tres métodos de instalación. Elige el que mejor se adapte a tu flujo de trabajo.

::: tip Recomendado
**Docker Compose** es la forma más rápida de comenzar. Levanta WAF, PostgreSQL y la interfaz de administración con un solo comando.
:::

## Requisitos Previos

| Requisito | Mínimo | Notas |
|-----------|--------|-------|
| Sistema Operativo | Linux (x86_64, aarch64), macOS (12+) | Windows vía WSL2 |
| PostgreSQL | 16+ | Incluido en Docker Compose |
| Rust (solo compilación desde código fuente) | 1.95 | No necesario para instalación Docker |
| Node.js (solo compilación de interfaz de administración) | 18+ | No necesario para instalación Docker |
| Docker | 20.10+ | O Podman 3.0+ |
| Espacio en Disco | 500 MB | ~100 MB binario + ~400 MB datos PostgreSQL |
| RAM | 512 MB | 2 GB+ recomendado para producción |

## Método 1: Docker Compose (Recomendado)

Clona el repositorio e inicia todos los servicios con Docker Compose:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Review and edit environment variables in docker-compose.yml
# (database password, admin credentials, listen ports)
docker compose up -d
```

Esto inicia tres contenedores:

| Contenedor | Puerto | Descripción |
|------------|--------|-------------|
| `waf` | `80`, `443` | Proxy inverso (HTTP + HTTPS) |
| `waf` | `9527` | API de administración + interfaz Vue 3 |
| `postgres` | `5432` | Base de datos PostgreSQL 16 |

Verifica la implementación:

```bash
# Check container status
docker compose ps

# Check health endpoint
curl http://localhost:9527/health
```

Abre la interfaz de administración en `http://localhost:9527` e inicia sesión con las credenciales predeterminadas: `admin` / `admin`.

::: warning Cambiar Contraseña Predeterminada
Cambia la contraseña de administrador predeterminada inmediatamente después del primer inicio de sesión. Ve a **Configuración > Cuenta** en la interfaz de administración o usa la API.
:::

### Docker Compose con Podman

Si usas Podman en lugar de Docker:

```bash
podman-compose up -d --build
```

::: info DNS de Podman
Al usar Podman, la dirección del resolvedor DNS para la comunicación entre contenedores es `10.89.0.1` en lugar del `127.0.0.11` de Docker. El archivo `docker-compose.yml` incluido maneja esto automáticamente.
:::

## Método 2: Instalación con Cargo

Si tienes Rust instalado, puedes instalar WAF desde el repositorio:

```bash
git clone https://github.com/sylvode/waf
cd waf
cargo build --release
```

El binario se encuentra en `target/release/prx-waf`. Cópialo a tu PATH:

```bash
sudo cp target/release/prx-waf /usr/local/bin/prx-waf
```

::: warning Dependencias de Compilación
La compilación con Cargo compila dependencias nativas. En Debian/Ubuntu puede ser necesario:
```bash
sudo apt install -y build-essential pkg-config libssl-dev
```
En macOS, se requieren las Xcode Command Line Tools:
```bash
xcode-select --install
```
:::

### Configuración de la Base de Datos

WAF requiere una base de datos PostgreSQL 16+:

```bash
# Create database and user
createdb prx_waf
createuser prx_waf

# Run migrations
./target/release/prx-waf -c configs/default.toml migrate

# Create default admin user (admin/admin)
./target/release/prx-waf -c configs/default.toml seed-admin
```

### Iniciar el Servidor

```bash
./target/release/prx-waf -c configs/default.toml run
```

Esto inicia el proxy inverso en los puertos 80/443 y la API de administración en el puerto 9527.

## Método 3: Compilar desde el Código Fuente (Desarrollo)

Para desarrollo con recarga en vivo de la interfaz de administración:

```bash
git clone https://github.com/sylvode/waf
cd waf

# Build the Rust backend
cargo build

# Build the admin UI
cd web/admin-ui
npm install
npm run build
cd ../..

# Start the development server
cargo run -- -c configs/default.toml run
```

### Compilar la Interfaz de Administración para Producción

```bash
cd web/admin-ui
npm install
npm run build
```

Los archivos compilados se incrustan en el binario Rust en tiempo de compilación y son servidos por el servidor de API.

## Servicio systemd

Para implementaciones en producción en bare metal, crea un servicio systemd:

```ini
# /etc/systemd/system/prx-waf.service
[Unit]
Description=WAF Web Application Firewall
After=network.target postgresql.service

[Service]
Type=simple
User=waf
ExecStart=/usr/local/bin/prx-waf -c /etc/waf/config.toml run
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now prx-waf
sudo systemctl status prx-waf
```

## Verificar la Instalación

Después de la instalación, verifica que WAF esté en ejecución:

```bash
# Check health endpoint
curl http://localhost:9527/health

# Check admin UI
curl -s http://localhost:9527 | head -5
```

Inicia sesión en la interfaz de administración en `http://localhost:9527` para verificar que el panel carga correctamente.

## Próximos Pasos

- [Inicio Rápido](#quickstart) -- Protege tu primera aplicación en 5 minutos
- [Configuración](/es/waf/configuration/) -- Personaliza los ajustes de WAF
- [Motor de Reglas](/es/waf/rules/) -- Comprende el pipeline de detección

---

## Inicio Rápido {#quickstart}

Esta guía te lleva de cero a una aplicación web completamente protegida en menos de 5 minutos. Al final, WAF estará enviando tráfico a tu backend, bloqueando ataques comunes y registrando eventos de seguridad.

::: tip Requisitos Previos
Necesitas Docker y Docker Compose instalados. Consulta la [Guía de Instalación](/es/waf/getting-started/installation) para otros métodos.
:::

### Paso 1: Iniciar WAF

Clona el repositorio e inicia todos los servicios:

```bash
git clone https://github.com/sylvode/waf
cd waf
docker compose up -d
```

Verifica que todos los contenedores estén en ejecución:

```bash
docker compose ps
```

Salida esperada:

```
NAME         SERVICE     STATUS
waf      waf     running
postgres     postgres    running
```

### Paso 2: Iniciar Sesión en la Interfaz de Administración

Abre tu navegador y navega a `http://localhost:9527`. Inicia sesión con las credenciales predeterminadas:

- **Usuario:** `admin`
- **Contraseña:** `admin`

::: warning
Cambia la contraseña predeterminada inmediatamente después de tu primer inicio de sesión.
:::

### Paso 3: Agregar un Host Backend

Agrega tu primer host protegido a través de la interfaz de administración o vía la API:

**Vía Interfaz de Administración:**
1. Navega a **Hosts** en la barra lateral
2. Haz clic en **Agregar Host**
3. Completa:
   - **Host:** `example.com` (el dominio que deseas proteger)
   - **Host Remoto:** `192.168.1.100` (la IP de tu servidor backend)
   - **Puerto Remoto:** `8080` (el puerto de tu servidor backend)
   - **Estado de Guardia:** Habilitado
4. Haz clic en **Guardar**

**Vía API:**

```bash
# Obtain a JWT token
TOKEN=$(curl -s -X POST http://localhost:9527/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin"}' | jq -r '.token')

# Add a host
curl -X POST http://localhost:9527/api/hosts \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "host": "example.com",
    "port": 80,
    "remote_host": "192.168.1.100",
    "remote_port": 8080,
    "guard_status": true
  }'
```

### Paso 4: Probar la Protección

Envía una solicitud legítima a través del proxy:

```bash
curl -H "Host: example.com" http://localhost/
```

Deberías recibir la respuesta normal de tu backend. Ahora prueba que el WAF bloquee un intento de inyección SQL:

```bash
curl -H "Host: example.com" "http://localhost/?id=1%20OR%201=1--"
```

Respuesta esperada: **403 Forbidden**

Prueba un intento de XSS:

```bash
curl -H "Host: example.com" "http://localhost/?q=<script>alert(1)</script>"
```

Respuesta esperada: **403 Forbidden**

Prueba un intento de path traversal:

```bash
curl -H "Host: example.com" "http://localhost/../../etc/passwd"
```

Respuesta esperada: **403 Forbidden**

### Paso 5: Monitorear Eventos de Seguridad

Visualiza los ataques bloqueados en la interfaz de administración:

1. Navega a **Eventos de Seguridad** en la barra lateral
2. Deberías ver las solicitudes bloqueadas del Paso 4
3. Cada evento muestra el tipo de ataque, la IP de origen, la regla coincidente y la marca de tiempo

O consulta los eventos vía la API:

```bash
curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:9527/api/security-events
```

```json
{
  "events": [
    {
      "id": 1,
      "host": "example.com",
      "source_ip": "172.18.0.1",
      "attack_type": "sqli",
      "rule_id": "CRS-942100",
      "action": "block",
      "timestamp": "2026-03-21T10:05:32Z"
    }
  ]
}
```

### Paso 6: Habilitar el Monitoreo en Tiempo Real (Opcional)

Conéctate al endpoint WebSocket para eventos de seguridad en vivo:

```bash
# Using websocat or similar WebSocket client
websocat ws://localhost:9527/ws/events
```

Los eventos se transmiten en tiempo real a medida que los ataques son detectados y bloqueados.

### Qué Tienes Ahora

Después de completar estos pasos, tu configuración incluye:

| Componente | Estado |
|------------|--------|
| Proxy inverso | Escuchando en el puerto 80/443 |
| Motor WAF | Pipeline de detección de 16 fases activo |
| Reglas integradas | OWASP CRS (310+ reglas) habilitadas |
| Interfaz de administración | Ejecutándose en el puerto 9527 |
| PostgreSQL | Almacenando configuración, reglas y eventos |
| Monitoreo en tiempo real | Flujo de eventos WebSocket disponible |

### Próximos Pasos

- [Motor de Reglas](/es/waf/rules/) -- Comprende cómo funciona el motor de reglas YAML
- [Sintaxis YAML](/es/waf/rules/#yaml-syntax) -- Aprende el esquema de reglas para reglas personalizadas
- [Proxy Inverso](/es/waf/gateway/#reverse-proxy) -- Configura el balanceo de carga y el enrutamiento ascendente
- [SSL/TLS](/es/waf/gateway/#ssl-tls) -- Habilita HTTPS con certificados Let's Encrypt automáticos
- [Referencia de Configuración](/es/waf/configuration/#reference) -- Ajusta cada aspecto de WAF
