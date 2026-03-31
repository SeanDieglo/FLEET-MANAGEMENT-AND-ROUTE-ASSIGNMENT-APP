// Fleet Manager Logic
const user = requireAuth(['admin', 'manager']);
if (!user) throw new Error('Unauthorized');

document.getElementById('managerName').textContent = user.name;

let deliveries = [];
let optimizedRoutes = [];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let selectedDay = DAYS[0];

function handleLogout() {
    logout();
    window.location.href = 'login.html';
}

// ── Day selector ──────────────────────────────────────────────────────────────
function buildDayTabs() {
    const tabs = document.getElementById('dayTabs');
    tabs.innerHTML = DAYS.map(d => `
        <button class="day-tab ${d === selectedDay ? 'active' : ''}" onclick="switchDay('${d}')">${d}</button>
    `).join('');
}

function switchDay(day) {
    selectedDay = day;
    buildDayTabs();
    const stored = JSON.parse(localStorage.getItem('weekly_deliveries') || '{}');
    deliveries = stored[selectedDay] || [];
    renderDeliveryList();
    renderDayChecklist();
}

function saveDeliveriesForDay() {
    const stored = JSON.parse(localStorage.getItem('weekly_deliveries') || '{}');
    stored[selectedDay] = deliveries;
    localStorage.setItem('weekly_deliveries', JSON.stringify(stored));
}

// ── Driver Management ─────────────────────────────────────────────────────────
function loadDrivers() {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const drivers = users.filter(u => u.role === 'driver');

    const list = document.getElementById('driverList');
    list.innerHTML = drivers.map(d => `
        <div class="driver-card">
            <h3>${d.name}</h3>
            <p>Username: ${d.username}</p>
            <p><small>Vehicle assigned automatically based on route cargo</small></p>
            <div class="driver-card-actions">
                <button onclick="removeDriver(${d.id})" class="btn btn-danger">Remove</button>
            </div>
        </div>
    `).join('') || '<p class="no-data">No drivers added yet</p>';
}



document.getElementById('addDriverBtn').addEventListener('click', () => {
    document.getElementById('driverModal').style.display = 'block';
});

document.getElementById('addVehicleBtn').addEventListener('click', () => {
    document.getElementById('vehicleModal').style.display = 'block';
});

document.querySelectorAll('.close').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.modal).style.display = 'none';
    });
});

document.getElementById('driverForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    users.push({
        id: Date.now(),
        username: document.getElementById('driverUsername').value,
        password: document.getElementById('driverPassword').value,
        role: 'driver',
        name: document.getElementById('driverName').value,
        vehicle: null
    });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    document.getElementById('driverModal').style.display = 'none';
    document.getElementById('driverForm').reset();
    loadDrivers();
    alert('Driver added successfully');
});

document.getElementById('vehicleForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const vehicles = JSON.parse(localStorage.getItem('matunda_vehicles') || '[]');
    vehicles.push({
        reg: document.getElementById('vehicleReg').value,
        type: document.getElementById('vehicleType').value
    });
    localStorage.setItem('matunda_vehicles', JSON.stringify(vehicles));
    document.getElementById('vehicleModal').style.display = 'none';
    document.getElementById('vehicleForm').reset();
    loadDrivers();
    alert('Vehicle added successfully');
});

function removeDriver(driverId) {
    if (!confirm('Remove this driver?')) return;
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    localStorage.setItem(USERS_KEY, JSON.stringify(users.filter(u => u.id !== driverId)));
    loadDrivers();
}

// ── Delivery Management ───────────────────────────────────────────────────────
document.getElementById('loadSample').addEventListener('click', loadSampleData);
document.getElementById('addDelivery').addEventListener('click', addDeliveryRow);
document.getElementById('optimizeBtn').addEventListener('click', optimizeRoutes);

