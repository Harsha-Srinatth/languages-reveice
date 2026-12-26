import { Q, flow, steps, table, vs, bars, tree } from '../kit.js';

export default [
  Q('fanout-join', 'After joining a second table, the revenue in your report has doubled. What happened?',
    'The second table has several rows per order, so each order appears several times, and its amount is added several times. First summarise, then join.',
    ['This is called fan-out. It is dangerous because the query runs without an error, and the numbers look possible.',
      'Check after each join: did the number of rows change? `count(*)` and `count(distinct o.id)` must be equal if you expect one row per order.',
      'The repair: summarise the second table in a CTE to one row per order, and join that. `SUM(DISTINCT amount)` is not a repair. Two different orders with the same amount would count only once. The same trap exists in Power BI, if a relation goes from many to many.'],
    table(['order', 'amount', 'item'], [['1', '500', 'shoes'], ['1', '500', 'socks'], ['2', '300', 'hat']], [1], 'Order 1 appears twice, so 500 is added twice.'),
    ['Orders with 500 and 300 are joined to 2 and 1 items. What does SUM(amount) show?', '1300', '800', '1600', '500 twice and 300 once.'],
    `with staff as (                                -- one row per customer first
  select customer_id, count(*) as orders, sum(amount) as total
  from orders group by customer_id
)
select c.name, s.orders, s.total
from customers c join staff s on s.customer_id = c.id
order by c.id`, 'name | orders | total\nAsha | 2 | 800\nRavi | 1 | 900\nMeena | 1 | 200'),
  Q('mix-shift', 'The conversion rate fell from 5% to 4%, but it rose in every country. How can that be?',
    'The mix has changed. More visitors now come from countries with a low rate. Split the change into two parts: better rates, and a different mix.',
    ['Keep the old mix and use the new rates: this shows the effect of the rates. The rest comes from the mix. Both together give the whole change.',
      'This changes the answer completely. "Our site got worse" is wrong. Right is: "The site got better, and the new campaign brings visitors who buy less." These lead to different actions.',
      'Look for such groups whenever a ratio moves: device, new or returning customers, channel. The same happens with average prices, salaries and grades. If the total goes the other way than every part, tell it with a small table. People do not believe it otherwise.'],
    table(['Country', 'Visitors before', 'Rate before', 'Visitors now', 'Rate now'], [['India', '800', '5.5%', '400', '6.0%'], ['Brazil', '200', '3.0%', '600', '3.2%'], ['All', '1,000', '5.0%', '1,000', '4.3%']], [2]),
    ['All group rates rise, and the total rate falls. What is the reason?', 'The share of the groups has changed', 'There is a mistake in the calculation', 'The number of visitors has risen', 'Weak groups now count more in the total.'],
    `with v(country, n0, r0, n1, r1) as (values ('India', 800, 5.5, 400, 6.0), ('Brazil', 200, 3.0, 600, 3.2))
select round(sum(n0 * r0) / sum(n0), 2) as before,
       round(sum(n1 * r1) / sum(n1), 2) as now,
       round(sum(n0 * r1) / sum(n0) - sum(n0 * r0) / sum(n0), 2) as rates,
       round(sum(n1 * r1) / sum(n1) - sum(n0 * r1) / sum(n0), 2) as mix
from v`, 'before | now | rates | mix\n5.00 | 4.32 | 0.44 | -1.12'),
  Q('reconcile', 'Your dashboard says 1.02 million, and the accounting system 1.00 million. How do you find the 20,000?',
    'Do not guess. Compare both on a finer level: per month, then per day, then per order. The difference is nearly always in a few places.',
    ['Write a `FULL JOIN` over the order number. It shows three kinds: only here, only there, and in both with different amounts. Count and add up each kind.',
      'Typical reasons: returns are missing, tax is included in one, the day ends in another time zone, test orders, cancelled orders, or another exchange rate. Each leaves its own trace. If the difference is exactly 19%, think of tax. If it is only at the end of the month, think of time zones.',
      'In the end, one definition must be written down, and one place must calculate it. Then add a daily check that reports a difference above 0.1%. A difference that is explained is no problem. One that nobody can explain costs you the trust in every number.'],
    flow([['Per month', 'only March differs'], ['Per day', 'only the 31st'], ['Per order', '12 orders'], ['Reason', 'time zone']]),
    ['Which join shows orders that are missing on either side?', 'FULL JOIN', 'INNER JOIN', 'LEFT JOIN', 'INNER shows only common ones, and LEFT misses those that exist only on the right.'],
    `with books(id, amount) as (values (1, 500), (2, 300), (3, 850), (5, 70))
select coalesce(o.id, b.id) as id, o.amount as shop, b.amount as books,
  case when b.id is null then 'only shop' when o.id is null then 'only books' else 'different' end as problem
from orders o full join books b on b.id = o.id
where o.amount is distinct from b.amount
order by 1`, 'id | shop | books | problem\n3 | 900 | 850 | different\n4 | 200 |  | only shop\n5 |  | 70 | only books'),
  Q('forecast-simple', 'Your boss wants a sales forecast for next quarter by tomorrow. What do you do?',
    'Start with the simplest honest one: the same quarter of last year, times the growth of the last months. Give a range, and say what it depends on.',
    ['Test it on the past: what would this method have said for the last four quarters, and how wrong was it? This error gives you the range. "2.1 million, usually within 8%" is worth more than "2,143,871".',
      'Then add what the numbers do not know: a new shop, a price change, a holiday in another month. Write each as a separate line, so that people can argue about it.',
      'Show three cases (careful, expected, good) with the assumption behind each. Do not use a trend line in Excel over a year with a strong Christmas: it does not know seasons. `FORECAST.ETS` does. After the quarter, compare the forecast with reality, and tell people yourself. This builds trust faster than any model.'],
    table(['Step', 'Number'], [['Q1 last year', '2.0 million'], ['Growth of the last 6 months', '+5%'], ['Forecast', '2.1 million'], ['Usual error in the past', '±8%'], ['Range', '1.93 to 2.27 million']]),
    ['Why compare with the same quarter of last year, and not with the last quarter?', 'Because of the seasons', 'Because older data is more exact', 'Because growth is always the same', 'After Christmas, sales always fall. This is not a trend.'],
    `with q(name, sales) as (values ('Q1 25', 1.80), ('Q2 25', 1.90), ('Q3 25', 1.95), ('Q4 25', 2.60), ('Q1 26', 1.90), ('Q2 26', 2.00), ('Q3 26', 2.04), ('Q4 26', 2.75)),
g as (select name, sales, lag(sales, 4) over () as year_ago from q)
select name, sales, round(100 * (sales / year_ago - 1), 1) as growth
from g where year_ago is not null`, 'name | sales | growth\nQ1 26 | 1.90 | 5.6\nQ2 26 | 2.00 | 5.3\nQ3 26 | 2.04 | 4.6\nQ4 26 | 2.75 | 5.8'),
  Q('north-star', 'You start at a food delivery company. Which numbers do you put on the first page for the management?',
    'One main number that shows value for customers, such as orders delivered per week. Under it, the few numbers that move it, and some that warn if you win in the wrong way.',
    ['Build a tree: orders = active customers × orders per customer. Active customers = new + returning − lost. Now everyone sees which lever a team pulls.',
      'Each number needs an opponent. If you only want faster delivery, drivers will ride dangerously. So show accidents, complaints and cancelled orders next to it. When a number becomes a target, people find ways to make it look good.',
      'Avoid numbers that can only rise, such as "all registered users". Every number on the page needs a comparison (last week, target), an owner, and an answer to the question "What do we do if it falls?". If nobody knows an answer, remove it. Seven numbers are read. Forty are not.'],
    tree(['Orders per week', [['Active customers', ['new', 'returning', 'lost']], ['Orders per customer', ['choice of restaurants', 'delivery time']], ['Warnings', ['complaints', 'cancelled orders']]]]),
    ['Why is "all registered users" a weak main number?', 'It only rises, even if nobody orders', 'It is hard to calculate', 'It changes too much each day', 'A number that cannot fall cannot warn you.'],
    `select count(distinct customer_id) as customers,
       count(*) as orders,
       round(count(*)::numeric / count(distinct customer_id), 2) as per_customer,
       round(avg(amount)) as average_order
from orders`, 'customers | orders | per_customer | average_order\n3 | 4 | 1.33 | 475'),
];
