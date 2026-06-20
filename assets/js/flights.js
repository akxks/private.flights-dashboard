/**
 * Private Flights - Operator Dashboard
 * Flight Management JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Initialize feather icons
    feather.replace();

    // Form elements
    const flightForm = document.getElementById('add-flight-form');
    const flightFormContainer = document.getElementById('flight-form-container');
    const flightAddedCard = document.getElementById('flight-added-card');
    const departureInput = document.getElementById('departure-iata');
    const arrivalInput = document.getElementById('arrival-iata');
    const departureTimeInput = document.getElementById('departure-time');
    const arrivalTimeInput = document.getElementById('arrival-time');
    const flightDurationEl = document.getElementById('flight-duration');
    const aircraftSelect = document.getElementById('aircraft-id');
    const submitButton = document.getElementById('submit-button');
    const submitSpinner = document.getElementById('submit-spinner');

    // Set operator name from localStorage if available
    const operatorInfo = JSON.parse(localStorage.getItem('operator_info') || '{}');
    if (operatorInfo.name) {
        document.getElementById('operator-name').textContent = operatorInfo.name;
    }

    // Initialize Flatpickr date/time pickers
    const currentDate = new Date();
    const minDate = currentDate;
    const maxDate = new Date();
    maxDate.setFullYear(currentDate.getFullYear() + 1); // Max 1 year in the future

    // Initialize departure time picker
    const departurePicker = flatpickr(departureTimeInput, {
        enableTime: true,
        dateFormat: "Y-m-d H:i",
        minDate: minDate,
        maxDate: maxDate,
        defaultHour: currentDate.getHours() + 2, // Default to 2 hours from now
        onChange: function (selectedDates) {
            // Update arrival picker min date
            arrivalPicker.set('minDate', selectedDates[0]);

            // Auto-set arrival time to 2 hours after departure
            if (selectedDates.length > 0) {
                const arrivalDate = new Date(selectedDates[0]);
                arrivalDate.setHours(arrivalDate.getHours() + 2);
                arrivalPicker.setDate(arrivalDate);
            }

            updateFlightDuration();
        }
    });

    // Initialize arrival time picker
    const arrivalPicker = flatpickr(arrivalTimeInput, {
        enableTime: true,
        dateFormat: "Y-m-d H:i",
        minDate: minDate,
        maxDate: maxDate,
        defaultHour: currentDate.getHours() + 4, // Default to 4 hours from now
        onChange: function () {
            updateFlightDuration();
        }
    });

    // Add event listeners for flight type radio buttons
    document.querySelectorAll('input[name="flightType"]').forEach(radio => {
        radio.addEventListener('change', updateFieldsVisibility);
    });
    
    // Initial call to set visibility based on default selection
    updateFieldsVisibility();
    
    // Function to update fields visibility based on flight type
    function updateFieldsVisibility() {
        const flightType = document.querySelector('input[name="flightType"]:checked').value;
        
        // Fields that are only relevant for custom flights
        const customFlightFields = [
            document.getElementById('special-requirements').closest('.col-12'),
            document.getElementById('equipment').closest('.col-md-6')
        ];
        
        if (flightType === 'custom_flight') {
            // Show fields specific to custom flights
            customFlightFields.forEach(field => {
                if (field) field.style.display = 'block';
            });
        } else {
            // Hide fields specific to custom flights
            customFlightFields.forEach(field => {
                if (field) field.style.display = 'none';
            });
        }
    }

    // Load aircraft for dropdown
    loadAircraft();

    // Handle form submission
    flightForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Validate form
        if (!Dashboard.validateForm(flightForm)) {
            return;
        }

        // Additional validation
        if (!validateIATACodes()) {
            return;
        }

        if (!validateDateTime()) {
            return;
        }

        // Show loading state
        submitButton.disabled = true;
        submitSpinner.classList.remove('d-none');

        // Get form data
        const formData = {
            flightType: document.querySelector('input[name="flightType"]:checked').value,
            departureIata: departureInput.value.toUpperCase(),
            arrivalIata: arrivalInput.value.toUpperCase(),
            departureTime: departureTimeInput.value,
            arrivalTime: arrivalTimeInput.value,
            price: document.getElementById('price').value,
            aircraftId: document.getElementById('aircraft-id').value,
            flightNumber: document.getElementById('flight-number').value,
            passengerCount: document.getElementById('passenger-count').value,
            availabilityStatus: document.getElementById('availability-status').value,
            specialRequirements: document.getElementById('special-requirements').value,
            equipment: document.getElementById('equipment').value
        };

        try {
            // Call API to add flight
            const response = await ApiService.flights.addFlight(formData);

            // Show success state
            showFlightAddedSuccess(response);

        } catch (error) {
            // Show error notification
            Dashboard.showNotification('Failed to add flight: ' + error.message, 'error');

            // Reset form state
            submitButton.disabled = false;
            submitSpinner.classList.add('d-none');
        }
    });

    // Handle "Add Another Flight" button
    document.getElementById('add-another-flight').addEventListener('click', function () {
        // Reset form
        flightForm.reset();

        // Hide success card, show form
        flightAddedCard.style.display = 'none';
        flightFormContainer.style.display = 'block';

        // Reset form state
        submitButton.disabled = false;
        submitSpinner.classList.add('d-none');

        // Reset date pickers to defaults
        departurePicker.clear();
        arrivalPicker.clear();

        // Set focus on first input
        departureInput.focus();
    });

    // Force IATA codes to uppercase
    departureInput.addEventListener('input', function () {
        this.value = this.value.toUpperCase();
    });

    arrivalInput.addEventListener('input', function () {
        this.value = this.value.toUpperCase();
    });

    // Update flight duration when times change
    function updateFlightDuration() {
        const departureTime = departurePicker.selectedDates[0];
        const arrivalTime = arrivalPicker.selectedDates[0];

        if (departureTime && arrivalTime) {
            const durationMs = arrivalTime - departureTime;
            const durationMinutes = Math.round(durationMs / 60000);

            if (durationMinutes <= 0) {
                flightDurationEl.textContent = 'Arrival time must be after departure time';
                flightDurationEl.style.color = 'var(--color-danger)';
                return;
            }

            const hours = Math.floor(durationMinutes / 60);
            const minutes = durationMinutes % 60;

            flightDurationEl.textContent = `Flight duration: ${hours}h ${minutes}m`;
            flightDurationEl.style.color = 'var(--text-muted)';
        } else {
            flightDurationEl.textContent = 'Flight duration: --';
            flightDurationEl.style.color = 'var(--text-muted)';
        }
    }

    // Load aircraft list for dropdown
    async function loadAircraft() {
        try {
            const response = await ApiService.aircraft.getAllAircraft();

            if (response && response.aircraft && response.aircraft.length > 0) {
                // Sort aircraft by name
                const sortedAircraft = response.aircraft.sort((a, b) => {
                    const nameA = `${a.manufacturer} ${a.jet_name}`;
                    const nameB = `${b.manufacturer} ${b.jet_name}`;
                    return nameA.localeCompare(nameB);
                });

                // Clear dropdown
                aircraftSelect.innerHTML = '<option value="">Select Aircraft</option>';

                // Add aircraft options
                sortedAircraft.forEach(aircraft => {
                    const option = document.createElement('option');
                    option.value = aircraft.aircraft_id;
                    option.textContent = `${aircraft.manufacturer} ${aircraft.jet_name} (${aircraft.passenger_capacity} pax)`;
                    option.dataset.capacity = aircraft.passenger_capacity;
                    aircraftSelect.appendChild(option);
                });

                // Add event listener to auto-fill passenger count
                aircraftSelect.addEventListener('change', function () {
                    const selectedOption = this.options[this.selectedIndex];
                    if (selectedOption && selectedOption.dataset.capacity) {
                        document.getElementById('passenger-count').value = selectedOption.dataset.capacity;
                    }
                });
            } else {
                // No aircraft found
                aircraftSelect.innerHTML = '<option value="">No aircraft available</option>';
                Dashboard.showNotification('No aircraft found in your fleet. Please add aircraft first.', 'warning');
            }
        } catch (error) {
            console.error('Error loading aircraft:', error);
            aircraftSelect.innerHTML = '<option value="">Error loading aircraft</option>';
            Dashboard.showNotification('Failed to load aircraft: ' + error.message, 'error');
        }
    }

    // Show success card after adding a flight
    function showFlightAddedSuccess(response) {
        // Hide form, show success card
        flightFormContainer.style.display = 'none';
        flightAddedCard.style.display = 'block';

        // Populate success card with flight details
        document.getElementById('added-flight-id').textContent = response.flightId || '-';
        
        // Display the flight type
        const flightType = document.querySelector('input[name="flightType"]:checked').value;
        document.getElementById('added-flight-type').textContent = flightType === 'empty_flight' ? 'Empty Leg' : 'Custom Flight';
        
        document.getElementById('added-flight-route').textContent = response.details?.route || '-';
        document.getElementById('added-flight-departure').textContent = response.details?.departure || '-';
        document.getElementById('added-flight-time').textContent = response.details?.flightTime || '-';
        document.getElementById('added-flight-price').textContent = `$${parseInt(document.getElementById('price').value).toLocaleString()}`;

        // Show duplicate warning if present
        const duplicateWarning = document.getElementById('duplicate-warning');
        const duplicateWarningText = document.getElementById('duplicate-warning-text');

        if (response.duplicateWarning) {
            duplicateWarningText.textContent = response.duplicateWarning;
            duplicateWarning.classList.remove('d-none');
        } else {
            duplicateWarning.classList.add('d-none');
        }

        // Reinitialize icons
        feather.replace();

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Validate IATA codes
    function validateIATACodes() {
        const departureCode = departureInput.value.trim().toUpperCase();
        const arrivalCode = arrivalInput.value.trim().toUpperCase();

        // Check if codes are 3 letters
        const iataRegex = /^[A-Z]{3}$/;

        if (!iataRegex.test(departureCode)) {
            Dashboard.showInputError(departureInput, 'IATA code must be exactly 3 letters');
            return false;
        }

        if (!iataRegex.test(arrivalCode)) {
            Dashboard.showInputError(arrivalInput, 'IATA code must be exactly 3 letters');
            return false;
        }

        // Check if departure and arrival are different
        if (departureCode === arrivalCode) {
            Dashboard.showInputError(arrivalInput, 'Departure and arrival airports must be different');
            return false;
        }

        return true;
    }

    // Validate date and time
    function validateDateTime() {
        const departureTime = departurePicker.selectedDates[0];
        const arrivalTime = arrivalPicker.selectedDates[0];

        if (!departureTime) {
            Dashboard.showInputError(departureTimeInput, 'Please select a departure time');
            return false;
        }

        if (!arrivalTime) {
            Dashboard.showInputError(arrivalTimeInput, 'Please select an arrival time');
            return false;
        }

        // Check if arrival is after departure
        if (arrivalTime <= departureTime) {
            Dashboard.showInputError(arrivalTimeInput, 'Arrival time must be after departure time');
            return false;
        }

        // Check if departure is in the future
        if (departureTime <= new Date()) {
            Dashboard.showInputError(departureTimeInput, 'Departure time must be in the future');
            return false;
        }

        return true;
    }
}); 