import { Q, flow, loop, vs, table, bars, layers, tree, steps, plot } from './kit.js';

export default {
  id: 'power-bi', name: 'Power BI and DAX', field: 'Data', lang: 'dax',
  blurb: 'Turn tables into live reports: load data, build a model, and write measures in DAX.',
  startNote: 'It helps to know what a PivotTable is. Power BI Desktop is free for Windows. Most of the formulas also work in the data model of Excel.',
  resources: [
    ['course', 'Get started with Power BI', 'Microsoft Learn', 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', 'Free lessons from the maker, up to the PL-300 exam'],
    ['docs', 'DAX Guide', 'SQLBI', 'https://dax.guide/', 'Every DAX function, with examples that you can run'],
    ['read', 'SQLBI articles', 'SQLBI', 'https://www.sqlbi.com/articles/', 'The best explanations of filter context and models'],
    ['docs', 'Star schema guidance', 'Microsoft', 'https://learn.microsoft.com/en-us/power-bi/guidance/star-schema', 'How to arrange your tables, and why'],
  ],
  easy: [
    Q('what-is-pbi', 'What is Power BI?',
      'A Microsoft program for reports that you can click. You connect data once, and the report updates by itself.',
      ['Desktop is the free program in which you build. The Service is the website on which others see the report.',
       'A click on one bar filters all the other pictures on the page. This is the big difference to a chart in a slide.'],
      flow([['Data', 'Excel, database'], ['Desktop', 'you build'], ['Service', 'website'], ['Colleagues', 'look and click']]),
      ['Where do you build a new report?', 'In Power BI Desktop', 'In the phone app', 'In an email', 'The app and the website are mostly for looking.']),
    Q('steps-to-report', 'Which steps lead from raw data to a report?',
      'Load, clean, connect the tables, write measures, draw, share. In this order.',
      ['Beginners start with drawing. Then they find out that the numbers are wrong, and begin again.',
       'Most of the time goes into cleaning and connecting. If this part is good, the rest is quick.'],
      steps([['Power Query', 'load and clean', ''], ['Model', 'connect the tables', ''], ['DAX', 'write measures', ''], ['Report', 'draw and share', '']]),
      ['Your numbers in the report are wrong. Where is the reason most often?', 'In cleaning or connecting', 'In the colours of the chart', 'In the size of the page', 'The picture only shows what the model gives it.']),
    Q('query-or-dax', 'Power Query or DAX: who does what?',
      'Power Query prepares the data when they are loaded. DAX calculates while somebody clicks in the report.',
      ['Remove columns, repair names, split text: Power Query. Totals, shares, comparing with last year: DAX.',
       'A rule: do each thing as early as possible. What is clean from the start needs no long formula later.'],
      vs(['Power Query', 'At loading', 'Rows and columns', '"GOA " → "Goa"'], ['DAX', 'At each click', 'Results', 'share of the total']),
      ['City names are written in five ways. Where do you repair this?', 'In Power Query', 'In a DAX measure', 'In the title of the chart', 'It must be done once, at loading.']),
    Q('star', 'How should the tables be arranged?',
      'As a star: in the middle one table with what happened (sales), and around it tables that describe it (products, stores, dates).',
      ['The middle is long and thin: numbers and keys. The outside ones are short and wide: names, groups, colours.',
       'One big flat table also works at the start. But it gets slow, and some questions cannot be answered, such as "which products were never sold?".'],
      tree(['Sales', '12 rows', [['Products', 'name, category'], ['Stores', 'city, region'], ['Dates', 'year, month']]]),
      ['Where does the name of the city belong?', 'In the Stores table', 'In every row of Sales', 'In the Dates table', 'It describes the store and must be stored only once.'],
      `Sales made = COUNTROWS(Sales)
Products in the list = COUNTROWS(Products)
// Card`, 'Sales made | Products in the list\n12 | 5'),
    Q('one-to-many', 'What does a relationship between two tables do?',
      'It carries the filter. If you choose Goa in Stores, only the sales of the stores in Goa are left.',
      ['Usually it is one to many: each store once in Stores (1), but many times in Sales (*). The arrow shows the way of the filter.',
       'If a relationship is missing, you see the same total for every city. This is the best-known sign.'],
      flow([['Stores', 'City = Goa'], ['StoreID 1', '1 → *'], ['Sales', 'only rows with StoreID 1'], ['Total', '580']]),
      ['Every city shows the same total of 1,440. What is wrong?', 'The relationship is missing', 'All cities sold equally much', 'The chart is too small', 'The filter of the city does not reach the sales.'],
      `Total = SUM(Sales[Amount])
// Table by Stores[City]`, 'City | Total\nDelhi | 350\nGoa | 580\nPune | 510'),
    Q('first-measure', 'How do you write your first measure?',
      'Give it a name, an equals sign, and a function: Total = SUM(Sales[Amount]).',
      ['Write the table in front of the column: Sales[Amount]. Other measures stand without a table: [Total].',
       'So everybody sees at once what is a column and what is a measure.'],
      flow([['Total', 'name'], ['=', ''], ['SUM', 'function'], ['Sales[Amount]', 'table and column']]),
      ['How do you write a measure inside another formula?', '[Total]', 'Sales[Total]', '"Total"', 'Measures stand without the name of the table.'],
      `Total = SUM(Sales[Amount])
Average = AVERAGE(Sales[Amount])
Largest = MAX(Sales[Amount])
// Card`, 'Total | Average | Largest\n1440 | 120 | 180'),
    Q('own-measure', 'You can just drag a column into the chart. Why write a measure at all?',
      'A measure has a name, one format, and one place. If the rule changes, you change it once and all charts are right.',
      ['Dragging makes a hidden sum. You cannot use it in other formulas, and it is easy to count IDs by mistake.',
       'So write a measure for each important number, also for a simple sum.'],
      vs(['Dragged column', 'hidden in each chart', 'change it 12 times'], ['Measure', '[Total]', 'change it once']),
      ['"Sales" should now be without the 25% tax. You have 12 charts with [Total]. What do you change?', 'The measure, once', 'All of the 12 charts', 'The data in the database', 'Every chart uses the same measure.'],
      `Total = SUM(Sales[Amount])
Without tax = [Total] / 1.25
// Table by Dates[Year]`, 'Year | Total | Without tax\n2025 | 540 | 432\n2026 | 900 | 720'),
    Q('new-column', 'When do you need a calculated column?',
      'When you want to group or filter by it, for example "small order" and "large order". For results, you take a measure.',
      ['A column is calculated for every row at loading and takes memory. A measure is calculated at the click and takes none.',
       'If possible, make the column already in Power Query.'],
      table(['You want', 'Take'], [['Filter by size of order', 'column'], ['Total of sales', 'measure'], ['Share of the total', 'measure'], ['Age group of a customer', 'column']]),
      ['You want to choose "large" or "small" orders with a button. What do you need?', 'A calculated column', 'A measure', 'A new page', 'Only a column can stand in a button or on an axis.'],
      `Size = IF(Sales[Amount] >= 150, "large", "small")`),
    Q('filter-context', 'Why does the same measure show different numbers?',
      'Because each cell has its own filters. In the row Goa and the column 2026, [Total] adds only these sales.',
      ['The filters come from rows, columns, buttons, other charts and the filter pane. Together they are called the filter context.',
       'The most important sentence about DAX: first filter, then calculate.'],
      table(['City', '2025', '2026', 'Total'], [['Delhi', '80', '270', '350'], ['Goa', '220', '360', '580'], ['Pune', '240', '270', '510']], [1]),
      ['A cell stands in the row Pune and the column 2025. What does [Total] add there?', 'Sales of Pune in 2025', 'All sales of Pune', 'All sales in 2025', 'Both filters work at the same time.'],
      `Total = SUM(Sales[Amount])
// Table by Stores[City] and Dates[Year]`, 'City | Year | Total\nDelhi | 2025 | 80\nDelhi | 2026 | 270\nGoa | 2025 | 220\nGoa | 2026 | 360\nPune | 2025 | 240\nPune | 2026 | 270'),
    Q('slicer', 'What is a slicer?',
      'A button or list on the page with which people choose: year, city, product. It filters all charts on the page.',
      ['Put the most important ones at the top, not more than three or four. The rest goes into the filter pane.',
       'Always show what is chosen. Somebody will print the page and forget the filter.'],
      flow([['Slicer: 2026', ''], ['Filter', 'all charts on the page'], ['Total', '900 and not 1,440']]),
      ['The total suddenly shows 900 and not 1,440. What do you check first?', 'Which slicer is active', 'Whether the data are deleted', 'Whether the formula has changed', 'An old choice is the most common reason.'],
      `Total = SUM(Sales[Amount])
// Card, only Dates[Year] = 2026`, 'Total\n900'),
    Q('divide', 'How do you divide safely?',
      'With DIVIDE(a, b). If b is zero or empty, you get an empty cell and no error.',
      ['With the sign /, you would see "Infinity" or "NaN" in the report.',
       'A third part gives another value: DIVIDE(a, b, 0). Mostly, empty is better, because 0 looks like a real result.'],
      vs(['[Total] / [Units]', 'Sugar: NaN'], ['DIVIDE([Total], [Units])', 'Sugar: empty']),
      ['A product was never sold. What does DIVIDE([Total], [Units]) show?', 'Nothing', 'Infinity', '100%', 'It returns an empty value.'],
      `Total = SUM(Sales[Amount])
Per piece = DIVIDE([Total], SUM(Sales[Units]))
// Table by Products[Product]`, 'Product | Total | Per piece\nCoffee | 360 | 30\nHoney | 360 | 45\nRice | 330 | 30\nTea | 390 | 10'),
    Q('count-things', 'How do you count sales, and how customers?',
      'COUNTROWS(Sales) counts the rows. DISTINCTCOUNT(Sales[Customer]) counts each customer only once.',
      ['12 sales can come from 5 customers. If you mix this up, "sales per customer" is wrong.',
       'Customers of two years do not simply add up. Somebody who bought in both years counts once in the total.'],
      table(['Year', 'Sales', 'Customers'], [['2025', '5', '3'], ['2026', '7', '4'], ['Total', '12', '5']], [2], '3 + 4 is not 5: Asha and Zoya bought in both years.'),
      ['3 customers in 2025, 4 in 2026, and 5 in total. Is this a mistake?', 'No, some bought in both years', 'Yes, it must be 7', 'Yes, it must be 4', 'The total counts each person once.'],
      `Sales made = COUNTROWS(Sales)
Customers = DISTINCTCOUNT(Sales[Customer])
// Table by Dates[Year]`, 'Year | Sales made | Customers\n2025 | 5 | 3\n2026 | 7 | 4'),
    Q('sumx', 'What does the X in SUMX mean?',
      'SUMX goes through a table row by row, calculates something in each row, and adds the results.',
      ['You need it for pieces times cost: =SUM(pieces) * SUM(cost) would be quite wrong.',
       'RELATED brings the cost from the Products table into the row. AVERAGEX, MAXX and COUNTX work in the same way.'],
      table(['Product', 'Units', 'Cost', 'Units × cost'], [['Tea', '10', '6', '60'], ['Rice', '5', '21', '105'], ['Sum', '15', '27', '165']], [], '15 × 27 = 405 would be wrong.'),
      ['Pieces 2 and 3, cost 10 and 20. What does SUMX of pieces × cost give?', '80', '150', '35', '2 × 10 + 3 × 20.'],
      `Total = SUM(Sales[Amount])
Cost = SUMX(Sales, Sales[Units] * RELATED(Products[Cost]))
Profit = [Total] - [Cost]
// Table by Products[Category]`, 'Category | Total | Cost | Profit\nDrinks | 750 | 474 | 276\nFood | 690 | 471 | 219'),
    Q('calculate', 'What does CALCULATE do?',
      'It calculates a measure with other filters: CALCULATE([Total], Stores[City] = "Goa") always shows Goa.',
      ['It is the most important function in DAX. The first part says what, and all others say with which filter.',
       'If there is already a filter on the same column, the new one replaces it. So Goa also stands in the row Pune.'],
      table(['City', 'Total', 'Goa'], [['Delhi', '350', '580'], ['Goa', '580', '580'], ['Pune', '510', '580']], [], 'The filter on the city is replaced in each row.'),
      ['What does CALCULATE([Total], Stores[City] = "Goa") show in the row Pune?', 'The total of Goa', 'The total of Pune', 'Nothing at all', 'The new filter on the city replaces the old one.'],
      `Total = SUM(Sales[Amount])
Goa = CALCULATE([Total], Stores[City] = "Goa")
// Table by Stores[City]`, 'City | Total | Goa\nDelhi | 350 | 580\nGoa | 580 | 580\nPune | 510 | 580'),
    Q('share-of-total', 'How do you show the share of the total?',
      'Divide by the total without the filter: DIVIDE([Total], CALCULATE([Total], REMOVEFILTERS(Stores))).',
      ['REMOVEFILTERS takes the filter of the city away, so below the line stands the total of all cities.',
       'Other filters stay, for example the year. So the shares add up to 100% within the chosen year. ALL(Stores) does the same here and is often seen in older formulas.'],
      flow([['Goa', '580'], ['All cities', '1,440'], ['580 / 1,440', '40.3%']]),
      ['Every city shows 100%. What was forgotten?', 'To remove the filter of the city', 'To format it as a percentage', 'To sort the table by share', 'Then each city is divided by itself.'],
      `Total = SUM(Sales[Amount])
All cities = CALCULATE([Total], REMOVEFILTERS(Stores))
Share = DIVIDE([Total], [All cities])
// Table by Stores[City]`, 'City | Total | All cities | Share\nDelhi | 350 | 1440 | 0.2431\nGoa | 580 | 1440 | 0.4028\nPune | 510 | 1440 | 0.3542'),
    Q('date-table', 'Why do you need your own table of dates?',
      'Because functions for time need every day without gaps. On days without sales, the Sales table has no row.',
      ['It has one row for each day of all years, plus year, month and quarter. Connect it to the date of the sale and mark it as a date table.',
       'Make the month sortable, for example 2026-03. Otherwise April stands before January, because A comes before J.'],
      table(['Date', 'Year', 'Month'], [['2026-03-01', '2026', '2026-03'], ['2026-03-02', '2026', '2026-03'], ['2026-03-03', '2026', '2026-03']], [], 'Every day, even if nothing was sold.'),
      ['The months stand as April, August, December in the chart. What is missing?', 'Sorting by the number of the month', 'More data for the other months', 'A relationship to the products', 'Text is sorted by letters if you do not say anything else.'],
      `Days = COUNTROWS(Dates)
Days with sales = DISTINCTCOUNT(Sales[Date])
// Table by Dates[Year]`, 'Year | Days | Days with sales\n2025 | 365 | 5\n2026 | 365 | 7'),
    Q('year-to-date', 'How do you show the total since the start of the year?',
      'With TOTALYTD([Total], Dates[Date]). Each month then shows the sum from January up to this month.',
      ['YTD means "year to date". On 1 January, it begins at zero again.',
       'If the business year starts in April, write the end as a third part: "3-31".'],
      bars([['January', 300], ['February', 630], ['March', 900]], '', '2026: 300, then + 330, then + 270.'),
      ['January 300, February 330. What does the total since January show in February?', '630', '330', '300', 'Both months together.'],
      `Total = SUM(Sales[Amount])
This year = TOTALYTD([Total], Dates[Date])
// Table by Dates[Month], only Dates[Month] >= "2026-01" and Dates[Month] <= "2026-03"`, 'Month | Total | This year\n2026-01 | 300 | 300\n2026-02 | 330 | 630\n2026-03 | 270 | 900'),
    Q('last-year', 'How do you compare with last year?',
      'CALCULATE([Total], SAMEPERIODLASTYEAR(Dates[Date])) moves the chosen time back by one year.',
      ['Then the growth is DIVIDE([Total] - [Last year], [Last year]).',
       'If the current month is not over yet, you compare 10 days with a whole month. So say so in the report, or cut both at the same day.'],
      table(['Month', '2025', '2026', 'Growth'], [['January', '250', '300', '+20%'], ['February', '120', '330', '+175%'], ['March', '170', '270', '+59%']]),
      ['Today is 10 March. March shows -60% against last year. What is the likely reason?', 'March is not over yet', 'The business is collapsing', 'The formula is always wrong', 'Ten days are compared with a whole month.'],
      `Total = SUM(Sales[Amount])
Last year = CALCULATE([Total], SAMEPERIODLASTYEAR(Dates[Date]))
Growth = DIVIDE([Total] - [Last year], [Last year])
// Table by Dates[Month], only Dates[Month] >= "2026-01" and Dates[Month] <= "2026-03"`, 'Month | Total | Last year | Growth\n2026-01 | 300 | 250 | 0.2\n2026-02 | 330 | 120 | 1.75\n2026-03 | 270 | 170 | 0.5882'),
    Q('blank', 'A product without sales is missing in the chart. Why?',
      'Its measure is BLANK, which means empty. Charts leave out rows in which everything is empty.',
      ['Often this is good. If you want to see what did not sell, right-click the field and choose "Show items with no data", or add 0: [Total] + 0.',
       'Careful with + 0: then every product appears in every city and year, also where it makes no sense.'],
      vs(['[Total]', 'Sugar is missing'], ['[Total] + 0', 'Sugar: 0']),
      ['You want to see the products that were never sold. What helps?', '[Total] + 0', '[Total] * 1', 'SUM of all products', 'BLANK + 0 is 0, and this is shown.'],
      `Total = SUM(Sales[Amount])
With zero = [Total] + 0
// Table by Products[Product]`, 'Product | Total | With zero\nCoffee | 360 | 360\nHoney | 360 | 360\nRice | 330 | 330\nSugar |  | 0\nTea | 390 | 390'),
    Q('var', 'How do you keep long formulas readable?',
      'With VAR you give a step a name, and after RETURN stands the result.',
      ['Each step is calculated only once. To search for a mistake, write another name after RETURN and look at this step.',
       'A variable is fixed. If you put it into CALCULATE later, the new filter no longer changes it.'],
      flow([['VAR thisyear', '900'], ['VAR yearbefore', '540'], ['RETURN', '(900 - 540) / 540 = 67%']]),
      ['A measure with three VARs is wrong. How do you find the mistake quickly?', 'Return one VAR after the other', 'Write the whole measure again', 'Delete all of the variables', 'So you see which step is wrong first.'],
      `Total = SUM(Sales[Amount])
Growth =
VAR thisyear = CALCULATE([Total], Dates[Year] = 2026)
VAR yearbefore = CALCULATE([Total], Dates[Year] = 2025)
RETURN DIVIDE(thisyear - yearbefore, yearbefore)
// Table by Stores[City]`, 'City | Total | Growth\nDelhi | 350 | 2.375\nGoa | 580 | 0.6364\nPune | 510 | 0.125'),
    Q('format', 'How do you make 0.4028 look like 40.3%?',
      'Choose the format of the measure in the ribbon: percent, one decimal. The number stays a number.',
      ['The function FORMAT makes text out of it. Then sorting goes wrong: "9%" comes after "40%", and charts cannot draw it.',
       'Large numbers are easier to read as 1.2 M. But write the unit into the title.'],
      vs(['Format of the measure', '0.403 → 40.3%', 'still a number'], ['FORMAT( )', '"40.3%"', 'text: sorts wrongly']),
      ['After FORMAT, the chart is empty. Why?', 'Text cannot be drawn as a bar', 'The value is too small to see', 'The percent sign is forbidden', 'FORMAT turns the number into text.'],
      `Total = SUM(Sales[Amount])
As text = FORMAT(DIVIDE([Total], 1440), "0.0%")
// Table by Stores[City]`, 'City | Total | As text\nDelhi | 350 | 24.3%\nGoa | 580 | 40.3%\nPune | 510 | 35.4%'),
    Q('choose-visual', 'Which visual for which question?',
      'Card for one number, line for time, bars for comparing, matrix for looking things up.',
      ['The most important number stands at the top left, because people look there first.',
       'No more than about six visuals on a page. Each one costs time to load and to understand.'],
      table(['Question', 'Visual'], [['How much in total?', 'card'], ['How does it develop?', 'line'], ['Who sells most?', 'bars, sorted'], ['Exact numbers by city and month?', 'matrix']]),
      ['The boss wants to see at one look how much was sold today. What do you take?', 'A card', 'A matrix', 'A line', 'It is one single number.']),
    Q('drill', 'How do people get from the total to the reason?',
      'With levels: year → quarter → month, or region → city → store. A click goes one level deeper.',
      ['A drill-through page shows everything about one thing. Right-click on Goa → details of Goa.',
       'A tooltip page appears when the mouse stands on a bar. Good for "why is this bar so high?".'],
      tree(['1,440', 'all', [['West', '1,090', [['Goa', '580'], ['Pune', '510']]], ['North', '350', [['Delhi', '350']]]]]),
      ['Somebody wants all the details of only one store. What do you build?', 'A drill-through page', 'One page for every store', 'A very long table', 'One page serves for all stores.'],
      `Total = SUM(Sales[Amount])
// Table by Stores[Region] and Stores[City]`, 'Region | City | Total\nNorth | Delhi | 350\nWest | Goa | 580\nWest | Pune | 510'),
    Q('refresh', 'How does the report get new data each morning?',
      'You publish it to the Service and set a time for the refresh. For data inside the company network, you also need a gateway.',
      ['The gateway is a small program on a computer that is always on. It passes the data from inside to the Service.',
       'Set a mail for the case that the refresh fails. Otherwise people decide with numbers from last week and do not notice. Show the time of the last refresh on the page.'],
      flow([['Database in the company', ''], ['Gateway', ''], ['Service', 'refresh at 6 a.m.'], ['Report', '"Data from today, 6:04"']]),
      ['The database is on a server in the office. What does the Service need?', 'A gateway', 'A faster database', 'A copy of the report', 'It cannot reach the inside of the network alone.']),
    Q('rls', 'Each store manager should see only their own store. Must you build one report for each?',
      'No. With row-level security, you write one rule, and each person sees only the rows that fit.',
      ['The rule compares the person who is signed in with a table: Stores[Manager] = USERPRINCIPALNAME().',
       'Hiding a page is no protection. And test with "View as", also with somebody who should see nothing. The rules do not hold for people who may edit the workspace.'],
      flow([['Asha signs in', ''], ['Rule', 'only her store'], ['Same report', 'only Goa']]),
      ['You hide the page with the salaries. Are the data safe now?', 'No, they can still be reached', 'Yes, nobody can see the page', 'Yes, if the report has a password', 'Only rules on the data protect them.'],
      `[Manager] = USERPRINCIPALNAME()`),
  ],
  medium: [
    Q('keepfilters', 'CALCULATE replaces the filter. What if you want to keep it?',
      'Put KEEPFILTERS around the new filter. Then both must be true at the same time.',
      ['With Goa as the new filter, only the row Goa shows a number. In the row Pune, "Pune and Goa" fits nothing.',
       'This is often what people expect, for example with "sales of large orders" in a table that is already filtered by size.'],
      table(['City', 'Replace', 'Keep'], [['Delhi', '580', ''], ['Goa', '580', '580'], ['Pune', '580', '']], [1]),
      ['What does CALCULATE([Total], KEEPFILTERS(Stores[City] = "Goa")) show in the row Pune?', 'Nothing', 'The total of Goa', 'The total of Pune', 'No store is in Pune and in Goa at the same time.'],
      `Total = SUM(Sales[Amount])
Replace = CALCULATE([Total], Stores[City] = "Goa")
Keep = CALCULATE([Total], KEEPFILTERS(Stores[City] = "Goa"))
// Table by Stores[City]`, 'City | Total | Replace | Keep\nDelhi | 350 | 580 |\nGoa | 580 | 580 | 580\nPune | 510 | 580 |'),
    Q('rank', 'How do you give each product a place?',
      'With RANKX: RANKX(ALL(Products[Product]), [Total]). It compares the product with all others.',
      ['ALL is important. Without it, each product is compared only with itself, and all of them have place 1.',
       'With equal values, two have place 2, and the next one has place 4. If you want 3, write DENSE as the last part. Leave out empty ones with IF(NOT ISBLANK([Total]), …).'],
      table(['Product', 'Total', 'Place', 'Dense'], [['Tea', '390', '1', '1'], ['Coffee', '360', '2', '2'], ['Honey', '360', '2', '2'], ['Rice', '330', '4', '3']], [1, 2]),
      ['All products have place 1. What is missing?', 'ALL around the products', 'DENSE as the last part', 'A sort order of the table', 'Each one is compared only with itself.'],
      `Total = SUM(Sales[Amount])
Place = IF(NOT ISBLANK([Total]), RANKX(ALL(Products[Product]), [Total]))
Dense = IF(NOT ISBLANK([Total]), RANKX(ALL(Products[Product]), [Total],, DESC, DENSE))
// Table by Products[Product]`, 'Product | Total | Place | Dense\nCoffee | 360 | 2 | 2\nHoney | 360 | 2 | 2\nRice | 330 | 4 | 3\nTea | 390 | 1 | 1'),
    Q('rolling', 'Monthly sales jump up and down. How do you show the direction?',
      'With an average of the last three months. DATESINPERIOD gives the days, and you divide by the number of months.',
      ['DATESINPERIOD(Dates[Date], MAX(Dates[Date]), -3, MONTH) goes back three months from the last day of the cell.',
       'Think about the first months: in January there are not three yet. Either divide by the months that exist, or show nothing.'],
      plot('month', 'sales', [['month', [250, 120, 170, 300, 330, 270]], ['3 months', [250, 185, 180, 197, 267, 300]]], 'An idea of the picture: the average is calmer.'),
      ['What does -3, MONTH mean in DATESINPERIOD?', 'Three months back', 'The third month of the year', 'Three months are left out', 'The minus goes back in time.'],
      `Total = SUM(Sales[Amount])
Three months = CALCULATE([Total], DATESINPERIOD(Dates[Date], MAX(Dates[Date]), -3, MONTH))
Average = DIVIDE([Three months], 3)
// Table by Dates[Month], only Dates[Month] >= "2026-01" and Dates[Month] <= "2026-04"`, 'Month | Total | Three months | Average\n2026-01 | 300 | 300 | 100\n2026-02 | 330 | 630 | 210\n2026-03 | 270 | 900 | 300\n2026-04 |  | 600 | 200'),
    Q('two-dates', 'A sale has two dates: ordered and delivered. How do you use both?',
      'Connect both to the date table. Only one line is active. USERELATIONSHIP switches to the other one for a single measure.',
      ['The active line is solid, the other one is dotted. Without USERELATIONSHIP, the active one always counts.',
       'The other way is a second date table just for deliveries. Then people can filter by both at the same time, but there are two slicers for dates.'],
      table(['Month', 'Ordered', 'Delivered'], [['2026-01', '300', '120'], ['2026-02', '330', '330'], ['2026-03', '270', '360'], ['2026-04', '', '90']], [], 'What was ordered on 25 January came on 2 February.'),
      ['How many relationships between the same two tables can be active at once?', 'One', 'Two', 'As many as you like', 'Otherwise the filter would not know which way to go.'],
      `Ordered = SUM(Sales[Amount])

Delivered = CALCULATE(
    [Ordered],
    USERELATIONSHIP(Sales[Delivered], Dates[Date])
)`),
    Q('chosen-value', 'How does a title change with the choice of the user?',
      'With SELECTEDVALUE: it returns the chosen value if there is exactly one, and otherwise your text.',
      ['Write a measure for the title and choose it under Title → fx. So the page always says what it shows.',
       'It is also good for a switch: a small table with "Amount" and "Units", and a measure with SWITCH that shows one or the other.'],
      flow([['Choice: 2026', '"Sales 2026"'], ['Nothing chosen', '"Sales, all years"']]),
      ['Two cities are chosen. What does SELECTEDVALUE(Stores[City], "several") return?', 'several', 'The first of the two cities', 'Both cities with a comma', 'It returns a value only if there is exactly one.'],
      `Title = "Sales in " & SELECTEDVALUE(Stores[City], "all cities")
// Table by Stores[Region]`, 'Region | Title\nNorth | Sales in Delhi\nWest | Sales in all cities'),
  ],
  hard: [
    Q('total-differs', 'The total at the bottom is not the sum of the rows. Is this a mistake?',
      'No. The total is calculated on its own, without the filter of the rows. For a maximum or an average, this gives something else than the sum.',
      ['Example: the best month of each city. Goa 150, Pune 180, and Delhi 180 make 510. But the total line asks: "Which was the best month of all cities together?" and shows 330. DAX never adds the rows above. It asks the same question again with fewer filters.',
       'If people expect the sum, then say so in the formula: SUMX(VALUES(Stores[City]), [Best month]). In a row there is only one city, and nothing changes. In the total, it goes through all cities and adds. But first ask what makes sense. For customers, the sum would be wrong, because it counts people twice. For goals or for costs with a minimum per store, the sum is right. Write one sentence into the report about what the total line means. It will save you many questions.'],
      table(['City', 'Best month', 'With SUMX'], [['Delhi', '180', '180'], ['Goa', '150', '150'], ['Pune', '180', '180'], ['Total', '330', '510']], [3]),
      ['How is the total line of a measure calculated?', 'On its own, without the filter of the rows', 'By adding all of the rows above it', 'By taking the largest of the rows', 'The same formula runs again with fewer filters.'],
      `Total = SUM(Sales[Amount])
Best month = MAXX(VALUES(Dates[Month]), [Total])
Added up = SUMX(VALUES(Stores[City]), [Best month])
// Card`, 'Total | Best month | Added up\n1440 | 330 | 510'),
    Q('context-transition', 'What happens when a measure is called row by row, inside SUMX or in a calculated column?',
      'The current row becomes a filter. This is called context transition. It is hidden in every measure, because CALCULATE stands around each one.',
      ['SUMX(Stores, SUM(Sales[Amount])) goes through three stores. But SUM does not know the current row and adds everything three times: 4,320. With [Total] in its place, the row "store 1" becomes a filter on store 1, and the result is right: 1,440. The same formula with CALCULATE(SUM(…)) does it as well.',
       'Two traps. First, doubles: the filter uses all columns of the row. If two rows of a table are exactly alike, each one gets the sum of both, and the total is too large. So never go through a table without a key with a measure. Second, time: with a million rows, there are a million small filters. If you can calculate with columns of the row, such as Sales[Units] * Sales[Price], do it without a measure. Go through a short list, for example the values of the city, and not through the sales.'],
      vs(['SUMX(Stores, SUM(…))', 'the row does not filter', '3 × 1,440 = 4,320'], ['SUMX(Stores, [Total])', 'the row becomes a filter', '580 + 510 + 350 = 1,440']),
      ['Why does SUMX(Stores, SUM(Sales[Amount])) give three times the total?', 'SUM does not see the current row', 'Each sale is stored three times', 'SUMX always multiplies by the rows', 'Without CALCULATE, the row is not a filter.'],
      `Total = SUM(Sales[Amount])
Wrong = SUMX(Stores, SUM(Sales[Amount]))
Right = SUMX(Stores, [Total])
Also right = SUMX(Stores, CALCULATE(SUM(Sales[Amount])))
// Card`, 'Total | Wrong | Right | Also right\n1440 | 4320 | 1440 | 1440'),
    Q('new-customers', 'How do you count customers who bought for the first time in this period?',
      'Take the customers of the period, and remove everybody who had bought before it started.',
      ['VALUES(Sales[Customer]) gives the customers in the cell. For the earlier ones you need another time: CALCULATETABLE with all dates before the first day of the cell. EXCEPT removes the second list from the first, and COUNTROWS counts.',
       'Write the first day into a VAR before CALCULATETABLE. Inside, the filter is already changed, and MIN(Dates[Date]) would be something else. Also think about what "new" means together with other filters. If somebody chooses Goa: new in Goa or new in the whole company? With REMOVEFILTERS(Stores) inside CALCULATETABLE, it is the whole company. Both can be right, but the report must say which one. And at the beginning of your data, everybody looks new. So leave the first year out or mark it.'],
      flow([['Customers now', 'Asha, Imran, Lata, Zoya'], ['Before 2026', 'Asha, Ravi, Zoya'], ['EXCEPT', 'Imran, Lata'], ['New', '2']]),
      ['Why does the first day stand in a VAR before CALCULATETABLE?', 'Inside, the time filter has changed', 'It makes the formula shorter', 'Dates may only stand in variables', 'The variable keeps the value of the original cell.'],
      `Customers = DISTINCTCOUNT(Sales[Customer])
New ones =
VAR firstday = MIN(Dates[Date])
VAR known = CALCULATETABLE(VALUES(Sales[Customer]), FILTER(ALL(Dates), Dates[Date] < firstday))
RETURN COUNTROWS(EXCEPT(VALUES(Sales[Customer]), known))
// Table by Dates[Year]`, 'Year | Customers | New ones\n2025 | 3 | 3\n2026 | 4 | 2'),
    Q('import-direct', 'Import or DirectQuery: how do you decide?',
      'Import copies the data into memory: very fast, but only as fresh as the last refresh. DirectQuery asks the database at each click: always fresh, but slower and with limits.',
      ['Start with import. It is right for most reports, because hardly anybody decides by the second. The compression is strong, often to a tenth. If there is too much data, load only what is needed: fewer columns, whole days and not single clicks, and old years only as sums. With incremental refresh, only the last days are loaded again and not five years each night.',
       'DirectQuery is right if data must not be copied, if they are too large, or if minutes count. Then every visual is a query to the database. A page with 12 visuals and 50 people makes 600 queries at each click on a slicer. So the database needs fitting indexes or summary tables, and the page needs few visuals. A mix is possible: sums in memory, details by DirectQuery. In Microsoft Fabric there is also Direct Lake, which reads the files of the data lake directly. In the interview, first ask: "How old may the numbers be?" This question decides more than the size.'],
      vs(['Import', 'copy in memory', 'fast', 'as fresh as the last refresh'], ['DirectQuery', 'asks at each click', 'slower', 'always fresh']),
      ['Which question do you ask first?', 'How old may the numbers be?', 'Which colours does the company use?', 'How many pages will the report have?', 'If "from yesterday" is fine, import is nearly always better.']),
    Q('slow-report', 'A page takes 20 seconds to load. How do you find the reason?',
      'With the Performance Analyzer. It shows for each visual how long the query, the drawing and the waiting took.',
      ['If the waiting is long, there are too many visuals on the page. If the query is long, it is the measure or the model. Copy the query into DAX Studio and look at it alone. Typical culprits: FILTER over a whole table where a filter on one column is enough, nested loops with measures, and relationships that filter in both directions.',
       'Compare CALCULATE([Total], FILTER(Sales, Sales[Units] > 5)) with CALCULATE([Total], KEEPFILTERS(Sales[Units] > 5)). Both give the same, but the first one goes through all the columns of the table. The largest gain usually lies in the model: remove columns nobody uses, above all those with very many different values, such as a time to the second or an ID per row. They need most of the memory, because they can hardly be compressed. Split date and time into two columns. And turn off "Auto date/time", which builds a hidden date table for every date column.'],
      bars([['20 visuals, wide table', 20], ['8 visuals', 9], ['unused columns removed', 4], ['filter on a column only', 1.5]], ' s', 'An example, step by step.'),
      ['Which column needs the most memory?', 'A time to the second in each row', 'The city, with three values', 'The year, with two values', 'Many different values cannot be compressed well.'],
      `Total = SUM(Sales[Amount])
Slow = CALCULATE([Total], FILTER(Sales, Sales[Units] > 5))
Fast = CALCULATE([Total], KEEPFILTERS(Sales[Units] > 5))
// Table by Products[Category]`, 'Category | Total | Slow | Fast\nDrinks | 750 | 390 | 390\nFood | 690 | 180 | 180'),
  ],
};
