/**
 * Private Flights - Operator Dashboard
 * Bookings Management JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // References to DOM elements
    const loadingIndicator = document.getElementById('loading-indicator');
    const bookingsTableCard = document.getElementById('bookings-table-card');
    const bookingsTableBody = document.getElementById('bookings-table-body');
    const emptyState = document.getElementById('empty-state');
    const filterForm = document.getElementById('booking-filter-form');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const bookingDetailsModal = document.getElementById('booking-details-modal');
    const modalClose = document.getElementById('modal-close');
    const modalCloseBtn = document.getElementById('modal-close-btn');

    // Set operator name from localStorage if available
    const operatorInfo = JSON.parse(localStorage.getItem('operator_info') || '{}');
    if (operatorInfo.name) {
        document.getElementById('operator-name').textContent = operatorInfo.name;
    }

    // Initialize date pickers
    flatpickr('#start-date-filter', {
        dateFormat: 'Y-m-d',
        allowInput: true
    });

    flatpickr('#end-date-filter', {
        dateFormat: 'Y-m-d',
        allowInput: true
    });

    // Filter state
    let filterState = {
        status: '',
        startDate: '',
        endDate: '',
        searchTerm: ''
    };

    // Load bookings on page load
    loadBookings();

    // Filter form submit event
    filterForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Update filter state
        filterState.status = document.getElementById('status-filter').value;
        filterState.startDate = document.getElementById('start-date-filter').value;
        filterState.endDate = document.getElementById('end-date-filter').value;
        filterState.searchTerm = document.getElementById('search-filter').value;

        // Reload bookings with filters
        loadBookings(filterState);
    });

    // Clear filters button
    clearFiltersBtn.addEventListener('click', function () {
        document.getElementById('status-filter').value = '';
        document.getElementById('start-date-filter').value = '';
        document.getElementById('end-date-filter').value = '';
        document.getElementById('search-filter').value = '';

        filterState = {
            status: '',
            startDate: '',
            endDate: '',
            searchTerm: ''
        };

        loadBookings();
    });

    // Close modal buttons
    modalClose.addEventListener('click', closeModal);
    modalCloseBtn.addEventListener('click', closeModal);

    // Close modal when clicking outside
    bookingDetailsModal.addEventListener('click', function (e) {
        if (e.target === bookingDetailsModal) {
            closeModal();
        }
    });

    // Load bookings from API
    async function loadBookings(filters = {}) {
        try {
            // Show loading state
            loadingIndicator.classList.remove('d-none');
            bookingsTableCard.classList.add('d-none');
            emptyState.classList.add('d-none');

            // Call API to get bookings
            const response = await ApiService.flights.getBookedFlights(filters);

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Update statistics
            updateBookingStats(response.statistics);

            // Initialize or update income chart with booking data
            initIncomeChart(response.flights || []);

            // Check if there are bookings
            if (response.flights && response.flights.length > 0) {
                // Display bookings
                displayBookings(response.flights);
                bookingsTableCard.classList.remove('d-none');
            } else {
                // Show empty state
                bookingsTableCard.classList.add('d-none');
                emptyState.classList.remove('d-none');
            }
        } catch (error) {
            console.error('Error loading bookings:', error);

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Show error notification
            Dashboard.showNotification('Failed to load bookings: ' + error.message, 'error');

            // Show empty state
            bookingsTableCard.classList.add('d-none');
            emptyState.classList.remove('d-none');
        }
    }

    // Income Chart Functions
    let incomeChart = null;
    let bookingsData = [];
    
    // Setup income chart toggle functionality
    const incomeChartHeader = document.getElementById('income-chart-header');
    const incomeChartBody = document.getElementById('income-chart-body');
    const incomeChartIcon = document.getElementById('income-chart-icon');
    const incomeTimePeriod = document.getElementById('income-time-period');
    const incomeStatusFilter = document.getElementById('income-status-filter');
    const chartType = document.getElementById('chart-type');

    // Toggle chart visibility on header click
    incomeChartHeader.addEventListener('click', function() {
        incomeChartBody.classList.toggle('show');
        if (incomeChartBody.classList.contains('show')) {
            incomeChartIcon.setAttribute('data-feather', 'chevron-up');
        } else {
            incomeChartIcon.setAttribute('data-feather', 'chevron-down');
        }
        feather.replace();
        
        // Update chart if it's now visible and we have data
        if (incomeChartBody.classList.contains('show') && bookingsData.length > 0) {
            updateIncomeChart();
        }
    });

    // Add event listeners for chart controls
    incomeTimePeriod.addEventListener('change', updateIncomeChart);
    incomeStatusFilter.addEventListener('change', updateIncomeChart);
    chartType.addEventListener('change', updateIncomeChart);

    // Store booking data and initialize chart
    function initIncomeChart(flights) {
        bookingsData = flights;
        if (incomeChartBody.classList.contains('show')) {
            updateIncomeChart();
        }
    }

    // Update chart based on current filters and data
    function updateIncomeChart() {
        const period = incomeTimePeriod.value;
        const status = incomeStatusFilter.value;
        const type = chartType.value || 'line'; // Default to line chart
        
        // Filter data based on status
        let filteredData = bookingsData;
        if (status !== 'all') {
            filteredData = bookingsData.filter(booking => 
                booking.status.toLowerCase() === status.toLowerCase()
            );
        }
        
        // Group data by time period
        const groupedData = groupDataByPeriod(filteredData, period);
        
        // Create or update chart
        renderChart(groupedData, type);
    }
    
    // Group booking data by selected time period
    function groupDataByPeriod(data, period) {
        const grouped = {};
        const statuses = ['booked', 'completed', 'canceled'];
        
        // Create data structure
        data.forEach(booking => {
            const date = new Date(booking.departure_time);
            let timeKey;
            
            switch(period) {
                case 'daily':
                    timeKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
                    break;
                case 'weekly':
                    // Calculate week number and year
                    const weekNumber = getWeekNumber(date);
                    timeKey = `Week ${weekNumber.week}, ${weekNumber.year}`;
                    break;
                case 'monthly':
                default:
                    // Month and year (e.g., "Jan 2024")
                    timeKey = date.toLocaleString('en-US', { month: 'short', year: 'numeric' });
                    break;
            }
            
            // Initialize period if not exists
            if (!grouped[timeKey]) {
                grouped[timeKey] = {
                    booked: 0,
                    completed: 0,
                    canceled: 0,
                    total: 0
                };
            }
            
            const status = booking.status.toLowerCase();
            const price = parseFloat(booking.price_paid) || 0;
            
            // Update values
            if (statuses.includes(status)) {
                grouped[timeKey][status] += price;
            }
            grouped[timeKey].total += price;
        });
        
        // Convert to arrays for Chart.js
        const labels = Object.keys(grouped).sort((a, b) => {
            // Sort by date, handling different formats
            if (period === 'daily') {
                return new Date(a) - new Date(b);
            } else if (period === 'weekly') {
                // Extract week and year
                const aMatch = a.match(/Week (\d+), (\d+)/);
                const bMatch = b.match(/Week (\d+), (\d+)/);
                
                if (aMatch && bMatch) {
                    const aYear = parseInt(aMatch[2]);
                    const bYear = parseInt(bMatch[2]);
                    
                    if (aYear !== bYear) return aYear - bYear;
                    return parseInt(aMatch[1]) - parseInt(bMatch[1]);
                }
            }
            
            // Default sorting (works for month/year format)
            return a.localeCompare(b);
        });
        
        // Enhanced glowing colors for line chart
        const datasets = [
            {
                label: 'Booked',
                data: labels.map(label => grouped[label].booked),
                backgroundColor: 'rgba(54, 162, 235, 0.2)',
                borderColor: 'rgba(54, 162, 235, 1)',
                pointBackgroundColor: 'rgba(54, 162, 235, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 3
            },
            {
                label: 'Completed',
                data: labels.map(label => grouped[label].completed),
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                borderColor: 'rgba(75, 192, 192, 1)',
                pointBackgroundColor: 'rgba(75, 192, 192, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 3
            },
            {
                label: 'Canceled',
                data: labels.map(label => grouped[label].canceled),
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgba(255, 99, 132, 1)',
                pointBackgroundColor: 'rgba(255, 99, 132, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 3
            }
        ];
        
        return { labels, datasets };
    }
    
    // Helper function to get week number from date
    function getWeekNumber(date) {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        return {
            week: Math.ceil((((d - yearStart) / 86400000) + 1) / 7),
            year: d.getUTCFullYear()
        };
    }
    
    // Render the chart with the provided data
    function renderChart(data, chartType) {
        const ctx = document.getElementById('income-chart').getContext('2d');
        
        // Destroy existing chart if it exists
        if (incomeChart) {
            incomeChart.destroy();
        }
        
        // Create glowing shadows for line charts
        if (chartType === 'line') {
            // Apply glowing effect to each dataset
            data.datasets.forEach(dataset => {
                // Add shadow effect for glowing appearance
                dataset.borderWidth = 3;
                dataset.tension = 0.4; // Smooth curves
                dataset.fill = false;
                
                // Add shadow settings
                dataset.shadowOffsetX = 0;
                dataset.shadowOffsetY = 0;
                dataset.shadowBlur = 15;
                dataset.shadowColor = dataset.borderColor.replace('1)', '0.5)');
                
                // Point styling for glow effect
                dataset.pointRadius = 4;
                dataset.pointHoverRadius = 6;
            });
        }
        
        // Set chart options based on type
        let chartOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + Dashboard.formatCurrency(context.raw);
                        }
                    }
                },
                legend: {
                    position: 'top',
                },
                title: {
                    display: true,
                    text: 'Income Over Time'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        };
        
        // Adjust config based on chart type
        let chartConfig = {
            type: chartType,
            data: data,
            options: chartOptions
        };
        
        // Additional settings for specific chart types
        if (chartType === 'line') {
            // Line chart specific options for better glow
            chartOptions.elements = {
                line: {
                    borderJoinStyle: 'round',
                    tension: 0.4, // Smooth curves
                },
                point: {
                    borderWidth: 2,
                    radius: 4,
                    hoverRadius: 6
                }
            };
            
            // Add canvas glow
            ctx.shadowBlur = 8;
            ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
            
        } else if (chartType === 'stacked') {
            chartConfig.type = 'bar';
            // Add stacked bar settings
            chartOptions.scales.y.stacked = true;
            chartOptions.scales.x = {
                stacked: true
            };
        }
        
        // Create new chart
        incomeChart = new Chart(ctx, chartConfig);
    }

    // Display bookings in table
    function displayBookings(bookings) {
        // Clear table
        bookingsTableBody.innerHTML = '';

        // Add booking rows
        bookings.forEach(booking => {
            const row = document.createElement('tr');

            // Status badge class
            let statusClass = 'bg-primary';
            switch (booking.status.toLowerCase()) {
                case 'completed':
                    statusClass = 'bg-success';
                    break;
                case 'canceled':
                    statusClass = 'bg-danger';
                    break;
            }

            // Format dates
            const departureDate = Dashboard.formatDate(booking.departure_time, true);

            row.innerHTML = `
                <td>${booking.flight_id}</td>
                <td>${booking.from_iata} → ${booking.to_iata}</td>
                <td>${departureDate}</td>
                <td>${booking.customer_name || 'N/A'}</td>
                <td>${booking.aircraft_name || booking.manufacturer}</td>
                <td><span class="badge ${statusClass}">${booking.status}</span></td>
                <td>${Dashboard.formatCurrency(booking.price_paid)}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary view-booking-btn" data-id="${booking.flight_id}">
                        View
                    </button>
                </td>
            `;

            // Add row to table
            bookingsTableBody.appendChild(row);

            // Add event listener to view button
            const viewBtn = row.querySelector('.view-booking-btn');
            viewBtn.addEventListener('click', () => showBookingDetails(booking));
        });

        // Replace feather icons
        feather.replace();
    }

    // Update booking statistics
    function updateBookingStats(stats) {
        document.getElementById('total-bookings').textContent = stats.totalBookings || 0;
        document.getElementById('active-bookings').textContent = stats.activeBookings || 0;
        document.getElementById('completed-bookings').textContent = stats.completedFlights || 0;
        document.getElementById('canceled-bookings').textContent = stats.canceledBookings || 0;
        document.getElementById('total-revenue').textContent = Dashboard.formatCurrency(stats.totalRevenue || 0);
    }

    // Show booking details modal
    function showBookingDetails(booking) {
        // Show modal
        bookingDetailsModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        // Set booking ID in title
        document.getElementById('booking-id-title').textContent = `Booking #${booking.flight_id}`;

        // Show loading and hide content
        document.getElementById('modal-loading').classList.remove('d-none');
        document.getElementById('modal-content').classList.add('d-none');

        // Fill in all the details
        document.getElementById('modal-from-airport').textContent = booking.from_iata;
        document.getElementById('modal-to-airport').textContent = booking.to_iata;
        document.getElementById('modal-flight-number').textContent = booking.flight_number || 'N/A';
        document.getElementById('modal-departure-time').textContent = Dashboard.formatDate(booking.departure_time, true);
        document.getElementById('modal-arrival-time').textContent = Dashboard.formatDate(booking.arrival_time, true);
        document.getElementById('modal-aircraft').textContent = booking.aircraft_name || booking.manufacturer;
        document.getElementById('modal-flight-time').textContent = booking.flight_time || 'N/A';

        // Set status with badge
        let statusClass = 'bg-primary';
        switch (booking.status.toLowerCase()) {
            case 'completed':
                statusClass = 'bg-success';
                break;
            case 'canceled':
                statusClass = 'bg-danger';
                break;
        }
        document.getElementById('modal-status').innerHTML = `<span class="badge ${statusClass}">${booking.status}</span>`;

        // Customer information
        document.getElementById('modal-customer-name').textContent = booking.customer_name || 'N/A';
        document.getElementById('modal-customer-email').textContent = booking.customer_email || 'N/A';
        document.getElementById('modal-email-verified').textContent = booking.customer_email_verified ? 'Yes' : 'No';
        document.getElementById('modal-customer-phone').textContent = booking.customer_phone || 'N/A';
        document.getElementById('modal-passenger-count').textContent = booking.passenger_count || '1';
        document.getElementById('modal-booking-date').textContent = Dashboard.formatDate(booking.booking_date, true);
        document.getElementById('modal-price-paid').textContent = Dashboard.formatCurrency(booking.price_paid);
        
        // Handle banned user banner
        const bannedBanner = document.getElementById('banned-user-banner');
        if (bannedBanner) {
            if (booking.customer_banned === 1) {
                bannedBanner.classList.remove('d-none');
                bannedBanner.classList.add('d-block'); // Ensure it's displayed as block
            } else {
                bannedBanner.classList.add('d-none');
                bannedBanner.classList.remove('d-block');
            }
        }
        
        // Customer account details
        const accountCreated = document.getElementById('modal-account-created');
        if (accountCreated) {
            accountCreated.textContent = booking.customer_date_created ? Dashboard.formatDate(booking.customer_date_created, true) : 'N/A';
        }
        
        const lastActive = document.getElementById('modal-last-active');
        if (lastActive) {
            lastActive.textContent = booking.customer_last_active ? Dashboard.formatDate(booking.customer_last_active, true) : 'N/A';
        }
        
        const birthday = document.getElementById('modal-birthday');
        if (birthday) {
            birthday.textContent = booking.customer_birthday || 'N/A';
        }
        
        // Format location (city, state, country)
        const locationParts = [];
        if (booking.customer_city) locationParts.push(booking.customer_city);
        if (booking.customer_state) locationParts.push(booking.customer_state);
        if (booking.customer_country) locationParts.push(booking.customer_country);
        
        const location = document.getElementById('modal-location');
        if (location) {
            location.textContent = locationParts.length > 0 ? locationParts.join(', ') : 'N/A';
        }
        
        const nationality = document.getElementById('modal-nationality');
        if (nationality) {
            nationality.textContent = booking.customer_nationality || 'N/A';
        }

        // Additional information
        document.getElementById('modal-purpose').textContent = booking.purpose || 'Not specified';
        document.getElementById('modal-special-notes').textContent = booking.userNote || booking.special_notes || 'None';

        // Show content and hide loading
        document.getElementById('modal-loading').classList.add('d-none');
        document.getElementById('modal-content').classList.remove('d-none');

        // Replace feather icons
        feather.replace();
    }

    // Close booking details modal
    function closeModal() {
        bookingDetailsModal.style.display = 'none';
        document.body.style.overflow = '';
    }
}); 