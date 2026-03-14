const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const db = new sqlite3.Database(path.join(__dirname, 'nutripath.db'));

db.all('SELECT * FROM MEAL_LOG', [], (err, rows) => {
    if (err) {
        console.error('Error reading MEAL_LOG:', err);
    } else {
        console.log('SQLite MEAL_LOG rows count:', rows.length);
        console.log('SQLite MEAL_LOG rows:', rows);
    }
    db.close();
});
