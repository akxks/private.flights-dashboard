/**
 * Private Flights - Operator Dashboard
 * Flight Listings Management JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // References to DOM elements
    const loadingIndicator = document.getElementById('loading-indicator');
    const listingsTableCard = document.getElementById('listings-table-card');
    const listingsTableBody = document.getElementById('listings-table-body');
    const emptyState = document.getElementById('empty-state');
    const filterForm = document.getElementById('listing-filter-form');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const listingDetailsModal = document.getElementById('listing-details-modal');
    const modalClose = document.getElementById('modal-close');
    const modalCloseBtn = document.getElementById('modal-close-btn');
    const removeListingBtn = document.getElementById('remove-listing-btn');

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
        flightType: 'all',
        startDate: '',
        endDate: '',
        searchTerm: ''
    };

    // Current listing being viewed in modal
    let currentListing = null;

    // Load listings on page load
    loadListings();

    // Filter form submit event
    filterForm.addEventListener('submit', function (e) {
        e.preventDefault();

        // Update filter state
        filterState.flightType = document.getElementById('flight-type-filter').value;
        filterState.startDate = document.getElementById('start-date-filter').value;
        filterState.endDate = document.getElementById('end-date-filter').value;
        filterState.searchTerm = document.getElementById('search-filter').value;

        // Reload listings with filters
        loadListings(filterState);
    });

    // Clear filters button
    clearFiltersBtn.addEventListener('click', function () {
        document.getElementById('flight-type-filter').value = 'all';
        document.getElementById('start-date-filter').value = '';
        document.getElementById('end-date-filter').value = '';
        document.getElementById('search-filter').value = '';

        filterState = {
            flightType: 'all',
            startDate: '',
            endDate: '',
            searchTerm: ''
        };

        loadListings();
    });

    // Close modal buttons
    modalClose.addEventListener('click', closeModal);
    modalCloseBtn.addEventListener('click', closeModal);

    // Close modal when clicking outside
    listingDetailsModal.addEventListener('click', function (e) {
        if (e.target === listingDetailsModal) {
            closeModal();
        }
    });

    // Remove listing button
    removeListingBtn.addEventListener('click', function() {
        if (currentListing) {
            confirmRemoveListing(currentListing);
        }
    });

    // Load listings from API
    async function loadListings(filters = {}) {
        try {
            // Show loading state
            loadingIndicator.classList.remove('d-none');
            listingsTableCard.classList.add('d-none');
            emptyState.classList.add('d-none');

            // Call API to get listings
            const response = await ApiService.flights.getFlightListings({
                flightType: filters.flightType || 'all',
                startDate: filters.startDate || '',
                endDate: filters.endDate || '',
                searchTerm: filters.searchTerm || ''
            });

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Update statistics
            updateListingStats(response);

            // Check if there are listings
            if (response.flights && response.flights.length > 0) {
                // Display listings
                displayListings(response.flights);
                listingsTableCard.classList.remove('d-none');
            } else {
                // Show empty state
                listingsTableCard.classList.add('d-none');
                emptyState.classList.remove('d-none');
            }
        } catch (error) {
            console.error('Error loading listings:', error);
            loadingIndicator.classList.add('d-none');
            Dashboard.showNotification('Failed to load listings: ' + error.message, 'error');
            listingsTableCard.classList.add('d-none');
            emptyState.classList.remove('d-none');
        }
    }

    // Display listings in table
    function displayListings(listings) {
        // Clear table
        listingsTableBody.innerHTML = '';

        // Add listing rows
        listings.forEach(listing => {
            const row = document.createElement('tr');

            // Format dates
            const departureDate = Dashboard.formatDate(listing.departure_time, true);
            const createdDate = listing.created_at ? Dashboard.formatDate(listing.created_at) : 'N/A';

            // Get flight type display
            const flightTypeDisplay = listing.flight_type === 'empty_leg' ? 'Empty Leg' : 'Custom Flight';
            const flightTypeClass = listing.flight_type === 'empty_leg' ? 'flight-type-empty-leg' : 'flight-type-custom-flight';

            // Get status display
            const statusDisplay = listing.status_display || listing.status;
            const statusClass = getStatusClass(listing.status);

            // Determine route based on flight type
            const fromAirport = listing.departure_airport || listing.from_iata;
            const toAirport = listing.arrival_airport || listing.to_iata;
            
            // Check if aircraft image exists
            let aircraftDisplay = listing.aircraft_name || listing.manufacturer;
            if (listing.exterior_image) {
                aircraftDisplay = `
                    <div class="aircraft-display">
                        <img src="${listing.exterior_image}" alt="${listing.aircraft_name}" class="aircraft-thumbnail" onerror="this.style.display='none'">
                        <span>${listing.aircraft_name || listing.manufacturer}</span>
                    </div>
                `;
            }

            row.innerHTML = `
                <td>${listing.flight_id}</td>
                <td><span class="flight-type-badge ${flightTypeClass}">${flightTypeDisplay}</span></td>
                <td>${fromAirport} → ${toAirport}</td>
                <td>${departureDate}</td>
                <td>${aircraftDisplay}</td>
                <td>${Dashboard.formatCurrency(listing.price)}</td>
                <td><span class="status-badge ${statusClass}">${statusDisplay}</span></td>
                <td>${createdDate}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary view-listing-btn" data-id="${listing.flight_id}">
                        View
                    </button>
                </td>
            `;

            // Add row to table
            listingsTableBody.appendChild(row);

            // Add event listener to view button
            const viewBtn = row.querySelector('.view-listing-btn');
            viewBtn.addEventListener('click', () => showListingDetails(listing));
        });

        // Replace feather icons
        feather.replace();
    }

    // Helper function to get status class
    function getStatusClass(status) {
        switch (status) {
            case 'pending_confirmation':
                return 'status-pending';
            case 'booked':
                return 'status-booked';
            case 'ongoing':
                return 'status-ongoing';
            case 'completed':
                return 'status-completed';
            case 'canceled':
                return 'status-canceled';
            case 'available':
                return 'status-available';
            default:
                return 'status-default';
        }
    }

    // Update listing statistics
    function updateListingStats(data) {
        document.getElementById('total-listings').textContent = data.totalCount || 0;
        document.getElementById('empty-leg-listings').textContent = data.emptyLegCount || 0;
        document.getElementById('custom-flight-listings').textContent = data.customFlightCount || 0;

        // Calculate upcoming departures (flights in the next 7 days)
        let upcomingDepartures = 0;
        let potentialRevenue = 0;

        if (data.flights && data.flights.length > 0) {
            const now = new Date();
            const sevenDaysFromNow = new Date();
            sevenDaysFromNow.setDate(now.getDate() + 7);

            data.flights.forEach(flight => {
                const departureDate = new Date(flight.departure_time);
                
                // Add to revenue total
                potentialRevenue += parseFloat(flight.price) || 0;
                
                // Check if within 7 days
                if (departureDate >= now && departureDate <= sevenDaysFromNow) {
                    upcomingDepartures++;
                }
            });
        }

        document.getElementById('upcoming-departures').textContent = upcomingDepartures;
        document.getElementById('potential-revenue').textContent = Dashboard.formatCurrency(potentialRevenue);
    }

    // Show listing details modal
    function showListingDetails(listing) {
        // Store current listing
        currentListing = listing;

        // Show modal
        listingDetailsModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';

        // Set listing ID in title
        document.getElementById('listing-id-title').textContent = `Flight #${listing.flight_id}`;

        // Show loading and hide content
        document.getElementById('modal-loading').classList.remove('d-none');
        document.getElementById('modal-content').classList.add('d-none');

        // Set flight type badge
        const flightTypeEl = document.getElementById('modal-flight-type');
        const flightTypeContainerEl = document.getElementById('modal-flight-type-container');
        
        if (listing.flight_type === 'empty_leg') {
            flightTypeEl.textContent = 'Empty Leg';
            flightTypeEl.className = 'flight-type-badge flight-type-empty-leg';
        } else {
            flightTypeEl.textContent = 'Custom Flight';
            flightTypeEl.className = 'flight-type-badge flight-type-custom-flight';
        }

        // Fill in all the details
        // Route information
        const fromAirport = listing.departure_airport || listing.from_iata;
        const toAirport = listing.arrival_airport || listing.to_iata;
        
        document.getElementById('modal-from-airport').textContent = fromAirport;
        document.getElementById('modal-to-airport').textContent = toAirport;
        document.getElementById('modal-flight-number').textContent = listing.flight_number || 'N/A';
        document.getElementById('modal-departure-time').textContent = Dashboard.formatDate(listing.departure_time, true);
        document.getElementById('modal-arrival-time').textContent = Dashboard.formatDate(listing.arrival_time, true);
        document.getElementById('modal-flight-time').textContent = listing.flight_time_display || `${Math.floor((listing.flight_time || 0) / 60)}h ${(listing.flight_time || 0) % 60}m`;
        document.getElementById('modal-distance').textContent = listing.distance ? `${listing.distance} nm` : 'N/A';
        document.getElementById('modal-passenger-count').textContent = listing.passenger_count || listing.pax || 'N/A';
        document.getElementById('modal-status').textContent = listing.status || 'Pending Confirmation';
        document.getElementById('modal-created-at').textContent = listing.created_at ? Dashboard.formatDate(listing.created_at) : 'N/A';

        // Aircraft information
        document.getElementById('modal-aircraft-name').textContent = listing.aircraft_name || 'N/A';
        document.getElementById('modal-manufacturer').textContent = listing.manufacturer || 'N/A';
        document.getElementById('modal-aircraft-type').textContent = listing.aircraft_type || 'N/A';
        document.getElementById('modal-equipment').textContent = listing.equipment || 'Standard';
        document.getElementById('modal-price').textContent = Dashboard.formatCurrency(listing.price);
        document.getElementById('modal-availability-status').textContent = listing.availability_status || 'Available';
        document.getElementById('modal-special-requirements').textContent = listing.special_requirements || 'None';

        // Aircraft images
        const exteriorImageEl = document.getElementById('modal-exterior-image');
        const interiorImageEl = document.getElementById('modal-interior-image');
        const imagesContainer = document.querySelector('.modal-aircraft-images');
        
        // Set default placeholder in case images are missing
        const placeholderImage = 'assets/img/placeholder.webp';
        
        // Handle exterior image
        if (listing.exterior_image) {
            exteriorImageEl.style.backgroundImage = `url(${listing.exterior_image})`;
            exteriorImageEl.style.display = 'block';
            // Add label to identify the image
            exteriorImageEl.innerHTML = '<div class="image-label">Exterior</div>';
        } else {
            // Use placeholder instead of hiding
            exteriorImageEl.style.backgroundImage = `url(${placeholderImage})`;
            exteriorImageEl.style.display = 'block';
            exteriorImageEl.innerHTML = '<div class="image-label">Exterior (Not Available)</div>';
        }
        
        // Handle interior image
        if (listing.interior_image) {
            interiorImageEl.style.backgroundImage = `url(${listing.interior_image})`;
            interiorImageEl.style.display = 'block';
            // Add label to identify the image
            interiorImageEl.innerHTML = '<div class="image-label">Interior</div>';
        } else {
            // Use placeholder instead of hiding
            interiorImageEl.style.backgroundImage = `url(${placeholderImage})`;
            interiorImageEl.style.display = 'block';
            interiorImageEl.innerHTML = '<div class="image-label">Interior (Not Available)</div>';
        }
        
        // Always show the images container
        imagesContainer.style.display = 'flex';

        // Show content and hide loading
        document.getElementById('modal-loading').classList.add('d-none');
        document.getElementById('modal-content').classList.remove('d-none');

        // Replace feather icons
        feather.replace();
    }

    // Confirm removal of listing
    function confirmRemoveListing(listing) {
        if (confirm(`Are you sure you want to remove the listing for flight #${listing.flight_id}?`)) {
            removeListing(listing);
        }
    }

    // Remove listing
    async function removeListing(listing) {
        try {
            // Show loading notification
            Dashboard.showNotification('Removing listing...', 'info');

            // Call API to remove the listing
            await Dashboard.api.delete(`/flights/${listing.flight_type}/${listing.flight_id}`);
            
            // Close modal
            closeModal();

            // Show success notification
            Dashboard.showNotification('Listing removed successfully', 'success');

            // Reload listings
            loadListings(filterState);
        } catch (error) {
            console.error('Error removing listing:', error);
            Dashboard.showNotification('Failed to remove listing: ' + error.message, 'error');
        }
    }

    // Close listing details modal
    function closeModal() {
        listingDetailsModal.style.display = 'none';
        document.body.style.overflow = '';
        currentListing = null;
    }
}); 
