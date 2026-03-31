// Authentication and Session Management
const AUTH_KEY = 'matunda_auth';
const USERS_KEY = 'matunda_users';
const SYNC_QUEUE_KEY = 'matunda_sync_queue';

// Initialize default users
function initializeUsers() {
    // Always reset to ensure the named drivers are present
    const defaultUsers = [
        { id: 1, username: 'admin', password: 'admin123', role: 'admin', name: 'Admin User' },
        { id: 2, username: 'manager', password: 'manager123', role: 'manager', name: 'Fleet Manager' },
        { id: 10, username: 'James Mutinda', password: 'James123', role: 'driver', name: 'James Mutinda', vehicle: null },
        { id: 11, username: 'Thomas Mambo', password: 'Thomas123', role: 'driver', name: 'Thomas Mambo', vehicle: null },
        { id: 12, username: 'Dennis Kipyegon', password: 'Dennis123', role: 'driver', name: 'Dennis Kipyegon', vehicle: null },
        { id: 13, username: 'Leyan Naipei', password: 'Leyan123', role: 'driver', name: 'Leyan Naipei', vehicle: null },
        { id: 14, username: 'Janet  Kirigo', password: 'Janet123', role: 'driver', name: 'Janet Kirigo', vehicle: null },
        { id: 15, username: 'Moses Muli', password: 'Moses123', role: 'driver', name: 'Moses Muli', vehicle: null },
        { id: 16, username: 'Steven Ndegwa', password: 'Steven123', role: 'driver', name: 'Steven Ndegwa', vehicle: null },
        { id: 17, username: 'Robin Mwendwa', password: 'Robin123', role: 'driver', name: 'Robin Mwendwa', vehicle: null }
    ];
    localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
}

function login(username, password) {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        const session = {
            userId: user.id,
            username: user.username,
            role: user.role,
            name: user.name,
            vehicle: user.vehicle,
            loginTime: new Date().toISOString()
        };
        localStorage.setItem(AUTH_KEY, JSON.stringify(session));
        
        // Log login event for offline sync
        logEvent('login', { userId: user.id, timestamp: session.loginTime });
        
        return session;
    }
    return null;
}

function logout() {
    const session = getCurrentUser();
    if (session) {
        logEvent('logout', { userId: session.userId, timestamp: new Date().toISOString() });
    }
    localStorage.removeItem(AUTH_KEY);
}

function getCurrentUser() {
    const session = localStorage.getItem(AUTH_KEY);
    return session ? JSON.parse(session) : null;
}

function requireAuth(allowedRoles = []) {
    const user = getCurrentUser();
    if (!user) {
        window.location.href = 'login.html';
        return null;
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        alert('Access denied');
        window.location.href = 'login.html';
        return null;
    }
    return user;
}

// Offline sync queue
function logEvent(eventType, data) {
    const queue = JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
    queue.push({
        id: Date.now() + Math.random(),
        eventType,
        data,
        timestamp: new Date().toISOString(),
        synced: false
    });
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(queue));
}

function getSyncQueue() {
    return JSON.parse(localStorage.getItem(SYNC_QUEUE_KEY) || '[]');
}

function markAsSynced(eventId) {
    const queue = getSyncQueue();
    const updated = queue.map(e => e.id === eventId ? { ...e, synced: true } : e);
    localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(updated));
}

// Check online status
function isOnline() {
    return navigator.onLine;
}

// Sync when back online
window.addEventListener('online', () => {
    console.log('Back online - syncing data...');
    syncOfflineData();
});

function syncOfflineData() {
    const queue = getSyncQueue().filter(e => !e.synced);
    console.log(`Syncing ${queue.length} events...`);
    // In production, send to server API
    queue.forEach(event => {
        console.log('Syncing:', event);
        markAsSynced(event.id);
    });
}

initializeUsers();
