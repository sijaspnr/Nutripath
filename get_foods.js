const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'OOP@project1',
    database: 'nutripath_db'
});

db.connect();

db.query('SELECT * FROM FOOD_ITEM LIMIT 5', (err, results) => {
    if (err) throw err;
    console.log(results);
    db.end();
});