const SAMPLE_POOL = [
    { client: 'Carrefour Westlands',    location: 'Westlands, Nairobi',       timeWindow: '08:00-10:00', perishability: 'highly-perishable' },
    { client: 'Naivas Kilimani',         location: 'Kilimani, Nairobi',         timeWindow: '08:00-11:00', perishability: 'moderately-perishable' },
    { client: 'Chandarana Lavington',    location: 'Lavington, Nairobi',        timeWindow: '09:00-12:00', perishability: 'moderately-perishable' },
    { client: 'Quickmart Kileleshwa',    location: 'Kileleshwa, Nairobi',       timeWindow: '08:30-11:00', perishability: 'highly-perishable' },
    { client: 'Zucchini Kilimani',       location: 'Kilimani, Nairobi',         timeWindow: '10:00-13:00', perishability: 'non-perishable' },
    { client: 'Tuskys Ngara',            location: 'Ngara, Nairobi',            timeWindow: '09:00-12:00', perishability: 'moderately-perishable' },
    { client: 'Eastmatt Parklands',      location: 'Parklands, Nairobi',        timeWindow: '10:00-14:00', perishability: 'non-perishable' },
    { client: 'Cleanshelf Westlands',    location: 'Westlands, Nairobi',        timeWindow: '08:00-10:30', perishability: 'highly-perishable' },
    { client: 'Naivas Langata',          location: 'Langata, Nairobi',          timeWindow: '09:00-11:30', perishability: 'highly-perishable' },
    { client: 'Quickmart Karen',         location: 'Karen, Nairobi',            timeWindow: '10:00-13:00', perishability: 'moderately-perishable' },
    { client: 'Carrefour Thika Road',    location: 'Thika Road Mall, Nairobi',  timeWindow: '08:00-10:30', perishability: 'highly-perishable' },
    { client: 'Naivas Rongai',           location: 'Rongai, Nairobi',           timeWindow: '09:30-12:00', perishability: 'moderately-perishable' },
    { client: 'Cleanshelf Ruaka',        location: 'Ruaka, Kiambu',             timeWindow: '10:00-13:00', perishability: 'non-perishable' },
    { client: 'Tuskys Eastleigh',        location: 'Eastleigh, Nairobi',        timeWindow: '08:00-11:00', perishability: 'highly-perishable' },
    { client: 'Naivas Embakasi',         location: 'Embakasi, Nairobi',         timeWindow: '09:00-12:00', perishability: 'moderately-perishable' },
    { client: 'Quickmart South B',       location: 'South B, Nairobi',          timeWindow: '08:30-11:30', perishability: 'highly-perishable' },
    { client: 'Carrefour Garden City',   location: 'Garden City, Nairobi',      timeWindow: '10:00-13:00', perishability: 'non-perishable' },
    { client: 'Naivas Githurai',         location: 'Githurai, Nairobi',         timeWindow: '09:00-12:00', perishability: 'moderately-perishable' },
    { client: 'Eastmatt Kasarani',       location: 'Kasarani, Nairobi',         timeWindow: '08:00-11:00', perishability: 'highly-perishable' },
    { client: 'Cleanshelf Kikuyu',       location: 'Kikuyu, Kiambu',            timeWindow: '10:30-14:00', perishability: 'non-perishable' },
    { client: 'Naivas Buruburu',         location: 'Buruburu, Nairobi',         timeWindow: '08:00-10:30', perishability: 'highly-perishable' },
    { client: 'Quickmart Donholm',       location: 'Donholm, Nairobi',          timeWindow: '09:00-12:00', perishability: 'moderately-perishable' },
    { client: 'Tuskys Umoja',            location: 'Umoja, Nairobi',            timeWindow: '08:30-11:00', perishability: 'highly-perishable' },
    { client: 'Naivas Kayole',           location: 'Kayole, Nairobi',           timeWindow: '10:00-13:00', perishability: 'non-perishable' }
];

