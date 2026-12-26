import { Q, flow, steps, table, vs, bars } from '../kit.js';

export default [
  Q('not-in-null', 'You search for employees who are nobody’s manager, and the query finds nobody. Why?',
    'The list after `NOT IN` contains a NULL. Then the result is never true for any row. Use `NOT EXISTS`.',
    ['`id NOT IN (1, 2, NULL)` means `id <> 1 AND id <> 2 AND id <> NULL`. The last part is "unknown", so the whole can never be true.',
      'It is dangerous because there is no error, just an empty result. It often starts one day in production, with the first NULL in the column.',
      '`NOT EXISTS` only asks whether a fitting row is there, so NULL does no harm. A `LEFT JOIN … WHERE m.id IS NULL` works too. The database usually runs both in the same fast way, called an anti join.'],
    table(['id', 'id <> 1', 'id <> NULL', 'Together'], [['4', 'true', 'unknown', 'unknown: not shown'], ['1', 'false', 'unknown', 'false: not shown']]),
    ['What does WHERE 5 NOT IN (1, 2, NULL) give?', 'No rows', 'All rows', 'An error', '5 <> NULL is unknown, and only true lets a row through.'],
    `select e.name from employees e
where not exists (select 1 from employees m where m.manager_id = e.id)
order by e.id`, 'name\nLata\nSam'),
  Q('keyset-pages', 'Page 1 of a list is fast, but page 5,000 takes 10 seconds. Why, and how do you fix it?',
    '`OFFSET 100000` reads 100,000 rows and throws them away. Instead, remember the last row of the page and ask for the rows after it.',
    ['This is called keyset or cursor pagination. With an index on the sort columns, every page costs the same.',
      'It also fixes another problem. With `OFFSET`, a new row at the top moves everything, and people see the same item twice.',
      'The sort must be clear for every row. If two orders have the same date, add the id as a second column and compare both together: `(ordered_on, id) < (…, …)`. The price: you cannot jump to page 5,000 directly. Hardly anyone does.'],
    bars([['OFFSET 100000', 100020], ['keyset', 20]], ' rows read'),
    ['Why add the id to the sort by date?', 'Rows with the same date would be skipped or repeated', 'The database cannot sort by date alone', 'The id makes the date index smaller', 'With only the date, the border between two pages is not clear.'],
    `select id, ordered_on, amount from orders
where (ordered_on, id) < ('2026-02-10', 4)   -- the last row of the page before
order by ordered_on desc, id desc
limit 2`, 'id | ordered_on | amount\n3 | 2026-02-03 | 900\n2 | 2026-01-20 | 300'),
  Q('lost-update', 'Two people buy the last ticket at the same moment, and both get it. How do you prevent this?',
    'Do the check and the change in one step: `UPDATE … SET left = left - 1 WHERE id = 7 AND left > 0`. If no row was changed, it is sold out.',
    ['The mistake is to read first, decide in the program, and then write. Both read "1 left" before either writes.',
      'If you need more steps between reading and writing, use `SELECT … FOR UPDATE` in a transaction. The second buyer then waits until the first one is done.',
      'For rare conflicts, use a version column: `WHERE id = 7 AND version = 12`. If nothing was changed, somebody was faster, so read again. As a last guard, add `CHECK (left >= 0)`. The database then refuses, whatever the program does.'],
    steps([['Asha reads', '', '1 left'], ['Ravi reads', '', '1 left'], ['Asha writes 0', 'sold', '0 left'], ['Ravi writes 0', 'sold again', '2 tickets sold']]),
    ['UPDATE … WHERE id = 7 AND left > 0 reports 0 changed rows. What does it mean?', 'Sold out, tell the buyer', 'A database error, try again', 'The ticket was sold to this buyer', 'The condition was no longer true, so nothing was changed.'],
    `with sold as (
  update orders set amount = amount - 200
  where id = 4 and amount >= 200
  returning id, amount
)
select id, amount as left_over from sold`, 'id | left_over\n4 | 0'),
  Q('median-group', 'The average salary looks fine, but people complain. How do you find the median for each department?',
    'Use `percentile_cont(0.5) within group (order by salary)`. It sorts each group and takes the middle.',
    ['One very high salary pulls the average up, but not the median. For money and waiting times, the median tells more about a normal case.',
      '`percentile_cont` calculates a value between two rows if needed. `percentile_disc` always takes a value that really exists.',
      'Not every database has it. The way that works everywhere: number the rows with `row_number()`, count them with `count(*) over`, and take the average of the one or two in the middle. Interviewers often ask for exactly this version.'],
    table(['Department', 'Salaries', 'Median', 'Average'], [['Sales', '60, 60', '60', '60'], ['Tech', '70, 80, 90', '80', '80']]),
    ['Waiting times are 1, 2, 2, 3 and 92 minutes. Which is right?', 'The median is 2 and the average is 20', 'The median is 20 and the average is 2', 'Both are 20', 'One long wait changes the average a lot and the median not at all.'],
    `select dept, percentile_cont(0.5) within group (order by salary) as median, count(*) as people
from employees
group by dept
order by dept`, 'dept | median | people\nSales | 60 | 2\nTech | 80 | 3'),
  Q('top-per-group', 'How do you show the best earner of each department, with everyone who shares first place?',
    'Give each row a rank inside its group with `rank() over (partition by dept order by salary desc)`, and keep rank 1.',
    ['`GROUP BY` with `MAX(salary)` gives the amount, but not the name. This is why so many people write a wrong query here.',
      'Ties decide which function you need. `row_number` picks one of the equal rows by chance. `rank` keeps all of them and then leaves a gap (1, 1, 3). `dense_rank` leaves no gap (1, 1, 2).',
      'You cannot write `WHERE rank() … = 1` directly, because window functions run after `WHERE`. So put it in a CTE. For a few groups with very many rows each, a `LATERAL` join with an index is much faster, because it stops after the first rows.'],
    table(['Name', 'Dept', 'Salary', 'rank', 'row_number'], [['Imran', 'Sales', '60', '1', '1'], ['Lata', 'Sales', '60', '1', '2'], ['Kiran', 'Tech', '90', '1', '1']]),
    ['Salaries 90, 80, 80, 70. Which ranks does dense_rank give?', '1, 2, 2, 3', '1, 2, 2, 4', '1, 2, 3, 4', 'dense_rank leaves no gap. rank would give 1, 2, 2, 4.'],
    `with ranked as (
  select name, dept, salary, rank() over (partition by dept order by salary desc) as place
  from employees
)
select dept, name, salary from ranked where place = 1 order by dept, name`, 'dept | name | salary\nSales | Imran | 60\nSales | Lata | 60\nTech | Kiran | 90'),
];
