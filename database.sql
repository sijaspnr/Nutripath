-- Create tables for NutriPath in MySQL
CREATE DATABASE IF NOT EXISTS nutripath_db;
USE nutripath_db;

CREATE TABLE IF NOT EXISTS USER (
    UserID INT AUTO_INCREMENT PRIMARY KEY,
    Name VARCHAR(255) NOT NULL,
    Age INT,
    Weight DECIMAL(5,2),
    ActivityLevel VARCHAR(100),
    MedicalGoals TEXT
);

CREATE TABLE IF NOT EXISTS FOOD_ITEM (
    FoodID INT AUTO_INCREMENT PRIMARY KEY,
    FoodName VARCHAR(255) NOT NULL,
    Calories DECIMAL(10,2),
    Carbs DECIMAL(10,2),
    Protein DECIMAL(10,2),
    Fats DECIMAL(10,2)
);

CREATE TABLE IF NOT EXISTS MEAL_LOG (
    LogID INT AUTO_INCREMENT PRIMARY KEY,
    LogDate DATE NOT NULL,
    MealType ENUM('Breakfast', 'Lunch', 'Dinner', 'Snack'),
    UserID INT,
    FOREIGN KEY (UserID) REFERENCES USER(UserID)
);

CREATE TABLE IF NOT EXISTS MEAL_ITEM (
    MealItemID INT AUTO_INCREMENT PRIMARY KEY,
    ServingSize DECIMAL(10,2),
    LogID INT,
    FoodID INT,
    FOREIGN KEY (LogID) REFERENCES MEAL_LOG(LogID),
    FOREIGN KEY (FoodID) REFERENCES FOOD_ITEM(FoodID)
);

CREATE TABLE IF NOT EXISTS SMART_SWAP_RULE (
    SwapID INT AUTO_INCREMENT PRIMARY KEY,
    ReasonText TEXT,
    TargetFoodID INT,
    SubstituteFoodID INT,
    FOREIGN KEY (TargetFoodID) REFERENCES FOOD_ITEM(FoodID),
    FOREIGN KEY (SubstituteFoodID) REFERENCES FOOD_ITEM(FoodID)
);

CREATE TABLE IF NOT EXISTS SUSTAINABILITY_PROFILE (
    ProfileID INT AUTO_INCREMENT PRIMARY KEY,
    IsLocallySourced BOOLEAN,
    ProcessingLevel VARCHAR(255),
    FoodID INT,
    FOREIGN KEY (FoodID) REFERENCES FOOD_ITEM(FoodID)
);

CREATE TABLE IF NOT EXISTS PROGRESS_REPORT (
    ReportID INT AUTO_INCREMENT PRIMARY KEY,
    StartDate DATE,
    EndDate DATE,
    SummaryMetrics TEXT,
    UserID INT,
    FOREIGN KEY (UserID) REFERENCES USER(UserID)
);

-- Seed some initial data
INSERT INTO FOOD_ITEM (FoodName, Calories, Carbs, Protein, Fats) VALUES 
('Potato Chips', 150, 15, 2, 10),
('Apple Slices', 50, 13, 0.3, 0.2),
('White Rice', 200, 45, 4, 0.5),
('Brown Rice', 215, 45, 5, 1.5),
('Soda', 150, 40, 0, 0),
('Water', 0, 0, 0, 0),
('Grilled Chicken Breast', 165, 0, 31, 3.6),
('Steamed Broccoli', 55, 11, 4, 0.6);

INSERT INTO SMART_SWAP_RULE (ReasonText, TargetFoodID, SubstituteFoodID) VALUES 
('Lower calorie and more fiber.', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Potato Chips' LIMIT 1), (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Apple Slices' LIMIT 1)),
('Higher fiber and nutrients.', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'White Rice' LIMIT 1), (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Brown Rice' LIMIT 1)),
('No calories or sugar.', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Soda' LIMIT 1), (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Water' LIMIT 1));

INSERT INTO SUSTAINABILITY_PROFILE (IsLocallySourced, ProcessingLevel, FoodID) VALUES 
(0, 'Highly Processed', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Potato Chips' LIMIT 1)),
(1, 'Minimally Processed', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Apple Slices' LIMIT 1)),
(1, 'Minimally Processed', (SELECT FoodID FROM FOOD_ITEM WHERE FoodName = 'Steamed Broccoli' LIMIT 1));
