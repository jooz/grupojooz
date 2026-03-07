import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { name, email, phone, company, projectType, budget, description } = body;

        // Validación de campos requeridos
        if (!name || !email || !phone || !projectType || !description) {
            return NextResponse.json(
                { error: 'Todos los campos obligatorios deben ser completados' },
                { status: 400 }
            );
        }

        // Configuración del transportador de correo
        const transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT || '587'),
            secure: process.env.SMTP_SECURE === 'true', // true para 465, false para otros puertos
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS,
            },
        });

        // Validación del transportador
        await transporter.verify();

        // Contenido del correo
        const mailOptions = {
            from: {
                name: 'Formulario de Contacto - Grupo Jooz',
                address: process.env.SMTP_USER || 'grupojooz@gmail.com',
            },
            to: ['grupojooz@gmail.com', 'oropeza920@gmail.com'],
            subject: `Nueva Cotización de Proyecto - ${name}`,
            html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Nueva Cotización de Proyecto</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f8f9fa;
            }
            .container {
              background: white;
              padding: 30px;
              border-radius: 8px;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            }
            .header {
              border-bottom: 3px solid #8c25f4;
              padding-bottom: 20px;
              margin-bottom: 30px;
            }
            .header h1 {
              margin: 0;
              color: #8c25f4;
              font-size: 24px;
            }
            .content {
              margin-bottom: 30px;
            }
            .field {
              margin-bottom: 15px;
              padding: 15px;
              background: #f8f9fa;
              border-radius: 4px;
              border-left: 4px solid #8c25f4;
            }
            .field-label {
              font-weight: bold;
              color: #666;
              font-size: 12px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              margin-bottom: 5px;
            }
            .field-value {
              font-size: 16px;
              color: #333;
            }
            .footer {
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #eee;
              font-size: 12px;
              color: #666;
            }
            .highlight {
              background: #fff3cd;
              border: 1px solid #ffeaa7;
              padding: 10px;
              border-radius: 4px;
              margin: 15px 0;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🚀 Nueva Cotización de Proyecto</h1>
              <p style="margin: 10px 0 0 0; color: #666;">Recibido el ${new Date().toLocaleString('es-ES')}</p>
            </div>
            
            <div class="content">
              <div class="field">
                <div class="field-label">Información del Cliente</div>
                <div class="field-value"><strong>Nombre:</strong> ${name}</div>
                <div class="field-value"><strong>Email:</strong> ${email}</div>
                <div class="field-value"><strong>Teléfono:</strong> ${phone}</div>
                ${company ? `<div class="field-value"><strong>Empresa:</strong> ${company}</div>` : ''}
              </div>

              <div class="field">
                <div class="field-label">Detalles del Proyecto</div>
                <div class="field-value"><strong>Tipo de Proyecto:</strong> ${projectType}</div>
                ${budget ? `<div class="field-value"><strong>Presupuesto Estimado:</strong> ${budget}</div>` : ''}
              </div>

              <div class="field">
                <div class="field-label">Descripción del Proyecto</div>
                <div class="field-value" style="white-space: pre-line;">${description}</div>
              </div>

              <div class="highlight">
                <strong>💡 Acción Requerida:</strong> Por favor contacte al cliente lo antes posible para discutir los detalles del proyecto y proporcionar una cotización.
              </div>
            </div>

            <div class="footer">
              <p><strong>Grupo Jooz - Desarrollo Web y Móvil del Futuro</strong></p>
              <p>Transformamos su visión digital con Soluciones de Software de Alto Impacto</p>
              <p style="margin-top: 10px; font-size: 11px; color: #999;">
                Este mensaje fue generado automáticamente desde el formulario de contacto de la página web.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
        };

        // Envío del correo
        await transporter.sendMail(mailOptions);

        return NextResponse.json(
            {
                message: 'Formulario enviado exitosamente',
                success: true
            },
            { status: 200 }
        );

    } catch (error) {
        console.error('Error al enviar el formulario:', error);

        return NextResponse.json(
            {
                error: 'Error al procesar el formulario. Por favor intente de nuevo.',
                success: false
            },
            { status: 500 }
        );
    }
}