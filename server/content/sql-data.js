// The small tables used in every SQL example. The site shows them beside the queries,
// and scripts/check-content.js loads them to confirm each printed result.
export default {
  customers: { columns: ['id', 'name', 'city'], types: ['int', 'text', 'text'],
    rows: [[1, 'Asha', 'Pune'], [2, 'Ravi', 'Delhi'], [3, 'Meena', 'Pune'], [4, 'John', null]] },
  orders: { columns: ['id', 'customer_id', 'amount', 'ordered_on'], types: ['int', 'int', 'int', 'date'],
    rows: [[1, 1, 500, '2026-01-05'], [2, 1, 300, '2026-01-20'], [3, 2, 900, '2026-02-03'], [4, 3, 200, '2026-02-10']] },
  employees: { columns: ['id', 'name', 'dept', 'salary', 'manager_id'], types: ['int', 'text', 'text', 'int', 'int'],
    rows: [[1, 'Kiran', 'Tech', 90, null], [2, 'Divya', 'Tech', 80, 1], [3, 'Imran', 'Sales', 60, 1], [4, 'Lata', 'Sales', 60, 3], [5, 'Sam', 'Tech', 70, 2]] },
};
