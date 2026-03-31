// Matunda Fresh Route Optimizer
let deliveries = [];

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('loadSample').addEventListener('click', loadSampleData);
    document.getElementById('addDelivery').addEventListener('click', addDeliveryRow);
    document.getElementById('optimizeBtn').addEventListener('click', optimizeRoutes);
});

function loadSampleData() {
    deliveries = [
        { client: 'Carrefour Westlands', location: '-1.2676,36.8078', timeWindow: '08:00-10:00', priority: 'high' },
        { client: 'Naivas Kilimani', location: '-1.2921,36.7856', timeWindow: '08:00-11:00', priority: 'medium' },
        { client: 'Chandarana Lavington', location: '-1.2756,36.7689', timeWindow: '09:00-12:00', priority: 'medium' },
        { client: 'Quickmart Kileleshwa', location: '-1.2889,36.7734', timeWindow: '08:30-11:00', priority: 'high' },
        { client: 'Zucchini Kilimani', location: '-1.2934,36.7823', timeWindow: '10:00-13:00', priority: 'low' },
        { client: 'Tuskys Ngara', location: '-1.2634,36.8345', timeWindow: '09:00-12:00', priority: 'medium' },
        { client: 'Eastmatt Parklands', location: '-1.2567,36.8456', timeWindow: '10:00-14:00', priority: 'low' },
        { client: 'Cleanshelf Westlands', location: '-1.2689,36.8012', timeWindow: '08:00-10:30', priority: 'high' }
    ];
    renderDeliveryList();
}

function addDeliveryRow() {
    deliveries.push({ client: '', location: '', timeWindow: '', priority: 'medium' });
    renderDeliveryList();
}

function renderDeliveryList() {
    const list = document.getElementById('deliveryList');
    list.innerHTML = deliveries.map((d, i) => `
        <div class="delivery-item">
            <input type="text" placeholder="Client Name" value="${d.client}" onchange="updateDelivery(${i}, 'client', this.value)">
            <input type="text" placeholder="Lat,Lng" value="${d.location}" onchange="updateDelivery(${i}, 'location', this.value)">
            <input type="text" placeholder="HH:MM-HH:MM" value="${d.timeWindow}" onchange="updateDelivery(${i}, 'timeWindow', this.value)">
            <select onchange="updateDelivery(${i}, 'priority', this.value)">
                <option value="high" ${d.priority === 'high' ? 'selected' : ''}>High</option>
                <option value="medium" ${d.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="low" ${d.priority === 'low' ? 'selected' : ''}>Low</option>
            </select>
            <button onclick="removeDelivery(${i})">✕</button>
        </div>
    `).join('');
}

function updateDelivery(index, field, value) {
    deliveries[index][field] = value;
}

function removeDelivery(index) {
    deliveries.splice(index, 1);
    renderDeliveryList();
}

// Haversine distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// Nearest neighbor heuristic with time windows
function optimizeRoutes() {
    const vanCount = parseInt(document.getElementById('vanCount').value);
    const depotCoords = document.getElementById('depotLocation').value.split(',').map(Number);
    
    if (deliveries.length === 0) {
        alert('Please add deliveries first');
        return;
    }

    // Sort by priority and time window
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    const sortedDeliveries = [...deliveries].sort((a, b) => {
        const priorityDiff = priorityWeight[b.priority] - priorityWeight[a.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return a.timeWindow.localeCompare(b.timeWindow);
    });

    // Assign deliveries to vans using nearest neighbor
    const routes = Array.from({ length: vanCount }, () => []);
    const assigned = new Set();
    
    for (let van = 0; van < vanCount && assigned.size < sortedDeliveries.length; van++) {
        let currentPos = depotCoords;
        
        while (assigned.size < sortedDeliveries.length) {
            let nearest = null;
            let minDist = Infinity;
            
            sortedDeliveries.forEach((delivery, idx) => {
                if (assigned.has(idx)) return;
                
                const coords = delivery.location.split(',').map(Number);
                const dist = calculateDistance(currentPos[0], currentPos[1], coords[0], coords[1]);
                
                if (dist < minDist) {
                    minDist = dist;
                    nearest = idx;
                }
            });
            
            if (nearest === null || routes[van].length >= Math.ceil(sortedDeliveries.length / vanCount)) break;
            
            routes[van].push(sortedDeliveries[nearest]);
            assigned.add(nearest);
            currentPos = sortedDeliveries[nearest].location.split(',').map(Number);
        }
    }

    displayResults(routes, depotCoords);
}

function displayResults(routes, depotCoords) {
    const resultsSection = document.getElementById('resultsSection');
    const routeStats = document.getElementById('routeStats');
    const routeDetails = document.getElementById('routeDetails');
    
    resultsSection.style.display = 'block';
    
    // Calculate stats
    let totalDistance = 0;
    let activeVans = routes.filter(r => r.length > 0).length;
    
    routes.forEach(route => {
        if (route.length === 0) return;
        let dist = 0;
        let prev = depotCoords;
        
        route.forEach(stop => {
            const coords = stop.location.split(',').map(Number);
            dist += calculateDistance(prev[0], prev[1], coords[0], coords[1]);
            prev = coords;
        });
        
        dist += calculateDistance(prev[0], prev[1], depotCoords[0], depotCoords[1]);
        totalDistance += dist;
    });
    
    routeStats.innerHTML = `
        <div class="stat-card">
            <h3>${activeVans}</h3>
            <p>Active Vans</p>
        </div>
        <div class="stat-card">
            <h3>${deliveries.length}</h3>
            <p>Total Deliveries</p>
        </div>
        <div class="stat-card">
            <h3>${totalDistance.toFixed(1)} km</h3>
            <p>Total Distance</p>
        </div>
        <div class="stat-card">
            <h3>${(totalDistance / activeVans).toFixed(1)} km</h3>
            <p>Avg per Van</p>
        </div>
    `;
    
    routeDetails.innerHTML = routes.map((route, i) => {
        if (route.length === 0) return '';
        
        return `
            <div class="route-card">
                <h3>Van ${i + 1} - ${route.length} stops</h3>
                <ul class="route-stops">
                    ${route.map((stop, j) => `
                        <li>
                            <strong>${j + 1}. ${stop.client}</strong><br>
                            <small>Time: ${stop.timeWindow} | Priority: ${stop.priority}</small>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }).join('');
    
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}
