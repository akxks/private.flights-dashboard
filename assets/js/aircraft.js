/**
 * Private Flights - Operator Dashboard
 * Aircraft Management JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // Helper function to capitalize the first letter of a string
    function capitalizeFirstLetter(string) {
        if (!string) return '';
        return string.charAt(0).toUpperCase() + string.slice(1);
    }

    // References to DOM elements
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');
    
    // Fleet tab elements
    const aircraftContainer = document.getElementById('aircraft-container');
    const loadingIndicator = document.getElementById('loading-indicator');
    const emptyState = document.getElementById('empty-state');
    const typeFilter = document.getElementById('aircraft-type');
    const weightFilter = document.getElementById('aircraft-weight');
    const passengerFilter = document.getElementById('aircraft-passengers');
    const searchFilter = document.getElementById('aircraft-search');
    const resetFiltersBtn = document.getElementById('reset-filters');
    const clearFiltersBtn = document.getElementById('clear-filters');
    const showCatalogBtn = document.getElementById('show-catalog-btn');
    
    // Fleet stats elements
    const totalAircraftEl = document.getElementById('total-aircraft');
    const totalCapacityEl = document.getElementById('total-capacity');
    const avgCapacityEl = document.getElementById('avg-capacity');
    const fleetOverviewEl = document.getElementById('fleet-overview');
    
    // Catalog tab elements
    const catalogContainer = document.getElementById('catalog-container');
    const catalogLoadingIndicator = document.getElementById('catalog-loading-indicator');
    const catalogEmptyState = document.getElementById('catalog-empty-state');
    const catalogAircraftTypeFilter = document.getElementById('catalog-aircraft-type');
    const catalogJetTypeFilter = document.getElementById('catalog-jet-type');
    const catalogCategoryFilter = document.getElementById('catalog-category');
    const catalogPassengersMinFilter = document.getElementById('catalog-passengers-min');
    const catalogPassengersMaxFilter = document.getElementById('catalog-passengers-max');
    const catalogSearchFilter = document.getElementById('catalog-search');
    const catalogResetFiltersBtn = document.getElementById('catalog-reset-filters');
    const catalogClearFiltersBtn = document.getElementById('catalog-clear-filters');
    const catalogSortByFilter = document.getElementById('catalog-sort-by');
    const catalogSortOrderFilter = document.getElementById('catalog-sort-order');
    
    // Modal elements
    const detailModal = document.getElementById('aircraft-detail-modal');
    const modalCloseBtn = document.getElementById('modal-close');
    const modalCloseBtnFooter = document.getElementById('modal-close-btn');
    
    // Catalog modal elements
    const catalogDetailModal = document.getElementById('catalog-detail-modal');
    const catalogModalCloseBtn = document.getElementById('catalog-modal-close');
    const catalogModalCloseBtnFooter = document.getElementById('catalog-modal-close-btn');
    const addToFleetBtn = document.getElementById('add-to-fleet-btn');

    // Set operator name from localStorage if available
    const operatorInfo = JSON.parse(localStorage.getItem('operator_info') || '{}');
    if (operatorInfo.name) {
        document.getElementById('operator-name').textContent = operatorInfo.name;
    }

    // Weight class order for sorting
    const weightClassOrder = {
        'vlj': 1,
        'light': 2,
        'superlight': 3,
        'midsize': 4,
        'supermid': 5,
        'large': 6,
        'heavy': 7,
        'ultralongrange': 8,
        'vip': 9
    };

    // Current filter state for fleet
    let filterState = {
        type: '',
        weight: '',
        passengers: '',
        searchTerm: ''
    };

    // Current filter state for catalog
    let catalogFilterState = {
        aircraft_type: '',
        type: '',
        jet_type: '',
        passenger_min: '',
        passenger_max: '',
        searchTerm: '',
        sortBy: 'manufacturer',
        sortOrder: 'asc'
    };

    // All aircraft data
    let allAircraft = [];
    let allCatalogAircraft = [];
    
    // Current aircraft info ID for adding to fleet
    let currentAircraftInfoId = null;

    // Load aircraft on page load
    loadAircraft();

    // Tab navigation
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');
            
            // Remove active class from all buttons and contents
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to current button and content
            button.classList.add('active');
            document.getElementById(tabId).classList.add('active');
            
            // Load catalog data if switching to catalog tab
            if (tabId === 'catalog-tab' && allCatalogAircraft.length === 0) {
                loadAircraftCatalog();
            }
        });
    });

    // Filter change event listeners for fleet
    typeFilter.addEventListener('change', applyFilters);
    weightFilter.addEventListener('change', applyFilters);
    passengerFilter.addEventListener('change', applyFilters);
    searchFilter.addEventListener('input', Dashboard.debounce(applyFilters, 300));
    resetFiltersBtn.addEventListener('click', resetFilters);
    clearFiltersBtn.addEventListener('click', resetFilters);
    
    // Filter change event listeners for catalog
    catalogAircraftTypeFilter.addEventListener('change', applyCatalogFilters);
    catalogJetTypeFilter.addEventListener('change', applyCatalogFilters);
    catalogCategoryFilter.addEventListener('change', applyCatalogFilters);
    catalogPassengersMinFilter.addEventListener('input', Dashboard.debounce(applyCatalogFilters, 300));
    catalogPassengersMaxFilter.addEventListener('input', Dashboard.debounce(applyCatalogFilters, 300));
    catalogSearchFilter.addEventListener('input', Dashboard.debounce(applyCatalogFilters, 300));
    catalogSortByFilter.addEventListener('change', applyCatalogFilters);
    catalogSortOrderFilter.addEventListener('change', applyCatalogFilters);
    catalogResetFiltersBtn.addEventListener('click', resetCatalogFilters);
    catalogClearFiltersBtn.addEventListener('click', resetCatalogFilters);

    // Show catalog button click
    showCatalogBtn.addEventListener('click', () => {
        tabButtons.forEach(btn => btn.classList.remove('active'));
        tabContents.forEach(content => content.classList.remove('active'));
        
        const catalogTabBtn = document.querySelector('[data-tab="catalog-tab"]');
        catalogTabBtn.classList.add('active');
        document.getElementById('catalog-tab').classList.add('active');
        
        if (allCatalogAircraft.length === 0) {
            loadAircraftCatalog();
        }
    });

    // Close modal listeners
    modalCloseBtn.addEventListener('click', closeDetailModal);
    modalCloseBtnFooter.addEventListener('click', closeDetailModal);
    
    // Close catalog modal listeners
    catalogModalCloseBtn.addEventListener('click', closeCatalogDetailModal);
    catalogModalCloseBtnFooter.addEventListener('click', closeCatalogDetailModal);
    
    // Add to fleet button listener
    addToFleetBtn.addEventListener('click', addAircraftToFleet);

    // Close modal when clicking outside
    detailModal.addEventListener('click', function (e) {
        if (e.target === detailModal) {
            closeDetailModal();
        }
    });
    
    // Close catalog modal when clicking outside
    catalogDetailModal.addEventListener('click', function (e) {
        if (e.target === catalogDetailModal) {
            closeCatalogDetailModal();
        }
    });

    // Load aircraft from API
    async function loadAircraft(filters = {}) {
        try {
            // Show loading state
            loadingIndicator.classList.remove('d-none');
            aircraftContainer.innerHTML = '';
            emptyState.classList.add('d-none');

            // Call API to get aircraft
            const response = await ApiService.aircraft.getAllAircraft(filters);
            
            // Save all aircraft data for filtering
            allAircraft = response.aircraft || [];

            // Sort aircraft by weight class
            allAircraft.sort((a, b) => {
                // Use the weight class order for sorting
                const orderA = weightClassOrder[a.weight?.toLowerCase()] || 999;
                const orderB = weightClassOrder[b.weight?.toLowerCase()] || 999;
                return orderA - orderB;
            });
            
            // Update fleet statistics
            updateFleetStats(allAircraft);

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Check if there are aircraft
            if (allAircraft.length > 0) {
                // Remove loading placeholder
                aircraftContainer.innerHTML = '';

                // Display aircraft
                displayAircraft(allAircraft);
            } else {
                // Show empty state
                emptyState.classList.remove('d-none');
            }
        } catch (error) {
            console.error('Error loading aircraft:', error);

            // Hide loading state
            loadingIndicator.classList.add('d-none');

            // Show error notification
            Dashboard.showNotification('Failed to load aircraft: ' + error.message, 'error');

            // Show empty state
            emptyState.classList.remove('d-none');
        }
    }
    
    // Load aircraft catalog from API
    async function loadAircraftCatalog(filters = {}) {
        try {
            // Show loading state
            catalogLoadingIndicator.classList.remove('d-none');
            catalogContainer.innerHTML = '';
            catalogEmptyState.classList.add('d-none');

            // Call API to get aircraft catalog
            const response = await ApiService.aircraft.getAircraftCatalog(filters);
            
            // Save all catalog aircraft data for filtering
            allCatalogAircraft = response.aircraft || [];
            
            // Populate filter dropdowns with options from API or defaults
            populateCatalogFilterDropdowns(response.filters || {});
            
            // Update sort selectors if sorting info is available
            if (response.sorting) {
                updateSortingOptions(response.sorting);
            }

            // Hide loading state
            catalogLoadingIndicator.classList.add('d-none');

            // Check if there are aircraft in the catalog
            if (allCatalogAircraft.length > 0) {
                // Remove loading placeholder
                catalogContainer.innerHTML = '';

                // Display catalog aircraft
                displayCatalogAircraft(allCatalogAircraft);
            } else {
                // Show empty state
                catalogEmptyState.classList.remove('d-none');
            }
        } catch (error) {
            console.error('Error loading aircraft catalog:', error);

            // Hide loading state
            catalogLoadingIndicator.classList.add('d-none');

            // Show error notification
            Dashboard.showNotification('Failed to load aircraft catalog: ' + error.message, 'error');

            // Show empty state
            catalogEmptyState.classList.remove('d-none');
            
            // Still ensure dropdowns are populated even if API call fails
            populateCatalogFilterDropdowns({});
        }
    }
    
    // Populate catalog filter dropdowns with options from API
    function populateCatalogFilterDropdowns(filters) {
        if (filters.aircraftTypes && filters.aircraftTypes.length > 0) {
            populateFilterDropdown(catalogAircraftTypeFilter, filters.aircraftTypes);
        }
        
        if (filters.categories && filters.categories.length > 0) {
            populateFilterDropdown(catalogCategoryFilter, filters.categories);
        }
        
        // Add jet type options if provided by API, otherwise use predefined list
        if (filters.jetTypes && filters.jetTypes.length > 0) {
            populateFilterDropdown(catalogJetTypeFilter, filters.jetTypes);
        } else {
            // Predefined list of jet types
            const jetTypes = [
                'turbofan',
                'turboprop',
                'electric',
                'hybrid',
                'piston',
                'ramjet',
                'scramjet',
                'rocket',
                'propfan',
                'tiltorotor'
            ];
            populateFilterDropdown(catalogJetTypeFilter, jetTypes);
        }
    }
    
    // Helper function to populate a dropdown with options
    function populateFilterDropdown(dropdown, options) {
        // Keep the first empty option
        const firstOption = dropdown.options[0];
        dropdown.innerHTML = '';
        dropdown.appendChild(firstOption);
        
        // Add options
        options.forEach(option => {
            if (option) { // Only add non-empty options
                const optEl = document.createElement('option');
                optEl.value = option;
                optEl.textContent = capitalizeFirstLetter(option);
                dropdown.appendChild(optEl);
            }
        });
    }
    
    // Update fleet statistics
    function updateFleetStats(aircraft) {
        // Calculate basic stats
        const totalAircraft = aircraft.length;
        let totalCapacity = 0;
        let avgCapacity = 0;
        
        // Count aircraft by type
        const typeCount = {};
        const weightCount = {};
        
        aircraft.forEach(a => {
            // Sum passenger capacity
            const passengerCapacity = parseInt(a.passenger_capacity) || 0;
            totalCapacity += passengerCapacity;
            
            // Count by type
            const type = a.type || 'unknown';
            typeCount[type] = (typeCount[type] || 0) + 1;
            
            // Count by weight class
            const weight = a.weight || 'unknown';
            weightCount[weight] = (weightCount[weight] || 0) + 1;
        });
        
        // Calculate average capacity
        avgCapacity = totalAircraft > 0 ? Math.round(totalCapacity / totalAircraft) : 0;
        
        // Update DOM elements
        totalAircraftEl.textContent = totalAircraft;
        totalCapacityEl.textContent = totalCapacity;
        avgCapacityEl.textContent = avgCapacity;
        
        // Update fleet overview
        fleetOverviewEl.innerHTML = '';
        
        // Add aircraft types to overview
        Object.keys(typeCount).forEach(type => {
            const count = typeCount[type];
            const typeDisplay = capitalizeFirstLetter(type || 'Unknown');
            
            const categoryEl = document.createElement('div');
            categoryEl.className = 'fleet-category';
            categoryEl.innerHTML = `
                <div class="fleet-category-icon">
                    <i data-feather="${getAircraftTypeIcon(type)}" style="width: 32px; height: 32px;"></i>
                </div>
                <div class="fleet-category-name">${typeDisplay === 'Plane' ? 'Total Planes' : `${typeDisplay} Aircraft`}</div>
                <div class="fleet-category-count">${count}</div>
            `;
            
            fleetOverviewEl.appendChild(categoryEl);
        });
        
        // Add weight classes to overview
        Object.keys(weightCount).forEach(weight => {
            const count = weightCount[weight];
            const weightDisplay = formatWeightClass(weight);
            
            const categoryEl = document.createElement('div');
            categoryEl.className = 'fleet-category';
            categoryEl.innerHTML = `
                <div class="fleet-category-icon">
                    <i data-feather="box" style="width: 32px; height: 32px;"></i>
                </div>
                <div class="fleet-category-name">${weightDisplay}</div>
                <div class="fleet-category-count">${count}</div>
            `;
            
            fleetOverviewEl.appendChild(categoryEl);
        });
        
        // Re-initialize feather icons
        feather.replace();
    }
    
    // Get icon for aircraft type
    function getAircraftTypeIcon(type) {
        switch (type?.toLowerCase()) {
            case 'plane':
                return 'plane';
            case 'helicopter':
                return 'wind';
            case 'evtol':
                return 'zap';
            default:
                return 'airplay';
        }
    }

    // Format weight class for display
    function formatWeightClass(weight) {
        if (!weight) return 'N/A';
        
        const weightLower = weight.toLowerCase();
        switch (weightLower) {
            case 'vlj': return 'VLJ (Very Light Jet)';
            case 'light': return 'Light';
            case 'superlight': return 'Super Light';
            case 'midsize': return 'Midsize';
            case 'supermid': return 'Super Midsize';
            case 'large': return 'Large';
            case 'heavy': return 'Heavy';
            case 'ultralongrange': return 'Ultra Long Range';
            case 'vip': return 'VIP Airliner';
            default: return weight;
        }
    }

    // Format range value with units
    function formatRange(range) {
        if (!range) return 'N/A';
        if (range === 'N/A' || range === '0') return 'N/A';
        
        // Make sure the range is a number
        const rangeValue = parseFloat(range);
        if (isNaN(rangeValue) || rangeValue <= 0) return 'N/A';
        
        return `${rangeValue} nm`;
    }

    // Function to create an aircraft card element
    function createAircraftCard(aircraft) {
        const card = document.createElement('div');
        card.className = 'col-sm-6 col-md-4 col-lg-3 mb-4';
        
        // Use exterior image from API if available, otherwise use placeholder
        const aircraftImage = aircraft.exterior_image || 'assets/img/placeholder.webp';
        
        // Format the range properly
        const rangeDisplay = formatRange(aircraft.range);
        
        // Get the correct aircraft ID (check for both possible property names)
        const aircraftId = aircraft.id || aircraft.aircraft_id;
        
        // Only show range if it's not N/A
        const rangeHtml = rangeDisplay !== 'N/A' ? `
            <li>
                <span>Range</span>
                <span><strong>${rangeDisplay}</strong></span>
            </li>` : '';
        
        card.innerHTML = `
            <div class="card aircraft-card">
                <div class="aircraft-image">
                    <img src="${aircraftImage}" alt="${aircraft.manufacturer} ${aircraft.jet_name}" 
                         onerror="this.src='assets/img/placeholder.webp'" 
                         loading="lazy" class="lazy-image">
                    <div class="image-skeleton"></div>
                    <div class="aircraft-type-badge">
                        ${capitalizeFirstLetter(aircraft.type || 'Aircraft')}
                    </div>
                </div>
                <div class="aircraft-details">
                    <h3 class="aircraft-title">${aircraft.manufacturer} ${aircraft.jet_name}</h3>
                    <ul class="list-unstyled aircraft-specs">
                        <li>
                            <span>Passenger Capacity</span>
                            <span><strong>${aircraft.passenger_capacity || 'N/A'}</strong></span>
                        </li>
                        <li>
                            <span>Weight Class</span>
                            <span><strong>${formatWeightClass(aircraft.weight)}</strong></span>
                        </li>
                        <li>
                            <span>Cruising Speed</span>
                            <span><strong>${aircraft.cruising_speed ? aircraft.cruising_speed + ' kts' : 'N/A'}</strong></span>
                        </li>
                        ${rangeHtml}
                    </ul>
                    <div class="aircraft-footer">
                        <button class="btn btn-sm btn-danger remove-aircraft-btn w-100" data-id="${aircraftId}">
                            <i data-feather="trash-2"></i>
                            Remove
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Add click event for remove button
        const removeBtn = card.querySelector('.remove-aircraft-btn');
        if (removeBtn) {
            removeBtn.addEventListener('click', () => {
                confirmRemoveAircraft(aircraft);
            });
        }
        
        // Return the card element
        return card;
    }

    // Display aircraft cards
    function displayAircraft(aircraftList) {
        aircraftContainer.innerHTML = '';

        if (aircraftList.length === 0) {
            showEmptyState(true);
            return;
        }

        showEmptyState(false);

        aircraftList.forEach(aircraft => {
            const cardElement = createAircraftCard(aircraft);
            aircraftContainer.appendChild(cardElement);
        });

        // Re-initialize feather icons
        feather.replace();
    }
    
    // Display catalog aircraft cards
    function displayCatalogAircraft(aircraftList) {
        catalogContainer.innerHTML = '';

        // Add count indicator
        const countElement = document.createElement('div');
        countElement.className = 'catalog-count-indicator mb-3';
        countElement.innerHTML = `<strong>${aircraftList.length}</strong> aircraft found`;
        catalogContainer.appendChild(countElement);

        if (aircraftList.length === 0) {
            catalogEmptyState.classList.remove('d-none');
            return;
        }

        catalogEmptyState.classList.add('d-none');

        aircraftList.forEach(aircraft => {
            const cardElement = createCatalogAircraftCard(aircraft);
            catalogContainer.appendChild(cardElement);
        });

        // Re-initialize feather icons
        feather.replace();
    }

    // Apply filters to aircraft list
    function applyFilters() {
        // Update filter state
        filterState.type = typeFilter.value;
        filterState.weight = weightFilter.value;
        filterState.passengers = passengerFilter.value;
        filterState.searchTerm = searchFilter.value.trim().toLowerCase();

        // Filter aircraft
        const filteredAircraft = allAircraft.filter(aircraft => {
            // Type filter
            if (filterState.type && aircraft.type !== filterState.type) {
                return false;
            }

            // Weight filter
            if (filterState.weight && aircraft.weight?.toLowerCase() !== filterState.weight) {
                return false;
            }

            // Passenger filter
            if (filterState.passengers) {
                const passengerCount = parseInt(aircraft.passenger_capacity) || 0;
                
                if (filterState.passengers === '1-4') {
                    if (passengerCount < 1 || passengerCount > 4) return false;
                } else if (filterState.passengers === '5-8') {
                    if (passengerCount < 5 || passengerCount > 8) return false;
                } else if (filterState.passengers === '9-12') {
                    if (passengerCount < 9 || passengerCount > 12) return false;
                } else if (filterState.passengers === '13-16') {
                    if (passengerCount < 13 || passengerCount > 16) return false;
                } else if (filterState.passengers === '17+') {
                    if (passengerCount < 17) return false;
                }
            }

            // Search filter
            if (filterState.searchTerm) {
                const searchFields = [
                    aircraft.manufacturer?.toLowerCase() || '',
                    aircraft.jet_name?.toLowerCase() || '',
                    `${aircraft.manufacturer || ''} ${aircraft.jet_name || ''}`.toLowerCase()
                ];

                return searchFields.some(field => field.includes(filterState.searchTerm));
            }

            return true;
        });

        // Display filtered aircraft
        displayAircraft(filteredAircraft);
    }

    // Apply filters to catalog aircraft list
    function applyCatalogFilters() {
        // Update filter state
        catalogFilterState.aircraft_type = catalogAircraftTypeFilter.value;
        catalogFilterState.type = catalogCategoryFilter.value;
        catalogFilterState.jet_type = catalogJetTypeFilter.value;
        catalogFilterState.passenger_min = catalogPassengersMinFilter.value;
        catalogFilterState.passenger_max = catalogPassengersMaxFilter.value;
        catalogFilterState.searchTerm = catalogSearchFilter.value.trim();
        catalogFilterState.sortBy = catalogSortByFilter.value || 'manufacturer';
        catalogFilterState.sortOrder = catalogSortOrderFilter.value || 'asc';
        
        // Ensure the UI reflects the current filter state
        catalogAircraftTypeFilter.value = catalogFilterState.aircraft_type;
        catalogCategoryFilter.value = catalogFilterState.type;
        catalogJetTypeFilter.value = catalogFilterState.jet_type;
        
        // If we have enough filters, call the API with these filters
        if (shouldReloadCatalog()) {
            // Prepare filters for API call
            const apiFilters = {};
            if (catalogFilterState.aircraft_type) apiFilters.aircraft_type = catalogFilterState.aircraft_type;
            if (catalogFilterState.type) apiFilters.type = catalogFilterState.type;
            if (catalogFilterState.jet_type) apiFilters.jet_type = catalogFilterState.jet_type;
            if (catalogFilterState.passenger_min) apiFilters.passenger_min = catalogFilterState.passenger_min;
            if (catalogFilterState.passenger_max) apiFilters.passenger_max = catalogFilterState.passenger_max;
            if (catalogFilterState.searchTerm) apiFilters.searchTerm = catalogFilterState.searchTerm;
            
            // Add sorting parameters
            apiFilters.sortBy = catalogFilterState.sortBy;
            apiFilters.sortOrder = catalogFilterState.sortOrder;
            
            // Reload from API with filters
            loadAircraftCatalog(apiFilters);
            return;
        }
        
        // Otherwise, filter locally
        const filteredAircraft = allCatalogAircraft.filter(aircraft => {
            // Aircraft type filter
            if (catalogFilterState.aircraft_type && aircraft.aircraft_type !== catalogFilterState.aircraft_type) {
                return false;
            }

            // Category filter (type)
            if (catalogFilterState.type && aircraft.type !== catalogFilterState.type) {
                return false;
            }
            
            // Jet type filter
            if (catalogFilterState.jet_type && aircraft.jet_type !== catalogFilterState.jet_type) {
                return false;
            }

            // Passenger minimum filter
            if (catalogFilterState.passenger_min) {
                const minPassengers = parseInt(catalogFilterState.passenger_min);
                const aircraftPassengers = parseInt(aircraft.passenger_capacity) || 0;
                if (aircraftPassengers < minPassengers) return false;
            }
            
            // Passenger maximum filter
            if (catalogFilterState.passenger_max) {
                const maxPassengers = parseInt(catalogFilterState.passenger_max);
                const aircraftPassengers = parseInt(aircraft.passenger_capacity) || 0;
                if (aircraftPassengers > maxPassengers) return false;
            }

            // Search filter
            if (catalogFilterState.searchTerm) {
                const searchTerm = catalogFilterState.searchTerm.toLowerCase();
                const searchFields = [
                    aircraft.manufacturer?.toLowerCase() || '',
                    aircraft.name?.toLowerCase() || '',
                    aircraft.description?.toLowerCase() || '',
                    `${aircraft.manufacturer || ''} ${aircraft.name || ''}`.toLowerCase()
                ];

                return searchFields.some(field => field.includes(searchTerm));
            }

            return true;
        });

        // Display filtered catalog aircraft
        displayCatalogAircraft(filteredAircraft);
    }
    
    // Determine if we should reload catalog from API based on filters
    function shouldReloadCatalog() {
        // If there are significant filters that would benefit from backend filtering, reload
        const hasSignificantFilters = 
            catalogFilterState.aircraft_type || 
            catalogFilterState.type || 
            catalogFilterState.jet_type ||
            catalogFilterState.passenger_min ||
            catalogFilterState.passenger_max;
            
        // If search term is 3+ characters, use backend search
        const hasSearchTerm = catalogFilterState.searchTerm && catalogFilterState.searchTerm.length >= 3;
        
        return hasSignificantFilters || hasSearchTerm;
    }

    // Reset all filters for fleet
    function resetFilters() {
        typeFilter.value = '';
        weightFilter.value = '';
        passengerFilter.value = '';
        searchFilter.value = '';

        filterState = {
            type: '',
            weight: '',
            passengers: '',
            searchTerm: ''
        };

        displayAircraft(allAircraft);
    }
    
    // Reset all filters for catalog
    function resetCatalogFilters() {
        catalogAircraftTypeFilter.value = '';
        catalogJetTypeFilter.value = '';
        catalogCategoryFilter.value = '';
        catalogPassengersMinFilter.value = '';
        catalogPassengersMaxFilter.value = '';
        catalogSearchFilter.value = '';
        catalogSortByFilter.value = 'manufacturer';
        catalogSortOrderFilter.value = 'asc';

        catalogFilterState = {
            aircraft_type: '',
            type: '',
            jet_type: '',
            passenger_min: '',
            passenger_max: '',
            searchTerm: '',
            sortBy: 'manufacturer',
            sortOrder: 'asc'
        };

        // Reload the catalog without filters
        loadAircraftCatalog();
    }

    // Show loading indicator
    function showLoading(show) {
        if (show) {
            loadingIndicator.classList.remove('d-none');
            aircraftContainer.innerHTML = '';
            emptyState.classList.add('d-none');
        } else {
            loadingIndicator.classList.add('d-none');
        }
    }

    // Show empty state
    function showEmptyState(show) {
        if (show) {
            emptyState.classList.remove('d-none');
            aircraftContainer.innerHTML = '';
        } else {
            emptyState.classList.add('d-none');
        }
    }

    // Show aircraft details
    function showAircraftDetails(aircraftId) {
        // Show loading state
        const detailModalElement = document.getElementById('aircraft-detail-modal');
        detailModalElement.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        document.getElementById('detail-content').classList.add('d-none');
        document.getElementById('detail-content-loading').classList.remove('d-none');
        document.getElementById('detail-error').classList.add('d-none');

        try {
            // Find aircraft in local data
            const aircraft = allAircraft.find(a => a.id == aircraftId || a.aircraft_id == aircraftId);
            
            if (!aircraft) {
                throw new Error(`Aircraft with ID ${aircraftId} not found in fleet data.`);
            }
            
            // Set aircraft name in header
            document.getElementById('detail-aircraft-name').textContent = `${aircraft.manufacturer} ${aircraft.jet_name}`;
            
            // Format range value with units
            const rangeDisplay = formatRange(aircraft.range);
            
            // Clear previous details
            const container = document.getElementById('detail-content');
            
            // Reset container content
            container.innerHTML = `
                <div class="row mb-4">
                    <div class="col-md-7">
                        <h3 class="section-title">Specifications</h3>
                        <ul class="list-unstyled aircraft-specs specs-wide">
                            <li><span>Manufacturer</span><span class="spec-value"><strong>${aircraft.manufacturer || 'N/A'}</strong></span></li>
                            <li><span>Model</span><span class="spec-value"><strong>${aircraft.jet_name || 'N/A'}</strong></span></li>
                            <li><span>Type</span><span class="spec-value"><strong>${capitalizeFirstLetter(aircraft.type || 'N/A')}</strong></span></li>
                            <li><span>Registration</span><span class="spec-value"><strong>${aircraft.registration || 'N/A'}</strong></span></li>
                            <li><span>Year</span><span class="spec-value"><strong>${aircraft.year || 'N/A'}</strong></span></li>
                            <li><span>Passenger Capacity</span><span class="spec-value"><strong>${aircraft.passenger_capacity || 'N/A'}</strong></span></li>
                            <li><span>Weight Class</span><span class="spec-value"><strong>${formatWeightClass(aircraft.weight)}</strong></span></li>
                            <li><span>Cruising Speed</span><span class="spec-value"><strong>${aircraft.cruising_speed ? aircraft.cruising_speed + ' kts' : 'N/A'}</strong></span></li>
                            <li><span>Range</span><span class="spec-value"><strong>${rangeDisplay}</strong></span></li>
                            ${aircraft.hourly_rate ? `<li><span>Hourly Rate</span><span class="spec-value"><strong>$${parseFloat(aircraft.hourly_rate || 0).toLocaleString('en-US')}</strong></span></li>` : ''}
                        </ul>
                    </div>
                    <div class="col-md-5">
                        <div class="detail-image-container">
                            <img src="${aircraft.exterior_image || 'assets/img/placeholder.webp'}" 
                                 alt="${aircraft.manufacturer} ${aircraft.jet_name}" 
                                 class="detail-image" 
                                 onerror="this.src='assets/img/placeholder.webp'">
                        </div>
                    </div>
                </div>
            `;

            // Create and add description section if available
            if (aircraft.description) {
                const descriptionSection = document.createElement('div');
                descriptionSection.className = 'row mb-4';
                descriptionSection.innerHTML = `
                    <div class="col-12">
                        <h3 class="section-title">Description</h3>
                        <div class="detail-description">
                            ${formatDescription(aircraft.description)}
                        </div>
                    </div>
                `;
                container.appendChild(descriptionSection);
            }

            // Create gallery section
            const gallerySection = document.createElement('div');
            gallerySection.innerHTML = `
                <h3 class="section-title">Gallery</h3>
                <div class="aircraft-gallery" id="detail-gallery"></div>
            `;
            container.appendChild(gallerySection);
            
            // Populate gallery
            const galleryContainer = document.getElementById('detail-gallery');
            
            if (aircraft.exterior_image || aircraft.interior_image) {
                galleryContainer.innerHTML = '';
                
                if (aircraft.exterior_image) {
                    galleryContainer.innerHTML += `
                        <div class="gallery-card">
                            <div class="gallery-image">
                                <img src="${aircraft.exterior_image}" alt="Exterior" onerror="this.src='assets/img/placeholder.webp'">
                            </div>
                            <div class="gallery-label">Exterior View</div>
                        </div>
                    `;
                }
                
                if (aircraft.interior_image) {
                    galleryContainer.innerHTML += `
                        <div class="gallery-card">
                            <div class="gallery-image">
                                <img src="${aircraft.interior_image}" alt="Interior" onerror="this.src='assets/img/placeholder.webp'">
                            </div>
                            <div class="gallery-label">Interior View</div>
                        </div>
                    `;
                }
            } else {
                galleryContainer.innerHTML = `
                    <div class="gallery-card">
                        <div class="gallery-image">
                            <img src="assets/img/placeholder.webp" alt="${aircraft.manufacturer} ${aircraft.jet_name}">
                        </div>
                        <div class="gallery-label">No Images Available</div>
                    </div>
                `;
            }

            // Add amenities section if available
            if (aircraft.amenities && aircraft.amenities.length > 0) {
                const amenitiesSection = document.createElement('div');
                amenitiesSection.innerHTML = `
                    <h3 class="section-title">Amenities</h3>
                    <div class="amenities-list" id="detail-amenities"></div>
                `;
                container.appendChild(amenitiesSection);
                
                // Populate amenities list
                const amenitiesList = document.getElementById('detail-amenities');
                amenitiesList.innerHTML = '';
                aircraft.amenities.forEach(amenity => {
                    const item = document.createElement('div');
                    item.className = 'amenity-item';
                    item.textContent = amenity;
                    amenitiesList.appendChild(item);
                });
            }

            // Hide loading, show content
            document.getElementById('detail-content-loading').classList.add('d-none');
            container.classList.remove('d-none');
            
            // Re-initialize feather icons
            feather.replace();
            
        } catch (error) {
            console.error('Error loading aircraft details:', error);
            document.getElementById('detail-content-loading').classList.add('d-none');
            document.getElementById('detail-error').classList.remove('d-none');
            document.getElementById('detail-error-message').textContent = error.message || 'An error occurred while loading aircraft details';
            
            // Re-initialize feather icons in the error message
            feather.replace();
        }
    }
    
    // Show catalog aircraft details
    function showCatalogAircraftDetails(aircraft) {
        // Show loading state
        catalogDetailModal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        document.getElementById('catalog-detail-content').classList.add('d-none');
        document.getElementById('catalog-detail-content-loading').classList.remove('d-none');
        document.getElementById('catalog-detail-error').classList.add('d-none');
        
        try {
            // Store current aircraft info ID for adding to fleet
            // Check for both possible ID property names
            currentAircraftInfoId = aircraft.id || aircraft.aircraft_info_id;
            
            if (!currentAircraftInfoId) {
                console.error('Aircraft object has no ID property:', aircraft);
                throw new Error('Aircraft data is missing ID information');
            }
            
            // Format the range properly
            const rangeDisplay = formatRange(aircraft.range);

        // Set aircraft name in header
            document.getElementById('catalog-detail-aircraft-name').textContent = 
                `${aircraft.manufacturer} ${aircraft.name}`;
                
            // Hide or show the Add to Fleet button based on if aircraft is already in fleet
            const addToFleetBtn = document.getElementById('add-to-fleet-btn');
            if (addToFleetBtn) {
                if (aircraft.already_in_fleet > 0) {
                    addToFleetBtn.style.display = 'none';
                } else {
                    addToFleetBtn.style.display = '';
                }
            }
            
            // Clear existing content structure
            const detailContent = document.getElementById('catalog-detail-content');
            
            // Completely rebuild the content with a proper two-column layout
            detailContent.innerHTML = `
                <div class="row mb-4">
                    <div class="col-md-7">
                        <h3 class="section-title">Specifications</h3>
                        <ul class="list-unstyled aircraft-specs specs-wide" id="catalog-detail-specs">
            <li>
                <span>Aircraft Type</span>
                                <span class="spec-value"><strong>${capitalizeFirstLetter(aircraft.aircraft_type || 'N/A')}</strong></span>
            </li>
            <li>
                                <span>Category</span>
                                <span class="spec-value"><strong>${aircraft.type || 'N/A'}</strong></span>
            </li>
            <li>
                <span>Jet Type</span>
                                <span class="spec-value"><strong>${aircraft.jet_type || 'N/A'}</strong></span>
            </li>
            <li>
                <span>Passenger Capacity</span>
                                <span class="spec-value"><strong>${aircraft.passenger_capacity || 'N/A'}</strong></span>
            </li>
            <li>
                <span>Cruising Speed</span>
                                <span class="spec-value"><strong>${aircraft.cruising_speed ? aircraft.cruising_speed + ' kts' : 'N/A'}</strong></span>
                            </li>
                            <li>
                                <span>Range</span>
                                <span class="spec-value"><strong>${rangeDisplay}</strong></span>
            </li>
            <li>
                <span>Cabin Height</span>
                                <span class="spec-value"><strong>${aircraft.cabin_height ? aircraft.cabin_height + ' in' : 'N/A'}</strong></span>
            </li>
            <li>
                <span>Suitcase Capacity</span>
                                <span class="spec-value"><strong>${aircraft.suitcase_amount || 'N/A'}</strong></span>
            </li>
                            <li>
                                <span>Altitude</span>
                                <span class="spec-value"><strong>${aircraft.altitude ? aircraft.altitude + ' ft' : 'N/A'}</strong></span>
                            </li>
                        </ul>
                    </div>
                    <div class="col-md-5">
                        <div class="detail-image-container">
                            <img src="${aircraft.exterior_image || 'assets/img/placeholder.webp'}" 
                                alt="${aircraft.manufacturer} ${aircraft.name}" 
                                class="detail-image" 
                                onerror="this.src='assets/img/placeholder.webp'">
                        </div>
                    </div>
                </div>
                
                <div class="row mb-4">
                    <div class="col-12">
                        <h3 class="section-title">Description</h3>
                        <div class="detail-description">
                            ${formatDescription(aircraft.description)}
                        </div>
                    </div>
                </div>
                
                <h3 class="section-title">Gallery</h3>
                <div class="aircraft-gallery" id="catalog-detail-gallery">
                    <!-- Will be populated below -->
                </div>
            `;
            
            // Add aircraft images to gallery
            const galleryContainer = document.getElementById('catalog-detail-gallery');
            if (galleryContainer) {
        galleryContainer.innerHTML = '';

                // Add exterior image if available
                if (aircraft.exterior_image) {
                    galleryContainer.innerHTML += `
                        <div class="gallery-item">
                            <img src="${aircraft.exterior_image}" alt="${aircraft.manufacturer} ${aircraft.name} Exterior" 
                                onerror="this.src='assets/img/placeholder.webp'">
                            <div class="image-label">Exterior</div>
                        </div>
                    `;
                }
                
                // Add interior image if available
                if (aircraft.interior_image) {
                    galleryContainer.innerHTML += `
                        <div class="gallery-item">
                            <img src="${aircraft.interior_image}" alt="${aircraft.manufacturer} ${aircraft.name} Interior" 
                                onerror="this.src='assets/img/placeholder.webp'">
                            <div class="image-label">Interior</div>
                        </div>
                    `;
                }
                
                // Add placeholder if no images available
                if (!aircraft.exterior_image && !aircraft.interior_image) {
                    galleryContainer.innerHTML = `
                        <div class="gallery-item">
                            <img src="assets/img/placeholder.webp" alt="${aircraft.manufacturer} ${aircraft.name}">
                        </div>
                    `;
                }
            }
            
            // Hide loading, show content
            document.getElementById('catalog-detail-content-loading').classList.add('d-none');
            document.getElementById('catalog-detail-content').classList.remove('d-none');
            
            // Re-initialize feather icons
            feather.replace();
        } catch (error) {
            console.error('Error displaying catalog aircraft details:', error);
            document.getElementById('catalog-detail-content-loading').classList.add('d-none');
            document.getElementById('catalog-detail-error').classList.remove('d-none');
            document.getElementById('catalog-detail-error-message').textContent = error.message || 'An error occurred while loading aircraft details';
            
            // Re-initialize feather icons in the error message
            feather.replace();
        }
    }

    // Close detail modal
    function closeDetailModal() {
        detailModal.style.display = 'none';
        document.body.style.overflow = '';
    }
    
    // Close catalog detail modal
    function closeCatalogDetailModal() {
        catalogDetailModal.style.display = 'none';
        document.body.style.overflow = '';
        currentAircraftInfoId = null;
        
        // Reset button state in case it was left in loading state
        const addBtn = document.getElementById('add-to-fleet-btn');
        if (addBtn) {
            addBtn.disabled = false;
            addBtn.innerHTML = `Add to Fleet`;
            feather.replace();
        }
    }
    
    // Add aircraft to fleet
    async function addAircraftToFleet() {
        if (!currentAircraftInfoId) {
            console.error('Cannot add aircraft to fleet: No aircraft ID available');
            Dashboard.showNotification('Error: Missing aircraft information. Please try selecting a different aircraft.', 'error');
            return;
        }
        
        try {
            // Disable button and show loading state
            const addBtn = document.getElementById('add-to-fleet-btn');
            const originalText = addBtn.innerHTML;
            
            addBtn.disabled = true;
            addBtn.innerHTML = `<div class="spinner-border spinner-border-sm" role="status"></div> Adding...`;
            
            // Log the ID being used
            console.log(`Adding aircraft with ID ${currentAircraftInfoId} to fleet`);
            
            // Call API to add aircraft to fleet
            const result = await ApiService.aircraft.addAircraftToFleet(currentAircraftInfoId);
            
            // Show success notification
            Dashboard.showNotification('Aircraft added to your fleet successfully', 'success');
            
            // Close catalog detail modal
            closeCatalogDetailModal();
            
            // Reload aircraft catalog to update "already in fleet" status
            loadAircraftCatalog();
            
            // Reload fleet aircraft
            loadAircraft();
            
            // Switch to fleet tab
            const fleetTabBtn = document.querySelector('[data-tab="fleet-tab"]');
            fleetTabBtn.click();
            
        } catch (error) {
            console.error('Error adding aircraft to fleet:', error);
            
            // Show error notification
            if (error.message && error.message.includes('already in your fleet')) {
                Dashboard.showNotification('This aircraft is already in your fleet', 'warning');
            } else {
                Dashboard.showNotification('Failed to add aircraft: ' + (error.message || 'Unknown error'), 'error');
            }
            
            // Re-enable button
            const addBtn = document.getElementById('add-to-fleet-btn');
            addBtn.disabled = false;
            addBtn.innerHTML = `Add to Fleet`;
            feather.replace();
        }
    }
    
    // Confirm before removing aircraft
    function confirmRemoveAircraft(aircraft) {
        const aircraftId = aircraft.aircraft_id || aircraft.id;
        if (confirm(`Are you sure you want to remove ${aircraft.manufacturer} ${aircraft.jet_name} from your fleet? This action cannot be undone.`)) {
            removeAircraftFromFleet(aircraftId);
        }
    }
    
    // Remove aircraft from fleet
    async function removeAircraftFromFleet(aircraftId) {
        if (!aircraftId) {
            console.error('Cannot remove aircraft: Missing aircraft ID');
            Dashboard.showNotification('Error: Missing aircraft ID', 'error');
            return;
        }
        
        try {
            // Call API to remove aircraft from fleet
            await ApiService.aircraft.removeAircraftFromFleet(aircraftId);
            
            // Show success notification
            Dashboard.showNotification('Aircraft removed from your fleet successfully', 'success');
            
            // Reload aircraft to update the list
            loadAircraft();
            
        } catch (error) {
            console.error('Error removing aircraft from fleet:', error);
            
            // Show error notification
            Dashboard.showNotification('Failed to remove aircraft: ' + error.message, 'error');
        }
    }

    // Get icon for amenity category
    function getAmenityIcon(category) {
        switch (category.toLowerCase()) {
            case 'entertainment':
                return 'tv';
            case 'connectivity':
                return 'wifi';
            case 'comfort':
                return 'sun';
            case 'refreshments':
                return 'coffee';
            case 'work':
                return 'briefcase';
            case 'bathroom':
                return 'droplet';
            default:
                return 'star';
        }
    }

    // Format description text with paragraph breaks
    function formatDescription(description) {
        if (!description) return 'No description available for this aircraft.';
        
        // Add line breaks at natural points (end of sentences)
        return description
            .replace(/\.\s+/g, '.<br><br>') // Add break after periods
            .replace(/<br><br>\s*$/, '') // Remove trailing breaks
            .replace(/<br><br><br>/g, '<br><br>'); // Remove extra breaks
    }
    
    // Function to create a catalog aircraft card element
    function createCatalogAircraftCard(aircraft) {
        const card = document.createElement('div');
        card.className = 'col-sm-6 col-md-4 col-lg-3 mb-4';
        
        // Use exterior image from API if available, otherwise use placeholder
        const aircraftImage = aircraft.exterior_image || 'assets/img/placeholder.webp';
        
        // Get the aircraft ID (check for both possible property names)
        const aircraftId = aircraft.id || aircraft.aircraft_info_id;
        
        // Format the range properly
        const rangeDisplay = formatRange(aircraft.range);
        
        if (!aircraftId) {
            console.error('Aircraft object missing ID property:', aircraft);
        }
        
        card.innerHTML = `
            <div class="card aircraft-card aircraft-catalog-card">
                <div class="aircraft-image">
                    <img src="${aircraftImage}" alt="${aircraft.manufacturer} ${aircraft.name}" 
                        onerror="this.src='assets/img/placeholder.webp'" 
                        loading="lazy" class="lazy-image">
                    <div class="image-skeleton"></div>
                    <div class="aircraft-type-badge" style="background-color: white !important; color: #000000 !important;">
                        ${capitalizeFirstLetter(aircraft.aircraft_type || 'Aircraft')}
                    </div>
                    ${aircraft.already_in_fleet > 0 ? 
                        `<div class="in-fleet-badge badge badge-success">In Your Fleet</div>` : ''}
                </div>
                <div class="aircraft-details">
                    <h3 class="aircraft-title">${aircraft.manufacturer} ${aircraft.name}</h3>
                    <ul class="list-unstyled aircraft-specs">
                        <li>
                            <span>Capacity</span>
                            <span><strong>${aircraft.passenger_capacity || 'N/A'} passengers</strong></span>
                        </li>
                        <li>
                            <span>Category</span>
                            <span><strong>${aircraft.type || 'N/A'}</strong></span>
                        </li>
                        <li>
                            <span>Jet Type</span>
                            <span><strong>${aircraft.jet_type || 'N/A'}</strong></span>
                        </li>
                        <li>
                            <span>Range</span>
                            <span><strong>${rangeDisplay}</strong></span>
                        </li>
                        <li>
                            <span>Speed</span>
                            <span><strong>${aircraft.cruising_speed ? aircraft.cruising_speed + ' kts' : 'N/A'}</strong></span>
                        </li>
                    </ul>
                    <div class="aircraft-footer">
                        <button class="btn btn-sm btn-outline-secondary view-details-btn" data-id="${aircraftId}">View Details</button>
                        ${aircraft.already_in_fleet > 0 ? 
                            `<button class="btn btn-sm btn-outline-secondary" disabled>Already In Fleet</button>` :
                            `<button class="btn btn-sm btn-primary add-aircraft" data-id="${aircraftId}">Add to Fleet</button>`
                        }
                    </div>
                </div>
            </div>
        `;
        
        // Set up event listeners
        const viewDetailsBtn = card.querySelector('.view-details-btn');
        if (viewDetailsBtn) {
            viewDetailsBtn.addEventListener('click', () => {
                showCatalogAircraftDetails(aircraft);
            });
        }
        
        // Add click event for add to fleet button if not already in fleet
        if (!(aircraft.already_in_fleet > 0)) {
            const addBtn = card.querySelector('.add-aircraft');
            if (addBtn) {
                addBtn.addEventListener('click', (e) => {
                    e.stopPropagation(); // Prevent card click event
                    showCatalogAircraftDetails(aircraft);
                });
            }
        }

        // Set up lazy loading
        const img = card.querySelector('img');
        const skeleton = card.querySelector('.image-skeleton');
        
        img.onload = function() {
            skeleton.style.display = 'none';
        };
        
        img.onerror = function() {
            skeleton.style.display = 'none';
        };

        return card;
    }

    // Update sorting options and UI based on API response
    function updateSortingOptions(sortingData) {
        if (!sortingData) return;
        
        // Update current filter state with sorting data
        if (sortingData.current) {
            catalogFilterState.sortBy = sortingData.current.sortBy;
            catalogFilterState.sortOrder = sortingData.current.sortOrder;
        }
        
        // If there's a sort selector in the DOM, update its options
        const sortSelector = document.getElementById('catalog-sort-by');
        if (sortSelector && sortingData.available) {
            // Keep selected value
            const currentValue = sortSelector.value;
            
            // Create options from available sort fields
            let options = '<option value="">Sort By</option>';
            sortingData.available.forEach(field => {
                const displayName = formatSortField(field);
                const selected = field === catalogFilterState.sortBy ? 'selected' : '';
                options += `<option value="${field}" ${selected}>${displayName}</option>`;
            });
            
            sortSelector.innerHTML = options;
            
            // If there was a previously selected value, try to restore it
            if (currentValue) {
                sortSelector.value = currentValue;
            }
        }
        
        // Update order selector if it exists
        const orderSelector = document.getElementById('catalog-sort-order');
        if (orderSelector) {
            orderSelector.value = catalogFilterState.sortOrder;
        }
    }
    
    // Format a sort field name for display
    function formatSortField(field) {
        // Convert from camelCase or snake_case to Title Case With Spaces
        return field
            .replace(/_/g, ' ')
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }
}); 