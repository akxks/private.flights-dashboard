/**
 * Ratings Page JavaScript
 * Handles all functionality for the customer ratings page
 */

// Global variables
let allRatings = [];
let filteredRatings = [];
let currentFilters = {
    rating: '',
    startDate: '',
    endDate: '',
    search: ''
};

// DOM elements
const elements = {
    ratingFilterForm: document.getElementById('rating-filter-form'),
    ratingFilter: document.getElementById('rating-filter'),
    startDateFilter: document.getElementById('start-date-filter'),
    endDateFilter: document.getElementById('end-date-filter'),
    searchFilter: document.getElementById('search-filter'),
    loadingIndicator: document.getElementById('loading-indicator'),
    ratingsTableCard: document.getElementById('ratings-table-card'),
    ratingsTableBody: document.getElementById('ratings-table-body'),
    emptyState: document.getElementById('empty-state'),
    clearFilters: document.getElementById('clear-filters'),
    // Statistics elements
    totalSurveys: document.getElementById('total-surveys'),
    positiveRatings: document.getElementById('positive-ratings'),
    negativeRatings: document.getElementById('negative-ratings'),
    satisfactionPercentage: document.getElementById('satisfaction-percentage'),
    uniqueCustomers: document.getElementById('unique-customers'),
    // Modal elements
    ratingDetailsModal: document.getElementById('rating-details-modal'),
    modalClose: document.getElementById('modal-close'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalLoading: document.getElementById('modal-loading'),
    modalContent: document.getElementById('modal-content'),
    modalRatingContainer: document.getElementById('modal-rating-container'),
    modalRating: document.getElementById('modal-rating'),
    modalFromAirport: document.getElementById('modal-from-airport'),
    modalToAirport: document.getElementById('modal-to-airport'),
    modalFlightNumber: document.getElementById('modal-flight-number'),
    modalDepartureTime: document.getElementById('modal-departure-time'),
    modalArrivalTime: document.getElementById('modal-arrival-time'),
    modalAircraft: document.getElementById('modal-aircraft'),
    modalFlightStatus: document.getElementById('modal-flight-status'),
    modalSurveyDate: document.getElementById('modal-survey-date'),
    modalCustomerName: document.getElementById('modal-customer-name'),
    modalCustomerEmail: document.getElementById('modal-customer-email'),
    modalCustomerPhone: document.getElementById('modal-customer-phone'),
    modalEmailVerified: document.getElementById('modal-email-verified'),
    modalAccountCreated: document.getElementById('modal-account-created'),
    modalNationality: document.getElementById('modal-nationality'),
    modalCommentsContainer: document.getElementById('modal-comments-container'),
    modalComments: document.getElementById('modal-comments'),
    ratingIdTitle: document.getElementById('rating-id-title')
};

/**
 * Initialize the page
 */
document.addEventListener('DOMContentLoaded', function() {
    // Initialize date pickers
    initDatepickers();
    
    // Initialize event listeners
    initEventListeners();
    
    // Fetch ratings data
    fetchRatings();
});

/**
 * Initialize date picker elements
 */
function initDatepickers() {
    const options = {
        altInput: true,
        altFormat: "F j, Y",
        dateFormat: "Y-m-d",
        maxDate: new Date()
    };
    
    flatpickr(elements.startDateFilter, options);
    flatpickr(elements.endDateFilter, options);
}

/**
 * Initialize event listeners
 */
function initEventListeners() {
    // Filter form submission
    elements.ratingFilterForm.addEventListener('submit', function(e) {
        e.preventDefault();
        applyFilters();
    });
    
    // Clear filters button
    elements.clearFilters.addEventListener('click', function() {
        resetFilters();
    });
    
    // Modal close buttons
    elements.modalClose.addEventListener('click', closeModal);
    elements.modalCloseBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside of the content
    elements.ratingDetailsModal.addEventListener('click', function(e) {
        if (e.target === elements.ratingDetailsModal) {
            closeModal();
        }
    });
}

/**
 * Fetch ratings data from the API
 */
function fetchRatings() {
    // Show loading indicator
    showLoadingState();
    
    // Fetch data from the API
    Dashboard.api.get('/survey-feedback')
        .then(response => {
            allRatings = response.surveys || [];
            console.log('Fetched ratings:', allRatings);
            
            // Update statistics if stats are available
            if (response.statistics) {
                updateStatisticsFromResponse(response.statistics);
            } else {
                updateStatistics(allRatings);
            }
            
            applyFilters();
        })
        .catch(error => {
            console.error('Error fetching ratings:', error);
            showErrorState('Failed to load survey feedback. Please try again later.');
        });
}

/**
 * Update statistics from the API response
 * @param {Object} stats - The statistics object from the API
 */
function updateStatisticsFromResponse(stats) {
    elements.totalSurveys.textContent = stats.totalSurveys || 0;
    elements.positiveRatings.textContent = stats.positiveRatings || 0;
    elements.negativeRatings.textContent = stats.negativeRatings || 0;
    elements.satisfactionPercentage.textContent = stats.satisfactionPercentage || '0%';
    elements.uniqueCustomers.textContent = stats.uniqueCustomers || 0;
}

/**
 * Apply filters to the ratings data
 */
function applyFilters() {
    // Get filter values
    currentFilters = {
        rating: elements.ratingFilter.value,
        startDate: elements.startDateFilter.value,
        endDate: elements.endDateFilter.value,
        search: elements.searchFilter.value.toLowerCase()
    };
    
    // Filter the ratings
    filteredRatings = allRatings.filter(rating => {
        // Filter by rating type
        if (currentFilters.rating && rating.rating !== currentFilters.rating) {
            return false;
        }
        
        // Filter by date range
        const surveyDate = new Date(rating.surveyDate);
        if (currentFilters.startDate) {
            const startDate = new Date(currentFilters.startDate);
            if (surveyDate < startDate) {
                return false;
            }
        }
        
        if (currentFilters.endDate) {
            const endDate = new Date(currentFilters.endDate);
            endDate.setHours(23, 59, 59); // End of the day
            if (surveyDate > endDate) {
                return false;
            }
        }
        
        // Filter by search term
        if (currentFilters.search) {
            const searchTerm = currentFilters.search;
            const customerName = rating.customer.name.toLowerCase();
            const customerEmail = rating.customer.email.toLowerCase();
            const route = `${rating.flight.departureAirport} to ${rating.flight.arrivalAirport}`.toLowerCase();
            const comments = (rating.comments || '').toLowerCase();
            
            return customerName.includes(searchTerm) || 
                   customerEmail.includes(searchTerm) || 
                   route.includes(searchTerm) || 
                   comments.includes(searchTerm);
        }
        
        return true;
    });
    
    // Update the UI with the filtered results
    renderRatings(filteredRatings);
}

/**
 * Reset all filters
 */
function resetFilters() {
    // Reset form inputs
    elements.ratingFilter.value = '';
    elements.startDateFilter.value = '';
    elements.endDateFilter.value = '';
    elements.searchFilter.value = '';
    
    // Reset flatpickr instances
    const startDateFlatpickr = elements.startDateFilter._flatpickr;
    const endDateFlatpickr = elements.endDateFilter._flatpickr;
    if (startDateFlatpickr) startDateFlatpickr.clear();
    if (endDateFlatpickr) endDateFlatpickr.clear();
    
    // Apply filters (which will show all ratings)
    applyFilters();
}

/**
 * Render the ratings list
 * @param {Array} ratings - The ratings to display
 */
function renderRatings(ratings) {
    // Clear the current table
    elements.ratingsTableBody.innerHTML = '';
    
    // Hide loading indicator
    elements.loadingIndicator.style.display = 'none';
    
    // Show empty state or table based on results
    if (ratings.length === 0) {
        elements.ratingsTableCard.style.display = 'none';
        elements.emptyState.classList.remove('d-none');
    } else {
        elements.ratingsTableCard.style.display = 'block';
        elements.emptyState.classList.add('d-none');
        
        // Render each rating row
        ratings.forEach(rating => {
            const row = createRatingRow(rating);
            elements.ratingsTableBody.appendChild(row);
        });
        
        // Initialize feather icons
        feather.replace();
    }
}

/**
 * Create a table row for a rating
 * @param {Object} rating - The rating object
 * @returns {HTMLElement} - The table row element
 */
function createRatingRow(rating) {
    // Create row element
    const row = document.createElement('tr');
    
    // Format date
    const formattedDate = formatDate(rating.surveyDate);
    
    // Create cells
    const dateCell = document.createElement('td');
    dateCell.setAttribute('data-date', rating.surveyDate);
    dateCell.textContent = formattedDate;
    
    const ratingCell = document.createElement('td');
    ratingCell.setAttribute('data-rating', rating.rating);
    
    const ratingIcon = document.createElement('span');
    ratingIcon.className = `rating-icon rating-icon-${rating.rating === 'like' ? 'like' : 'dislike'}`;
    ratingIcon.innerHTML = rating.rating === 'like' 
        ? '<i data-feather="thumbs-up" style="width: 16px; height: 16px;"></i>' 
        : '<i data-feather="thumbs-down" style="width: 16px; height: 16px;"></i>';
    
    const ratingText = document.createElement('span');
    ratingText.textContent = rating.rating === 'like' ? 'Positive' : 'Negative';
    
    ratingCell.appendChild(ratingIcon);
    ratingCell.appendChild(ratingText);
    
    const customerCell = document.createElement('td');
    customerCell.textContent = rating.customer.name;
    
    const routeCell = document.createElement('td');
    routeCell.textContent = `${rating.flight.departureAirport} → ${rating.flight.arrivalAirport}`;
    
    const commentsCell = document.createElement('td');
    commentsCell.textContent = rating.comments ? 
        (rating.comments.length > 50 ? rating.comments.substring(0, 50) + '...' : rating.comments) : 
        'No comments';
    
    const actionsCell = document.createElement('td');
    
    const viewButton = document.createElement('button');
    viewButton.className = 'btn btn-sm btn-outline-primary';
    viewButton.innerHTML = '<i data-feather="eye" style="width: 14px; height: 14px;"></i> View';
    viewButton.addEventListener('click', () => openRatingDetails(rating.id));
    
    actionsCell.appendChild(viewButton);
    
    // Add cells to row
    row.appendChild(dateCell);
    row.appendChild(ratingCell);
    row.appendChild(customerCell);
    row.appendChild(routeCell);
    row.appendChild(commentsCell);
    row.appendChild(actionsCell);
    
    return row;
}

/**
 * Update the statistics section
 * @param {Array} ratings - The ratings data
 */
function updateStatistics(ratings) {
    if (!ratings || ratings.length === 0) {
        return;
    }
    
    // Calculate statistics
    const totalCount = ratings.length;
    const positiveCount = ratings.filter(r => r.rating === 'like').length;
    const negativeCount = ratings.filter(r => r.rating === 'dislike').length;
    const satisfactionRate = Math.round((positiveCount / totalCount) * 100);
    
    // Count unique customers
    const uniqueCustomerIds = new Set(ratings.map(r => r.customer.id));
    const uniqueCount = uniqueCustomerIds.size;
    
    // Update the UI
    elements.totalSurveys.textContent = totalCount;
    elements.positiveRatings.textContent = positiveCount;
    elements.negativeRatings.textContent = negativeCount;
    elements.satisfactionPercentage.textContent = `${satisfactionRate}%`;
    elements.uniqueCustomers.textContent = uniqueCount;
}

/**
 * Open the rating details modal
 * @param {string} ratingId - The ID of the rating to display
 */
function openRatingDetails(ratingId) {
    // Show modal
    elements.ratingDetailsModal.style.display = 'flex';
    
    // Show loading state
    elements.modalLoading.style.display = 'block';
    elements.modalContent.classList.add('d-none');
    
    // Set modal title
    elements.ratingIdTitle.textContent = `Survey Feedback #${ratingId.substring(0, 8)}`;
    
    // Find the rating in our data
    const rating = allRatings.find(r => r.id === ratingId);
    
    if (rating) {
        // Populate modal with data
        populateRatingModal(rating);
    } else {
        // Fetch the specific rating if not found in our data
        Dashboard.api.get(`/survey-feedback/${ratingId}`)
            .then(response => {
                populateRatingModal(response);
            })
            .catch(error => {
                console.error('Error fetching rating details:', error);
                elements.modalLoading.style.display = 'none';
                elements.modalContent.classList.remove('d-none');
                elements.modalComments.textContent = 'Error loading survey details. Please try again.';
            });
    }
}

/**
 * Populate the rating details modal with data
 * @param {Object} rating - The rating object
 */
function populateRatingModal(rating) {
    // Hide loading, show content
    elements.modalLoading.style.display = 'none';
    elements.modalContent.classList.remove('d-none');
    
    // Set rating badge
    elements.modalRating.textContent = rating.rating === 'like' ? 'Positive' : 'Negative';
    elements.modalRating.className = rating.rating === 'like' 
        ? 'rating-badge rating-badge-like' 
        : 'rating-badge rating-badge-dislike';
    
    // Set flight information
    elements.modalFromAirport.textContent = rating.flight.departureAirport;
    elements.modalToAirport.textContent = rating.flight.arrivalAirport;
    elements.modalFlightNumber.textContent = rating.flight.flightNumber || '-';
    elements.modalDepartureTime.textContent = formatDateTime(rating.flight.departureTime) || '-';
    elements.modalArrivalTime.textContent = formatDateTime(rating.flight.arrivalTime) || '-';
    elements.modalAircraft.textContent = rating.flight.aircraft || '-';
    elements.modalFlightStatus.textContent = rating.flight.status || '-';
    elements.modalSurveyDate.textContent = formatDateTime(rating.surveyDate) || '-';
    
    // Set customer information
    elements.modalCustomerName.textContent = rating.customer.name || '-';
    elements.modalCustomerEmail.textContent = rating.customer.email || '-';
    elements.modalCustomerPhone.textContent = rating.customer.phone || '-';
    elements.modalEmailVerified.textContent = rating.customer.emailVerified ? 'Yes' : 'No';
    elements.modalAccountCreated.textContent = formatDate(rating.customer.accountCreated) || '-';
    elements.modalNationality.textContent = rating.customer.nationality || '-';
    
    // Set comments
    if (rating.comments) {
        elements.modalComments.textContent = rating.comments;
        elements.modalCommentsContainer.style.display = 'block';
    } else {
        elements.modalComments.textContent = 'No comments provided';
        elements.modalCommentsContainer.style.display = 'block';
    }
    
    // Initialize feather icons inside the modal
    feather.replace();
}

/**
 * Close the rating details modal
 */
function closeModal() {
    elements.ratingDetailsModal.style.display = 'none';
}

/**
 * Show loading state
 */
function showLoadingState() {
    elements.loadingIndicator.style.display = 'block';
    elements.ratingsTableCard.style.display = 'none';
    elements.emptyState.classList.add('d-none');
}

/**
 * Show error state
 * @param {string} message - The error message to display
 */
function showErrorState(message) {
    elements.loadingIndicator.style.display = 'none';
    elements.ratingsTableCard.style.display = 'none';
    elements.emptyState.classList.remove('d-none');
    
    const errorHeading = elements.emptyState.querySelector('h3');
    const errorText = elements.emptyState.querySelector('p');
    
    if (errorHeading) errorHeading.textContent = 'Error Loading Data';
    if (errorText) errorText.textContent = message;
}

/**
 * Format a date string to a readable format
 * @param {string} dateString - The date string to format
 * @returns {string} - The formatted date
 */
function formatDate(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(date);
}

/**
 * Format a date string to a readable date and time format
 * @param {string} dateString - The date string to format
 * @returns {string} - The formatted date and time
 */
function formatDateTime(dateString) {
    if (!dateString) return '-';
    
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(date);
} 