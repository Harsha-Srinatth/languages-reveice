import { Q, flow, loop, vs, table, bars, layers, tree, steps, plot, cells } from './kit.js';

export default {
  id: 'excel', name: 'Excel', field: 'Data', lang: 'excel',
  blurb: 'Calculate, look up, clean and sum up data in a spreadsheet, the tool almost every office uses.',
  startNote: 'You need nothing but Excel or the free Excel on the web. Copy a sheet from a lesson and paste it into cell A1. Most of it also works in Google Sheets.',
  resources: [
    ['course', 'Excel help and learning', 'Microsoft', 'https://support.microsoft.com/en-us/excel/', 'Free guides and short videos from the maker of Excel'],
    ['docs', 'Excel functions by category', 'Microsoft', 'https://support.microsoft.com/en-us/excel/excel-functions-by-category', 'Every function with examples'],
    ['read', 'Exceljet formulas', 'Exceljet', 'https://exceljet.net/formulas', 'Hundreds of ready formulas, well explained'],
    ['practice', 'Excel Practice Online', 'Excel Practice Online', 'https://excel-practice-online.com/', 'Exercises that you solve in the browser'],
  ],
  easy: [
    Q('cell-range', 'What are a cell and a range?',
      'A cell is one box, such as B3: column B, row 3. A range is a group of boxes, such as B2:B4.',
      ['Columns have letters, rows have numbers. The colon means "from here to there".',
       'B2:B4 has three cells, and A1:C2 has six.'],
      cells([['1', ['Fruit', 'Kilos']], ['2', ['Apple', '4'], [1]], ['3', ['Mango', '7'], [1]], ['4', ['Banana', '2'], [1]]], 'The marked range is B2:B4.'),
      ['How many cells are in A1:B3?', '6', '3', '2', 'Two columns times three rows.'],
      `A1: Fruit | Kilos
A2: Apple | 4
A3: Mango | 7
A4: Banana | 2
D1: =B3
D2: =ROWS(B2:B4)`, 'D1: 7\nD2: 3'),
    Q('first-formula', 'How do you make Excel calculate?',
      'Start with an equals sign. =B2*C2 multiplies two cells. If you change a cell, the result changes by itself.',
      ['Do not type the numbers into the formula. Point to the cells, or you must change every formula later.',
       'The signs are + - * / and ^ for powers. Brackets come first, as in school.'],
      flow([['B2 = 12', ''], ['C2 = 3', ''], ['=B2*C2', '36'], ['B2 becomes 20', '60 by itself']]),
      ['Which entry gives the product of B2 and C2?', '=B2*C2', 'B2*C2', '=B2xC2', 'It needs the equals sign, and * is the sign for times.'],
      `A1: Item | Pieces | Price
A2: Tea | 12 | 3
D2: =B2*C2`, '36'),
    Q('basic-functions', 'Which five functions do you need every day?',
      'SUM adds, AVERAGE gives the average, MIN and MAX give the smallest and largest value, and COUNT counts the numbers.',
      ['A function has a name and brackets. In the brackets you write the range.',
       'If you add a value inside the range, the result is right by itself.'],
      table(['Function', 'Result for 4, 7, 2, 7'], [['SUM', '20'], ['AVERAGE', '5'], ['MIN', '2'], ['MAX', '7'], ['COUNT', '4']]),
      ['Which function gives the highest value?', 'MAX', 'SUM', 'COUNT', 'MAX is short for maximum.'],
      `A1: Sold
A2: 4
A3: 7
A4: 2
A5: 7
C1: =SUM(A2:A5)
C2: =AVERAGE(A2:A5)
C3: =MAX(A2:A5)
C4: =COUNT(A2:A5)`, 'C1: 20\nC2: 5\nC3: 7\nC4: 4'),
    Q('copy-formula', 'What happens when you copy a formula down?',
      'The cells in it move along. =B2*C2 becomes =B3*C3 one row further down.',
      ['So you write the formula once and pull it down at the small square in the corner. A double click there fills the whole column.',
       'Excel thinks in steps: "two to the left, one to the left", and not in fixed names.'],
      table(['Row', 'Formula', 'Result'], [['2', '=B2*C2', '36'], ['3', '=B3*C3', '14'], ['4', '=B4*C4', '40']]),
      ['In D2 stands =B2+C2. You copy it to D5. What stands there?', '=B5+C5', '=B2+C2', '=E2+F2', 'Three rows down, so all the rows go up by three.'],
      `A1: Item | Pieces | Price
A2: Tea | 12 | 3
A3: Milk | 7 | 2
A4: Rice | 8 | 5
D2: =B2*C2
D3: =B3*C3
D4: =B4*C4`, 'D2: 36\nD3: 14\nD4: 40'),
    Q('lock-cell', 'How do you keep a cell fixed when copying?',
      'With dollar signs. $F$1 always stays F1, wherever you copy the formula. The key F4 sets the signs.',
      ['You need this for one value that all rows use: a tax rate, an exchange rate, a goal.',
       'Without the signs, row 3 would look at F2, which is empty. The result would be 0.'],
      vs(['Without $', '=B2*F1', 'next row: =B3*F2', 'F2 is empty → 0'], ['With $', '=B2*$F$1', 'next row: =B3*$F$1', 'right']),
      ['The tax rate is in F1. Which formula can you copy down?', '=B2*$F$1', '=B2*F1', '=$B$2*F1', 'The rate stays fixed, and the row of the price moves.'],
      `A1: Item | Price | Tax rate
A2: Tea | 200 | 0.18
A3: Milk | 50
D2: =B2*$C$2
D3: =B3*$C$2`, 'D2: 36\nD3: 9'),
    Q('count-kinds', 'COUNT, COUNTA, COUNTBLANK: what is the difference?',
      'COUNT counts numbers. COUNTA counts everything that is not empty. COUNTBLANK counts the empty cells.',
      ['A quick check for a new list: if COUNT is smaller than COUNTA, there is text between the numbers.',
       'This is often a "n/a" or a number that was stored as text.'],
      cells([['A', ['12', 'n/a', '', '7', '30']]], 'COUNT 3, COUNTA 4, COUNTBLANK 1'),
      ['A column should hold 100 numbers. COUNTA says 100, COUNT says 96. What does this mean?', 'Four cells hold text', 'Four cells are empty', 'Four numbers are double', 'COUNT skips everything that is not a number.'],
      `A1: 12 | n/a |  | 7 | 30
A3: =COUNT(A1:E1)
A4: =COUNTA(A1:E1)
A5: =COUNTBLANK(A1:E1)`, 'A3: 3\nA4: 4\nA5: 1'),
    Q('if', 'How does IF work?',
      '=IF(question, value if yes, value if no). Example: =IF(B2>=50,"passed","failed").',
      ['The question compares something: = (equal), <> (not equal), >, <, >=, <=.',
       'Text needs quotation marks, numbers do not.'],
      tree(['B2 >= 50?', '', [['yes', '"passed"'], ['no', '"failed"']]]),
      ['B2 is 50. What does =IF(B2>50,"passed","failed") give?', 'failed', 'passed', '50', '50 is not greater than 50. For this you need >=.'],
      `A1: Name | Points
A2: Asha | 72
A3: Ravi | 41
C2: =IF(B2>=50,"passed","failed")
C3: =IF(B3>=50,"passed","failed")`, 'C2: passed\nC3: failed'),
    Q('and-or', 'How do you check two things at once?',
      'With AND (both must be true) or OR (one is enough) inside the IF.',
      ['=IF(AND(B2>=50,C2>=80),"yes","no") asks for enough points and enough days present.',
       'NOT turns an answer round.'],
      table(['Points ≥ 50', 'Present ≥ 80', 'AND', 'OR'], [['yes', 'yes', 'TRUE', 'TRUE'], ['yes', 'no', 'FALSE', 'TRUE'], ['no', 'no', 'FALSE', 'FALSE']]),
      ['A discount goes to students or people over 65. What do you use?', 'OR', 'AND', 'NOT', 'One of the two is enough.'],
      `A1: Name | Points | Present
A2: Asha | 72 | 91
A3: Ravi | 64 | 70
D2: =AND(B2>=50,C2>=80)
D3: =AND(B3>=50,C3>=80)
E3: =OR(B3>=50,C3>=80)`, 'D2: TRUE\nD3: FALSE\nE3: TRUE'),
    Q('ifs', 'How do you give out several grades?',
      'With IFS: question, value, question, value … The first question that is true wins.',
      ['So start with the highest grade. At the end, write TRUE as the question for "everything else".',
       'With many levels, a small table and a lookup is better. Then you can change the limits without touching a formula.'],
      steps([['72 ≥ 90?', 'no', 'go on'], ['72 ≥ 70?', 'yes', '"B"'], ['72 ≥ 50?', 'not asked any more', '']]),
      ['=IFS(B2>=50,"C",B2>=70,"B",B2>=90,"A") for 95 points gives …', 'C', 'A', 'B', '95 is already at least 50, and the first hit wins.'],
      `A1: Points
A2: 95
A3: 72
A4: 30
B2: =IFS(A2>=90,"A",A2>=70,"B",A2>=50,"C",TRUE,"again")
B3: =IFS(A3>=90,"A",A3>=70,"B",A3>=50,"C",TRUE,"again")
B4: =IFS(A4>=90,"A",A4>=70,"B",A4>=50,"C",TRUE,"again")`, 'B2: A\nB3: B\nB4: again'),
    Q('join-text', 'How do you put texts together?',
      'With the sign &: =A2&" "&B2. For many cells, TEXTJOIN is easier.',
      ['Do not forget the space in quotation marks, or the names stick together.',
       'TEXTJOIN(", ",TRUE,A2:C2) puts a comma between the cells and skips empty ones.'],
      flow([['Asha', ''], ['" "', 'space'], ['Rao', ''], ['Asha Rao', '']]),
      ['A2 is "Asha", B2 is "Rao". What does =A2&B2 give?', 'AshaRao', 'Asha Rao', 'Asha&Rao', 'Nobody asked for a space.'],
      `A1: First | Last | City
A2: Asha | Rao | Pune
D2: =A2&" "&B2
D3: =TEXTJOIN(", ",TRUE,A2:C2)`, 'D2: Asha Rao\nD3: Asha, Rao, Pune'),
    Q('clean-text', 'The names have extra spaces and odd capitals. What do you do?',
      'TRIM removes extra spaces, PROPER writes "Asha Rao", UPPER and LOWER change all the letters.',
      ['An invisible space at the end is a common reason why a lookup finds nothing: "Pune " is not "Pune".',
       'Copy the clean column and paste it as values. Then you can delete the old one.'],
      vs(['Before', '"  asha   RAO "'], ['=PROPER(TRIM(A2))', '"Asha Rao"']),
      ['A lookup does not find "Pune", although it is in the list. What do you check first?', 'Spaces at the end', 'The colour of the cell', 'The width of the column', 'You cannot see them, but Excel compares every character.'],
      `A1: Name
A2: '  asha   RAO
B2: =PROPER(TRIM(A2))
B3: =LEN(A2)
B4: =LEN(TRIM(A2))`, 'B2: Asha Rao\nB3: 12\nB4: 8'),
    Q('cut-text', 'How do you take a part out of a text?',
      'LEFT takes from the start, RIGHT from the end, and MID from the middle: =MID(A2,4,2) takes 2 characters from place 4.',
      ['If the length changes, look for a sign first: SEARCH("-",A2) gives the place of the hyphen.',
       'The result is text. For calculating, put VALUE( ) around it.'],
      cells([['IN-560-A', ['I', 'N', '-', '5', '6', '0', '-', 'A'], [3, 4, 5]]], '=MID(A2,4,3) gives 560.'),
      ['A2 is "IN-560-A". What does =LEFT(A2,2) give?', 'IN', '-A', 'N-', 'The first two characters from the left.'],
      `A1: Code
A2: IN-560-A
A3: DE-7-B
B2: =LEFT(A2,2)
B3: =VALUE(MID(A2,4,3))+1
B4: =LEFT(A3,SEARCH("-",A3)-1)`, 'B2: IN\nB3: 561\nB4: DE'),
    Q('numbers-as-text', 'SUM gives 0, although there are numbers. Why?',
      'They are stored as text. You see it because they stand on the left and often have a small green triangle.',
      ['This happens with data from other programs. SUM skips text without a word.',
       'Repair: mark the column, then Data → Text to Columns → Finish. Or use VALUE in a new column.'],
      vs(['Text', '12 on the left', 'SUM skips it'], ['Number', '12 on the right', 'SUM counts it']),
      ['Two of five "numbers" are text. What does SUM do?', 'It adds only three', 'It shows an error', 'It adds all five', 'That is dangerous, because you get no warning.'],
      `A1: '12
A2: 7
A3: '30
C1: =SUM(A1:A3)
C2: =SUM(VALUE(A1:A3))
C3: =ISNUMBER(A1)`, 'C1: 7\nC2: 49\nC3: FALSE'),
    Q('dates', 'What is a date for Excel?',
      'A number: the days since the year 1900. 1 January 2026 is 46023. Only the format makes it look like a date.',
      ['So you can calculate: later date minus earlier date gives the days between them.',
       'If a date stands on the left, it is probably text, and calculating with it goes wrong. Write 2026-03-05, because 05/03 is March in one country and May in another.'],
      vs(['You see', '2026-03-05'], ['Excel stores', '46086']),
      ['A2 is 1 March 2026 and B2 is 11 March 2026. What does =B2-A2 give?', '10', '11', '12', 'The difference of the two day numbers.'],
      `A1: Ordered | Arrived
A2: 2026-03-05 | 2026-03-12
C2: =B2-A2
C3: =TEXT(A2+30,"yyyy-mm-dd")
C4: =NETWORKDAYS(A2,B2)`, 'C2: 7\nC3: 2026-04-04\nC4: 6'),
    Q('month-of', 'How do you get the month from a date?',
      'MONTH gives the number (3), and TEXT(A2,"mmm yyyy") gives "Mar 2026". For reports, the last day of the month is useful: EOMONTH(A2,0).',
      ['Careful with MONTH alone: March 2025 and March 2026 are both 3. Add the year, or two years get mixed.',
       'The letters in TEXT depend on the language of your Excel. In German, for example, the year is "JJJJ".'],
      table(['Formula', 'Result'], [['=MONTH(A2)', '3'], ['=YEAR(A2)', '2026'], ['=TEXT(A2,"mmm yyyy")', 'Mar 2026']]),
      ['You sum up sales over two years, only by MONTH. What goes wrong?', 'Both years fall together', 'Some of the months are missing', 'The days are counted twice', 'March of both years has the number 3.'],
      `A1: Date
A2: 2026-03-05
B2: =MONTH(A2)
B3: =TEXT(A2,"mmm yyyy")
B4: =DAY(EOMONTH(A2,0))`, 'B2: 3\nB3: Mar 2026\nB4: 31'),
    Q('percent', 'How do you calculate with percent?',
      '18% is the number 0.18. A price with 18% tax is =B2*(1+18%). A change is =(new-old)/old.',
      ['Write 18% into the cell with the sign. If you write 18, Excel takes 18 times and not 18 percent.',
       'From 20% to 25% are 5 percentage points, but 25% more.'],
      flow([['Old 200', ''], ['New 250', ''], ['(250-200)/200', ''], ['0.25', '= 25%']]),
      ['Sales go from 80 to 100. How much is the growth?', '25%', '20%', '80%', '20 more, compared with the old 80.'],
      `A1: Old | New | Tax
A2: 200 | 250 | 18%
D2: =(B2-A2)/A2
D3: =B2*(1+C2)`, 'D2: 0.25\nD3: 295'),
    Q('round', 'Is a number rounded if I show fewer decimals?',
      'No. The format changes only what you see. Excel goes on calculating with all decimals. ROUND really changes the number.',
      ['That is why three shown amounts sometimes do not add up to the shown total.',
       'For invoices, round each amount with ROUND(…,2), and then add.'],
      vs(['Format with 0 decimals', 'shows 3, stores 2.5', '3 + 3 = 5 (!)'], ['ROUND(2.5,0)', 'stores 3', '3 + 3 = 6']),
      ['The cell shows 3, but 2.6 is stored. What does =A1*10 give?', '26', '30', '25', 'Excel calculates with the stored number.'],
      `A1: 2.5
A2: 2.5
B1: =SUM(A1:A2)
B2: =ROUND(A1,0)+ROUND(A2,0)
B3: =ROUND(1234.567,-2)`, 'B1: 5\nB2: 6\nB3: 1200'),
    Q('countif', 'How do you count the cells that fit a rule?',
      '=COUNTIF(range, rule). For example =COUNTIF(B2:B6,"open") or =COUNTIF(C2:C6,">100").',
      ['Rules with a sign stand in quotation marks. If the limit is in a cell, write ">"&E1.',
       'A star stands for any text: "*tea*" finds "Green tea" as well.'],
      table(['Rule', 'Counts'], [['"open"', 'exactly this word'], ['">100"', 'above 100'], ['"<>open"', 'everything but open'], ['"*tea*"', 'tea somewhere in it']]),
      ['How do you count everything above the value in E1?', '=COUNTIF(C2:C6,">"&E1)', '=COUNTIF(C2:C6,">E1")', '=COUNTIF(C2:C6>E1)', 'In ">E1", Excel would compare with the text E1.'],
      `A1: Item | State | Amount
A2: Green tea | open | 120
A3: Milk | paid | 40
A4: Black tea | open | 260
E1: =COUNTIF(B2:B4,"open")
E2: =COUNTIF(C2:C4,">100")
E3: =COUNTIF(A2:A4,"*tea*")`, 'E1: 2\nE2: 2\nE3: 2'),
    Q('sum-with-rules', 'How do you add only the rows that fit two rules?',
      'With SUMIFS: first the column to add, then pairs of column and rule.',
      ['=SUMIFS(C2:C5,A2:A5,"Pune",B2:B5,"tea") adds the amounts for Pune and tea.',
       'All ranges must be equally long. AVERAGEIFS and COUNTIFS work in the same way.'],
      flow([['Column to add', 'C'], ['Rule 1', 'A = Pune'], ['Rule 2', 'B = tea'], ['Sum', '120 + 60 = 180']]),
      ['What comes first in SUMIFS?', 'The column to add', 'The first rule', 'The name of the city', 'In the old SUMIF, it was the last one. This is often mixed up.'],
      `A1: City | Item | Amount
A2: Pune | tea | 120
A3: Pune | milk | 40
A4: Goa | tea | 90
A5: Pune | tea | 60
E1: =SUMIFS(C2:C5,A2:A5,"Pune",B2:B5,"tea")
E2: =COUNTIFS(A2:A5,"Pune",C2:C5,">50")`, 'E1: 180\nE2: 2'),
    Q('xlookup', 'How do you get the price from another list?',
      'With XLOOKUP(what, where to look, what to return, if not found).',
      ['It looks for exactly the same value and may also look to the left. The old VLOOKUP can do neither without tricks.',
       'XLOOKUP needs Excel 2021, 365 or the web. In older versions, take INDEX with MATCH.'],
      flow([['"P2"', 'what'], ['A2:A4', 'found in the second row'], ['B2:B4', 'take the second row'], ['45', '']]),
      ['What is the fourth part of XLOOKUP good for?', 'It says what appears if nothing is found', 'It sorts the list before the search', 'It counts how often the value appears', 'Without it you see #N/A.'],
      `A1: Code | Price
A2: P1 | 30
A3: P2 | 45
A4: P3 | 12
D1: =XLOOKUP("P2",A2:A4,B2:B4,"not found")
D2: =XLOOKUP("P9",A2:A4,B2:B4,"not found")
D3: =INDEX(B2:B4,MATCH("P3",A2:A4,0))`, 'D1: 45\nD2: not found\nD3: 12'),
    Q('errors', 'What do #N/A, #DIV/0! and #REF! mean?',
      '#N/A: a lookup found nothing. #DIV/0!: divided by zero or by an empty cell. #REF!: a cell in the formula was deleted.',
      ['#VALUE! means text where a number should be. #NAME? means a name is misspelt. ##### is no error, the column is only too narrow.',
       'Hide errors with IFERROR only if you know the reason. Otherwise you hide real mistakes.'],
      table(['Error', 'Most common reason'], [['#N/A', 'not found'], ['#DIV/0!', 'divided by empty'], ['#REF!', 'cell deleted'], ['#NAME?', 'spelling mistake'], ['#####', 'column too narrow']]),
      ['You see ##### in a cell. What do you do?', 'Make the column wider', 'Correct the formula in the cell', 'Delete the cell', 'The number is right, it only does not fit.'],
      `A1: Sales | Visitors
A2: 50 | 200
A3: 30
C2: =A2/B2
C3: =A3/B3
C4: =IFERROR(A3/B3,"no visitors")`, 'C2: 0.25\nC3: #DIV/0!\nC4: no visitors'),
    Q('live-lists', 'What do SORT, FILTER and UNIQUE do?',
      'They return a whole list, which grows by itself: sorted, only the rows that fit, or each value once.',
      ['You write the formula into one cell, and the results spill into the cells below. These must be empty, or you see #SPILL!.',
       'They can be put into each other: =SORT(UNIQUE(A2:A6)).'],
      flow([['Goa, Pune, Goa, Delhi', ''], ['UNIQUE', 'Goa, Pune, Delhi'], ['SORT', 'Delhi, Goa, Pune']]),
      ['The formula shows #SPILL!. What is the reason?', 'There is something in the cells below', 'The list has far too many different values', 'The function is misspelt', 'The results need free cells.'],
      `A1: City | Amount
A2: Goa | 90
A3: Pune | 120
A4: Goa | 30
A5: Delhi | 75
D1: =SORT(UNIQUE(A2:A5))
F1: =FILTER(A2:B5,B2:B5>70)`, 'D1: Delhi\n    Goa\n    Pune\nF1: Goa | 90\n    Pune | 120\n    Delhi | 75'),
    Q('real-table', 'Why should you turn a list into a table (Ctrl+T)?',
      'It grows by itself. New rows get the formulas, and sums and charts include them at once.',
      ['Formulas become readable: =SUM(Sales[Amount]) and not =SUM(C2:C831).',
       'Rules for a good list: one row per case, one heading per column, no empty rows, no merged cells.'],
      vs(['Plain range', '=SUM(C2:C100)', 'row 101 is missing'], ['Table', '=SUM(Sales[Amount])', 'row 101 is included']),
      ['You add a row below a plain range. What happens to =SUM(C2:C100)?', 'The new row is often missing', 'The formula shows an error message', 'The new row counts twice', 'The range ends at row 100. That is a common mistake in reports.']),
    Q('pivot', 'How do you sum up 10,000 rows in a minute?',
      'With a PivotTable: drag one column to Rows and one to Values. Excel makes the groups and adds.',
      ['Insert → PivotTable. City to Rows, month to Columns, amount to Values. No formula needed.',
       'After a change in the data, you must click Refresh. This is forgotten very often.'],
      table(['City', 'Jan', 'Feb', 'Total'], [['Goa', '120', '90', '210'], ['Pune', '300', '340', '640'], ['Total', '420', '430', '850']]),
      ['You corrected the data, but the PivotTable shows the old total. What is missing?', 'A click on Refresh', 'A new PivotTable', 'A formula with SUM', 'It does not update by itself.'],
      `A1: City | Amount
A2: Goa | 90
A3: Pune | 120
A4: Goa | 30
D1: =UNIQUE(A2:A4)
E1: =SUMIFS(B2:B4,A2:A4,D1#)`, 'D1: Goa\n    Pune\nE1: 120\n    120'),
    Q('marking', 'How do you make important cells visible by themselves?',
      'With conditional formatting: a rule colours the cells, for example everything below 0 in red.',
      ['Home → Conditional Formatting → Highlight Cells Rules. If the value changes, the colour changes too.',
       'Use few colours. If half the sheet is coloured, nothing stands out. And do not say anything by colour alone, because some people cannot see the difference between red and green.'],
      table(['Item', 'In stock', 'Rule: below 10'], [['Tea', '42', ''], ['Milk', '6', 'red'], ['Rice', '18', '']], [1]),
      ['A sheet has 15 colours. What is the problem?', 'Nothing stands out any more', 'The formulas give wrong results', 'The file cannot be saved', 'Colour helps only if it is rare.']),
    Q('right-chart', 'Which chart do you take?',
      'Line for time, bars for comparing, dots for how two numbers are connected. Pie only for two or three parts.',
      ['Mark the data and press Alt+F1 for a quick chart. Then give it a title that says the result: "Sales in Goa doubled".',
       'Bars must start at zero. Otherwise a small difference looks huge.'],
      table(['Question', 'Chart'], [['How did sales change?', 'line'], ['Which city sells most?', 'bars, sorted'], ['Does advertising help?', 'dots (scatter)'], ['Share of two parts?', 'pie or one bar']]),
      ['You want to show the sales of twelve months. Which chart?', 'A line', 'A pie', 'Dots without a line', 'You see the way through time.']),
  ],
  medium: [
    Q('two-way', 'How do you find a value by row and by column at the same time?',
      'With INDEX and two searches: one finds the row, the other the column.',
      ['=INDEX(B2:D4, row, column). XMATCH gives the two places: XMATCH("Goa",A2:A4) and XMATCH("Feb",B1:D1).',
       'This still works if somebody adds a column or changes the order. A fixed "third column", as in VLOOKUP, would break.'],
      table(['', 'Jan', 'Feb', 'Mar'], [['Pune', '30', '34', '31'], ['Goa', '12', '9', '15'], ['Delhi', '22', '25', '28']], [1], 'Goa and Feb: row 2, column 2.'),
      ['Somebody inserts a new column. Which formula goes on working?', 'INDEX with two XMATCH', 'VLOOKUP with column number 3', 'A formula with the number typed in', 'It searches for the heading and not for a number.'],
      `A1: City | Jan | Feb | Mar
A2: Pune | 30 | 34 | 31
A3: Goa | 12 | 9 | 15
A4: Delhi | 22 | 25 | 28
F1: =INDEX(B2:D4,XMATCH("Goa",A2:A4),XMATCH("Feb",B1:D1))`, '9'),
    Q('let', 'A formula is long, and the same part appears three times. What helps?',
      'LET gives a part a name. You calculate it once and use the name afterwards.',
      ['=LET(total, SUM(B2:B4), IF(total>100, total*0.9, total)) is easier to read and faster.',
       'You can put breaks into a formula with Alt+Enter. Nobody will understand a formula of four lines without breaks in half a year, not even you.'],
      vs(['Without', '=IF(SUM(B2:B4)>100,SUM(B2:B4)*0.9,SUM(B2:B4))'], ['With LET', '=LET(t,SUM(B2:B4),IF(t>100,t*0.9,t))']),
      ['How often is SUM calculated in =LET(t,SUM(B2:B4),t+t+t)?', 'Once', 'Three times', 'Never', 'The result has the name t and is used again.'],
      `A1: Item | Amount
A2: Tea | 60
A3: Milk | 25
A4: Rice | 45
D1: =LET(total,SUM(B2:B4),IF(total>100,total*0.9,total))`, '117'),
    Q('weighted', 'How do you calculate the average price if the amounts differ?',
      'With SUMPRODUCT: price times amount, all added, then divided by the total amount.',
      ['The plain average treats one kilo just like a hundred. That is almost always wrong for prices, marks and rates.',
       '=SUMPRODUCT(B2:B4,C2:C4)/SUM(B2:B4) needs no extra column.'],
      table(['Bought', 'Kilos', 'Price', 'Paid'], [['May', '100', '2', '200'], ['June', '10', '8', '80'], ['Total', '110', '2.55 on average', '280']]),
      ['100 kilos at 2 and 10 kilos at 8. Is the average price 5?', 'No, it is about 2.55', 'Yes, (2 + 8) / 2', 'No, it is 8', 'Most of the kilos cost 2, so the average is close to 2.'],
      `A1: Bought | Kilos | Price
A2: May | 100 | 2
A3: June | 10 | 8
E1: =ROUND(SUMPRODUCT(B2:B3,C2:C3)/SUM(B2:B3),2)
E2: =AVERAGE(C2:C3)`, 'E1: 2.55\nE2: 5'),
    Q('dropdown', 'People type "Pune", "pune city" and "PNQ". How do you stop this?',
      'With a drop-down list: Data → Data Validation → List. Then only fixed values can be chosen.',
      ['Keep the allowed values in a table of their own. If you add one, it appears in the list.',
       'Pasting a cell goes past the check. So count now and then how many values are not in the list.'],
      flow([['List of cities', 'own table'], ['Drop-down', 'only these'], ['Clean column', 'sums are right']]),
      ['What goes past a drop-down list?', 'Pasting from another cell', 'Typing a wrong word into the cell', 'Choosing with the mouse', 'Pasting replaces the rule as well.'],
      `A1: Typed | Allowed
A2: Pune | Pune
A3: pune city | Goa
A4: Goa
D1: =SUM(--(COUNTIF(B2:B3,A2:A4)=0))
D2: =FILTER(A2:A4,COUNTIF(B2:B3,A2:A4)=0)`, 'D1: 1\nD2: pune city'),
    Q('power-query', 'Every Monday you clean the same export by hand. How do you get rid of this?',
      'With Power Query: you click the steps once, and Excel remembers them. Next time, one click on Refresh is enough.',
      ['Data → Get Data. It can read a whole folder of files, remove rows, split columns, and change the types. The original stays as it is.',
       'A very useful step is Unpivot: it turns the columns Jan, Feb, Mar into two columns "month" and "amount". Only then can you filter and sum up well.'],
      flow([['Folder with files', ''], ['Steps', 'remembered once'], ['Clean table', ''], ['Refresh', 'next Monday']]),
      ['What does "Unpivot" do?', 'It turns columns into rows', 'It deletes the PivotTable again', 'It sorts by month', 'One row for each month and value is best for further work.']),
  ],
  hard: [
    Q('two-criteria', 'How do you look something up that needs two conditions?',
      'Multiply the two questions. TRUE times TRUE is 1, everything else is 0. Then look for the 1.',
      ['=XLOOKUP(1,(A2:A5="Pune")*(B2:B5="tea"),C2:C5). For each row, Excel answers both questions and multiplies. Only the row where both are true gets a 1.',
       'If there can be several hits, XLOOKUP takes the first. With -1 as the sixth part, it searches from the bottom and finds the last one, for example the newest price in a list sorted by date. If you want all hits, take FILTER with the same product. A plus sign instead of the star means "or". Do not glue the texts together with & without a sign between them: "AB"&"C" and "A"&"BC" would be the same.'],
      table(['City', 'Item', 'Pune?', 'tea?', 'Product'], [['Goa', 'tea', '0', '1', '0'], ['Pune', 'milk', '1', '0', '0'], ['Pune', 'tea', '1', '1', '1']], [2]),
      ['What does (A2:A5="Pune")*(B2:B5="tea") give for each row?', '1 if both fit, otherwise 0', 'TRUE if one of the two fits', 'The number of letters in both', 'The product is 1 only if both are true.'],
      `A1: City | Item | Price
A2: Goa | tea | 30
A3: Pune | milk | 12
A4: Pune | tea | 28
A5: Pune | tea | 31
E1: =XLOOKUP(1,(A2:A5="Pune")*(B2:B5="tea"),C2:C5)
E2: =XLOOKUP(1,(A2:A5="Pune")*(B2:B5="tea"),C2:C5,"none",0,-1)
E3: =FILTER(C2:C5,(A2:A5="Pune")*(B2:B5="tea"))`, 'E1: 28\nE2: 31\nE3: 28\n    31'),
    Q('top-three', 'How do you always show the three best sellers, without sorting by hand?',
      'Sort the list with a formula and take the first three rows of it.',
      ['=INDEX(SORT(A2:B6,2,-1),SEQUENCE(3),{1,2}). SORT sorts by column 2, -1 means from large to small. SEQUENCE(3) gives 1, 2, 3 for the rows, and {1,2} stands for both columns. In newer versions, TAKE(SORT(…),3) does the same.',
       'Think about ties. If the third and the fourth place are equal, one of them is cut off by chance. Then it is fairer to filter: all rows with at least the third-largest value, =FILTER(A2:B6,B2:B6>=LARGE(B2:B6,3)). This can give four rows, so leave space below. And if the three are for each city, filter by city first and then sort.'],
      flow([['List', '5 rows'], ['SORT', 'by amount, large first'], ['INDEX + SEQUENCE(3)', 'rows 1 to 3']]),
      ['Third and fourth place have the same value. What does "the first three rows" do?', 'It cuts one of them off by chance', 'It shows both of them by itself', 'It gives an error', 'The rule "at least the third value" shows both.'],
      `A1: Name | Sales
A2: Asha | 40
A3: Ravi | 90
A4: Zoya | 70
A5: Sam | 55
A6: Lata | 55
D1: =INDEX(SORT(A2:B6,2,-1),SEQUENCE(3),{1,2})
G1: =FILTER(A2:B6,B2:B6>=LARGE(B2:B6,3))`, 'D1: Ravi | 90\n    Zoya | 70\n    Sam | 55\nG1: Ravi | 90\n    Zoya | 70\n    Sam | 55\n    Lata | 55'),
    Q('hidden-rows', 'You filter the list, but the sum below does not change. How do you repair it?',
      'SUM also adds hidden rows. SUBTOTAL(109, range) adds only what you can see.',
      ['The first number says what to do: 109 for the sum, 101 for the average, 103 for counting. AGGREGATE can do even more: AGGREGATE(9,7,range) also skips errors.',
       'SUBTOTAL has a second gift: it leaves out other SUBTOTAL cells in its range. So you can have a sum for each group and a grand total below, and nothing counts twice. With SUM, the grand total would be twice as large. This is one of the most common mistakes in old reports. The numbers 9 and 109 differ only for rows that you hide by hand: 9 counts them, and 109 does not. Filtered rows are left out by both.'],
      vs(['SUM', 'adds everything', 'also hidden rows and other sums'], ['SUBTOTAL(109)', 'adds what you see', 'skips other SUBTOTALs']),
      ['A column holds two group sums made with SUM and a grand total with SUM over everything. What is wrong?', 'Everything is counted twice', 'The grand total is always 0', 'The groups are left out', 'The group sums are added again.'],
      `A1: tea | 10
A2: milk | 20
A3: group 1 | =SUBTOTAL(9,B1:B2)
A4: rice | 30
A5: group 2 | =SUBTOTAL(9,B4:B4)
D1: =SUBTOTAL(9,B1:B5)
D2: =SUM(B1:B5)`, 'D1: 60\nD2: 120'),
    Q('slow-book', 'A workbook takes a minute after every entry. How do you make it fast?',
      'Find what is calculated again each time: volatile functions, whole columns, and thousands of lookups that all search from the top.',
      ['TODAY, NOW, RAND, OFFSET and INDIRECT are calculated at every change, and so is everything that depends on them. Write TODAY once into one cell and point to it. Replace OFFSET with INDEX. SUMIFS over whole columns is fine, but products such as (A:A="x")*(B:B) go through a million rows each time.',
       'With 50,000 lookups in 50,000 rows, Excel compares over a billion times. Ways out: sort the list and use the binary search of XLOOKUP (2 as the sixth part). Or look up the row only once in a helper column with XMATCH and take all other columns with INDEX. Or do it in Power Query, which joins tables only when you refresh. As a first aid, switch to manual calculation (F9 calculates). But then people see old numbers without noticing. So this is only for repairing and not for living with it.'],
      bars([['50,000 lookups from the top', 60], ['row searched once, then INDEX', 9], ['sorted, binary search', 0.4]], ' s', 'Rough values from one example.'),
      ['TODAY() stands in 20,000 formulas. What do you do?', 'Write it into one cell and point there', 'Replace it with NOW() everywhere', 'Copy the workbook to a new file', 'Then only one cell has to ask for the date.'],
      `A1: Code | Price
A2: 10 | 5
A3: 20 | 6
A4: 30 | 9
D1: =XMATCH(20,A2:A4,0,2)
D2: =INDEX(B2:B4,D1)
D3: =XLOOKUP(25,A2:A4,B2:B4,"none",-1)`, 'D1: 2\nD2: 6\nD3: 6'),
    Q('compare-lists', 'Two lists should be the same, but the totals differ by 90. How do you find the reason?',
      'Compare in both directions: what is only in the first list, what is only in the second, and where do the amounts differ for the same number?',
      ['Three formulas are enough. Only in A: FILTER with COUNTIF = 0. Only in B: the same the other way round. Different amounts: look up the amount in the other list and compare. Then check that the three results together explain the 90. Only then are you finished, and not at the first difference you find.',
       'Before you compare: same type (is the number in one list stored as text?), no spaces, no doubles. If an invoice number appears twice in one list, the lookup finds only the first one, and you overlook the second. So count doubles first. For amounts, do not compare with =, but with ABS(a-b)>0.005. Computers cannot store 0.1 exactly, and differences such as 0.00000000001 would show up as mistakes.'],
      table(['Invoice', 'List A', 'List B', 'Result'], [['101', '50', '50', 'same'], ['102', '80', '70', 'differs by 10'], ['103', '100', '', 'only in A'], ['104', '', '20', 'only in B']], [1, 2, 3], '10 + 100 - 20 = 90'),
      ['You find one invoice that is missing. Are you finished?', 'Only if it explains the whole difference', 'Yes, the mistake has been found', 'Yes, if it is the largest one', 'Several small mistakes can add up or hide each other.'],
      `A1: No | A |  | No | B
A2: 101 | 50 |  | 101 | 50
A3: 102 | 80 |  | 102 | 70
A4: 103 | 100 |  | 104 | 20
G1: =FILTER(A2:A4,COUNTIF(D2:D4,A2:A4)=0)
G2: =FILTER(D2:D4,COUNTIF(A2:A4,D2:D4)=0)
G3: =FILTER(A2:A4,ABS(IFNA(XLOOKUP(A2:A4,D2:D4,E2:E4),B2:B4)-B2:B4)>0.005)
G4: =SUM(B2:B4)-SUM(E2:E4)`, 'G1: 103\nG2: 104\nG3: 102\nG4: 90'),
  ],
};
