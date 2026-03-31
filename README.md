# Matunda Fresh Route Optimizer

A web-based fleet route optimization system for Matunda Fresh's 20 delivery vans operating across Nairobi.

## Problem Statement

Matunda Fresh manually assigns delivery orders to 20 drivers based on intuition, resulting in:
- Sub-optimal routes
- Wasted fuel
- Late deliveries to critical clients
- Inefficient fleet utilization

## Solution

This application provides algorithmic route optimization using:
- **Nearest Neighbor Heuristic**: Efficiently assigns deliveries to minimize travel distance
- **Priority-based Sorting**: High-priority clients get earlier time slots
- **Time Window Constraints**: Respects delivery time windows
- **GPS Coordinates**: Uses real Nairobi locations for accurate distance calculations

## Features

### Multi-Role Access System
- **Admin/Manager Portal**: Full access to fleet management and route optimization
- **Driver Portal**: Personal dashboard with route assignments and time tracking
- **Role-based Authentication**: Secure login with different access levels

### Fleet Manager Features
- Driver intake and vehicle assignment
- Add/remove drivers from the system
- Load and manage daily delivery orders
- Optimize routes using intelligent algorithms
- Assign optimized routes to specific drivers
- Set delivery time windows and priorities

### Dashboard & Analytics
- Real-time fleet overview with key metrics
- Interactive charts powered by Chart.js:
  - Routes by time window distribution
  - Deliveries by priority breakdown
  - Distance per route comparison
  - Expected traffic conditions throughout the day
- Delivery roster with live progress tracking
- Route completion percentages per driver

### Driver Application
- Personal route assignments with detailed stop information
- Time tracking (login/logout, hours worked)
- Delivery checklist with completion tracking
- Time off request submission
- Offline sync status monitoring

### Offline Sync Capabilities
- Automatic event logging when offline
- Queue system for unsynced data
- Auto-sync when connection restored
- Login/logout time tracking
- Delivery completion tracking
- Time off requests stored locally

## How to Use

### For Managers:
1. Open `login.html` and login with manager credentials
2. Add drivers and assign vehicles in the Driver Management section
3. Load sample deliveries or add custom delivery points
4. Click "Optimize & Generate Routes"
5. Assign each route to a specific driver
6. Save assignments to push to driver portals
7. View live progress on the Dashboard

### For Drivers:
1. Login with driver credentials
2. View assigned route and delivery stops
3. Check off deliveries as completed
4. Track working hours automatically
5. Request time off when needed
6. All actions sync when online

## Technical Details

- **Distance Calculation**: Haversine formula for GPS coordinates
- **Algorithm**: Greedy nearest neighbor with priority weighting
- **Time Complexity**: O(n²) where n = number of deliveries
- **Authentication**: LocalStorage-based session management
- **Data Persistence**: LocalStorage for offline-first architecture
- **Charts**: Chart.js for data visualization
- **Offline Support**: Service Worker ready with sync queue
- **Dependencies**: Chart.js (CDN)

## File Structure

```
├── login.html          # Authentication page
├── manager.html        # Fleet manager interface
├── driver.html         # Driver portal
├── dashboard.html      # Analytics dashboard
├── index.html          # Original optimizer (legacy)
├── auth.js            # Authentication & offline sync
├── manager.js         # Manager functionality
├── driver.js          # Driver functionality
├── dashboard.js       # Dashboard & charts
├── app.js             # Original optimizer logic
├── styles.css         # All styling
└── README.md          # Documentation
```

## Default Credentials

- **Admin**: admin / admin123
- **Manager**: manager / manager123
- **Driver**: driver1 / driver123

## Future Enhancements

- Integration with Google Maps API for visual route maps
- Real-time GPS tracking of vehicles
- Push notifications for route updates
- Backend API integration for true multi-user sync
- Mobile app versions (React Native/Flutter)
- Advanced algorithms (Genetic Algorithm, Simulated Annealing)
- Historical analytics and reporting
- Fuel consumption tracking
- Customer feedback integration
- SMS/Email notifications to clients
