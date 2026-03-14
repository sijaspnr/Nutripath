const API_BASE = 'http://localhost:3000/api';
let currentUser = null;
let selectedItems = [];

// DOM Elements
const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const tabLogin = document.getElementById('tab-login');
const tabSignup = document.getElementById('tab-signup');
const loginError = document.getElementById('login-error');
const signupError = document.getElementById('signup-error');

// Restored DOM Elements
const foodSearch = document.getElementById('food-search');
const searchResults = document.getElementById('search-results');
const selectedItemsDiv = document.getElementById('selected-items');
const saveMealBtn = document.getElementById('save-meal-btn');
const swapContainer = document.getElementById('swap-container');
const logsList = document.getElementById('logs-list');
const logDateInput = document.getElementById('log-date');
const liveTotalDiv = document.getElementById('live-total');
const viewTodayBtn = document.getElementById('view-today');
const viewAllBtn = document.getElementById('view-all');
let historyView = 'today'; // 'today' or 'all'

// Initialize Date Picker to Today (Local Timezone)
const tzOffset = (new Date()).getTimezoneOffset() * 60000;
const today = new Date(Date.now() - tzOffset).toISOString().split('T')[0];
if (logDateInput) {
    logDateInput.value = today;
    logDateInput.addEventListener('change', () => {
        updateStats();
        loadLogs();
    });
}

// View Toggle Listeners
if (viewTodayBtn && viewAllBtn) {
    viewTodayBtn.onclick = () => {
        historyView = 'today';
        viewTodayBtn.classList.add('active');
        viewAllBtn.classList.remove('active');
        loadLogs();
    };
    viewAllBtn.onclick = () => {
        historyView = 'all';
        viewAllBtn.classList.add('active');
        viewTodayBtn.classList.remove('active');
        loadLogs();
    };
}

// Auth Tabs Toggle
if (tabLogin && tabSignup) {
    tabLogin.onclick = () => {
        tabLogin.classList.add('active');
        tabSignup.classList.remove('active');
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
        loginError.classList.add('hidden');
    };
    tabSignup.onclick = () => {
        tabSignup.classList.add('active');
        tabLogin.classList.remove('active');
        signupForm.classList.remove('hidden');
        loginForm.classList.add('hidden');
        signupError.classList.add('hidden');
    };
}

// Login Submission
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginError.classList.add('hidden');
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;

        try {
            const res = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            const data = await res.json();
            
            if (!res.ok) throw new Error(data.error || 'Login failed');
            
            currentUser = data;
            localStorage.setItem('nutripath_user', JSON.stringify(currentUser));
            showDashboard();
        } catch (err) {
            loginError.textContent = err.message;
            loginError.classList.remove('hidden');
        }
    });
}

