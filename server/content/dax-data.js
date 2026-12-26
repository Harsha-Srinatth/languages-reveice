// The small model that all Power BI samples use. It is a star: Sales in the middle, the other tables around it.
// scripts/dax.ps1 loads it into the real engine to check the results shown in the lessons.
const day = 864e5, from = Date.UTC(2025, 0, 1), to = Date.UTC(2026, 11, 31);
const dates = Array.from({ length: (to - from) / day + 1 }, (_, i) => {
  const date = new Date(from + i * day).toISOString().slice(0, 10);
  return [date, Number(date.slice(0, 4)), date.slice(0, 7)];
});

export default {
  Sales: {
    columns: ['Date', 'Delivered', 'StoreID', 'ProductID', 'Customer', 'Units', 'Amount'],
    rows: [
      ['2025-01-10', '2025-01-12', 1, 1, 'Asha', 10, 100],
      ['2025-01-22', '2025-02-01', 2, 3, 'Ravi', 5, 150],
      ['2025-02-14', '2025-02-15', 1, 2, 'Asha', 4, 120],
      ['2025-03-03', '2025-03-04', 3, 1, 'Zoya', 8, 80],
      ['2025-03-19', '2025-03-22', 2, 4, 'Ravi', 2, 90],
      ['2026-01-08', '2026-01-09', 1, 1, 'Asha', 12, 120],
      ['2026-01-25', '2026-02-02', 2, 3, 'Imran', 6, 180],
      ['2026-02-06', '2026-02-08', 1, 2, 'Lata', 5, 150],
      ['2026-02-17', '2026-03-01', 3, 4, 'Zoya', 4, 180],
      ['2026-03-05', '2026-03-06', 3, 1, 'Imran', 9, 90],
      ['2026-03-21', '2026-03-23', 2, 2, 'Asha', 3, 90],
      ['2026-03-28', '2026-04-02', 1, 4, 'Lata', 2, 90],
    ],
  },
  Products: {
    columns: ['ProductID', 'Product', 'Category', 'Cost'],
    rows: [[1, 'Tea', 'Drinks', 6], [2, 'Coffee', 'Drinks', 20], [3, 'Rice', 'Food', 21], [4, 'Honey', 'Food', 30], [5, 'Sugar', 'Food', 4]],
  },
  Stores: { columns: ['StoreID', 'City', 'Region'], rows: [[1, 'Goa', 'West'], [2, 'Pune', 'West'], [3, 'Delhi', 'North']] },
  Dates: { columns: ['Date', 'Year', 'Month'], rows: dates, shown: [dates[0], dates[1], ['…', '…', '…'], dates.at(-1)] },
};

export const relationships = [['Sales', 'Date', 'Dates', 'Date'], ['Sales', 'StoreID', 'Stores', 'StoreID'], ['Sales', 'ProductID', 'Products', 'ProductID']];

/** Turns a sample into a query: measures as you type them in Power BI, and a last line that says which visual to use.
 *  "// Card", "// Table by Stores[City]", or "// Table by Stores[City], only Dates[Year] = 2026" */
export function daxQuery(code) {
  const lines = code.split('\n'), show = lines.pop().match(/^\/\/ (?:Card|Table by (.+?))(?:, only (.+))?$/);
  if (!show) throw new Error('The last line must say how to show it.');
  // Excel 2021 has an older engine. These two only have newer names for the same thing.
  const older = (e) => e.replaceAll('REMOVEFILTERS(', 'ALL(').replace(/SELECTEDVALUE\((\w+\[\w+\]), ("[^"]*")\)/g, 'IF(HASONEVALUE($1), VALUES($1), $2)');
  const measures = [];
  for (const line of lines) {
    const start = line.match(/^(?!VAR )([A-Z][\w %]*?) =(?: (.*))?$/);
    if (start) measures.push([start[1], start[2] ?? '']);
    else if (measures.length) measures.at(-1)[1] += `\n${line}`;
  }
  const by = show[1]?.split(' and ') ?? [];
  const only = show[2] ? show[2].split(' and ').map((f) => { const col = f.match(/^\w+\[[^\]]+\]/)[0]; return `FILTER(ALL(${col}), ${f})`; }) : [];
  const columns = measures.map(([n]) => `"${n}", [${n}]`);
  return `DEFINE ${measures.map(([n, e]) => `MEASURE Sales[${n}] = ${older(e)}`).join('\n')}\nEVALUATE SUMMARIZECOLUMNS(${[...by, ...only, ...columns].join(', ')})${by.length ? ` ORDER BY ${by.join(', ')}` : ''}`;
}
