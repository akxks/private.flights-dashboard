/**
 * Private Flights - Operator Dashboard
 * Performance Analytics JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // References to DOM elements
    const loadingIndicator = document.getElementById('loading-indicator');
    const analyticsContent = document.getElementById('analytics-content');
    const periodButtons = document.querySelectorAll('.period-btn');

    // Charts references
    let revenueFlightsChart;
    let flightPerformanceChart;
    let customerMetricsChart;

    // Current selected period
    let currentPeriod = 'last6months';

    // Set operator name from localStorage if available
    const operatorInfo = JSON.parse(localStorage.getItem('operator_info') || '{}');
    if (operatorInfo.name) {
        document.getElementById('operator-name').textContent = operatorInfo.name;
    }

    // Load initial data
    loadMetricsData(currentPeriod);

    // Set up period buttons
    periodButtons.forEach(button => {
        button.addEventListener('click', function () {
            // Update UI
            periodButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');

            // Load data for selected period
            currentPeriod = this.dataset.period;
            loadMetricsData(currentPeriod);
        });
    });

    // Load metrics data from API
    async function loadMetricsData(period) {
        try {
            // Show loading state
            loadingIndicator.classList.remove('d-none');
            analyticsContent.classList.add('d-none');

            // Load data from API
            const response = await ApiService.metrics.getMetrics(period);

            if (response) {
                // Update UI with data
                updateMetricsDisplay(response);

                // Initialize/update charts
                initCharts(response);

                // Populate data table
                populateMetricsTable(response.metrics);

                // Hide loading, show content
                loadingIndicator.classList.add('d-none');
                analyticsContent.classList.remove('d-none');
            } else {
                throw new Error('No data received from API');
            }
        } catch (error) {
            console.error('Error loading metrics:', error);
            Dashboard.showNotification('Failed to load metrics: ' + error.message, 'error');

            // Hide loading
            loadingIndicator.classList.add('d-none');
        }
    }

    // Update metrics display with data
    function updateMetricsDisplay(data) {
        if (!data.aggregate) return;

        const metrics = data.aggregate;

        // Update key metrics
        document.getElementById('total-flights').textContent = metrics.totalFlights || 0;
        document.getElementById('upcoming-flights').textContent = metrics.upcomingFlights || 0;
        document.getElementById('past-flights').textContent = metrics.pastFlights || 0;
        document.getElementById('booked-flights').textContent = metrics.bookedFlights || 0;
        document.getElementById('available-flights').textContent = metrics.availableFlights || 0;
        document.getElementById('avg-flight-value').textContent = Dashboard.formatCurrency(metrics.avgFlightValue || 0);
        document.getElementById('avg-rating').textContent = metrics.avgRating ? metrics.avgRating.toFixed(1) : '0.0';
        document.getElementById('response-time').textContent = metrics.avgResponseTime ? `${metrics.avgResponseTime} min` : '0 min';
        document.getElementById('on-time-rate').textContent = metrics.avgOnTimePercentage ? `${metrics.avgOnTimePercentage}%` : '0%';

        // Calculate trends based on period comparison
        if (data.metrics && data.metrics.length > 1) {
            const current = data.metrics[0];
            const previous = data.metrics[1];
            
            // Calculate percentage changes
            const flightsChange = calculatePercentageChange(previous.total_flights, current.total_flights);
            const revenueChange = calculatePercentageChange(previous.total_revenue, current.total_revenue);
            const ratingChange = calculatePercentageChange(previous.customer_rating_avg, current.customer_rating_avg);
            const onTimeChange = calculatePercentageChange(previous.on_time_percentage, current.on_time_percentage);

            // Set trend indicators
            setTrendIndicator('total-flights-trend', flightsChange);
            setTrendIndicator('total-revenue-trend', revenueChange);
            setTrendIndicator('avg-rating-trend', ratingChange);
            setTrendIndicator('on-time-trend', onTimeChange);
        }
    }

    // Helper function to calculate percentage change
    function calculatePercentageChange(previous, current) {
        if (!previous || previous === 0) return 0;
        return ((current - previous) / previous) * 100;
    }

    // Set trend indicator
    function setTrendIndicator(elementId, percentChange) {
        const element = document.getElementById(elementId);
        if (!element) return;

        let trendClass = 'trend-neutral';
        let trendIcon = '<i data-feather="minus" class="trend-icon"></i>';
        let trendText = 'No change';

        if (percentChange > 0) {
            trendClass = 'trend-up';
            trendIcon = '<i data-feather="arrow-up" class="trend-icon"></i>';
            trendText = `+${percentChange.toFixed(1)}% vs previous`;
        } else if (percentChange < 0) {
            trendClass = 'trend-down';
            trendIcon = '<i data-feather="arrow-down" class="trend-icon"></i>';
            trendText = `${percentChange.toFixed(1)}% vs previous`;
        }

        element.className = `metric-trend ${trendClass}`;
        element.innerHTML = `${trendIcon} ${trendText}`;

        // Re-initialize feather icons
        feather.replace();
    }

    // Initialize charts
    function initCharts(data) {
        if (!data.metrics || data.metrics.length === 0) return;

        // Prepare data
        const metrics = data.metrics.reverse(); // Reverse to show oldest to newest

        // Set up colors based on current theme
        const isDarkMode = document.documentElement.getAttribute('data-theme') === 'dark';
        const textColor = isDarkMode ? '#c2c7d0' : '#6c757d';
        const gridColor = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

        // Get chart data
        const labels = metrics.map(metric => {
            const start = new Date(metric.period_start);
            return `${start.getMonth() + 1}/${start.getDate()}`;
        });

        const revenues = metrics.map(metric => metric.total_revenue || 0);
        const flights = metrics.map(metric => metric.total_flights || 0);
        const completedFlights = metrics.map(metric => metric.completed_flights || 0);
        const cancelledFlights = metrics.map(metric => metric.cancelled_flights || 0);
        const onTimePercentages = metrics.map(metric => metric.on_time_percentage || 0);
        const ratings = metrics.map(metric => metric.customer_rating_avg || 0);

        // Initialize Revenue & Flights Chart
        initRevenueFlightsChart(labels, revenues, flights, textColor, gridColor);

        // Initialize Flight Performance Chart
        initFlightPerformanceChart(labels, completedFlights, cancelledFlights, onTimePercentages, textColor, gridColor);

        // Initialize Customer Metrics Chart
        initCustomerMetricsChart(labels, ratings, textColor, gridColor);
    }

    // Initialize Revenue & Flights Chart
    function initRevenueFlightsChart(labels, revenues, flights, textColor, gridColor) {
        const ctx = document.getElementById('revenue-flights-chart').getContext('2d');

        // Destroy previous chart if exists
        if (revenueFlightsChart) {
            revenueFlightsChart.destroy();
        }

        // Create new chart
        revenueFlightsChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Revenue',
                        data: revenues,
                        type: 'line',
                        borderColor: '#28a745',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        pointBackgroundColor: '#28a745',
                        yAxisID: 'y1',
                        tension: 0.1,
                        order: 0
                    },
                    {
                        label: 'Flights',
                        data: flights,
                        backgroundColor: 'rgba(0, 112, 201, 0.5)',
                        borderColor: '#0070c9',
                        borderWidth: 1,
                        yAxisID: 'y',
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

    // Initialize Flight Performance Chart
    function initFlightPerformanceChart(labels, completed, cancelled, onTime, textColor, gridColor) {
        const ctx = document.getElementById('flight-performance-chart').getContext('2d');

        // Destroy previous chart if exists
        if (flightPerformanceChart) {
            flightPerformanceChart.destroy();
        }

        // Create new chart
        flightPerformanceChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Completed',
                        data: completed,
                        backgroundColor: 'rgba(40, 167, 69, 0.5)',
                        borderColor: '#28a745',
                        borderWidth: 1,
                        stack: 'Stack 0'
                    },
                    {
                        label: 'Cancelled',
                        data: cancelled,
                        backgroundColor: 'rgba(220, 53, 69, 0.5)',
                        borderColor: '#dc3545',
                        borderWidth: 1,
                        stack: 'Stack 0'
                    },
                    {
                        label: 'On-Time %',
                        data: onTime,
                        type: 'line',
                        borderColor: '#17a2b8',
                        backgroundColor: 'transparent',
                        borderWidth: 2,
                        pointBackgroundColor: '#17a2b8',
                        yAxisID: 'y1',
                        tension: 0.1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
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
                        stacked: true,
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
                            text: 'On-Time %',
                            color: textColor
                        },
                        grid: {
                            display: false
                        },
                        min: 0,
                        max: 100,
                        ticks: {
                            callback: function (value) {
                                return value + '%';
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
                    }
                }
            }
        });
    }

    // Initialize Customer Metrics Chart
    function initCustomerMetricsChart(labels, ratings, textColor, gridColor) {
        const ctx = document.getElementById('customer-metrics-chart').getContext('2d');

        // Destroy previous chart if exists
        if (customerMetricsChart) {
            customerMetricsChart.destroy();
        }

        // Create new chart
        customerMetricsChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Customer Rating',
                        data: ratings,
                        borderColor: '#ffc107',
                        backgroundColor: 'rgba(255, 193, 7, 0.1)',
                        borderWidth: 2,
                        pointBackgroundColor: '#ffc107',
                        tension: 0.1,
                        fill: true
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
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
                        min: 0,
                        max: 5,
                        title: {
                            display: true,
                            text: 'Rating (0-5)',
                            color: textColor
                        },
                        grid: {
                            color: gridColor
                        },
                        ticks: {
                            color: textColor
                        }
                    }
                },
                plugins: {
                    legend: {
                        labels: {
                            color: textColor
                        }
                    }
                }
            }
        });
    }

    // Populate metrics table
    function populateMetricsTable(metricsData) {
        if (!metricsData || metricsData.length === 0) return;

        const tableBody = document.getElementById('metrics-table-body');
        tableBody.innerHTML = '';

        // Add rows
        metricsData.forEach(metric => {
            const startDate = new Date(metric.period_start);
            const endDate = new Date(metric.period_end);

            // Format dates
            const startFormatted = startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const endFormatted = endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            // Create row
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${startFormatted} - ${endFormatted}</td>
                <td>${metric.total_flights || 0}</td>
                <td>${metric.completed_flights || 0}</td>
                <td>${Dashboard.formatCurrency(metric.total_revenue || 0)}</td>
                <td>${Dashboard.formatCurrency(metric.average_flight_value || 0)}</td>
                <td>${metric.on_time_percentage ? metric.on_time_percentage.toFixed(1) + '%' : '0%'}</td>
                <td>${metric.customer_rating_avg ? metric.customer_rating_avg.toFixed(1) : '0.0'}</td>
            `;

            tableBody.appendChild(row);
        });
    }

    // Update chart themes when theme changes
    document.getElementById('theme-toggle').addEventListener('click', function () {
        // Delay to allow theme change to complete
        setTimeout(() => {
            loadMetricsData(currentPeriod);
        }, 100);
    });
}); 