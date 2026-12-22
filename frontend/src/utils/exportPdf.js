import { jsPDF } from 'jspdf';

/**
 * Genera el PDF real del reporte a partir del payload de
 * GET /api/observatorio/reporte (o del estado actual si la API no responde).
 * No usa html2canvas: dibuja directamente con jsPDF para que el archivo
 * sea nítido y ligero incluso sin datos (KPIs en 0 / Sin datos).
 */

// Paleta "Ruralmente Moderno" (mismos tokens que la UI)
const VERDE_OSCURO = [27, 54, 36]; // #1B3624 Bosque
const VERDE = [30, 107, 59]; // #1E6B3B Verde institucional
const DORADO = [229, 169, 28]; // #E5A91C Mostaza
const GRIS = [90, 107, 93]; // #5A6B5D tinta secundaria
const LINEA = [220, 227, 220]; // #DCE3DC borde fino
const PISTA = [237, 241, 237]; // #EDF1ED pista de barras

// Semáforo sobrio por clave (no se depende del color que envíe la API)
const COLOR_SEMAFORO = {
  estable: [30, 107, 59], // #1E6B3B
  seguimiento_preventivo: [201, 138, 20], // #C98A14
  atencion_prioritaria: [168, 50, 45], // #A8322D
};

const FOCO_LABEL = {
  productividad: 'Bienestar para la Productividad (Fincas y Empresas)',
  comunidad: 'Desarrollo Rural Comunitario (Alcaldías y ONG)',
};
const PERIODO_LABEL = {
  '7d': 'Últimos 7 días',
  '30d': 'Últimos 30 días',
  '90d': 'Últimos 90 días',
  '12m': 'Último año',
};
const ESTADO_LABEL = {
  todos: 'Todos',
  estable: 'Estable',
  seguimiento_preventivo: 'Seguimiento Preventivo',
  atencion_prioritaria: 'Atención Prioritaria',
};

function truncar(doc, texto, maxAncho) {
  const t = String(texto ?? '');
  if (doc.getTextWidth(t) <= maxAncho) return t;
  let salida = t;
  while (salida.length > 0 && doc.getTextWidth(`${salida}…`) > maxAncho) {
    salida = salida.slice(0, -1);
  }
  return `${salida}…`;
}

function barra(doc, x, y, anchoMax, porcentaje, color) {
  const p = Math.max(0, Math.min(100, Number(porcentaje) || 0));
  doc.setFillColor(...PISTA);
  doc.roundedRect(x, y, anchoMax, 3.2, 1.6, 1.6, 'F');
  if (p > 0) {
    doc.setFillColor(...color);
    doc.roundedRect(x, y, (anchoMax * p) / 100, 3.2, 1.6, 1.6, 'F');
  }
}

