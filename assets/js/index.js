/**
 * Private Flights - Operator Dashboard
 * Index Page JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();
    
    // References to active listings elements
    const activeListingsValue = document.getElementById('active-listings-value');
    const activeListingsSpinner = document.getElementById('active-listings-spinner');
    
    // Load operator profile data
    loadProfileData();
    
    /**
     * Load operator profile data from API
     */
    async function loadProfileData() {
        try {
            // Show loading state for dashboard content
            const loadingIndicator = document.getElementById('loading-indicator');
            const dashboardContent = document.getElementById('dashboard-content');
            
            loadingIndicator.classList.remove('d-none');
            dashboardContent.classList.add('d-none');
            
            // Fetch profile data from API
            const profileData = await ApiService.profile.getProfile();
            
            // Update welcome message with operator name
            if (profileData.operator && profileData.operator.name) {
                const welcomeHeading = document.getElementById('welcome-heading');
                welcomeHeading.textContent = `Welcome back, ${profileData.operator.name}`;
                
                // Update operator name in topbar
                document.getElementById('operator-name').textContent = profileData.operator.name;
            }
            
            // Update dashboard stats
            updateDashboardStats(profileData.stats || {});
            
            // Hide loading indicator and show content
            loadingIndicator.classList.add('d-none');
            dashboardContent.classList.remove('d-none');
            
        } catch (error) {
            console.error('Error loading profile data:', error);
            Dashboard.showNotification('Failed to load profile data. Please try again.', 'error');
            
            // Show error state
            document.getElementById('loading-indicator').classList.add('d-none');
            document.getElementById('dashboard-content').classList.remove('d-none');
        }
    }
    
    /**
     * Update dashboard statistics
     */
    function updateDashboardStats(stats) {
        // Update flights booked
        if (document.getElementById('flights-booked')) {
            document.getElementById('flights-booked').textContent = stats.totalBookings || 0;
        }
        
        // Update active listings immediately without animation
        if (document.getElementById('active-listings')) {
            document.getElementById('active-listings').textContent = stats.activeListings || 0;
        }
        
        // Update other stats
        if (document.getElementById('operator-rating')) {
            document.getElementById('operator-rating').textContent = (stats.rating || 0).toFixed(1);
        }
        
        if (document.getElementById('fleet-size')) {
            document.getElementById('fleet-size').textContent = stats.fleetSize || 0;
        }
        
        if (document.getElementById('regions-count')) {
            document.getElementById('regions-count').textContent = stats.regionsCount || 0;
        }
        
        // Update operator profile information
        if (stats.operatorInfo) {
            document.getElementById('profile-operator-name').textContent = stats.operatorInfo.name || 'Unknown';
            document.getElementById('operator-status').textContent = stats.operatorInfo.status || 'Active';
            
            // Profile image
            const profileImage = document.getElementById('operator-image');
            const profileContainer = profileImage.parentElement;
            if (stats.operatorInfo.image_url) {
                profileImage.src = stats.operatorInfo.image_url;
                profileContainer.classList.remove('no-image');
            } else {
                profileContainer.classList.add('no-image');
            }
            
            // Safety ratings
            if (stats.operatorInfo.argus) {
                document.getElementById('argus-rating').textContent = `ARGUS ${stats.operatorInfo.argus}`;
            }
            
            if (stats.operatorInfo.wyvern) {
                document.getElementById('wyvern-rating').textContent = `WYVERN ${stats.operatorInfo.wyvern}`;
            }
            
            // Hub and certification
            document.getElementById('main-hub').textContent = stats.operatorInfo.mainHub || '-';
            document.getElementById('part-135').textContent = stats.operatorInfo.part135 ? 'Yes' : 'No';
        }
    }
}); 