import { byKind, sum } from './money.js';
import { zipSync, strToU8 } from 'fflate';

const xml = (s) =>
  String(s)
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
export function workbook(rows) {
  const ns = 'http://schemas.openxmlformats.org/';
  const office = ns + 'officeDocument/2006/relationships';
  const sheet = ns + 'spreadsheetml/2006/main';
  const rel = (type, path) =>
    '<Relationships xmlns="' +
    ns +
    'package/2006/relationships"><Relationship Id="rId1" Type="' +
    office +
    '/' +
    type +
    '" Target="' +
    path +
    '"/></Relationships>';
  const table = rows
    .map(
      (row, i) =>
        '<row r="' +
        (i + 1) +
        '">' +
        row
          .map((v, j) => {
            const ref = String.fromCharCode(65 + j) + (i + 1);
            return typeof v === 'number'
              ? '<c r="' + ref + '"><v>' + v + '</v></c>'
              : '<c r="' +
                  ref +
                  '" t="inlineStr"><is><t xml:space="preserve">' +
                  xml(v) +
                  '</t></is></c>';
          })
          .join('') +
        '</row>',
    )
    .join('');
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<Types xmlns="' +
        ns +
        'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(rel('officeDocument', 'xl/workbook.xml')),
    'xl/workbook.xml': strToU8(
      '<workbook xmlns="' +
        sheet +
        '" xmlns:r="' +
        office +
        '"><sheets><sheet name="InvestIQ" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    'xl/_rels/workbook.xml.rels': strToU8(rel('worksheet', 'worksheets/sheet1.xml')),
    'xl/worksheets/sheet1.xml': strToU8(
      '<worksheet xmlns="' +
        sheet +
        '"><cols><col min="1" max="1" width="17" customWidth="1"/><col min="2" max="2" width="44" customWidth="1"/><col min="3" max="5" width="25" customWidth="1"/></cols><sheetData>' +
        table +
        '</sheetData></worksheet>',
    ),
  });
}

export async function exportMonth(type, data, month, ui) {
  const { t, convert, label, code, monthText, rates } = ui;
  const head = ['Дата', 'Опис', 'Категорія', 'Тип операції', 'Сума'].map(t);
  head[4] += ' · ' + code;
  const rows = data.map((x) => [
    x.date,
    label(x),
    t(x.category),
    t(x.kind === 'expense' ? 'Витрати' : 'Дохід'),
    (convert(x.amount) * (x.kind === 'expense' ? -1 : 1)) / 100,
  ]);
  const income = convert(sum(byKind(data, 'income'))) / 100;
  const expenses = convert(sum(byKind(data, 'expense'))) / 100;
  const foot = [
    [t('Доходи'), '', '', '', Number(income.toFixed(2))],
    [t('Витрати'), '', '', '', -Number(expenses.toFixed(2))],
    [t('Результат'), '', '', '', Number((income - expenses).toFixed(2))],
  ];
  const name = 'InvestIQ-' + month + '-' + code;
  const rate =
    code === 'UAH'
      ? 'UAH'
      : '1 ' + code + ' = ' + rates[code].toFixed(4) + ' UAH · ' + rates.date;
  if (type === 'xlsx') {
    const file = workbook([
      head,
      ...rows,
      [],
      ...foot,
      [],
      ['InvestIQ', monthText(month), rate],
    ]);
    const url = URL.createObjectURL(
      new Blob([file], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    const link = document.createElement('a');
    link.download = name + '.xlsx';
    link.href = url;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 20000);
    return;
  }
  const [{ jsPDF }, { autoTable }, font] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    fetch('./report.ttf').then((response) => {
      if (!response.ok) throw new Error();
      return response.arrayBuffer();
    }),
  ]);
  const doc = new jsPDF({ unit: 'pt', format: 'a4', putOnlyUsedFonts: true, compress: true });
  let encoded = '';
  for (let i = 0; i < font.byteLength; i += 8192)
    encoded += String.fromCharCode(...new Uint8Array(font.slice(i, i + 8192)));
  doc.addFileToVFS('report.ttf', btoa(encoded));
  doc.addFont('report.ttf', 'Roboto', 'normal');
  doc.setFont('Roboto', 'normal');
  doc.setFillColor('#ff751d').roundedRect(38, 34, 32, 28, 8, 8, 'F');
  doc.setTextColor('#222735').setFontSize(22).text('InvestIQ', 49, 56);
  doc.setFontSize(15).text(monthText(month), 555, 55, { align: 'right' });
  doc
    .setTextColor('#656b7b')
    .setFontSize(10)
    .text(t('Доходи та витрати') + '    /    ' + rate, 40, 89);
  const fmt = (row) => [...row.slice(0, 4), row[4].toFixed(2)];
  autoTable(doc, {
    startY: 108,
    head: [head],
    body: rows.map(fmt),
    foot: foot.map(fmt),
    showFoot: 'lastPage',
    styles: { font: 'Roboto', fontStyle: 'normal', fontSize: 9, cellPadding: 6 },
    headStyles: { fontStyle: 'normal', fillColor: '#2b3246' },
    footStyles: { fontStyle: 'normal', fillColor: '#ffdfc8', textColor: '#232838' },
    alternateRowStyles: { fillColor: '#f6f7fb' },
    columnStyles: {
      0: { cellWidth: 90 },
      1: { cellWidth: 135 },
      4: { halign: 'right', cellWidth: 100 },
    },
    margin: { top: 36, bottom: 50 },
  });
  for (let i = 1; i <= doc.getNumberOfPages(); i++) {
    doc.setPage(i);
    doc
      .setFont('Roboto', 'normal')
      .setFontSize(9)
      .setTextColor('#656b7b')
      .text('InvestIQ   /   ' + i + ' – ' + doc.getNumberOfPages(), 40, 810);
  }
  doc.save(name + '.pdf');
}