// Signup Submission
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        signupError.classList.add('hidden');
        const userData = {
            username: document.getElementById('signup-username').value,
            password: document.getElementById('signup-password').value,
            name: document.getElementById('name').value,
            age: parseInt(document.getElementById('age').value),
            weight: parseFloat(document.getElementById('weight').value),
            activityLevel: document.getElementById('activity').value,
            medicalGoals: document.getElementById('goals').value
        };

        try {
            const res = await fetch(`${API_BASE}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
            const data = await res.json();
            
            if (!res.ok) throw new Error(data.error || 'Signup failed');
            
            currentUser = data;
            localStorage.setItem('nutripath_user', JSON.stringify(currentUser));
            showDashboard();
        } catch (err) {
            signupError.textContent = err.message;
            signupError.classList.remove('hidden');
        }
    });
}

function showDashboard() {
    authScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    document.getElementById('display-name').textContent = currentUser.name;
    
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.onclick = () => {
            if (confirm('Are you sure you want to log out and return to the entry page?')) {
                localStorage.removeItem('nutripath_user');
                location.reload(); // Restarts the app on the entry page
            }
        };
    }
    
    if (window.lucide) window.lucide.createIcons();
    updateStats();
    loadLogs();
}

// Food Search
foodSearch.addEventListener('input', async (e) => {
    const q = e.target.value;
    if (q.length < 2) {
        searchResults.classList.add('hidden');
        return;
    }

    try {
        const res = await fetch(`${API_BASE}/food?q=${q}`);
        const foods = await res.json();
        
        searchResults.innerHTML = '';
        foods.forEach(food => {
            const li = document.createElement('li');
            li.textContent = `${food.FoodName} (${food.Calories} kcal)`;
            li.addEventListener('click', () => addItem(food));
            searchResults.appendChild(li);
        });
        searchResults.classList.remove('hidden');
    } catch (err) {
        console.error('Error searching food:', err);
    }
});

function addItem(food) {
    selectedItems.push({ ...food, quantity: 100, unit: 'gms', servingSize: 1 });
    renderSelectedItems();
    foodSearch.value = '';
    searchResults.classList.add('hidden');
}

function renderSelectedItems() {
    selectedItemsDiv.innerHTML = '';
    if (selectedItems.length === 0) {
        liveTotalDiv.classList.add('hidden');
        return;
    }

    selectedItems.forEach((item, index) => {
        const div = document.createElement('div');
        div.className = 'item-row';
        div.innerHTML = `
            <span>${item.FoodName}</span>
            <div class="quantity-control">
                <input type="number" value="${item.quantity}" min="0.1" step="any"
                    oninput="updateQuantity(${index}, this.value)" class="qty-input">
                <select onchange="updateUnit(${index}, this.value)" class="unit-select">
                    <option value="gms" ${item.unit === 'gms' ? 'selected' : ''}>gms</option>
                    <option value="kgms" ${item.unit === 'kgms' ? 'selected' : ''}>kgms</option>
                </select>
                <button onclick="removeItem(${index})" class="remove-btn">&times;</button>
            </div>
        `;
        selectedItemsDiv.appendChild(div);
    });
    updateLiveTotal();
}

window.updateQuantity = (index, val) => {
    const num = parseFloat(val);
    if (!isNaN(num) && num > 0) {
        selectedItems[index].quantity = num;
        recalculateServing(index);
    }
};

window.updateUnit = (index, val) => {
    selectedItems[index].unit = val;
    recalculateServing(index);
};

function recalculateServing(index) {
    const item = selectedItems[index];
    // 1 serving = 100 gms. So servingSize = total grams / 100
    const totalGrams = item.unit === 'kgms' ? item.quantity * 1000 : item.quantity;
    item.servingSize = totalGrams / 100;
    updateLiveTotal();
}

function updateLiveTotal() {
    if (selectedItems.length === 0) {
        liveTotalDiv.classList.add('hidden');
        return;
    }
    
    const totals = selectedItems.reduce((acc, item) => {
        acc.cal += (item.Calories * item.servingSize);
        acc.protein += (item.Protein * item.servingSize);
        acc.carbs += (item.Carbs * item.servingSize);
        acc.fats += (item.Fats * item.servingSize);
        return acc;
    }, { cal: 0, protein: 0, carbs: 0, fats: 0 });

    liveTotalDiv.innerHTML = `
        <span>Total: <strong>${Math.round(totals.cal)}</strong> kcal</span>
        <div class="live-nutrients">
            <span>P: ${Math.round(totals.protein)}g</span>
            <span>C: ${Math.round(totals.carbs)}g</span>
            <span>F: ${Math.round(totals.fats)}g</span>
        </div>
    `;
    liveTotalDiv.classList.remove('hidden');
}

window.removeItem = (index) => {
    selectedItems.splice(index, 1);
    renderSelectedItems();
};

// Log Meal
saveMealBtn.addEventListener('click', async () => {
    if (selectedItems.length === 0) return;

    const mealData = {
        userID: currentUser.UserID,
        logDate: logDateInput.value || today,
        mealType: document.getElementById('meal-type').value,
        items: selectedItems.map(item => ({ foodID: item.FoodID, servingSize: item.servingSize }))
    };

    try {
        const res = await fetch(`${API_BASE}/meal-log`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(mealData)
        });
        
        if (!res.ok) throw new Error('Failed to save meal log');

        // Check for swaps for Each item
        for (const item of selectedItems) {
            const swapRes = await fetch(`${API_BASE}/swaps/${item.FoodID}`);
            const swaps = await swapRes.json();
            if (swaps.length > 0) {
                addSwapSuggestion(item.FoodName, swaps[0]);
            }
        }

        selectedItems = [];
        renderSelectedItems();
        updateStats();
        loadLogs();
    } catch (err) {
        console.error('Error logging meal:', err);
        alert('Failed to log meal. Please try again.');
    }
});

function addSwapSuggestion(foodName, swap) {
    if (swapContainer.querySelector('.empty-msg')) {
        swapContainer.innerHTML = '';
    }
    const div = document.createElement('div');
    div.className = 'swap-card';
    div.innerHTML = `
        <h4>Swap for ${foodName}</h4>
        <p>Try <strong>${swap.SubstituteName}</strong>: ${swap.ReasonText}</p>
        <div style="font-size: 0.75rem; margin-top: 0.5rem; opacity: 0.8;">
            Saves calories and improves nutrients.
        </div>
    `;
    swapContainer.prepend(div);
}

// Stats & Logs
async function updateStats() {
    if (!currentUser) return;
    try {
        const res = await fetch(`${API_BASE}/progress/${currentUser.UserID}`);
        const data = await res.json();
        
        console.log('Dashboard stats data:', data);
        
        if (data.length > 0) {
            const targetDate = logDateInput.value;
            // Robust string comparison (handles ISO format & raw paths)
            const latest = data.find(d => {
                const safeDate = String(d.LogDate).split('T')[0];
                return safeDate === targetDate;
            }) || { TotalCalories: 0, TotalProtein: 0, TotalCarbs: 0, TotalFats: 0 };
            
            console.log(`Matching stats for ${targetDate}:`, latest);

            document.getElementById('total-calories').textContent = Math.round(latest.TotalCalories || 0);
            document.getElementById('total-protein').textContent = Math.round(latest.TotalProtein || 0);
            document.getElementById('total-carbs').textContent = Math.round(latest.TotalCarbs || 0);
            document.getElementById('total-fats').textContent = Math.round(latest.TotalFats || 0);

            // Progress visualization
            document.getElementById('cal-progress').style.width = Math.min(100, ((latest.TotalCalories || 0) / 2000) * 100) + '%';
            document.getElementById('protein-progress').style.width = Math.min(100, ((latest.TotalProtein || 0) / 50) * 100) + '%';
            document.getElementById('carbs-progress').style.width = Math.min(100, ((latest.TotalCarbs || 0) / 250) * 100) + '%';
            document.getElementById('fats-progress').style.width = Math.min(100, ((latest.TotalFats || 0) / 70) * 100) + '%';
        } else {
            // Reset if no data
            ['total-calories', 'total-protein', 'total-carbs', 'total-fats'].forEach(id => {
                document.getElementById(id).textContent = '0';
            });
            ['cal-progress', 'protein-progress', 'carbs-progress', 'fats-progress'].forEach(id => {
                document.getElementById(id).style.width = '0%';
            });
        }
    } catch (err) {
        console.error('Error updating stats:', err);
    }
}

async function loadLogs() {
    if (!currentUser) return;
    try {
        const res = await fetch(`${API_BASE}/meal-log/${currentUser.UserID}`);
        const logs = await res.json();
        
        logsList.innerHTML = '';
        if (logs.length === 0) {
            logsList.innerHTML = '<p class="empty-msg">No logs found. Start by logging a meal!</p>';
            return;
        }

        let displayLogs = logs;
        if (historyView === 'today') {
            const targetDate = logDateInput.value;
            displayLogs = logs.filter(log => String(log.LogDate).split('T')[0] === targetDate);
            if (displayLogs.length === 0) {
                logsList.innerHTML = `<p class="empty-msg">No logs for ${new Date(targetDate).toLocaleDateString()}.</p>`;
                return;
            }
        }

        // Group by LogID 
        const grouped = {};
        displayLogs.forEach(row => {
            if (!grouped[row.LogID]) grouped[row.LogID] = { ...row, items: [] };
            grouped[row.LogID].items.push(row);
        });

        const sortedGroups = Object.values(grouped).sort((a, b) => new Date(b.LogDate) - new Date(a.LogDate));

        sortedGroups.forEach(log => {
            const div = document.createElement('div');
            div.className = 'log-entry';
            const totalCals = log.items.reduce((sum, i) => sum + (i.Calories * i.ServingSize), 0);
            const rawDateStr = String(log.LogDate).split('T')[0];
            const dateDisplay = historyView === 'all' ? `<span class="log-date-tag">${rawDateStr}</span>` : '';
            
            div.innerHTML = `
                <div class="log-info">
                    <div style="display:flex; align-items:center; gap: 0.75rem;">
                        <h4>${log.MealType}</h4>
                        ${dateDisplay}
                    </div>
                    <p>${log.items.map(i => i.FoodName).join(', ')}</p>
                </div>
                <div class="log-value">${Math.round(totalCals)} kcal</div>
            `;
            logsList.appendChild(div);
        });
    } catch (err) {
        console.error('Error loading logs:', err);
    }
}