// Each day gets a different slice of the pool so routes vary across the week
function loadSampleData() {
    const dayIndex = DAYS.indexOf(selectedDay);
    const perDay = 8;
    const start = (dayIndex * perDay) % SAMPLE_POOL.length;
    deliveries = [];
    for (let i = 0; i < perDay; i++) {
        deliveries.push({ ...SAMPLE_POOL[(start + i) % SAMPLE_POOL.length] });
    }
    saveDeliveriesForDay();
    renderDeliveryList();
}

function addDeliveryRow() {
    deliveries.push({ client: '', location: '', timeWindow: '', perishability: 'moderately-perishable' });
    renderDeliveryList();
}

function renderDeliveryList() {
    const list = document.getElementById('deliveryList');
    list.innerHTML = deliveries.map((d, i) => `
        <div class="delivery-item">
            <input type="text" placeholder="Client Name" value="${d.client}" onchange="updateDelivery(${i}, 'client', this.value)">
            <input type="text" placeholder="e.g. Westlands, Nairobi" value="${d.location}" onchange="updateDelivery(${i}, 'location', this.value)">
            <input type="text" placeholder="HH:MM-HH:MM" value="${d.timeWindow}" onchange="updateDelivery(${i}, 'timeWindow', this.value)">
            <select onchange="updateDelivery(${i}, 'perishability', this.value)">
                <option value="highly-perishable" ${d.perishability === 'highly-perishable' ? 'selected' : ''}>Highly Perishable</option>
                <option value="moderately-perishable" ${d.perishability === 'moderately-perishable' ? 'selected' : ''}>Moderately Perishable</option>
                <option value="non-perishable" ${d.perishability === 'non-perishable' ? 'selected' : ''}>Non-Perishable</option>
            </select>
            <button onclick="removeDelivery(${i})">✕</button>
        </div>
    `).join('');
}

function updateDelivery(index, field, value) {
    deliveries[index][field] = value;
    saveDeliveriesForDay();
}

function removeDelivery(index) {
    deliveries.splice(index, 1);
    saveDeliveriesForDay();
    renderDeliveryList();
}

// ── Vehicle Type Rules ────────────────────────────────────────────────────────
// Maps perishability tier → acceptable vehicle types in preference order
const VEHICLE_RULES = {
    'highly-perishable':     ['Refrigerated Van'],
    'moderately-perishable': ['Delivery Van', 'Refrigerated Van'],
    'non-perishable':        ['Pickup Truck', 'Delivery Van']
};

