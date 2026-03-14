const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'OOP@project1',
    database: 'nutripath_db'
});

db.connect((err) => {
    if (err) {
        console.error('Connection failed:', err.message);
        process.exit(1);
    }
    console.log('Connected to MySQL.');
    
    db.query('SELECT DATABASE() as db', (err, rows) => {
        console.log('Current Database:', rows[0].db);
        
        db.query('SELECT * FROM MEAL_LOG', (err, rows) => {
            if (err) console.error(err);
            console.log('Meal Log rows count:', rows.length);
            rows.forEach(r => {
                console.log(`LogID: ${r.LogID}, LogDate: ${r.LogDate}, Raw String: ${JSON.stringify(r.LogDate)}`);
            });
            
            db.query('SELECT * FROM USER', (err, rows) => {
                console.log('User rows count:', rows.length);
                process.exit(0);
            });
        });
    });
});
