/**
 * Private Flights - Operator Dashboard
 * API Service Module
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

const ApiService = {
  /**
   * Authentication Services
   */
  auth: {
    // Login with username and password
    login: async function(username, password) {
      try {
        console.log('Attempting login with username:', username);
        // Match the exact format used in the curl request
        const requestBody = { username, password };
        const headers = {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        };
        
        const response = await Dashboard.api.post('/auth/login', requestBody, headers);
        
        if (response && response.token) {
          console.log('Login successful, token received');
          Dashboard.api.setToken(response.token);
          
          // Store operator info
          if (response.operator) {
            localStorage.setItem('operator_info', JSON.stringify(response.operator));
          }
          
          return response;
        } else {
          console.error('Login response missing token:', response);
          throw new Error('No token received from the server');
        }
      } catch (error) {
        console.error('Login error:', error);
        
        // Add better error messaging
        let errorMessage = 'Authentication failed';
        
        if (error.message.includes('Unauthorized')) {
          errorMessage = 'Invalid credentials';
        } else if (error.message.includes('pending approval')) {
          errorMessage = 'Your account is pending approval. Our team will contact you shortly.';
        } else if (error.message.includes('does not have access')) {
          errorMessage = 'Your account does not have access to the operator dashboard. Please contact support.';
        } else if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
          errorMessage = 'Could not connect to authentication server. Please try again later.';
        } else if (error.response && error.response.error) {
          // Use server's error message if available
          errorMessage = error.response.error;
        }
        
        throw new Error(errorMessage);
      }
    },
    
    // Register new operator account
    register: async function(registrationData, adminKey) {
      try {
        console.log('Registering new operator account:', registrationData);
        
        // API call with admin key in headers
        const response = await Dashboard.api.post('/auth/register', registrationData, {
          'Admin-Key': adminKey
        });
        
        console.log('Operator registration successful');
        return response;
      } catch (error) {
        console.error('Registration error:', error);
        throw error;
      }
    },
    
    // Request password reset
    resetPassword: async function(operatorId, newPassword, adminKey) {
      try {
        return await Dashboard.api.post('/auth/reset-password', { operatorId, newPassword }, {
          'Admin-Key': adminKey
        });
      } catch (error) {
        console.error('Password reset error:', error);
        throw error;
      }
    }
  },
  
  /**
   * Operator Profile Services
   */
  profile: {
    // Get operator profile information
    getProfile: async function() {
      try {
        console.log('Fetching real operator profile data from API');
        const data = await Dashboard.api.get('/profile');
        console.log('Successfully received operator profile data');
        return data;
      } catch (error) {
        console.error('Error fetching operator profile:', error);
        throw error;
      }
    }
  },
  
  /**
   * Aircraft Management Services
   */
  aircraft: {
    // Get all aircraft
    getAllAircraft: async function(filters = {}) {
      try {
        console.log('Fetching real aircraft data from API with filters:', filters);
        const data = await Dashboard.api.get('/aircraft', filters);
        console.log(`Successfully received aircraft data: ${data?.aircraft?.length || 0} aircraft found`);
        return data;
      } catch (error) {
        console.error('Error fetching aircraft list:', error);
        throw error;
      }
    },
    
    // Get single aircraft details
    getAircraftDetails: async function(aircraftId) {
      try {
        console.log(`Fetching real aircraft details for ID: ${aircraftId}`);
        const data = await Dashboard.api.get(`/aircraft/${aircraftId}`);
        console.log('Successfully received aircraft details');
        return data;
      } catch (error) {
        console.error(`Error fetching aircraft ${aircraftId} details:`, error);
        throw error;
      }
    },

    // Get aircraft catalog
    getAircraftCatalog: async function(filters = {}) {
      try {
        console.log('Fetching aircraft catalog with filters:', filters);
        const data = await Dashboard.api.get('/aircraft-catalog', filters);
        console.log(`Successfully received aircraft catalog: ${data?.aircraft?.length || 0} aircraft found`);
        return data;
      } catch (error) {
        console.error('Error fetching aircraft catalog:', error);
        throw error;
      }
    },

    // Add aircraft from catalog to fleet
    addAircraftToFleet: async function(aircraftInfoId) {
      try {
        console.log(`Adding aircraft with info ID ${aircraftInfoId} to fleet`);
        const data = await Dashboard.api.post('/aircraft-fleet', { aircraftInfoId });
        console.log('Successfully added aircraft to fleet');
        return data;
      } catch (error) {
        console.error('Error adding aircraft to fleet:', error);
        throw error;
      }
    },

    // Remove aircraft from fleet
    removeAircraftFromFleet: async function(aircraftId) {
      try {
        console.log(`Removing aircraft with ID ${aircraftId} from fleet`);
        const data = await Dashboard.api.delete(`/aircraft-fleet/${aircraftId}`);
        console.log('Successfully removed aircraft from fleet');
        return data;
      } catch (error) {
        console.error('Error removing aircraft from fleet:', error);
        throw error;
      }
    }
  },
  
  /**
   * Flight Management Services
   */
  flights: {
    // Add a new flight
    addFlight: async function(flightData) {
      try {
        console.log('Adding new flight with real API:', flightData);
        const data = await Dashboard.api.post('/flights', flightData);
        console.log('Successfully added new flight');
        return data;
      } catch (error) {
        console.error('Error adding new flight:', error);
        throw error;
      }
    },
    
    // Get all booked flights
    getBookedFlights: async function(filters = {}) {
      try {
        console.log('Fetching real booked flights data with filters:', filters);
        const data = await Dashboard.api.get('/bookings', filters);
        console.log(`Successfully received bookings data: ${data?.flights?.length || 0} bookings found`);
        return data;
      } catch (error) {
        console.error('Error fetching booked flights:', error);
        throw error;
      }
    },
    
    // Get all listed flights
    getListedFlights: async function(filters = {}) {
      try {
        console.log('Fetching real listed flights data with filters:', filters);
        const data = await Dashboard.api.get('/flights', filters);
        console.log(`Successfully received listed flights data: ${data?.flights?.length || 0} flights found`);
        return data;
      } catch (error) {
        console.error('Error fetching listed flights:', error);
        throw error;
      }
    },
    
    /**
     * Get flight impressions and view statistics
     * @param {Object} options - The filter options
     * @param {string} options.flightType - Filter by flight type: 'all', 'empty_leg', or 'custom_flight'
     * @returns {Promise<Object>} - Returns flight views data with totalViews, breakdown by flight type, and top viewed flights
     */
    getFlightViews: async function(options = {}) {
      try {
        const filters = {
          flightType: options.flightType || 'all'
        };
        
        console.log('Fetching flight views statistics with filters:', filters);
        const data = await Dashboard.api.get('/flight-views', filters);
        console.log(`Successfully received flight views data: 
          Total Views: ${data?.totalViews || 0}
          Conversion Rate: ${data?.conversionRate || 0}%
          Abandoned Carts: ${data?.abandonedCarts || 0}`);
        return data;
      } catch (error) {
        console.error('Error fetching flight views statistics:', error);
        throw error;
      }
    },
    
    /**
     * Get abandoned carts for operator's flights
     * @param {Object} options - The filter options
     * @param {string} options.flightType - Filter by flight type: 'all', 'empty_leg', or 'custom_flight'
     * @param {number} options.days - Number of days to look back (1-365)
     * @param {string} options.status - Filter by status: 'all', 'active', 'abandoned', or 'completed'
     * @returns {Promise<Object>} - Returns abandoned cart data with statistics and cart details
     */
    getAbandonedCarts: async function(options = {}) {
      try {
        const filters = {
          flightType: options.flightType || 'all',
          days: options.days || 30,
          status: options.status || 'abandoned'
        };
        
        console.log('Fetching abandoned carts with filters:', filters);
        const data = await Dashboard.api.get('/abandoned-carts', filters);
        console.log(`Successfully received abandoned carts data: 
          Total Carts: ${data?.totalCarts || 0}
          Abandoned: ${data?.statistics?.abandonedCarts || 0}
          Conversion Rate: ${data?.statistics?.conversionRate || 0}%`);
        return data;
      } catch (error) {
        console.error('Error fetching abandoned carts:', error);
        throw error;
      }
    },
    
    /**
     * Get all flight listings with specific filters
     * @param {Object} options - The filter options
     * @param {string} options.flightType - Filter by flight type: 'all', 'empty_leg', or 'custom_flight'
     * @param {string} options.startDate - Filter by start date (format: YYYY-MM-DD)
     * @param {string} options.endDate - Filter by end date (format: YYYY-MM-DD)
     * @param {string} options.searchTerm - Search by route, aircraft, or flight number
     * @returns {Promise<Object>} - Returns flight listings data with totalCount, emptyLegCount, customFlightCount, and flights array
     */
    getFlightListings: async function(options = {}) {
      try {
        const filters = {
          flightType: options.flightType || 'all',
          startDate: options.startDate || '',
          endDate: options.endDate || '',
          searchTerm: options.searchTerm || ''
        };
        
        console.log('Fetching flight listings with filters:', filters);
        const data = await Dashboard.api.get('/flights', filters);
        console.log(`Successfully received flight listings: 
          Total: ${data?.totalCount || 0}
          Empty Legs: ${data?.emptyLegCount || 0}
          Custom Flights: ${data?.customFlightCount || 0}`);
        return data;
      } catch (error) {
        console.error('Error fetching flight listings:', error);
        throw error;
      }
    }
  },
  
  /**
   * Performance Metrics Services
   */
  metrics: {
    // Get operator performance metrics
    getMetrics: async function(period = 'last6months') {
      try {
        // Ensure we're getting real data
        console.log(`Fetching real metrics data for period: ${period}`);
        const data = await Dashboard.api.get('/metrics', { period });
        console.log('Successfully received metrics data from API');
        return data;
      } catch (error) {
        console.error('Error fetching operator metrics:', error);
        throw error;
      }
    }
  },

  /**
   * Operator Services
   */
  operator: {
    /**
     * Get financial reports and analytics
     * @param {Object} options - The filter options
     * @param {string} options.period - Time period: 'last30days', 'last3months', 'last6months', 'lastyear', 'ytd'
     * @param {string} options.aircraftType - Filter by aircraft type (optional)
     * @param {string} options.route - Filter by route (optional)
     * @returns {Promise<Object>} - Returns financial reports data
     */
    getFinancialReports: async function(options = {}) {
      try {
        const filters = {
          period: options.period || 'last6months',
          aircraftType: options.aircraftType || '',
          route: options.route || ''
        };
        
        console.log('Fetching financial reports with filters:', filters);
        const data = await Dashboard.api.get('/financial-reports', filters);
        console.log('Successfully received financial reports data');
        return data;
      } catch (error) {
        console.error('Error fetching financial reports:', error);
        throw error;
      }
    }
  }
};

// Export ApiService for use in other modules
window.ApiService = ApiService; 