// ── Route Optimization ────────────────────────────────────────────────────────
function optimizeRoutes() {
    const users    = JSON.parse(localStorage.getItem(USERS_KEY)          || '[]');
    const vehicles = JSON.parse(localStorage.getItem('matunda_vehicles') || '[]');
    const drivers  = users.filter(u => u.role === 'driver');

    if (deliveries.length === 0) { alert('Please add deliveries first'); return; }
    if (drivers.length === 0)    { alert('Please add drivers first');    return; }
    if (vehicles.length === 0)   { alert('Please add vehicles first');   return; }

    // Step 1 — group deliveries by perishability tier, sorted by time window
    const tiers = {
        'highly-perishable':     deliveries.filter(d => d.perishability === 'highly-perishable'),
        'moderately-perishable': deliveries.filter(d => d.perishability === 'moderately-perishable'),
        'non-perishable':        deliveries.filter(d => d.perishability === 'non-perishable')
    };
    Object.values(tiers).forEach(t => t.sort((a, b) => a.timeWindow.localeCompare(b.timeWindow)));

    // Step 2 — build pools: available vehicles by type, unassigned drivers
    // A vehicle is "available" if it exists in the fleet
    const vehiclesByType = {};
    vehicles.forEach(v => {
        if (!vehiclesByType[v.type]) vehiclesByType[v.type] = [];
        vehiclesByType[v.type].push({ ...v });
    });

    // Drivers available for assignment (no vehicle pre-assigned for today)
    const availableDrivers = [...drivers];
    const usedDriverIds  = new Set();
    const usedVehicleRegs = new Set();

    const routes  = [];
    const warnings = [];

    // Step 3 — for each tier, determine required vehicle type first,
    //          then find a matching vehicle, then find a free driver
    for (const [tier, stops] of Object.entries(tiers)) {
        if (stops.length === 0) continue;

        const preferredTypes = VEHICLE_RULES[tier];

        // How many routes do we need for this tier?
        // Count available vehicles of the preferred types
        let availableVehiclesForTier = [];
        for (const type of preferredTypes) {
            const pool = (vehiclesByType[type] || []).filter(v => !usedVehicleRegs.has(v.reg));
            availableVehiclesForTier = availableVehiclesForTier.concat(pool);
        }

        if (availableVehiclesForTier.length === 0) {
            warnings.push(`⚠️ No available ${preferredTypes.join(' or ')} for "${tier}" deliveries (${stops.length} stops skipped).`);
            continue;
        }

        const routeCount    = Math.min(availableVehiclesForTier.length, stops.length);
        const stopsPerRoute = Math.ceil(stops.length / routeCount);

        for (let i = 0; i < routeCount; i++) {
            const chunk = stops.slice(i * stopsPerRoute, (i + 1) * stopsPerRoute);
            if (chunk.length === 0) break;

            // Pick the vehicle — route goods determine the vehicle type
            const vehicle = availableVehiclesForTier[i];
            usedVehicleRegs.add(vehicle.reg);

            // Find a free driver to operate this vehicle
            const driver = availableDrivers.find(d => !usedDriverIds.has(d.id));
            if (!driver) {
                warnings.push(`⚠️ Not enough drivers for all routes (${chunk.length} stops in "${tier}" tier unassigned).`);
                break;
            }
            usedDriverIds.add(driver.id);

            routes.push({
                stops: chunk,
                driver: { ...driver, vehicleType: vehicle.type, assignedVehicle: vehicle.reg },
                vehicle,
                tier
            });
        }
    }

    if (warnings.length > 0) alert(warnings.join('\n'));

    optimizedRoutes = routes;
    displayRouteAssignments(routes);
}

function displayRouteAssignments(routes) {
    const section   = document.getElementById('assignmentSection');
    const container = document.getElementById('routeAssignments');
    section.style.display = 'block';

    const vehicleIcon = {
        'Refrigerated Van': '🧊',
        'Delivery Van':     '🚚',
        'Pickup Truck':     '🛻'
    };

    container.innerHTML = routes.map((route, i) => {
        if (route.stops.length === 0) return '';
        const timeWindow = `${route.stops[0].timeWindow.split('-')[0]} - ${route.stops[route.stops.length - 1].timeWindow.split('-')[1]}`;
        const icon = vehicleIcon[route.vehicle.type] || '🚗';

        return `
            <div class="assignment-card">
                <h3>Route ${i + 1} — ${selectedDay}</h3>
                <div class="assignment-details">
                    <p><strong>Stops:</strong> ${route.stops.length}</p>
                    <p><strong>Time Window:</strong> ${timeWindow}</p>
                    <p><strong>Cargo Tier:</strong>
                        <span class="perishability-badge ${route.tier}">${route.tier}</span>
                    </p>
                </div>
                <div class="auto-assignment-info">
                    <p>${icon} <strong>${route.vehicle.reg}</strong> — ${route.vehicle.type}</p>
                    <p>👤 Driver: <strong>${route.driver.name}</strong></p>
                    <small>Vehicle assigned based on cargo perishability</small>
                </div>
                <div class="route-stops-preview">
                    ${route.stops.map((s, j) => `
                        <small>${j + 1}. ${s.client} — ${s.location}
                            <span class="perishability-badge ${s.perishability}">${s.perishability}</span>
                        </small>
                    `).join('<br>')}
                </div>
            </div>
        `;
    }).join('');
}

