/**
 * Private Flights - Operator Dashboard
 * Dashboard Page JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // Initialize charts
    let performanceChart;
    let fleetChart;

    // Load operator profile
    loadOperatorProfile();

    // Load recent bookings
    try {
        loadRecentBookings();
    } catch (err) {
        console.error('Error loading bookings:', err);
    }

    // Load metrics only once at page load, then on period change (not automatically)
    try {
        loadMetrics(document.getElementById('performance-period').value);
    } catch (err) {
        console.error('Error loading metrics:', err);
        // Hide loading indicator in case of error
        document.getElementById('loading-indicator').classList.add('d-none');
        document.getElementById('dashboard-content').classList.remove('d-none');
    }

    // Set up performance period change event
    document.getElementById('performance-period').addEventListener('change', function () {
        try {
            loadMetrics(this.value);
        } catch (err) {
            console.error('Error loading metrics:', err);
        }
    });

    // Load operator profile data
    async function loadOperatorProfile() {
        try {
            const response = await ApiService.profile.getProfile();

            // Hide loading, show content
            document.getElementById('loading-indicator').classList.add('d-none');
            document.getElementById('dashboard-content').classList.remove('d-none');

            if (response && response.operator) {
                const operator = response.operator;
                const fleetMetrics = response.fleetMetrics || {};

                // Set operator name in topbar
                document.getElementById('operator-name').textContent = operator.operator_name;

                // Set welcome heading
                document.getElementById('welcome-heading').textContent = `Welcome back, ${operator.operator_name}`;

                // Update profile card
                document.getElementById('profile-operator-name').textContent = operator.operator_name;
                document.getElementById('operator-status').textContent = operator.status || 'Active';
                document.getElementById('main-hub').textContent = operator.main_hub || 'Not specified';
                document.getElementById('part-135').textContent = operator.part_135_certified ? 'Yes' : 'No';
                document.getElementById('insurance-expiry').textContent = operator.insurance_expiry
                    ? Dashboard.formatDate(operator.insurance_expiry)
                    : 'Not specified';
                document.getElementById('min-notice').textContent = operator.min_notice_hours
                    ? `${operator.min_notice_hours} hours`
                    : 'Not specified';
                document.getElementById('member-since').textContent = operator.creation_date
                    ? Dashboard.formatDate(operator.creation_date)
                    : 'Not specified';
                document.getElementById('operator-id').textContent = operator.operator_id;

                // Set operator logo/image
                if (operator.image_url) {
                    document.getElementById('operator-image').src = operator.image_url;
                }

                // Update certification badges
                const argusRating = document.getElementById('argus-rating');
                if (operator.argus_rating) {
                    argusRating.textContent = `ARGUS ${operator.argus_rating}`;
                } else {
                    argusRating.style.display = 'none';
                }

                const wyvernRating = document.getElementById('wyvern-rating');
                if (operator.wyvern_rating) {
                    wyvernRating.textContent = `WYVERN ${operator.wyvern_rating}`;
                } else {
                    wyvernRating.style.display = 'none';
                }

                // Update stats cards
                document.getElementById('flights-booked').textContent = operator.flights_booked || '0';
                document.getElementById('operator-rating').textContent = operator.rating ? operator.rating.toFixed(1) : '0.0';
                document.getElementById('fleet-size').textContent = operator.fleet_size || fleetMetrics.total_aircraft || '0';

                // Count regions if available
                let regionsCount = 0;
                if (operator.operating_regions) {
                    if (Array.isArray(operator.operating_regions)) {
                        regionsCount = operator.operating_regions.length;
                    } else if (typeof operator.operating_regions === 'object') {
                        regionsCount = Object.keys(operator.operating_regions).length;
                    }
                }
                document.getElementById('regions-count').textContent = regionsCount;

                // Update contact information
                if (document.getElementById('contact-phone')) {
                    document.getElementById('contact-phone').textContent = operator.phone || 'Not provided';
                }
                if (document.getElementById('contact-email')) {
                    document.getElementById('contact-email').textContent = operator.email || 'Not provided';
                }

                if (operator.site && document.getElementById('contact-website')) {
                    const siteLink = document.createElement('a');
                    siteLink.href = operator.site.startsWith('http')
                        ? operator.site
                        : `https://${operator.site}`;
                    siteLink.textContent = operator.site;
                    siteLink.target = '_blank';
                    document.getElementById('contact-website').innerHTML = '';
                    document.getElementById('contact-website').appendChild(siteLink);
                } else if (document.getElementById('contact-website')) {
                    document.getElementById('contact-website').textContent = 'Not provided';
                }

                // Initialize fleet chart
                initFleetChart(fleetMetrics);
                
                // Load active listings count
                loadActiveListingsCount();
                
                // Load flight impressions
                loadFlightImpressions();
            }
        } catch (error) {
            document.getElementById('loading-indicator').classList.add('d-none');
            Dashboard.showNotification('Failed to load profile: ' + error.message, 'error');
        }
    }

    // Load active listings count
    async function loadActiveListingsCount() {
        try {
            // Use getFlightListings to fetch listings data
            const listingsResponse = await ApiService.flights.getFlightListings();
            
            // Update active listings counter
            const activeListingsElement = document.getElementById('active-listings');
            if (activeListingsElement) {
                const totalListings = listingsResponse.totalCount || 0;
                activeListingsElement.textContent = totalListings;
                
                // Add tooltip with breakdown if there are different types
                if (totalListings > 0 && (listingsResponse.emptyLegCount || listingsResponse.customFlightCount)) {
                    const emptyLegs = listingsResponse.emptyLegCount || 0;
                    const customFlights = listingsResponse.customFlightCount || 0;
                    activeListingsElement.title = `${emptyLegs} Empty Leg${emptyLegs !== 1 ? 's' : ''}, ${customFlights} Custom Flight${customFlights !== 1 ? 's' : ''}`;
                }
            }
        } catch (error) {
            console.error('Failed to load active listings count:', error);
            // Don't show an error notification to the user to avoid cluttering the UI
            // Just log the error to the console
        }
    }

    // Load flight impressions
    async function loadFlightImpressions() {
        try {
            // Call the flight views API endpoint using ApiService
            const response = await ApiService.flights.getFlightViews();
            
            // Update the impressions count on the dashboard
            const impressionsElement = document.getElementById('total-impressions');
            if (impressionsElement && response) {
                // Set the total views value
                impressionsElement.textContent = response.totalViews || 0;
                
                // Add tooltip with breakdown if there are different types
                if (response.breakdown) {
                    const emptyLegViews = response.breakdown.emptyLegViews || 0;
                    const customFlightViews = response.breakdown.customFlightViews || 0;
                    impressionsElement.title = `${emptyLegViews} Empty Leg Impressions, ${customFlightViews} Custom Flight Impressions`;
                }
            }
            
            // Update abandoned carts count
            const abandonedCartsElement = document.getElementById('abandoned-carts');
            if (abandonedCartsElement) {
                loadAbandonedCarts(); // This will update the abandoned carts count
            }
            
            // Update top viewed flights table
            if (response.topViewedFlights && response.topViewedFlights.length > 0) {
                updateTopFlightsTable(response.topViewedFlights);
            }
        } catch (error) {
            console.error('Failed to load flight impressions:', error);
            // Don't show an error notification to the user to avoid cluttering the UI
            // Just log the error to the console
        }
    }
    
    // Load abandoned carts data
    async function loadAbandonedCarts() {
        try {
            // Call the abandoned carts API endpoint with defaults (last 30 days, abandoned status)
            const response = await ApiService.flights.getAbandonedCarts({
                days: 30,
                status: 'abandoned'
            });
            
            // Update abandoned carts count on the dashboard
            const abandonedCartsElement = document.getElementById('abandoned-carts');
            if (abandonedCartsElement && response) {
                abandonedCartsElement.textContent = response.statistics?.abandonedCarts || 0;
            }
            
            // Additional processing if needed - statistics are already shown in the dashboard
            console.log('Abandoned carts statistics:', response.statistics);
        } catch (error) {
            console.error('Failed to load abandoned carts:', error);
        }
    }
    
    // Update top flights table with data
    function updateTopFlightsTable(topFlights) {
        const tableBody = document.getElementById('top-flights-table');
        if (!tableBody) return;
        
        // Clear current content
        tableBody.innerHTML = '';
        
        if (topFlights.length === 0) {
            const emptyRow = document.createElement('tr');
            emptyRow.innerHTML = '<td colspan="6" class="text-center">No flight data available</td>';
            tableBody.appendChild(emptyRow);
            return;
        }
        
        // Iterate through flights and create table rows
        topFlights.forEach(flight => {
            const row = document.createElement('tr');
            
            // Format route
            const departureAirport = flight.departure_airport || flight.from_iata || flight.location_from || '-';
            const arrivalAirport = flight.arrival_airport || flight.to_iata || flight.location_to || '-';
            
            // Format departure time
            let departureTime = 'Not scheduled';
            if (flight.departure_time) {
                departureTime = Dashboard.formatDate(flight.departure_time, true);
            }
            
            // Format flight type with proper casing
            let flightType = flight.flight_type || 'Unknown';
            if (flightType === 'empty_leg') {
                flightType = 'Empty Leg';
            } else if (flightType === 'custom_flight' || flightType === 'custom') {
                flightType = 'Custom Flight';
            }
            
            // Get bookings count
            const bookingsCount = flight.times_booked || 0;
            
            // Get abandoned count - we don't have this in the API response yet,
            // so we'll just show a placeholder for now
            const abandonedCount = flight.abandoned_count || 0;
            
            row.innerHTML = `
                <td>${departureAirport} → ${arrivalAirport}</td>
                <td>${departureTime}</td>
                <td>${flightType}</td>
                <td>${flight.views || 0}</td>
                <td>${bookingsCount}</td>
                <td>${abandonedCount}</td>
            `;
            
            tableBody.appendChild(row);
        });
    }

    // Load performance metrics
    async function loadMetrics(period = 'last6months') {
        try {
            // Show loading state
            const chartContainer = document.querySelector('.chart-container');
            if (chartContainer) {
                chartContainer.classList.add('loading');
            }

            const response = await ApiService.metrics.getMetrics(period);

            // Hide loading state
            if (chartContainer) {
                chartContainer.classList.remove('loading');
            }

            if (response && response.aggregate) {
                const metrics = response.aggregate;

                // Update metrics
                document.getElementById('completion-rate').textContent = metrics.completionRate
                    ? `${metrics.completionRate}%`
                    : '0%';

                document.getElementById('on-time-rate').textContent = metrics.avgOnTimePercentage
                    ? `${metrics.avgOnTimePercentage}%`
                    : '0%';

                document.getElementById('avg-flight-value').textContent = metrics.avgFlightValue
                    ? Dashboard.formatCurrency(metrics.avgFlightValue)
                    : '$0';

                document.getElementById('response-time').textContent = metrics.avgResponseTime
                    ? `${metrics.avgResponseTime} min`
                    : '0 min';

                // Initialize performance chart
                initPerformanceChart(response.metrics);
            }
        } catch (error) {
            console.error('Failed to load metrics:', error);
            Dashboard.showNotification('Failed to load metrics: ' + error.message, 'error');

            // Remove loading state on error
            const chartContainer = document.querySelector('.chart-container');
            if (chartContainer) {
                chartContainer.classList.remove('loading');
            }
        }
    }

    // Load recent bookings
    async function loadRecentBookings() {
        try {
            const response = await ApiService.flights.getBookedFlights({ limit: 5 });

            if (response && response.flights) {
                const bookingsTable = document.getElementById('recent-bookings-table');
                bookingsTable.innerHTML = '';

                if (response.flights.length === 0) {
                    const emptyRow = document.createElement('tr');
                    emptyRow.innerHTML = '<td colspan="5" class="text-center">No bookings found</td>';
                    bookingsTable.appendChild(emptyRow);
                    return;
                }

                // Add bookings to table
                response.flights.forEach(booking => {
                    const row = document.createElement('tr');

                    // Status class based on booking status
                    let statusClass = '';
                    switch (booking.status.toLowerCase()) {
                        case 'booked':
                            statusClass = 'bg-primary';
                            break;
                        case 'completed':
                            statusClass = 'bg-success';
                            break;
                        case 'canceled':
                            statusClass = 'bg-danger';
                            break;
                        default:
                            statusClass = 'bg-secondary';
                    }

                    row.innerHTML = `
                        <td>${booking.from_iata} → ${booking.to_iata}</td>
                        <td>${Dashboard.formatDate(booking.departure_time, true)}</td>
                        <td>${booking.aircraft_name || booking.manufacturer}</td>
                        <td><span class="badge ${statusClass}">${booking.status}</span></td>
                        <td>${Dashboard.formatCurrency(booking.price_paid)}</td>
                    `;

                    bookingsTable.appendChild(row);
                });
            }
        } catch (error) {
            const bookingsTable = document.getElementById('recent-bookings-table');
            bookingsTable.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Failed to load bookings</td></tr>';
        }
    }

    // Initialize fleet distribution chart
    function initFleetChart(fleetMetrics) {
        const planesCount = fleetMetrics.planes || 0;
        const helicoptersCount = fleetMetrics.helicopters || 0;
        const evtolsCount = fleetMetrics.evtols || 0;

        document.getElementById('planes-count').textContent = planesCount;
        document.getElementById('helicopters-count').textContent = helicoptersCount;

        // Set up colors based on current theme
        const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
        const colors = isDarkMode
            ? ['#3d8bfd', '#e64980', '#20c997']
            : ['#0070c9', '#e83e8c', '#20c997'];

        const ctx = document.getElementById('fleet-chart').getContext('2d');

        // Destroy previous chart if exists
        if (fleetChart) {
            fleetChart.destroy();
        }

        fleetChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Planes', 'Helicopters', 'eVTOL'],
                datasets: [{
                    data: [planesCount, helicoptersCount, evtolsCount],
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: isDarkMode ? '#f8f9fa' : '#212529',
                            padding: 15,
                            usePointStyle: true,
                            pointStyle: 'circle'
                        }
                    },
                    tooltip: {
                        backgroundColor: isDarkMode ? '#242424' : '#fff',
                        titleColor: isDarkMode ? '#f8f9fa' : '#212529',
                        bodyColor: isDarkMode ? '#c2c7d0' : '#6c757d',
                        borderColor: isDarkMode ? '#333333' : '#e9ecef',
                        borderWidth: 1,
                        displayColors: false,
                        callbacks: {
                            label: function (context) {
                                return `${context.label}: ${context.raw} aircraft`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Initialize performance chart
    function initPerformanceChart(metricsData) {
        if (!metricsData || metricsData.length === 0) return;

        // Format data for chart
        const labels = metricsData.map(item => {
            const date = new Date(item.period_end);
            return `${date.getMonth() + 1}/${date.getDate()}`;
        });

        const totalFlights = metricsData.map(item => item.total_flights || 0);
        const revenue = metricsData.map(item => item.total_revenue || 0);

        // Set up colors based on current theme
        const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
        const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
        const textColor = isDarkMode ? '#c2c7d0' : '#6c757d';

        const ctx = document.getElementById('performance-chart').getContext('2d');

        // Destroy previous chart if exists
        if (performanceChart) {
            performanceChart.destroy();
        }

        performanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Flights',
                        data: totalFlights,
                        backgroundColor: isDarkMode ? 'rgba(61, 139, 253, 0.5)' : 'rgba(0, 112, 201, 0.5)',
                        borderColor: isDarkMode ? '#3d8bfd' : '#0070c9',
                        borderWidth: 1,
                        yAxisID: 'y',
                        order: 2
                    },
                    {
                        label: 'Revenue',
                        data: revenue,
                        type: 'line',
                        borderColor: isDarkMode ? '#20c997' : '#28a745',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        pointBackgroundColor: isDarkMode ? '#20c997' : '#28a745',
                        yAxisID: 'y1',
                        tension: 0.1,
                        order: 1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false
                },
                scales: {
                    x: {
                        grid: {
                            display: false
                        },
                        ticks: {
                            color: textColor
                        }
                    },
                    y: {
                        type: 'linear',
                        position: 'left',
                        title: {
                            display: true,
                            text: 'Flights',
                            color: textColor
                        },
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            color: textColor
                        }
                    },
                    y1: {
                        type: 'linear',
                        position: 'right',
                        title: {
                            display: true,
                            text: 'Revenue',
                            color: textColor
                        },
                        grid: {
                            display: false
                        },
                        ticks: {
                            callback: function (value) {
                                return '$' + value.toLocaleString();
                            },
                            color: textColor
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: textColor
                        }
                    },
                    tooltip: {
                        backgroundColor: isDarkMode ? '#242424' : '#fff',
                        titleColor: isDarkMode ? '#f8f9fa' : '#212529',
                        bodyColor: isDarkMode ? '#c2c7d0' : '#6c757d',
                        borderColor: isDarkMode ? '#333333' : '#e9ecef',
                        borderWidth: 1,
                        callbacks: {
                            label: function (context) {
                                const label = context.dataset.label || '';
                                let value = context.raw;

                                if (label === 'Revenue') {
                                    return `${label}: $${value.toLocaleString()}`;
                                }

                                return `${label}: ${value}`;
                            }
                        }
                    }
                }
            }
        });
    }

    // Update chart themes when theme changes
    document.getElementById('theme-toggle').addEventListener('click', function () {
        // Delay to allow theme change to complete
        setTimeout(() => {
            if (fleetChart) {
                initFleetChart(fleetChart.data.datasets[0].data);
            }

            if (performanceChart) {
                loadMetrics(document.getElementById('performance-period').value);
            }
        }, 100);
    });
}); 