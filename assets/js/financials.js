/**
 * Private Flights - Operator Dashboard
 * Financial Reports Management JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // References to DOM elements
    const loadingIndicator = document.getElementById('loading-indicator');
    const financeOverview = document.getElementById('finance-overview');
    const chartsSection = document.getElementById('charts-section');
    const aircraftRevenueSection = document.getElementById('aircraft-revenue-section');
    const routeRevenueSection = document.getElementById('route-revenue-section');
    const paymentStatusSection = document.getElementById('payment-status-section');
    const dateRangeDisplay = document.getElementById('date-range-display');
    const emptyState = document.getElementById('empty-state');
    const filterForm = document.getElementById('finance-filter-form');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const exportReportBtn = document.getElementById('export-report');

    // Chart references
    let monthlyRevenueChart = null;
    let revenueForecastChart = null;

    // Set operator name from localStorage if available
    const operatorInfo = JSON.parse(localStorage.getItem('operator_info') || '{}');
    if (operatorInfo.name) {
        document.getElementById('operator-name').textContent = operatorInfo.name;
    }

    // Filter state
    let filterState = {
        period: 'last6months',
        aircraftType: '',
        route: ''
    };

    // Load financial data on page load
    loadFinancialData();

    // Filter form submit event
    filterForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Update filter state
        filterState.period = document.getElementById('period-filter').value;
        filterState.aircraftType = document.getElementById('aircraft-type-filter').value;
        filterState.route = document.getElementById('route-filter').value;

        // Reload financial data with filters
        loadFinancialData(filterState);
    });

    // Clear filters button
    clearFiltersBtn.addEventListener('click', function () {
        document.getElementById('period-filter').value = 'last6months';
        document.getElementById('aircraft-type-filter').value = '';
        document.getElementById('route-filter').value = '';

        filterState = {
            period: 'last6months',
            aircraftType: '',
            route: ''
        };

        loadFinancialData();
    });

    // Export report button
    exportReportBtn.addEventListener('click', function () {
        exportFinancialReport();
    });

    // Load financial data from API
    async function loadFinancialData(filters = {}) {
        try {
            // Show loading state
            loadingIndicator.classList.remove('d-none');
            financeOverview.classList.add('d-none');
            chartsSection.classList.add('d-none');
            aircraftRevenueSection.classList.add('d-none');
            routeRevenueSection.classList.add('d-none');
            paymentStatusSection.classList.add('d-none');
            dateRangeDisplay.classList.add('d-none');
            emptyState.classList.add('d-none');

            // Call API to get financial data
            const response = await ApiService.operator.getFinancialReports({
                period: filters.period || 'last6months',
                aircraftType: filters.aircraftType || '',
                route: filters.route || ''
            });

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Check if there is financial data
            if (response && response.overview) {
                // Show date range
                dateRangeDisplay.classList.remove('d-none');
                document.getElementById('start-date').textContent = response.dateRange.start;
                document.getElementById('end-date').textContent = response.dateRange.end;

                // Display overview stats
                displayOverviewStats(response.overview);
                financeOverview.classList.remove('d-none');

                // Display charts if data is available
                if (response.monthlyRevenueTrend && response.monthlyRevenueTrend.length > 0) {
                    createMonthlyRevenueChart(response.monthlyRevenueTrend);
                    createRevenueForecastChart(response.revenueForecast);
                    chartsSection.classList.remove('d-none');
                }

                // Display revenue by aircraft type
                if (response.revenueByAircraftType && response.revenueByAircraftType.length > 0) {
                    displayAircraftRevenue(response.revenueByAircraftType);
                    aircraftRevenueSection.classList.remove('d-none');

                    // Populate aircraft type filter if it's not already populated
                    populateAircraftTypeFilter(response.revenueByAircraftType);
                }

                // Display revenue by route
                if (response.revenueByRoute && response.revenueByRoute.length > 0) {
                    displayRouteRevenue(response.revenueByRoute);
                    routeRevenueSection.classList.remove('d-none');

                    // Populate route filter if it's not already populated
                    populateRouteFilter(response.revenueByRoute);
                }

                // Display payment status
                if (response.paymentStatus && response.paymentStatus.length > 0) {
                    displayPaymentStatus(response.paymentStatus);
                    paymentStatusSection.classList.remove('d-none');
                }
            } else {
                // Show empty state
                emptyState.classList.remove('d-none');
            }
        } catch (error) {
            console.error('Error loading financial data:', error);
            loadingIndicator.classList.add('d-none');
            Dashboard.showNotification('Failed to load financial data: ' + error.message, 'error');
            emptyState.classList.remove('d-none');
        }
    }

    // Display overview stats
    function displayOverviewStats(overview) {
        document.getElementById('total-revenue').textContent = Dashboard.formatCurrency(overview.totalRevenue || 0);
        document.getElementById('upcoming-revenue').textContent = Dashboard.formatCurrency(overview.upcomingRevenue || 0);
        document.getElementById('completed-flights').textContent = overview.completedFlights || '0';
        document.getElementById('booked-flights').textContent = overview.bookedFlights || '0';
        document.getElementById('avg-flight-value').textContent = Dashboard.formatCurrency(overview.avgFlightValue || 0);
    }

    // Create monthly revenue chart
    function createMonthlyRevenueChart(data) {
        // Convert data format for chart.js
        const labels = data.map(item => formatMonthLabel(item.label));
        const values = data.map(item => parseFloat(item.value));

        // Get chart context
        const ctx = document.getElementById('monthly-revenue-chart').getContext('2d');

        // Destroy existing chart if it exists
        if (monthlyRevenueChart) {
            monthlyRevenueChart.destroy();
        }

        // Create new chart
        monthlyRevenueChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Monthly Revenue',
                    data: values,
                    backgroundColor: 'rgba(54, 162, 235, 0.6)',
                    borderColor: 'rgba(54, 162, 235, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return Dashboard.formatCurrency(value);
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Revenue: ' + Dashboard.formatCurrency(parseFloat(context.raw));
                            }
                        }
                    }
                }
            }
        });
    }

    // Create revenue forecast chart
    function createRevenueForecastChart(data) {
        // Handle empty data
        if (!data || data.length === 0) {
            const ctx = document.getElementById('revenue-forecast-chart').getContext('2d');
            
            // Destroy existing chart if it exists
            if (revenueForecastChart) {
                revenueForecastChart.destroy();
            }
            
            // Create empty chart with message
            revenueForecastChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: ['No forecast data available'],
                    datasets: [{
                        label: 'Forecast Revenue',
                        data: [0],
                        backgroundColor: 'rgba(75, 192, 192, 0.6)',
                        borderColor: 'rgba(75, 192, 192, 1)',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    },
                    plugins: {
                        title: {
                            display: true,
                            text: 'No upcoming bookings in the forecast period'
                        }
                    }
                }
            });
            return;
        }
        
        // Convert data format for chart.js
        const labels = data.map(item => formatMonthLabel(item.label));
        const values = data.map(item => parseFloat(item.value));

        // Get chart context
        const ctx = document.getElementById('revenue-forecast-chart').getContext('2d');

        // Destroy existing chart if it exists
        if (revenueForecastChart) {
            revenueForecastChart.destroy();
        }

        // Create new chart
        revenueForecastChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Forecast Revenue',
                    data: values,
                    backgroundColor: 'rgba(75, 192, 192, 0.6)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 2,
                    tension: 0.2,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: function(value) {
                                return Dashboard.formatCurrency(value);
                            }
                        }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return 'Projected: ' + Dashboard.formatCurrency(parseFloat(context.raw));
                            }
                        }
                    }
                }
            }
        });
    }

    // Display aircraft revenue data
    function displayAircraftRevenue(data) {
        const tableBody = document.getElementById('aircraft-revenue-table');
        tableBody.innerHTML = '';

        data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.aircraftType || 'Unknown'}</td>
                <td>${item.aircraftCategory || 'N/A'}</td>
                <td>${item.flightsCount || '0'}</td>
                <td>${Dashboard.formatCurrency(item.revenue || 0)}</td>
                <td>${Dashboard.formatCurrency(item.avgPrice || 0)}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Display route revenue data
    function displayRouteRevenue(data) {
        const tableBody = document.getElementById('route-revenue-table');
        tableBody.innerHTML = '';

        data.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${item.route || 'Unknown'}</td>
                <td>${item.flightsCount || '0'}</td>
                <td>${Dashboard.formatCurrency(item.revenue || 0)}</td>
                <td>${Dashboard.formatCurrency(item.avgPrice || 0)}</td>
                <td>${Dashboard.formatCurrency(item.minPrice || 0)} / ${Dashboard.formatCurrency(item.maxPrice || 0)}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Display payment status data
    function displayPaymentStatus(data) {
        const tableBody = document.getElementById('payment-status-table');
        tableBody.innerHTML = '';

        data.forEach(item => {
            const statusClass = getStatusClass(item.status);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="status-badge ${statusClass}">${formatStatus(item.status)}</span></td>
                <td>${item.count || '0'}</td>
                <td>${Dashboard.formatCurrency(item.totalAmount || 0)}</td>
            `;
            tableBody.appendChild(row);
        });
    }

    // Helper function to get status class
    function getStatusClass(status) {
        switch (status) {
            case 'completed':
                return 'status-completed';
            case 'booked':
                return 'status-booked';
            case 'canceled':
                return 'status-canceled';
            case 'pending_confirmation':
                return 'status-pending';
            default:
                return '';
        }
    }

    // Helper function to format status text
    function formatStatus(status) {
        switch (status) {
            case 'completed':
                return 'Completed';
            case 'booked':
                return 'Booked';
            case 'canceled':
                return 'Canceled';
            case 'pending_confirmation':
                return 'Pending';
            default:
                return status.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
        }
    }

    // Helper function to format month labels
    function formatMonthLabel(monthStr) {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        if (monthStr && monthStr.includes('-')) {
            const [year, month] = monthStr.split('-');
            const monthIndex = parseInt(month) - 1;
            return `${months[monthIndex]} ${year}`;
        }
        
        return monthStr;
    }

    // Populate aircraft type filter
    function populateAircraftTypeFilter(data) {
        const selectElement = document.getElementById('aircraft-type-filter');
        const currentValue = selectElement.value;
        
        // Only update if empty (first load) or if options don't already exist
        if (selectElement.options.length <= 1) {
            // Create aircraft type options
            const uniqueTypes = new Set();
            data.forEach(item => {
                if (item.aircraftType) {
                    uniqueTypes.add(item.aircraftType);
                }
            });
            
            uniqueTypes.forEach(type => {
                const option = document.createElement('option');
                option.value = type;
                option.textContent = type;
                selectElement.appendChild(option);
            });
            
            // Restore selected value if it exists
            if (currentValue) {
                selectElement.value = currentValue;
            }
        }
    }

    // Populate route filter
    function populateRouteFilter(data) {
        const selectElement = document.getElementById('route-filter');
        const currentValue = selectElement.value;
        
        // Only update if empty (first load) or if options don't already exist
        if (selectElement.options.length <= 1) {
            // Create route options
            data.forEach(item => {
                if (item.route) {
                    const option = document.createElement('option');
                    option.value = item.route;
                    option.textContent = item.route;
                    selectElement.appendChild(option);
                }
            });
            
            // Restore selected value if it exists
            if (currentValue) {
                selectElement.value = currentValue;
            }
        }
    }

    // Export financial report
    function exportFinancialReport() {
        const periodText = document.getElementById('period-filter').options[document.getElementById('period-filter').selectedIndex].text;
        const fromDate = document.getElementById('start-date').textContent;
        const toDate = document.getElementById('end-date').textContent;
        
        // Create a basic CSV
        let csvContent = 'data:text/csv;charset=utf-8,';
        
        // Add report header
        csvContent += 'Private Flights Financial Report\r\n';
        csvContent += `Period: ${periodText} (${fromDate} to ${toDate})\r\n\r\n`;
        
        // Add overview data
        csvContent += 'REVENUE OVERVIEW\r\n';
        csvContent += 'Metric,Value\r\n';
        
        // Get the actual formatted values from the UI
        const totalRevenue = document.getElementById('total-revenue').textContent;
        const upcomingRevenue = document.getElementById('upcoming-revenue').textContent;
        const completedFlights = document.getElementById('completed-flights').textContent;
        const bookedFlights = document.getElementById('booked-flights').textContent;
        const avgFlightValue = document.getElementById('avg-flight-value').textContent;
        
        csvContent += `Total Revenue,${totalRevenue}\r\n`;
        csvContent += `Upcoming Revenue,${upcomingRevenue}\r\n`;
        csvContent += `Completed Flights,${completedFlights}\r\n`;
        csvContent += `Booked Flights,${bookedFlights}\r\n`;
        csvContent += `Average Flight Value,${avgFlightValue}\r\n\r\n`;
        
        // Add aircraft revenue data if available
        if (!aircraftRevenueSection.classList.contains('d-none')) {
            csvContent += 'REVENUE BY AIRCRAFT TYPE\r\n';
            csvContent += 'Aircraft Type,Category,Flights,Total Revenue,Average Price\r\n';
            
            const aircraftRows = document.querySelectorAll('#aircraft-revenue-table tr');
            aircraftRows.forEach(row => {
                const cells = row.querySelectorAll('td');
                const rowData = Array.from(cells).map(cell => cell.textContent.trim());
                csvContent += rowData.join(',') + '\r\n';
            });
            
            csvContent += '\r\n';
        }
        
        // Add route revenue data if available
        if (!routeRevenueSection.classList.contains('d-none')) {
            csvContent += 'REVENUE BY ROUTE\r\n';
            csvContent += 'Route,Flights,Total Revenue,Average Price,Min/Max Price\r\n';
            
            const routeRows = document.querySelectorAll('#route-revenue-table tr');
            routeRows.forEach(row => {
                const cells = row.querySelectorAll('td');
                const rowData = Array.from(cells).map(cell => cell.textContent.trim());
                csvContent += rowData.join(',') + '\r\n';
            });
            
            csvContent += '\r\n';
        }
        
        // Create download link and trigger click
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `financial_report_${fromDate}_to_${toDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        Dashboard.showNotification('Financial report exported successfully', 'success');
    }
}); 