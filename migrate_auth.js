const mysql = require('mysql2');

const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'OOP@project1',
    database: 'nutripath_db'
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        process.exit(1);
    }
    
    // Add Username column
    db.query(`ALTER TABLE USER ADD COLUMN Username VARCHAR(255) UNIQUE AFTER Name`, (err) => {
        if (err && err.code !== 'ER_DUP_FIELDNAME') {
            console.error('Error adding Username:', err);
        } else {
            console.log('Username column ready.');
        }

        // Add Password column
        db.query(`ALTER TABLE USER ADD COLUMN Password VARCHAR(255) AFTER Username`, (err) => {
            if (err && err.code !== 'ER_DUP_FIELDNAME') {
                console.error('Error adding Password:', err);
            } else {
                console.log('Password column ready.');
            }
            
            // Clean up old nulls for unique constraint if any exist safely
            db.query(`UPDATE USER SET Username = CONCAT('user_', UserID) WHERE Username IS NULL`, (err) => {
                console.log('Migration complete.');
                db.end();
            });
        });
    });
});
