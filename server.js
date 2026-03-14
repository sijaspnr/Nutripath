const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');

const app = express();
const port = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// MySQL Connection Configuration
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: 'OOP@project1',
    database: 'nutripath_db',
    dateStrings: true
});

db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err.message);
        return;
    }
    console.log('Connected to MySQL database: nutripath_db');
});

// --- User Routes ---

// User Signup
app.post('/api/signup', (req, res) => {
    const { username, password, name, age, weight, activityLevel, medicalGoals } = req.body;
    
    // Check if user exists
    db.query(`SELECT UserID FROM USER WHERE Username = ?`, [username], (err, users) => {
        if (err) return res.status(500).json({ error: err.message });
        if (users.length > 0) return res.status(400).json({ error: 'Username already taken.' });

        db.query(
            `INSERT INTO USER (Username, Password, Name, Age, Weight, ActivityLevel, MedicalGoals) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [username, password, name, age, weight, activityLevel, medicalGoals],
            (err, results) => {
                if (err) return res.status(500).json({ error: err.message });
                // Return full user object for session
                db.query(`SELECT * FROM USER WHERE UserID = ?`, [results.insertId], (err, newUser) => {
                    if (err) return res.status(500).json({ error: err.message });
                    res.json(newUser[0]);
                });
            }
        );
    });
});

// User Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.query(
        `SELECT * FROM USER WHERE Username = ? AND Password = ?`,
        [username, password],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            if (results.length === 0) {
                return res.status(401).json({ error: 'Invalid username or password.' });
            }
            res.json(results[0]);
        }
    );
});

// Update user profile
app.put('/api/user/:id', (req, res) => {
    const { name, age, weight, activityLevel, medicalGoals } = req.body;
    db.query(
        `UPDATE USER SET Name = ?, Age = ?, Weight = ?, ActivityLevel = ?, MedicalGoals = ? WHERE UserID = ?`,
        [name, age, weight, activityLevel, medicalGoals, req.params.id],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ updated: results.affectedRows });
        }
    );
});

// Get user profile
app.get('/api/user/:id', (req, res) => {
    db.query(`SELECT * FROM USER WHERE UserID = ?`, [req.params.id], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results[0]);
    });
});

// --- Food Routes ---

// Get all food items or search by name
app.get('/api/food', (req, res) => {
    const query = req.query.q;
    if (query) {
        db.query(`SELECT * FROM FOOD_ITEM WHERE FoodName LIKE ?`, [`%${query}%`], (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    } else {
        db.query(`SELECT * FROM FOOD_ITEM`, (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        });
    }
});

// --- Meal Log Routes ---

// Add a meal log
app.post('/api/meal-log', (req, res) => {
    const { userID, logDate, mealType, items } = req.body; 
    console.log(`Logging meal for user ${userID} on ${logDate} (${mealType})`);
    
    db.query(
        `INSERT INTO MEAL_LOG (LogDate, MealType, UserID) VALUES (?, ?, ?)`,
        [logDate, mealType, userID],
        (err, results) => {
            if (err) {
                console.error('Error inserting meal log:', err.message);
                return res.status(500).json({ error: err.message });
            }
            const logID = results.insertId;
            console.log(`Meal log created with ID: ${logID}`);
            
            const queries = items.map(item => {
                return new Promise((resolve, reject) => {
                    db.query(
                        `INSERT INTO MEAL_ITEM (ServingSize, LogID, FoodID) VALUES (?, ?, ?)`,
                        [item.servingSize, logID, item.foodID],
                        (err) => {
                            if (err) {
                                console.error(`Error inserting meal item (FoodID: ${item.foodID}):`, err.message);
                                reject(err);
                            } else {
                                resolve();
                            }
                        }
                    );
                });
            });

            Promise.all(queries)
                .then(() => {
                    console.log(`All items logged for log ID: ${logID}`);
                    res.json({ logID });
                })
                .catch(err => res.status(500).json({ error: err.message }));
        }
    );
});

// Get logs for a user on a specific date
app.get('/api/meal-log/:userID', (req, res) => {
    const date = req.query.date;
    const query = `
        SELECT ml.LogID, DATE_FORMAT(ml.LogDate, '%Y-%m-%d') as LogDate, ml.MealType, mi.ServingSize, fi.FoodName, fi.Calories, fi.Carbs, fi.Protein, fi.Fats, sp.IsLocallySourced, sp.ProcessingLevel
        FROM MEAL_LOG ml
        JOIN MEAL_ITEM mi ON ml.LogID = mi.LogID
        JOIN FOOD_ITEM fi ON mi.FoodID = fi.FoodID
        LEFT JOIN SUSTAINABILITY_PROFILE sp ON fi.FoodID = sp.FoodID
        WHERE ml.UserID = ? ${date ? 'AND ml.LogDate = ?' : ''}`;
    
    db.query(query, date ? [req.params.userID, date] : [req.params.userID], (err, results) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(results);
    });
});

// --- Smart Swap & Recommendations ---

app.get('/api/swaps/:foodID', (req, res) => {
    db.query(
        `SELECT ssr.ReasonText, fi.FoodName as SubstituteName, fi.Calories, fi.Carbs, fi.Protein, fi.Fats
         FROM SMART_SWAP_RULE ssr
         JOIN FOOD_ITEM fi ON ssr.SubstituteFoodID = fi.FoodID
         WHERE ssr.TargetFoodID = ?`,
        [req.params.foodID],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        }
    );
});

// --- Progress Reports ---

app.get('/api/progress/:userID', (req, res) => {
    db.query(
        `SELECT DATE_FORMAT(ml.LogDate, '%Y-%m-%d') as LogDate, SUM(fi.Calories * mi.ServingSize) as TotalCalories, 
                SUM(fi.Carbs * mi.ServingSize) as TotalCarbs,
                SUM(fi.Protein * mi.ServingSize) as TotalProtein,
                SUM(fi.Fats * mi.ServingSize) as TotalFats
         FROM MEAL_LOG ml
         JOIN MEAL_ITEM mi ON ml.LogID = mi.LogID
         JOIN FOOD_ITEM fi ON mi.FoodID = fi.FoodID
         WHERE ml.UserID = ?
         GROUP BY ml.LogDate
         ORDER BY ml.LogDate DESC`,
        [req.params.userID],
        (err, results) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(results);
        }
    );
});

app.listen(port, () => {
    console.log(`NutriPath server running at http://localhost:${port}`);
});
