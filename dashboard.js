// Dashboard Logic
const user = requireAuth(['admin', 'manager', 'driver']);
if (!user) throw new Error('Unauthorized');

document.getElementById('userName').textContent = user.name;

function handleLogout() {
    logout();
    window.location.href = 'login.html';
}

// Load dashboard data
function loadDashboard() {
    const assignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const drivers = users.filter(u => u.role === 'driver');
    
    // Update stats
    document.getElementById('totalDrivers').textContent = drivers.length;
    document.getElementById('totalRoutes').textContent = assignments.length;
    
    let totalDeliveries = 0;
    let totalDistance = 0;
    
    assignments.forEach(a => {
        totalDeliveries += a.stops.length;
        totalDistance += parseFloat(a.totalDistance);
    });
    
    document.getElementById('totalDeliveries').textContent = totalDeliveries;
    document.getElementById('totalDistance').textContent = totalDistance.toFixed(1) + ' km';
    document.getElementById('lastUpdate').textContent = `Last updated: ${new Date().toLocaleString()}`;
    
    // Render charts
    renderTimeWindowChart(assignments);
    renderPriorityChart(assignments);
    renderDistanceChart(assignments, drivers);
    renderTrafficChart();
    renderRoster(assignments, drivers);
}

function renderTimeWindowChart(assignments) {
    const timeSlots = {};
    
    assignments.forEach(a => {
        a.stops.forEach(stop => {
            const startTime = stop.timeWindow.split('-')[0];
            const hour = parseInt(startTime.split(':')[0]);
            const slot = `${hour}:00-${hour+1}:00`;
            timeSlots[slot] = (timeSlots[slot] || 0) + 1;
        });
    });
    
    const ctx = document.getElementById('timeWindowChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: Object.keys(timeSlots).sort(),
            datasets: [{
                label: 'Deliveries',
                data: Object.values(timeSlots),
                backgroundColor: 'rgba(46, 204, 113, 0.6)',
                borderColor: 'rgba(46, 204, 113, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

function renderPriorityChart(assignments) {
    const counts = { 'highly-perishable': 0, 'moderately-perishable': 0, 'non-perishable': 0 };

    assignments.forEach(a => {
        a.stops.forEach(stop => {
            const key = stop.perishability || stop.priority || 'non-perishable';
            if (counts[key] !== undefined) counts[key]++;
        });
    });

    const ctx = document.getElementById('priorityChart').getContext('2d');
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Highly Perishable', 'Moderately Perishable', 'Non-Perishable'],
            datasets: [{
                data: [counts['highly-perishable'], counts['moderately-perishable'], counts['non-perishable']],
                backgroundColor: [
                    'rgba(231, 76, 60, 0.8)',
                    'rgba(241, 196, 15, 0.8)',
                    'rgba(52, 152, 219, 0.8)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function renderDistanceChart(assignments, drivers) {
    const labels = [];
    const distances = [];
    
    assignments.forEach(a => {
        const driver = drivers.find(d => d.id === a.driverId);
        labels.push(driver ? driver.name : `Route ${a.routeId}`);
        distances.push(parseFloat(a.totalDistance));
    });
    
    const ctx = document.getElementById('distanceChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Distance (km)',
                data: distances,
                backgroundColor: 'rgba(155, 89, 182, 0.6)',
                borderColor: 'rgba(155, 89, 182, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

function renderTrafficChart() {
    // Simulated traffic data for Nairobi
    const hours = ['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
    const trafficLevels = [30, 60, 85, 70, 50, 45, 55, 60, 65, 70, 80, 90, 85];
    
    const ctx = document.getElementById('trafficChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: hours,
            datasets: [{
                label: 'Traffic Level (%)',
                data: trafficLevels,
                borderColor: 'rgba(231, 76, 60, 1)',
                backgroundColor: 'rgba(231, 76, 60, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { 
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

function renderRoster(assignments, drivers) {
    const table = document.getElementById('rosterTable');

    if (assignments.length === 0) {
        table.innerHTML = '<p class="no-data">No routes assigned yet</p>';
        return;
    }

    table.innerHTML = `
        <table class="roster-table">
            <thead>
                <tr>
                    <th>Day</th>
                    <th>Route</th>
                    <th>Driver</th>
                    <th>Vehicle</th>
                    <th>Stops</th>
                    <th>Time Window</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody>
                ${assignments.map(a => {
                    const driver = drivers.find(d => d.id === a.driverId);
                    const completedKey = `completed_${a.driverId}_${a.day}`;
                    const completedStops = JSON.parse(localStorage.getItem(completedKey) || '[]');
                    const progress = a.stops.length > 0
                        ? ((completedStops.length / a.stops.length) * 100).toFixed(0)
                        : 0;

                    return `
                        <tr>
                            <td>${a.day || '—'}</td>
                            <td>Route ${a.routeId}</td>
                            <td>${driver ? driver.name : 'Unassigned'}</td>
                            <td>${driver ? (driver.vehicle || 'N/A') : 'N/A'}</td>
                            <td>${a.stops.length}</td>
                            <td>${a.timeWindow}</td>
                            <td>
                                <div class="progress-bar">
                                    <div class="progress-fill" style="width: ${progress}%"></div>
                                    <span>${progress}%</span>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('')}
            </tbody>
        </table>
    `;
}

loadDashboard();
setInterval(loadDashboard, 30000); // Refresh every 30 seconds