document.getElementById('saveAssignments').addEventListener('click', () => {
    const allAssignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
    const otherDays = allAssignments.filter(a => a.day !== selectedDay);
    const todayAssignments = [];

    optimizedRoutes.forEach((route, i) => {
        if (!route.stops.length || !route.driver || !route.vehicle) return;

        const timeWindow = `${route.stops[0].timeWindow.split('-')[0]} - ${route.stops[route.stops.length - 1].timeWindow.split('-')[1]}`;
        todayAssignments.push({
            routeId:     i + 1,
            day:         selectedDay,
            driverId:    route.driver.id,
            driverName:  route.driver.name,
            vehicle:     route.vehicle.reg,
            vehicleType: route.vehicle.type,
            tier:        route.tier,
            stops:       route.stops,
            timeWindow,
            assignedAt:  new Date().toISOString()
        });
    });

    localStorage.setItem('route_assignments', JSON.stringify([...otherDays, ...todayAssignments]));
    logEvent('routes_assigned', { day: selectedDay, count: todayAssignments.length, timestamp: new Date().toISOString() });

    renderDayChecklist();
    alert(`${todayAssignments.length} routes auto-assigned for ${selectedDay}`);
    window.location.href = 'dashboard.html';
});

// ── Manager Delivery Checklist ────────────────────────────────────────────────
const perishabilityLabel = {
    'highly-perishable':     '🔴 Highly Perishable',
    'moderately-perishable': '🟡 Moderately Perishable',
    'non-perishable':        '🟢 Non-Perishable'
};

function renderDayChecklist() {
    const allAssignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
    const dayRoutes = allAssignments.filter(a => a.day === selectedDay);
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const container = document.getElementById('managerChecklist');

    if (dayRoutes.length === 0) {
        container.innerHTML = `<p class="no-data">No routes assigned for ${selectedDay} yet</p>`;
        return;
    }

    container.innerHTML = dayRoutes.map(route => {
        const driver = users.find(u => u.id === route.driverId);
        const completedKey = `completed_${route.driverId}_${selectedDay}`;
        const completed = JSON.parse(localStorage.getItem(completedKey) || '[]');

        return `
            <div class="checklist-route-block">
                <h4>${driver ? driver.name : 'Unassigned'} — Route ${route.routeId} (${route.timeWindow})</h4>
                ${route.stops.map((stop, i) => {
                    const isDone = completed.includes(i);
                    return `
                        <div class="checklist-item ${isDone ? 'completed' : ''}">
                            <input type="checkbox" id="mgr_${route.routeId}_${i}"
                                ${isDone ? 'checked' : ''}
                                onchange="managerToggleStop('${completedKey}', ${i}, ${route.stops.length}, this)">
                            <label for="mgr_${route.routeId}_${i}">
                                <strong>${i + 1}. ${stop.client}</strong><br>
                                <small>📍 ${stop.location} | 🕐 ${stop.timeWindow} | ${perishabilityLabel[stop.perishability] || stop.perishability}</small>
                            </label>
                        </div>
                    `;
                }).join('')}
                <div class="checklist-progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width:${((completed.length / route.stops.length) * 100).toFixed(0)}%"></div>
                        <span>${completed.length}/${route.stops.length} delivered</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function managerToggleStop(completedKey, stopIndex, total, checkbox) {
    const completed = JSON.parse(localStorage.getItem(completedKey) || '[]');
    const idx = completed.indexOf(stopIndex);
    if (idx > -1) completed.splice(idx, 1);
    else completed.push(stopIndex);
    localStorage.setItem(completedKey, JSON.stringify(completed));
    renderDayChecklist();
}

// ── Init ──────────────────────────────────────────────────────────────────────
buildDayTabs();
loadDrivers();
renderDayChecklist();
