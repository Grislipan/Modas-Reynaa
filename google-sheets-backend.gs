/**
 * Modas Reyna — Backend gratuito en tiempo real con Google Sheets (Apps Script)
 *
 * Instrucciones rápidas:
 * 1. Abre tu hoja de cálculo en Google Sheets.
 * 2. Ve a Extensiones -> Apps Script.
 * 3. Borra el código de ejemplo, pega todo este archivo y guarda.
 * 4. Clic en "Implementar" -> "Nueva implementación" -> tipo "Aplicación web".
 *    - Ejecutar como: "Yo"
 *    - Quién tiene acceso: "Cualquier usuario"
 * 5. Copia la URL que termina en /exec y pégala en Modas Reyna.
 */

// Opcional: escribe un PIN secreto aquí (ej. 'reyna2026') y pon el mismo en la app.
const ACCESS_TOKEN = '';

const SHEET_NAMES = {
  SUMMARY: 'Resumen_Contable',
  ORDERS: 'Pedidos',
  LOTS: 'Lotes',
  SALES: 'Ventas',
  EXPENSES: 'Gastos',
  IDEAS: 'Ideas',
  CONFIG: 'Config',
};

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!isAuthorized_(params.token)) {
      return jsonResponse_({ ok: false, error: 'Token de acceso incorrecto.' });
    }

    const action = String(params.action || 'ping');
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      const cfg = readConfigMap_(ss);
      const lotsSheet = ss.getSheetByName(SHEET_NAMES.LOTS);
      const ordersSheet = ss.getSheetByName(SHEET_NAMES.ORDERS);
      const hasData =
        Boolean(cfg.revision) ||
        Boolean(lotsSheet && lotsSheet.getLastRow() > 1) ||
        Boolean(ordersSheet && ordersSheet.getLastRow() > 1);
      return jsonResponse_({
        ok: true,
        sheetName: ss.getName(),
        revision: Number(cfg.revision || 0),
        updatedAt: cfg.updatedAt || null,
        hasData: hasData,
      });
    }

    if (action === 'pull') {
      const data = readAllData_(ss);
      return jsonResponse_({
        ok: true,
        revision: data.meta.revision,
        updatedAt: data.meta.updatedAt,
        data: data,
      });
    }

    return jsonResponse_({ ok: false, error: 'Acción no reconocida.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);

    if (!isAuthorized_(body.token)) {
      return jsonResponse_({ ok: false, error: 'Token de acceso incorrecto.' });
    }

    if (body.action !== 'push' || !body.data || typeof body.data !== 'object') {
      return jsonResponse_({ ok: false, error: 'Payload inválido.' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const result = writeAllData_(ss, body.data);

    return jsonResponse_({
      ok: true,
      revision: result.revision,
      updatedAt: result.updatedAt,
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}

function isAuthorized_(token) {
  if (!ACCESS_TOKEN) return true;
  return String(token || '') === ACCESS_TOKEN;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function getOrCreateSheet_(ss, name) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  return sheet;
}

function styleTableSheet_(sheet, headers, rowCount, moneyCols) {
  sheet.setFrozenRows(1);
  const headerRange = sheet.getRange(1, 1, 1, headers.length);
  headerRange
    .setBackground('#6B21A8')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setHorizontalAlignment('left');

  if (rowCount > 0 && Array.isArray(moneyCols)) {
    moneyCols.forEach(function (colIdx) {
      sheet.getRange(2, colIdx, rowCount, 1).setNumberFormat('$#,##0.00');
    });
  }
  sheet.autoResizeColumns(1, headers.length);
}

function writeTable_(ss, sheetName, headers, rows, moneyCols) {
  const sheet = getOrCreateSheet_(ss, sheetName);
  sheet.clearContents();
  const matrix = [headers].concat(rows);
  sheet.getRange(1, 1, matrix.length, headers.length).setValues(matrix);
  styleTableSheet_(sheet, headers, rows.length, moneyCols);
}

function writeAllData_(ss, data) {
  const settings = data.settings || {};
  const lots = Array.isArray(data.lots) ? data.lots : [];
  const orders = Array.isArray(data.orders) ? data.orders : [];
  const sales = Array.isArray(data.sales) ? data.sales : [];
  const expenses = Array.isArray(data.monthlyExpenses) ? data.monthlyExpenses : [];
  const ideas = Array.isArray(data.suggestions) ? data.suggestions : [];
  const cvu = data.cvu || {};
  const meta = data.meta || {};

  const nowIso = new Date().toISOString();
  const prevCfg = readConfigMap_(ss);
  const nextRevision = Math.max(Number(meta.revision || 1), Number(prevCfg.revision || 0) + 1);

  // 1. Lotes
  const lotHeaders = [
    'ID', 'Fecha', 'Nombre', 'Categoria', 'Piezas_Totales', 'Piezas_Vendidas',
    'Costo_Lote', 'Extras', 'Precio_Venta', 'Costo_Unitario', 'Ganancia_Pza', 'ROI_Pct', 'Codigo_Barras'
  ];
  const lotRows = lots.map(function (l) {
    const totalP = Math.max(1, Number(l.totalPieces || 1));
    const inv = Number(l.lotCost || 0) + Number(l.extraCosts || 0);
    const unitCost = inv / totalP;
    const profit = Number(l.salePrice || 0) - unitCost;
    const roi = unitCost > 0 ? (profit / unitCost) * 100 : 0;
    return [
      String(l.id || ''),
      String(l.date || ''),
      String(l.name || ''),
      String(l.category || 'vestidos'),
      totalP,
      Number(l.soldPieces || 0),
      Number(l.lotCost || 0),
      Number(l.extraCosts || 0),
      Number(l.salePrice || 0),
      Math.round(unitCost * 100) / 100,
      Math.round(profit * 100) / 100,
      Math.round(roi * 10) / 10,
      String(l.barcode || ''),
    ];
  });
  writeTable_(ss, SHEET_NAMES.LOTS, lotHeaders, lotRows, [7, 8, 9, 10, 11]);

  // 2. Pedidos (Notas de Pedido)
  const orderHeaders = [
    'Folio', 'Fecha', 'Cliente', 'Celular', 'Medio_Contacto', 'Articulos',
    'Piezas', 'Subtotal', 'Envio', 'Total_Final', 'Entrega', 'Metodo_Pago', 'Items_JSON', 'ID'
  ];
  const orderRows = orders.map(function (o) {
    const items = Array.isArray(o.items) ? o.items : [];
    const pieces = items.reduce(function (sum, it) { return sum + Number(it.quantity || 0); }, 0);
    const summaryText = items.map(function (it) {
      return String(it.quantity || 1) + 'x ' + String(it.description || '');
    }).join(' | ');
    return [
      String(o.folio || ''),
      String(o.date || ''),
      String(o.customerName || ''),
      String(o.phone || ''),
      String(o.contactChannel || 'WhatsApp'),
      summaryText,
      pieces,
      Number(o.subtotal || 0),
      Number(o.shipping || 0),
      Number(o.total || 0),
      String(o.deliveryType || 'Recoge en tienda'),
      String(o.paymentMethod || 'Efectivo'),
      JSON.stringify(items),
      String(o.id || ''),
    ];
  });
  writeTable_(ss, SHEET_NAMES.ORDERS, orderHeaders, orderRows, [8, 9, 10]);

  // 3. Ventas
  const saleHeaders = [
    'ID', 'Fecha', 'ID_Lote', 'Prenda', 'Cantidad',
    'Precio_Unitario', 'Costo_Unitario', 'Total_Venta', 'Ganancia', 'Metodo_Pago', 'Notas'
  ];
  const saleRows = sales.map(function (s) {
    const qty = Math.max(1, Number(s.quantity || 1));
    const price = Number(s.unitPrice || 0);
    const cost = Number(s.unitCost || 0);
    const total = qty * price;
    const profit = qty * (price - cost);
    return [
      String(s.id || ''),
      String(s.date || ''),
      String(s.lotId || ''),
      String(s.lotName || ''),
      qty,
      price,
      cost,
      total,
      profit,
      String(s.paymentMethod || 'Efectivo'),
      String(s.notes || ''),
    ];
  });
  writeTable_(ss, SHEET_NAMES.SALES, saleHeaders, saleRows, [6, 7, 8, 9]);

  // 3. Gastos
  const expHeaders = ['ID', 'Fecha', 'Concepto', 'Categoria', 'Tipo', 'Monto'];
  const expRows = expenses.map(function (ex) {
    return [
      String(ex.id || ''),
      String(ex.date || ''),
      String(ex.name || ''),
      String(ex.category || 'Otros'),
      String(ex.type || 'Fijo'),
      Number(ex.amount || 0),
    ];
  });
  writeTable_(ss, SHEET_NAMES.EXPENSES, expHeaders, expRows, [6]);

  // 4. Ideas
  const ideaHeaders = ['ID', 'Titulo', 'Categoria', 'Notas', 'Votos', 'Aplicada'];
  const ideaRows = ideas.map(function (it) {
    return [
      String(it.id || ''),
      String(it.title || ''),
      String(it.category || ''),
      String(it.notes || ''),
      Number(it.votes || 0),
      Boolean(it.done),
    ];
  });
  writeTable_(ss, SHEET_NAMES.IDEAS, ideaHeaders, ideaRows, []);

  // 5. Config
  const cfgHeaders = ['Clave', 'Valor'];
  const cfgRows = [
    ['revision', String(nextRevision)],
    ['updatedAt', nowIso],
    ['currency', String(settings.currency || 'MXN')],
    ['theme', String(settings.theme || 'light')],
    ['targetMonthlyProfit', String(Number(settings.targetMonthlyProfit || 0))],
    ['activeMonth', String(settings.activeMonth || 'all')],
    ['cvu_json', JSON.stringify(cvu)],
  ];
  writeTable_(ss, SHEET_NAMES.CONFIG, cfgHeaders, cfgRows, []);

  // 6. Resumen Contable con fórmulas vivas
  const sumSheet = getOrCreateSheet_(ss, SHEET_NAMES.SUMMARY);
  sumSheet.clearContents();
  const summaryRows = [
    ['MODAS REYNA — RESUMEN CONTABLE EN VIVO', ''],
    ['Concepto', 'Valor'],
    ['Última sincronización', nowIso],
    ['Ingresos registrados (Libro de Ventas)', '=SUM(Ventas!H2:H)'],
    ['Ganancia bruta por ventas', '=SUM(Ventas!I2:I)'],
    ['Inversión total en lotes', '=SUM(Lotes!G2:G)+SUM(Lotes!H2:H)'],
    ['Gastos registrados', '=SUM(Gastos!F2:F)'],
    ['Utilidad neta (Ganancia ventas - Gastos)', '=B5-B7'],
    ['Piezas totales en lotes', '=SUM(Lotes!E2:E)'],
    ['Piezas vendidas en lotes', '=SUM(Lotes!F2:F)'],
    ['Total de pedidos registrados', '=COUNTA(Pedidos!A2:A)'],
    ['Ingresos totales en pedidos', '=SUM(Pedidos!J2:J)'],
  ];
  sumSheet.getRange(1, 1, summaryRows.length, 2).setValues(summaryRows);
  sumSheet.getRange(1, 1, 1, 2).setBackground('#EC4899').setFontColor('#FFFFFF').setFontWeight('bold');
  sumSheet.getRange(2, 1, 1, 2).setBackground('#6B21A8').setFontColor('#FFFFFF').setFontWeight('bold');
  sumSheet.getRange(4, 2, 5, 1).setNumberFormat('$#,##0.00');
  sumSheet.getRange(12, 2, 1, 1).setNumberFormat('$#,##0.00');
  sumSheet.getRange(8, 1, 1, 2).setFontWeight('bold');
  sumSheet.autoResizeColumns(1, 2);

  return { revision: nextRevision, updatedAt: nowIso };
}

function readConfigMap_(ss) {
  const sheet = ss.getSheetByName(SHEET_NAMES.CONFIG);
  const map = {};
  if (!sheet || sheet.getLastRow() < 2) return map;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  rows.forEach(function (r) {
    if (r[0]) map[String(r[0])] = String(r[1] || '');
  });
  return map;
}

function formatDateCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return String(val || '').trim();
}

function readSheetRows_(ss, name, colCount) {
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, colCount).getValues();
}

function readAllData_(ss) {
  const cfg = readConfigMap_(ss);

  const lots = readSheetRows_(ss, SHEET_NAMES.LOTS, 13).map(function (r) {
    return {
      id: String(r[0] || ''),
      date: formatDateCell_(r[1]),
      name: String(r[2] || ''),
      category: String(r[3] || 'vestidos'),
      totalPieces: Number(r[4] || 1),
      soldPieces: Number(r[5] || 0),
      lotCost: Number(r[6] || 0),
      extraCosts: Number(r[7] || 0),
      salePrice: Number(r[8] || 0),
      barcode: String(r[12] || ''),
    };
  }).filter(function (l) { return l.id && l.name; });

  const orders = readSheetRows_(ss, SHEET_NAMES.ORDERS, 14).map(function (r) {
    let items = [];
    try {
      if (r[12]) items = JSON.parse(String(r[12]));
    } catch (_) {}
    return {
      id: String(r[13] || r[0] || ''),
      folio: String(r[0] || ''),
      date: formatDateCell_(r[1]),
      customerName: String(r[2] || ''),
      phone: String(r[3] || ''),
      contactChannel: String(r[4] || 'WhatsApp'),
      items: Array.isArray(items) ? items : [],
      subtotal: Number(r[7] || 0),
      shipping: Number(r[8] || 0),
      total: Number(r[9] || 0),
      deliveryType: String(r[10] || 'Recoge en tienda'),
      paymentMethod: String(r[11] || 'Efectivo'),
      createdAt: cfg.updatedAt || new Date().toISOString(),
    };
  }).filter(function (o) { return o.id && o.folio; });

  const sales = readSheetRows_(ss, SHEET_NAMES.SALES, 11).map(function (r) {
    return {
      id: String(r[0] || ''),
      date: formatDateCell_(r[1]),
      lotId: String(r[2] || ''),
      lotName: String(r[3] || ''),
      quantity: Number(r[4] || 1),
      unitPrice: Number(r[5] || 0),
      unitCost: Number(r[6] || 0),
      paymentMethod: String(r[9] || 'Efectivo'),
      notes: String(r[10] || ''),
    };
  }).filter(function (s) { return s.id; });

  const monthlyExpenses = readSheetRows_(ss, SHEET_NAMES.EXPENSES, 6).map(function (r) {
    return {
      id: String(r[0] || ''),
      date: formatDateCell_(r[1]),
      name: String(r[2] || ''),
      category: String(r[3] || 'Otros'),
      type: String(r[4] || 'Fijo'),
      amount: Number(r[5] || 0),
    };
  }).filter(function (e) { return e.id && e.name; });

  const suggestions = readSheetRows_(ss, SHEET_NAMES.IDEAS, 6).map(function (r) {
    return {
      id: String(r[0] || ''),
      title: String(r[1] || ''),
      category: String(r[2] || 'Ventas y Promos'),
      notes: String(r[3] || ''),
      votes: Number(r[4] || 1),
      done: Boolean(r[5]),
    };
  }).filter(function (it) { return it.id && it.title; });

  let cvu = {};
  try {
    if (cfg.cvu_json) cvu = JSON.parse(cfg.cvu_json);
  } catch (_) {}

  return {
    settings: {
      currency: cfg.currency || 'MXN',
      theme: cfg.theme || 'light',
      targetMonthlyProfit: Number(cfg.targetMonthlyProfit || 10000),
      activeMonth: cfg.activeMonth || 'all',
    },
    lots: lots,
    orders: orders,
    sales: sales,
    monthlyExpenses: monthlyExpenses,
    suggestions: suggestions,
    cvu: cvu,
    meta: {
      revision: Number(cfg.revision || 1),
      updatedAt: cfg.updatedAt || new Date().toISOString(),
    },
  };
}
