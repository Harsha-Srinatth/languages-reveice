import { Q, flow, table, vs, layers, steps, bars, tree } from '../kit.js';

export default [
  Q('flat-to-star', 'Interview task: you get one Excel table with 40 columns: date, customer, city, product, category, price … Build a good model from it.',
    'Ask which things are described, give each its own table with a key, and leave only keys and numbers in the middle.',
    ['Go through the columns and ask "what does this depend on?". The category depends on the product, so it goes to Products. The city depends on the store. Amount and pieces depend on the single sale and stay. In Power Query: refer to the source table, keep the columns of one thing, remove doubles, and add a key.',
      'Now check. Is each key unique in its table? If "Tea" appears once with Drinks and once with Food, there are two rows, and you must find out what is right. Do all sales find their product? Rows without a partner show up later as an empty line in the report. And is the total the same as before? This one check finds most mistakes.',
      'Then say what gets better: names are changed in one place, products without sales become visible, the file is smaller and faster, and the measures get short. Also mention when you would leave it flat: a one-time report with 2,000 rows does not need a star.'],
    tree(['Sales', 'date, keys, units, amount', [['Products', 'product, category, cost'], ['Stores', 'city, region'], ['Dates', 'year, month'], ['Customers', 'name, group']]]),
    ['Which check finds most mistakes after splitting?', 'The total is the same as before', 'All tables have the same length', 'Each table has the same columns', 'Lost or doubled rows change the total.'],
    `Total = SUM(Sales[Amount])
Without product = COUNTROWS(FILTER(Sales, ISBLANK(RELATED(Products[Product]))))
Never sold = COUNTROWS(EXCEPT(VALUES(Products[ProductID]), VALUES(Sales[ProductID])))
// Card`, 'Total | Without product | Never sold\n1440 |  | 1'),
  Q('abc', 'Which products bring 80% of the sales? Build an ABC analysis that follows every filter.',
    'Add up the products from the best downwards, divide by the total, and give the letter by the share that was reached.',
    ['For each product: add the sales of all products that sell at least as much as this one. With VAR, remember the own value first, then go through all products with SUMX and FILTER. Divided by the total of all products, this gives the running share.',
      'The letters: A up to 80%, B up to 95%, C the rest. Think about the edge: the product that crosses the 80% belongs to B with this rule. Some companies count it as A. Ask, and write it down. Equal values also need a decision. In this formula they get the same share, which is fair.',
      'In the interview, talk about use and limits. The letters change with the filter: a product can be A in Goa and C in Pune. If you want fixed letters for a whole year, you calculate them as a column when the data are loaded. And C does not mean "throw out". A cheap product can bring in the customers who then buy the expensive one.'],
    bars([['Tea', 27.1], ['+ Coffee, Honey', 77.1], ['+ Rice', 100]], '%', 'Running share of the sales.'),
    ['The ABC letters are measures, and somebody chooses only Goa. What happens?', 'The letters are calculated again for Goa', 'The letters stay as they were', 'The letters disappear completely', 'A measure follows every filter.'],
    `Total = SUM(Sales[Amount])
Running share =
VAR own = [Total]
VAR everyone = ALL(Products[Product])
VAR better = SUMX(FILTER(everyone, [Total] >= own), [Total])
RETURN IF(NOT ISBLANK(own), DIVIDE(better, SUMX(everyone, [Total])))
Letter = IF(NOT ISBLANK([Total]), SWITCH(TRUE(), [Running share] <= 0.8, "A", [Running share] <= 0.95, "B", "C"))
// Table by Products[Product]`, 'Product | Total | Running share | Letter\nCoffee | 360 | 0.7708 | A\nHoney | 360 | 0.7708 | A\nRice | 330 | 1 | C\nTea | 390 | 0.2708 | A'),
  Q('like-for-like', 'Sales grew by 67%, but you also opened new stores. How much did the old stores grow?',
    'Compare only stores that sold in both periods. This is called like-for-like, and every retailer asks for it.',
    ['The normal growth mixes two things: the old stores got better, and new ones were added. For decisions you need them apart. So find the stores with sales in both periods and calculate both totals only for these.',
      'In DAX: a VAR with the filtered list of stores, FILTER(VALUES(Stores[StoreID]), this year > 0 and last year > 0), and then CALCULATE with this list as a filter. In practice, a column with the opening date is better: a store counts only from its 13th month on. Otherwise you compare 2 weeks with 12 months.',
      'The same idea helps in other places: products that existed in both years, or customers who were already there, as in the code below. Show all three numbers together: total growth, like-for-like, and the part of the new ones. If the total grows but the old stores shrink, then the company is buying its growth. This is the sentence that the boss must hear.'],
    table(['Customer', '2025', '2026', 'In both years?'], [['Asha', '220', '210', 'yes'], ['Zoya', '80', '180', 'yes'], ['Ravi', '240', '', 'no'], ['Imran', '', '270', 'no'], ['Lata', '', '240', 'no']], [0, 1], 'All customers: 540 → 900, +67%. Asha and Zoya only: 300 → 390, +30%.'),
    ['Total growth is 20%, like-for-like is -5%. What does this mean?', 'Only the new stores bring the growth', 'All of the stores are growing well', 'The two numbers cannot both be right', 'The old stores sell less than last year.'],
    `Total = SUM(Sales[Amount])
Previous = CALCULATE([Total], Dates[Year] = 2025)
Current = CALCULATE([Total], Dates[Year] = 2026)
Growth = DIVIDE([Current] - [Previous], [Previous])
Old customers only =
VAR both = FILTER(VALUES(Sales[Customer]), [Previous] > 0 && [Current] > 0)
RETURN DIVIDE(CALCULATE([Current], both) - CALCULATE([Previous], both), CALCULATE([Previous], both))
// Card`, 'Total | Previous | Current | Growth | Old customers only\n1440 | 540 | 900 | 0.6667 | 0.3'),
  Q('two-totals', 'Finance says 1.42 million, your report says 1.44 million. The meeting is in an hour. What do you do?',
    'Do not defend your number. Compare the definitions, then go down level by level until the difference sits in one place.',
    ['First the definitions, in five minutes: with or without tax, returns, cancelled orders, date of the order or of the invoice, which currency rate? Most differences are not mistakes but two different questions with the same name.',
      'Then cut in halves. Compare by year, then by month in the year that differs, then by store. After four steps you have 20 rows and not 200,000. Is the difference spread over everything, then it is a rule, such as tax. Is it in one place, then it is a missing file or something counted twice.',
      'For the meeting: say what you know and what not. "The difference of 20,000 comes from orders that were placed in March and invoiced in April. Both numbers are right." Afterwards, agree on one definition, write it into the description of the measure, and name one report as the source for it. A team that has only one measure called "Sales" never has this meeting again.'],
    steps([['Total', '1.44 against 1.42 million', 'differs by 0.02'], ['By month', 'only March and April', ''], ['By store', 'all stores', ''], ['Reason', 'date of order or date of invoice', 'both are right']]),
    ['The difference is spread evenly over all months and stores. What do you suspect?', 'A different rule, such as tax', 'One missing file from a store', 'A single wrong entry by hand', 'A missing file would show up in one place only.'],
    `By order date = SUM(Sales[Amount])
By delivery date = CALCULATE([By order date], REMOVEFILTERS(Dates), TREATAS(VALUES(Dates[Date]), Sales[Delivered]))
Difference = [By order date] - [By delivery date]
// Table by Dates[Month], only Dates[Month] >= "2026-01" and Dates[Month] <= "2026-04"`, 'Month | By order date | By delivery date | Difference\n2026-01 | 300 | 120 | 180\n2026-02 | 330 | 330 | 0\n2026-03 | 270 | 360 | -90\n2026-04 |  | 90 | -90'),
  Q('one-page', 'Design one page for the head of sales, who looks at it for 30 seconds each morning.',
    'Ask which decision they make with it. Then: three numbers with a comparison at the top, one line over time, one list of what needs attention.',
    ['Begin with questions and not with charts: "What do you do differently if the number is bad?" If the answer is "nothing", the number does not belong on the page. Mostly three to five numbers are left.',
      'A number alone says nothing. 900 is good or bad only next to something: last year, the goal, the usual value. So each card shows the number, the difference, and a small line. Colour only where somebody must act. If everything is green and red, the eye has nothing to hold on to.',
      'The list at the bottom is the most valuable part: "3 stores more than 15% below last year", sorted by money and not by percent, because -50% in a tiny shop matters less than -8% in the largest one. Show the date of the data, test it on a phone, and sit next to the person after two weeks. What they never click goes out.'],
    layers([['Three cards', 'number + difference to last year'], ['One line', '13 months'], ['Look here', 'stores far below last year, largest loss first']]),
    ['By what do you sort the stores that need attention?', 'By the money that is missing', 'By the name of the store', 'By the percentage alone', 'A large store with a small loss can matter more.'],
    `Total = SUM(Sales[Amount])
Last year = CALCULATE([Total], SAMEPERIODLASTYEAR(Dates[Date]))
Missing = [Total] - [Last year]
Look here = IF([Missing] < 0, "yes", "no")
// Table by Sales[Customer], only Dates[Year] = 2026`, 'Customer | Total | Last year | Missing | Look here\nAsha | 210 | 220 | -10 | yes\nImran | 270 |  | 270 | no\nLata | 240 |  | 240 | no\nRavi |  | 240 | -240 | yes\nZoya | 180 | 80 | 100 | no'),
];
