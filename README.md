# Backend API - Formulario de Contacto

Este documento describe la implementación del backend para el formulario de contacto de Grupo Jooz.

## 🚀 Funcionalidad

El backend permite enviar los datos del formulario de cotización por correo electrónico a las direcciones especificadas:
- `grupojooz@gmail.com`
- `oropeza920@gmail.com`

## 📁 Estructura

```
src/
└── app/
    └── api/
        └── contact/
            └── route.ts    # API endpoint para el formulario
```

## 🔧 Configuración Requerida

### Variables de Entorno

Crea un archivo `.env.local` en la raíz del proyecto con las siguientes variables:

```bash
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu-email@gmail.com
SMTP_PASS=tu-app-password
```

### Configuración para Gmail

1. **Habilitar 2FA**: Ve a tu cuenta de Google y habilita la autenticación de dos factores.

2. **Crear Contraseña de Aplicación**:
   - Ve a [Google App Passwords](https://myaccount.google.com/apppasswords)
   - Selecciona "Correo" y "Otro (Nombre personalizado)"
   - Ingresa "Grupo Jooz Website" y genera la contraseña
   - Usa esta contraseña en `SMTP_PASS`

### Configuración para Otros Proveedores

#### Outlook/Hotmail
```bash
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
```

#### Yahoo
```bash
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
```

## 📧 Formato del Correo

Los correos enviados incluyen:

- **Asunto**: `Nueva Cotización de Proyecto - [Nombre del Cliente]`
- **Destinatarios**: grupojooz@gmail.com, oropeza920@gmail.com
- **Contenido**: Formato HTML con todos los datos del formulario organizados visualmente

## ✅ Validación

El backend valida:
- Campos obligatorios: nombre, email, teléfono, tipo de proyecto, descripción
- Formato de email válido
- Conexión SMTP válida antes de enviar

## 🚀 Despliegue en Vercel

### 1. Variables de Entorno en Vercel

En el dashboard de Vercel:
1. Ve a tu proyecto
2. Settings → Environment Variables
3. Agrega las variables SMTP

### 2. Dependencias

Las dependencias necesarias están incluidas:
```json
{
  "dependencies": {
    "nodemailer": "^6.9.7",
    "@types/nodemailer": "^6.4.14"
  }
}
```

### 3. Ruta de la API

La API está disponible en:
```
POST /api/contact
```

## 🧪 Pruebas Locales

1. **Instalar dependencias**:
   ```bash
   npm install
   ```

2. **Crear archivo .env.local**:
   ```bash
   cp .env.example .env.local
   # Edita con tus credenciales
   ```

3. **Iniciar desarrollo**:
   ```bash
   npm run dev
   ```

4. **Probar endpoint**:
   ```bash
   curl -X POST http://localhost:3000/api/contact \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Juan Pérez",
       "email": "juan@example.com",
       "phone": "+58 414-1234567",
       "company": "Empresa XYZ",
       "projectType": "web",
       "budget": "1000-3000",
       "description": "Necesito una página web para mi negocio"
     }'
   ```

## 🔒 Seguridad

- **Contraseñas de Aplicación**: Usa contraseñas de aplicación en lugar de contraseñas de cuenta
- **Variables de Entorno**: Nunca commitees credenciales al repositorio
- **Validación**: Validación de datos del formulario antes del envío
- **HTTPS**: Asegúrate de usar HTTPS en producción

## 📊 Monitoreo

### Errores Comunes

1. **Authentication Failed**: Verifica usuario y contraseña de aplicación
2. **Connection Timeout**: Verifica configuración SMTP y firewall
3. **Invalid Email**: Verifica formato de email

### Logs

Los errores se registran en la consola y se devuelven como respuestas JSON con códigos de estado apropiados.

## 🔄 Mantenimiento

- **Renovar Contraseñas**: Renueva las contraseñas de aplicación periódicamente
- **Monitorear Uso**: Vigila el uso de la API para detectar abusos
- **Actualizar Dependencias**: Mantén nodemailer actualizado

## 📞 Soporte

Para soporte técnico:
- Revisa los logs de Vercel
- Verifica la configuración SMTP
- Prueba con herramientas como [Mailtrap](https://mailtrap.io/) para desarrollo