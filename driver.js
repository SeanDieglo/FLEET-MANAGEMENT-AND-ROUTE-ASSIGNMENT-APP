// Driver Portal Logic
const user = requireAuth(['driver']);
if (!user) throw new Error('Unauthorized');

document.getElementById('driverName').textContent = user.name;

// Show vehicle from today's route assignment, not profile
const DAYS_MAP = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const todayName = DAYS_MAP[new Date().getDay()] || 'Monday';
const allAssignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
const todayRoute = allAssignments.find(a => a.driverId === user.userId && a.day === todayName);
const vehicleText = todayRoute ? `${todayRoute.vehicle} (${todayRoute.vehicleType})` : 'No vehicle assigned today';
document.getElementById('vehicleInfo').textContent = `Vehicle: ${vehicleText}`;
document.getElementById('loginTime').textContent = new Date(user.loginTime).toLocaleTimeString();

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Update clock and urgency alerts every second
setInterval(() => {
    document.getElementById('currentTime').textContent = new Date().toLocaleTimeString();
    updateHoursWorked();
    checkUrgencyAlerts();
}, 1000);

function updateHoursWorked() {
    const loginTime = new Date(user.loginTime);
    const hours = ((new Date() - loginTime) / (1000 * 60 * 60)).toFixed(1);
    document.getElementById('hoursWorked').textContent = hours;
}

function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
        logout();
        window.location.href = 'login.html';
    }
}

// ── Urgency Alerts ────────────────────────────────────────────────────────────
function checkUrgencyAlerts() {
    const today = getTodayName();
    const allAssignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
    const myRoute = allAssignments.find(a => a.driverId === user.userId && a.day === today);
    if (!myRoute) return;

    const now = new Date();
    const alertContainer = document.getElementById('urgencyAlerts');
    const alerts = [];

    myRoute.stops.forEach((stop, i) => {
        const endTime = stop.timeWindow.split('-')[1];
        if (!endTime) return;

        const [endHour, endMin] = endTime.split(':').map(Number);
        const deadline = new Date();
        deadline.setHours(endHour, endMin, 0, 0);
        const minutesLeft = Math.floor((deadline - now) / 60000);

        if (minutesLeft < 0) {
            alerts.push(`
                <div class="urgency-alert critical">
                    🚨 <strong>${stop.client}</strong> — window <strong>expired</strong>
                    <small>(${stop.timeWindow} | ${stop.location})</small>
                </div>`);
        } else if (minutesLeft <= 30) {
            alerts.push(`
                <div class="urgency-alert ${minutesLeft <= 10 ? 'critical' : 'warning'}">
                    ⚠️ <strong>${stop.client}</strong> — closes in <strong>${minutesLeft} min</strong>
                    <small>(${stop.timeWindow} | ${stop.location})</small>
                </div>`);
        }
    });

    alertContainer.innerHTML = alerts.length > 0
        ? alerts.join('')
        : '<p class="no-alerts">✅ All deliveries on schedule</p>';
}

// ── Weekly Route View ─────────────────────────────────────────────────────────
function getTodayName() {
    const map = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return map[new Date().getDay()] || 'Monday';
}

function buildWeeklyView() {
    const allAssignments = JSON.parse(localStorage.getItem('route_assignments') || '[]');
    const container = document.getElementById('weeklyRoutes');

    const myRoutes = DAYS.map(day => ({
        day,
        route: allAssignments.find(a => a.driverId === user.userId && a.day === day) || null
    }));

    const today = getTodayName();

    container.innerHTML = myRoutes.map(({ day, route }) => {
        const isToday = day === today;
        if (!route) {
            return `
                <div class="week-day-card ${isToday ? 'today' : ''}">
                    <h4>${day}${isToday ? ' (Today)' : ''}</h4>
                    <p class="no-data">No route assigned</p>
                </div>`;
        }

        const perishabilityLabel = {
            'highly-perishable':     '🔴 Highly Perishable',
            'moderately-perishable': '🟡 Moderately Perishable',
            'non-perishable':        '🟢 Non-Perishable'
        };

        return `
            <div class="week-day-card ${isToday ? 'today' : ''}">
                <h4>${day}${isToday ? ' (Today)' : ''}</h4>
                <p><strong>Route ${route.routeId}</strong> | ${route.stops.length} stops | ${route.timeWindow}</p>
                <ul class="route-stops">
                    ${route.stops.map((s, i) => `
                        <li>
                            <strong>${i + 1}. ${s.client}</strong><br>
                            <small>📍 ${s.location} | 🕐 ${s.timeWindow}</small><br>
                            <small>${perishabilityLabel[s.perishability] || s.perishability}</small>
                        </li>
                    `).join('')}
                </ul>
            </div>`;
    }).join('');
}

// ── Sync Status ───────────────────────────────────────────────────────────────
function updateSyncStatus() {
    const queue = getSyncQueue().filter(e => !e.synced);
    const syncInfo = document.getElementById('syncInfo');

    if (isOnline()) {
        syncInfo.innerHTML = `<p class="online">🟢 Online - All data synced</p><p>Pending events: ${queue.length}</p>`;
    } else {
        syncInfo.innerHTML = `
            <p class="offline">🔴 Offline Mode</p>
            <p>Pending events: ${queue.length}</p>
            <p><small>Data will sync when connection is restored</small></p>`;
    }
}

buildWeeklyView();
checkUrgencyAlerts();
updateSyncStatus();
setInterval(updateSyncStatus, 5000);
