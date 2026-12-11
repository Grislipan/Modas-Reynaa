# Modas Reyna — Next.js + React + TypeScript + Google Sheets

Aplicación web boutique para control de lotes de ropa, ROI por pieza, contabilidad mensual, modelo CVU y sincronización gratuita en tiempo real con **Google Sheets**.

## Cómo ejecutar el proyecto localmente

```bash
npm install
npm run dev
```

Comandos de verificación y producción:

```bash
npm run typecheck   # Verifica TypeScript sin emitir archivos
npm test            # Ejecuta pruebas unitarias de dominio y contabilidad
npm run build       # Compila versión de producción
npm run start       # Sirve la app compilada
```

---

## Conectar Modas Reyna a Google Sheets (Base de Datos Gratis en la Nube)

Tu negocio guarda toda la información en este dispositivo de forma automática, y si la conectas a **Google Sheets** tendrás una base de datos real en la nube **100% gratis** sin pagar servidores ni bases de datos externas.

### Pasos (toma menos de 3 minutos)

1. **Crea tu hoja en Google Sheets**:
   - Entra a [sheets.google.com](https://sheets.google.com) con tu cuenta de Google y crea una hoja en blanco llamada por ejemplo `Modas Reyna Contabilidad`.

2. **Pega el conector (`Apps Script`)**:
   - En tu hoja de cálculo, ve al menú superior **Extensiones → Apps Script**.
   - Borra el código de ejemplo (`function myFunction()...`).
   - Copia todo el contenido de [google-sheets-backend.gs](file:///c:/Users/grisl/OneDrive/Escritorio/Modas%20Reyna/google-sheets-backend.gs) (o haz clic en **"Copiar código Apps Script"** dentro de la app web) y pégalo ahí.
   - Guarda el proyecto (`Ctrl + S`).

3. **Publica como Aplicación Web**:
   - Haz clic en el botón azul **Implementar → Nueva implementación**.
   - En el engrane de tipo, selecciona **Aplicación web**.
   - **Ejecutar como**: `Yo` (tu correo).
   - **Quién tiene acceso**: `Cualquier usuario` (necesario para que tu página web pueda leer y guardar sin errores de permisos; opcionalmente puedes poner un PIN secreto en `ACCESS_TOKEN` dentro del script).
   - Clic en **Implementar**, autoriza los permisos cuando Google te lo pida y **copia la URL que termina en `/exec`**.

4. **Conecta la app**:
   - Abre Modas Reyna, toca el botón **"Solo local / Sheets"** arriba a la derecha.
   - Pega la URL `/exec` y haz clic en **Probar y Conectar**.

### ¿Qué pestañas crea automáticamente en tu Google Sheet?
- **`Resumen_Contable`**: Totales vivos con fórmulas (`Ingresos`, `Ganancia bruta`, `Gastos`, `Utilidad neta`, `Piezas vendidas`, `Total de pedidos`).
- **`Pedidos`**: Todas tus Notas de Pedido (folio, fecha, cliente, celular, WhatsApp/Facebook, prendas, envío, total, entrega y pago).
- **`Lotes`**: Todos tus lotes con costo por pieza, ganancia y ROI %.
- **`Ventas`**: Libro diario de movimientos con fecha, cantidad y método de pago (`Transferencia`, `Depósito`, `Efectivo`, `Tarjeta`).
- **`Gastos`**: Gastos fijos y variables por categoría.
- **`Ideas`**: Tu buzón de estrategias.
- **`Config`**: Moneda, tema y parámetros del Modelo CVU.