function hexAColor(hex) {
  const n = parseInt(String(hex || '#4A6352').replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function colorSemaforo(clave, hexApi) {
  return COLOR_SEMAFORO[clave] || hexAColor(hexApi);
}

export function exportReportePdf(reporte) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ANCHO = 210;
  const MARGEN = 14;
  const CONTENIDO = ANCHO - MARGEN * 2;
  let y = 0;

  const asegurarEspacio = (necesario) => {
    if (y + necesario > 282) {
      doc.addPage();
      y = 18;
    }
  };

  const seccion = (titulo) => {
    asegurarEspacio(14);
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...VERDE_OSCURO);
    doc.text(titulo.toUpperCase(), MARGEN, y);
    y += 2;
    doc.setDrawColor(...LINEA);
    doc.line(MARGEN, y, ANCHO - MARGEN, y);
    y += 6;
  };

  // ---------- Encabezado ----------
  doc.setFillColor(...VERDE_OSCURO);
  doc.rect(0, 0, ANCHO, 30, 'F');
  doc.setFillColor(...DORADO);
  doc.roundedRect(MARGEN, 8, 11, 11, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(...VERDE_OSCURO);
  doc.text('R', MARGEN + 3.4, 16.5);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.text('OBSERVATORIO DE SALUD MENTAL Y BIENESTAR', MARGEN + 15, 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(201, 205, 198);
  doc.text('Grupo Ruralmente S.A.S. BIC · Escuchar · Cuidar · Transformar', MARGEN + 15, 20.5);
  doc.setFontSize(9);
  doc.text(
    `Reporte generado: ${new Date(reporte?.generadoEn || Date.now()).toLocaleString('es-CO')}`,
    MARGEN + 15,
    26
  );

  const filtros = reporte?.filtros || {};
  const resumen = reporte?.resumen || {};
  const kpis = resumen.kpis || {};
  const cobertura = kpis.cobertura || { conEvaluaciones: 0, total: 0 };

  y = 38;
  doc.setFontSize(10.5);
  doc.setTextColor(...VERDE_OSCURO);
  doc.setFont('helvetica', 'bold');
  doc.text('Filtros aplicados', MARGEN, y);
  y += 5.5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 70, 50);
  const sedeTexto =
    !filtros.sede || filtros.sede === 'todas' ? 'Todas las fincas y territorios' : String(filtros.sede);
  doc.text(`Foco: ${FOCO_LABEL[filtros.foco] || filtros.foco || '—'}`, MARGEN, y);
  y += 5;
  doc.text(`Periodo: ${PERIODO_LABEL[filtros.periodo] || filtros.periodo || '—'}`, MARGEN, y);
  y += 5;
  doc.text(`Sede o territorio: ${sedeTexto}`, MARGEN, y);
  y += 5;
  doc.text(
    `Estado emocional: ${ESTADO_LABEL[filtros.estado_emocional] || filtros.estado_emocional || 'Todos'}`,
    MARGEN,
    y
  );
  y += 4;

  // ---------- KPIs ----------
  seccion('Indicadores principales');
  const indice = kpis.indiceSaludMental ?? null;
  const kpiData = [
    ['Personas escuchadas', String(kpis.personasEscuchadas ?? 0)],
    ['Índice de salud mental', indice === null ? '0 / 100 · Sin datos' : `${indice} / 100`],
    ['Alertas de triaje emocional', `${kpis.alertasTriaje ?? 0} personas`],
    ['Cobertura territorial', `${cobertura.conEvaluaciones ?? 0} / ${cobertura.total ?? 0}`],
  ];
  const anchoKpi = CONTENIDO / 2 - 2;
  kpiData.forEach(([titulo, valor], i) => {
    const x = MARGEN + (i % 2) * (anchoKpi + 4);
    const ky = y + Math.floor(i / 2) * 17;
    doc.setFillColor(247, 246, 242);
    doc.setDrawColor(...LINEA);
    doc.roundedRect(x, ky - 5, anchoKpi, 14, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...GRIS);
    doc.text(titulo.toUpperCase(), x + 3, ky);
    doc.setFontSize(13);
    doc.setTextColor(...VERDE_OSCURO);
    doc.text(valor, x + 3, ky + 6);
  });
  y += 38;

  // ---------- Semáforo ----------
  seccion('Distribución del estado emocional (Semáforo general)');
  const distribucion = resumen.distribucion || [];
  if (distribucion.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...GRIS);
    doc.text('Sin datos', MARGEN, y);
    y += 6;
  } else {
    distribucion.forEach((d) => {
      asegurarEspacio(10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...VERDE_OSCURO);
      doc.text(String(d.label), MARGEN, y);
      doc.text(
        `${d.cantidad ?? 0} · ${Number(d.porcentaje || 0).toLocaleString('es-CO', {
          maximumFractionDigits: 1,
        })}%`,
        ANCHO - MARGEN,
        y,
        { align: 'right' }
      );
      barra(doc, MARGEN, y + 2, CONTENIDO, d.porcentaje, colorSemaforo(d.clave, d.color));
      y += 10;
    });
  }

  // ---------- Dimensiones ----------
  seccion('Dimensiones de salud mental evaluadas');
  const dimensiones = resumen.dimensiones || [];
  if (dimensiones.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...GRIS);
    doc.text('Sin datos', MARGEN, y);
    y += 6;
  } else {
    dimensiones.forEach((d) => {
      asegurarEspacio(10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...VERDE_OSCURO);
      doc.text(truncar(doc, d.label, CONTENIDO - 30), MARGEN, y);
      if (d.valor === null || d.valor === undefined) {
        doc.setTextColor(...GRIS);
        doc.text('Sin datos', ANCHO - MARGEN, y, { align: 'right' });
        barra(doc, MARGEN, y + 2, CONTENIDO, 0, VERDE);
      } else {
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...VERDE_OSCURO);
        doc.text(String(d.valor), ANCHO - MARGEN, y, { align: 'right' });
        barra(doc, MARGEN, y + 2, CONTENIDO, d.valor, VERDE);
      }
      y += 10;
    });
  }

  // ---------- Evolución ----------
  seccion('Evolución del bienestar mental (Últimas 8 semanas)');
  const evolucion = resumen.evolucion || [];
  const hayEvolucion = evolucion.some((e) => e.valor !== null && e.valor !== undefined);
  if (!hayEvolucion) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...GRIS);
    doc.text('Sin evaluaciones para graficar · 0 pts', MARGEN, y);
    y += 6;
  } else {
    doc.setFontSize(10.5);
    evolucion.forEach((e) => {
      asegurarEspacio(6);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...VERDE_OSCURO);
      doc.text(String(e.semana), MARGEN, y);
      doc.text(e.valor === null || e.valor === undefined ? 'Sin datos' : `${e.valor} pts`, ANCHO - MARGEN, y, {
        align: 'right',
      });
      y += 5.5;
    });
  }

  // ---------- Comparativa por sede ----------
  seccion('Comparativa de bienestar por sede o territorio');
  const comparativa = resumen.comparativa || [];
  if (comparativa.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...GRIS);
    doc.text('0 sedes con evaluaciones', MARGEN, y);
    y += 6;
  } else {
    comparativa.forEach((s) => {
      asegurarEspacio(10);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10.5);
      doc.setTextColor(...VERDE_OSCURO);
      doc.text(truncar(doc, s.sede, CONTENIDO - 45), MARGEN, y);
      doc.text(
        `${s.valor ?? 0} / 100 · ${s.cantidad ?? 0} personas`,
        ANCHO - MARGEN,
        y,
        { align: 'right' }
      );
      barra(doc, MARGEN, y + 2, CONTENIDO, s.valor, VERDE);
      y += 10;
    });
  }

  // ---------- Casos ----------
  seccion('Seguimiento de casos y rutas de cuidado (Anonimizado)');
  const casos = reporte?.casos || [];
  if (casos.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(...GRIS);
    doc.text('0 casos para mostrar', MARGEN, y);
    y += 6;
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(...GRIS);
    doc.text('CÓDIGO', MARGEN, y);
    doc.text('SEDE / TERRITORIO', MARGEN + 32, y);
    doc.text('DIMENSIÓN PRINCIPAL', MARGEN + 78, y);
    doc.text('NIVEL DE RIESGO', MARGEN + 124, y);
    doc.text('RUTA DE CUIDADO', MARGEN + 152, y);
    y += 3;
    doc.setDrawColor(...LINEA);
    doc.line(MARGEN, y, ANCHO - MARGEN, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    casos.forEach((c) => {
      asegurarEspacio(7);
      doc.setTextColor(...VERDE_OSCURO);
      doc.text(truncar(doc, c.codigo_anonimo, 30), MARGEN, y);
      doc.text(truncar(doc, c.sede, 44), MARGEN + 32, y);
      doc.text(truncar(doc, c.dimension_principal, 44), MARGEN + 78, y);
      doc.text(truncar(doc, c.nivel_riesgo, 26), MARGEN + 124, y);
      doc.text(truncar(doc, c.ruta_cuidado, 28), MARGEN + 152, y);
      y += 5.5;
    });
  }

  // ---------- Pie ----------
  const pie = (pagina) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...GRIS);
    doc.text(
      'Grupo Ruralmente S.A.S. BIC · Escuchar · Cuidar · Transformar · Herramienta de apoyo psicosocial, no reemplaza atención médica.',
      ANCHO / 2,
      288,
      { align: 'center' }
    );
    doc.text(`Página ${pagina}`, ANCHO - MARGEN, 288, { align: 'right' });
  };
  const totalPaginas = doc.getNumberOfPages();
  for (let p = 1; p <= totalPaginas; p += 1) {
    doc.setPage(p);
    pie(p);
  }

  const fecha = new Date().toISOString().slice(0, 10);
  doc.save(`observatorio-ruralmente-${filtros.foco || 'productividad'}-${fecha}.pdf`);
}

export default exportReportePdf;
