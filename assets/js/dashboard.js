/**
 * Private Flights - Operator Dashboard
 * Core JavaScript functionality
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

// Global dashboard object
const Dashboard = {
  // Initialize the dashboard
  init: function() {
    this.initTheme();
    this.initSidebar();
    this.initEventListeners();
    this.initApiClient();
    
    // Only check authentication when not on login or register pages
    const currentPage = window.location.pathname;
    if (!currentPage.includes('login') && !currentPage.includes('register')) {
      this.checkAuthentication();
    }
  },

  // Initialize theme settings
  initTheme: function() {
    // Check for system preference first, then fall back to saved preference
    const prefersDarkMode = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('theme');
    
    // Apply theme: prioritize user's saved preference, fall back to system preference
    let themeToApply = 'light';
    
    if (savedTheme) {
      // User has explicitly set a preference
      themeToApply = savedTheme;
    } else if (prefersDarkMode) {
      // No saved preference, but system prefers dark
      themeToApply = 'dark';
    }
    
    // Apply the theme immediately to prevent flickering
    document.documentElement.setAttribute('data-theme', themeToApply);
    
    // Update theme toggle button state
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.innerHTML = themeToApply === 'dark' 
        ? '<i class="feather icon-sun"></i>' 
        : '<i class="feather icon-moon"></i>';
    }
    
    // Listen for changes to system preference
    if (window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
        // Only apply system preference if user hasn't set their own
        if (!localStorage.getItem('theme')) {
          const newTheme = e.matches ? 'dark' : 'light';
          document.documentElement.setAttribute('data-theme', newTheme);
          
          // Update theme toggle button
          if (themeToggle) {
            themeToggle.innerHTML = newTheme === 'dark' 
              ? '<i class="feather icon-sun"></i>' 
              : '<i class="feather icon-moon"></i>';
          }
        }
      });
    }
  },

  // Toggle between light and dark theme
  toggleTheme: function() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Update theme toggle button
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.innerHTML = newTheme === 'dark' 
        ? '<i class="feather icon-sun"></i>' 
        : '<i class="feather icon-moon"></i>';
    }
  },

  // Initialize sidebar state
  initSidebar: function() {
    const savedState = localStorage.getItem('sidebarCollapsed') === 'true';
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    const topbar = document.querySelector('.topbar');
    
    if (savedState) {
      sidebar?.classList.add('collapsed');
      mainContent?.classList.add('expanded');
      topbar?.classList.add('expanded');
    }
  },

  // Toggle sidebar collapsed state
  toggleSidebar: function() {
    const sidebar = document.querySelector('.sidebar');
    const mainContent = document.querySelector('.main-content');
    const topbar = document.querySelector('.topbar');
    
    // For mobile devices
    if (window.innerWidth < 992) {
      // First remove any collapsed class that might interfere
      sidebar?.classList.remove('collapsed');
      
      // Toggle the show class
      sidebar?.classList.toggle('show');
      
      // Add overlay when sidebar is shown
      if (sidebar?.classList.contains('show')) {
        let overlay = document.querySelector('.sidebar-overlay');
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.className = 'sidebar-overlay';
          document.body.appendChild(overlay);
          
          // Add explicit click handler to the overlay
          overlay.addEventListener('click', (e) => {
            // Stop propagation to prevent double-closing
            e.stopPropagation();
            
            // Remove the show class
            sidebar.classList.remove('show');
            
            // Remove the overlay
            overlay.remove();
            
            // Restore body scrolling
            document.body.style.overflow = '';
            
            // Reset inline styles
            setTimeout(() => {
              if (!sidebar.classList.contains('show')) {
                sidebar.style.transform = '';
                sidebar.style.visibility = '';
                sidebar.style.display = '';
              }
            }, 300); // Match transition duration
          });
        }
        
        // Prevent body scrolling when sidebar is open
        document.body.style.overflow = 'hidden';
        
        // Force the sidebar to be visible with inline styles
        sidebar.style.transform = 'translateX(0)';
        sidebar.style.visibility = 'visible';
        sidebar.style.display = 'flex';
      } else {
        const overlay = document.querySelector('.sidebar-overlay');
        overlay?.remove();
        
        // Restore body scrolling when sidebar is closed
        document.body.style.overflow = '';
        
        // Reset inline styles
        setTimeout(() => {
          if (!sidebar?.classList.contains('show')) {
            sidebar.style.transform = '';
            sidebar.style.visibility = '';
            sidebar.style.display = '';
          }
        }, 300); // Match transition duration
      }
    } 
    // For desktop devices
    else {
      sidebar?.classList.toggle('collapsed');
      mainContent?.classList.toggle('expanded');
      topbar?.classList.toggle('expanded');
      
      // Save state
      localStorage.setItem('sidebarCollapsed', sidebar?.classList.contains('collapsed'));
    }
  },

  // Initialize mobile sidebar
  toggleMobileSidebar: function() {
    // Simply delegate to the main toggle sidebar function
    this.toggleSidebar();
  },

  // Initialize all event listeners
  initEventListeners: function() {
    // Theme toggle
    const themeToggle = document.getElementById('theme-toggle');
    themeToggle?.addEventListener('click', () => this.toggleTheme());
    
    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebar-toggle');
    sidebarToggle?.addEventListener('click', () => this.toggleSidebar());
    
    // Mobile sidebar toggle
    const mobileSidebarToggle = document.getElementById('mobile-sidebar-toggle');
    mobileSidebarToggle?.addEventListener('click', () => this.toggleSidebar());
    
    // Close mobile sidebar when clicking outside
    document.addEventListener('click', (event) => {
      const sidebar = document.querySelector('.sidebar');
      const sidebarToggle = document.getElementById('mobile-sidebar-toggle');
      const hamburgerToggle = document.getElementById('sidebar-toggle');
      
      // Only act if we're on mobile, sidebar is showing, and click is outside the sidebar
      if (window.innerWidth < 992 && 
          sidebar?.classList.contains('show') && 
          !sidebar.contains(event.target) &&
          event.target !== sidebarToggle &&
          event.target !== hamburgerToggle &&
          !event.target.closest('.sidebar-toggle') &&
          !event.target.closest('.mobile-sidebar-toggle')) {
        
        // Remove the show class
        sidebar.classList.remove('show');
        
        // Remove the overlay
        const overlay = document.querySelector('.sidebar-overlay');
        overlay?.remove();
        
        // Restore body scrolling
        document.body.style.overflow = '';
        
        // Reset inline styles
        setTimeout(() => {
          if (!sidebar.classList.contains('show')) {
            sidebar.style.transform = '';
            sidebar.style.visibility = '';
            sidebar.style.display = '';
          }
        }, 300); // Match transition duration
      }
    });

    // Log out button
    const logoutBtn = document.getElementById('logout-button');
    logoutBtn?.addEventListener('click', () => this.logout());
  },

  // Initialize API client for backend communication
  initApiClient: function() {
    const config = window.PRIVATE_FLIGHTS_DASHBOARD_CONFIG || {};
    const apiBaseUrl = (config.apiBaseUrl || 'https://api.private.flights').replace(/\/$/, '');
    const dashboardApiPrefix = config.dashboardApiPrefix || '/dashboard';

    this.api = {
      // Primary API URL
      baseUrl: `${apiBaseUrl}${dashboardApiPrefix}`,
      
      // Flag to track if we should use the proxy
      useProxy: false,
      
      // Get the authentication token from localStorage
      getToken: function() {
        return localStorage.getItem('token');
      },
      
      // Set the authentication token
      setToken: function(token) {
        if (token) {
          localStorage.setItem('token', token);
        } else {
          localStorage.removeItem('token');
        }
      },
      
      // Check if user is authenticated
      isAuthenticated: async function() {
        return !!localStorage.getItem('token');
      },
      
      // Create headers with authentication token
      getHeaders: function(customHeaders = {}) {
        const headers = {
          'Content-Type': 'application/json',
          ...customHeaders
        };
        
        const token = this.getToken();
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        return headers;
      },
      
      // Generic request method
      request: async function(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        
        try {
          // Get authentication token
          const token = this.getToken();
          
          // Create headers with authentication token
          const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
          };
          
          if (token) {
            headers['Authorization'] = `Bearer ${token}`;
          }
          
          // Enhanced logging for debugging
          console.log('======= API REQUEST DEBUG =======');
          console.log(`URL: ${url}`);
          console.log('Method:', options.method || 'GET');
          console.log('Headers:', headers);
          if (options.body) {
            console.log('Body:', options.body);
          }
          
          const response = await fetch(url, {
            ...options,
            headers: headers
          });
          
          // Log response status and details
          console.log('Response Status:', response.status);
          console.log('Response Status Text:', response.statusText);
          
          // Handle unauthorized errors (token expired/invalid)
          if (response.status === 401) {
            console.error('Authentication failed - 401 Unauthorized');
            Dashboard.handleUnauthorized();
            throw new Error('Unauthorized: Please login again');
          }
          
          // Try to parse JSON response
          let data;
          const contentType = response.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            data = await response.json();
            console.log('Response Data:', data);
          } else {
            data = await response.text();
            console.log('Response Text:', data);
            // Try to parse it as JSON anyway
            try {
              data = JSON.parse(data);
            } catch (e) {
              // Not JSON, keep as text
            }
          }
          
          console.log('======= END DEBUG =======');
          
          // Handle API errors
          if (!response.ok) {
            throw new Error(data.error || `Server error: ${response.status} ${response.statusText}`);
          }
          
          return data;
        } catch (error) {
          console.error(`API Request Error (${endpoint}):`, error);
          
          if (error.name === 'TypeError' && error.message.includes('NetworkError')) {
            Dashboard.showNotification('Network error. Please check your internet connection.', 'error');
          } else if (error.name === 'TypeError' && error.message.includes('Failed to fetch')) {
            Dashboard.showNotification('API server unavailable. Please try again later.', 'error');
          } else {
            Dashboard.showNotification(error.message || 'An error occurred while connecting to the server', 'error');
          }
          throw error;
        }
      },
      
      // HTTP method wrappers
      get: function(endpoint, params = {}) {
        const queryParams = new URLSearchParams(params).toString();
        const url = queryParams ? `${endpoint}?${queryParams}` : endpoint;
        
        return this.request(url, { method: 'GET' });
      },
      
      post: function(endpoint, data = {}, customHeaders = {}) {
        return this.request(endpoint, {
          method: 'POST',
          body: JSON.stringify(data),
          headers: customHeaders
        });
      },
      
      put: function(endpoint, data = {}, customHeaders = {}) {
        return this.request(endpoint, {
          method: 'PUT',
          body: JSON.stringify(data),
          headers: customHeaders
        });
      },
      
      delete: function(endpoint, customHeaders = {}) {
        return this.request(endpoint, { 
          method: 'DELETE',
          headers: customHeaders
        });
      }
    };
  },

  // Check if user is authenticated and redirect if needed
  checkAuthentication: function() {
    const currentPage = window.location.pathname;
    
    // Skip authentication checks completely on login and register pages
    if (currentPage.includes('login') || currentPage.includes('register')) {
      return true;
    }
    
    // Check authentication for all other pages
    if (!this.api.isAuthenticated()) {
      // If on any other page but not authenticated, redirect to login
      window.location.href = '/login.html';
      return false;
    }
    
    return true;
  },

  // Handle unauthorized errors (token expired/invalid)
  handleUnauthorized: function() {
    localStorage.removeItem('token');
    localStorage.removeItem('operator_info');
    this.showNotification('Your session has expired. Please login again.', 'error');
    setTimeout(() => {
      window.location.href = '/login.html';
    }, 2000);
  },

  // Logout the user
  logout: async function() {
    try {
      // Clear local tokens
      localStorage.removeItem('token');
      localStorage.removeItem('operator_info');
      
      // Show notification
      this.showNotification('You have been successfully logged out.', 'success');
      
      // Redirect to login page
      setTimeout(() => {
        window.location.href = '/login.html';
      }, 1000);
    } catch (error) {
      console.error('Logout error:', error);
      // Fallback manual logout
      localStorage.removeItem('token');
      localStorage.removeItem('operator_info');
      window.location.href = '/login.html';
    }
  },

  // Show notification/alert
  showNotification: function(message, type = 'info', duration = 5000) {
    // Check if notification container exists, create if not
    let notificationsContainer = document.getElementById('notifications-container');
    
    if (!notificationsContainer) {
      notificationsContainer = document.createElement('div');
      notificationsContainer.id = 'notifications-container';
      notificationsContainer.className = 'notifications-container';
      document.body.appendChild(notificationsContainer);
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    
    // Set notification content
    let icon = '';
    switch (type) {
      case 'success':
        icon = '<i class="feather icon-check-circle"></i>';
        break;
      case 'error':
        icon = '<i class="feather icon-alert-circle"></i>';
        break;
      case 'warning':
        icon = '<i class="feather icon-alert-triangle"></i>';
        break;
      default: // info
        icon = '<i class="feather icon-info"></i>';
    }
    
    notification.innerHTML = `
      <div class="notification-icon">${icon}</div>
      <div class="notification-content">${message}</div>
      <button class="notification-close"><i class="feather icon-x"></i></button>
    `;
    
    // Add notification to container
    notificationsContainer.appendChild(notification);
    
    // Set auto close timeout
    setTimeout(() => {
      notification.classList.add('hide');
      setTimeout(() => {
        notification.remove();
      }, 300); // Match the CSS transition time
    }, duration);
    
    // Add close button event listener
    const closeButton = notification.querySelector('.notification-close');
    closeButton.addEventListener('click', () => {
      notification.classList.add('hide');
      setTimeout(() => {
        notification.remove();
      }, 300); // Match the CSS transition time
    });
    
    // Show the notification with animation
    setTimeout(() => {
      notification.classList.add('show');
    }, 10);
  },

  // Format a date string
  formatDate: function(dateString, includeTime = false) {
    if (!dateString) return 'N/A';
    
    // Handle MySQL datetime format (YYYY-MM-DD HH:mm:ss)
    const date = new Date(dateString.replace(' ', 'T'));
    if (isNaN(date.getTime())) return 'Invalid date';
    
    const options = {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    };
    
    if (includeTime) {
      options.hour = '2-digit';
      options.minute = '2-digit';
    }
    
    return date.toLocaleDateString('en-US', options);
  },

  // Format currency
  formatCurrency: function(amount, currency = null) {
    if (amount === null || amount === undefined) return 'N/A';
    
    // Use the selected currency from localStorage or default to USD
    const activeCurrency = currency || localStorage.getItem('activeCurrency') || 'USD';
    
    // Convert amount if needed
    let convertedAmount = amount;
    if (activeCurrency !== 'USD' && CurrencyConverter.isInitialized()) {
      convertedAmount = CurrencyConverter.convert(amount, 'USD', activeCurrency);
    }
    
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: activeCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(convertedAmount);
  },

  // Validate form inputs
  validateForm: function(formElement) {
    const inputs = formElement.querySelectorAll('input, select, textarea');
    let isValid = true;
    
    inputs.forEach(input => {
      // Reset previous error state
      this.clearInputError(input);
      
      // Check if field is required and empty
      if (input.hasAttribute('required') && !input.value.trim()) {
        this.showInputError(input, 'This field is required');
        isValid = false;
        return;
      }
      
      // Validate email format
      if (input.type === 'email' && input.value.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(input.value.trim())) {
          this.showInputError(input, 'Please enter a valid email address');
          isValid = false;
          return;
        }
      }
      
      // Validate password minimum length
      if (input.type === 'password' && input.value.trim() && input.hasAttribute('minlength')) {
        const minLength = parseInt(input.getAttribute('minlength') || '8');
        if (input.value.length < minLength) {
          this.showInputError(input, `Password must be at least ${minLength} characters`);
          isValid = false;
          return;
        }
      }
      
      // Custom validation based on data attributes
      if (input.dataset.validate) {
        switch (input.dataset.validate) {
          case 'phone':
            if (input.value.trim()) {
              const phoneValidator = window.phoneNumberUtils;
              if (phoneValidator && typeof phoneValidator.validateAndFormatE164 === 'function') {
                const phoneResult = phoneValidator.validateAndFormatE164(input.value.trim());
                if (!phoneResult.isValid) {
                  this.showInputError(input, 'Please enter a valid phone number including country code.');
                  isValid = false;
                }
              }
            }
            break;
            
          case 'match':
            const targetId = input.dataset.match;
            const targetInput = document.getElementById(targetId);
            if (targetInput && input.value !== targetInput.value) {
              this.showInputError(input, `Does not match ${targetInput.labels[0]?.textContent || 'other field'}`);
              isValid = false;
            }
            break;
        }
      }
    });
    
    return isValid;
  },
  
  // Show input error
  showInputError: function(inputElement, message) {
    const formGroup = inputElement.closest('.form-group');
    
    if (formGroup) {
      inputElement.classList.add('is-invalid');
      
      // Create or update error message
      let errorElement = formGroup.querySelector('.form-error-message');
      
      if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.className = 'form-error-message';
        formGroup.appendChild(errorElement);
      }
      
      errorElement.textContent = message;
    }
  },
  
  // Clear input error
  clearInputError: function(inputElement) {
    const formGroup = inputElement.closest('.form-group');
    
    if (formGroup) {
      inputElement.classList.remove('is-invalid');
      
      // Remove error message
      const errorElement = formGroup.querySelector('.form-error-message');
      if (errorElement) {
        errorElement.remove();
      }
    }
  },

  // Debounce function for search inputs etc.
  debounce: function(func, delay = 300) {
    let timeout;
    
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => func.apply(this, args), delay);
    };
  },

  // Handle session expiration
  handleSessionExpired: function() {
    // Clear tokens
    localStorage.removeItem('token');
    localStorage.removeItem('operator_info');
    
    // Notify user
    this.showNotification('Your session has expired. Please login again.', 'error');
    setTimeout(() => {
      window.location.href = '/login.html';
    }, 2000);
  }
};

// Currency Converter module
const CurrencyConverter = {
  rates: {},
  lastUpdated: null,
  updateInterval: 1000 * 60 * 60, // 1 hour
  initialized: false,
  
  // Initialize the converter
  init: async function() {
    try {
      await this.updateRates();
      this.initialized = true;
      
      // Set up toggle UI if needed
      this.setupCurrencyUI();
    } catch (error) {
      console.error('Error initializing currency converter:', error);
    }
  },
  
  // Check if initialized
  isInitialized: function() {
    return this.initialized;
  },
  
  // Update exchange rates
  updateRates: async function() {
    try {
      // Check if update is needed
      if (this.lastUpdated && (Date.now() - this.lastUpdated) < this.updateInterval) {
        return;
      }
      
      // Try to get from localStorage first
      const cachedData = localStorage.getItem('fxRates');
      const cachedTimestamp = localStorage.getItem('fxRatesUpdated');
      
      if (cachedData && cachedTimestamp && (Date.now() - parseInt(cachedTimestamp)) < this.updateInterval) {
        this.rates = JSON.parse(cachedData);
        this.lastUpdated = parseInt(cachedTimestamp);
        return;
      }
      
      // Fetch fresh rates from API
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await response.json();
      
      if (data && data.rates) {
        this.rates = data.rates;
        this.lastUpdated = Date.now();
        
        // Cache in localStorage
        localStorage.setItem('fxRates', JSON.stringify(this.rates));
        localStorage.setItem('fxRatesUpdated', this.lastUpdated.toString());
      }
    } catch (error) {
      console.error('Error updating exchange rates:', error);
      
      // Fall back to cached rates if available
      const cachedData = localStorage.getItem('fxRates');
      if (cachedData) {
        this.rates = JSON.parse(cachedData);
        this.lastUpdated = parseInt(localStorage.getItem('fxRatesUpdated') || Date.now());
      }
    }
  },
  
  // Convert amount between currencies
  convert: function(amount, fromCurrency, toCurrency) {
    if (!amount || !this.rates[fromCurrency] || !this.rates[toCurrency]) {
      return amount;
    }
    
    // Convert via USD
    const amountInUSD = fromCurrency === 'USD' ? amount : amount / this.rates[fromCurrency];
    return toCurrency === 'USD' ? amountInUSD : amountInUSD * this.rates[toCurrency];
  },
  
  // Get list of available currencies
  getAvailableCurrencies: function() {
    return Object.keys(this.rates);
  },
  
  // Setup currency UI
  setupCurrencyUI: function() {
    // Add currency selector to all pages
    const operatorMenu = document.getElementById('operator-menu');
    if (!operatorMenu) return;
    
    // Get active currency from localStorage or default to USD
    const activeCurrency = localStorage.getItem('activeCurrency') || 'USD';
    
    // Create currency selector container
    const currencySelector = document.createElement('div');
    currencySelector.className = 'currency-selector';
    
    // Create toggle button
    const toggleButton = document.createElement('button');
    toggleButton.className = 'btn btn-sm btn-link currency-toggle-btn';
    toggleButton.id = 'currency-toggle';
    toggleButton.textContent = activeCurrency;
    currencySelector.appendChild(toggleButton);
    
    // Create dropdown
    const dropdown = document.createElement('div');
    dropdown.className = 'currency-dropdown';
    dropdown.id = 'currency-dropdown';
    dropdown.style.display = 'none';
    document.body.appendChild(dropdown);
    
    // Add dropdown header
    const header = document.createElement('div');
    header.className = 'currency-dropdown-header';
    header.textContent = 'Select Currency';
    dropdown.appendChild(header);
    
    // Add search box
    const searchContainer = document.createElement('div');
    searchContainer.className = 'currency-search';
    
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'form-control form-control-sm';
    searchInput.id = 'currency-search';
    searchInput.placeholder = 'Search currency';
    
    searchContainer.appendChild(searchInput);
    dropdown.appendChild(searchContainer);
    
    // Create currency list container
    const currencyList = document.createElement('div');
    currencyList.className = 'currency-list';
    dropdown.appendChild(currencyList);
    
    // Place the currency selector next to the operator menu
    const topbarRight = operatorMenu.closest('.d-flex.align-items-center');
    if (topbarRight) {
      // Insert before the theme toggle
      const themeToggle = document.getElementById('theme-toggle');
      if (themeToggle) {
        topbarRight.insertBefore(currencySelector, themeToggle);
      } else {
        topbarRight.appendChild(currencySelector);
      }
    }
    
    // Populate currency list
    const popularCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR'];
    
    // Add popular currencies first
    const popularHeader = document.createElement('div');
    popularHeader.className = 'currency-group-header';
    popularHeader.textContent = 'Popular';
    currencyList.appendChild(popularHeader);
    
    popularCurrencies.forEach(code => {
      if (this.rates[code]) {
        const item = document.createElement('a');
        item.className = 'currency-item';
        item.dataset.currency = code;
        item.href = '#';
        if (code === activeCurrency) {
          item.classList.add('active');
        }
        item.textContent = `${code} - ${this.getCurrencyName(code)}`;
        currencyList.appendChild(item);
      }
    });
    
    // Add divider
    const divider = document.createElement('div');
    divider.className = 'currency-divider';
    currencyList.appendChild(divider);
    
    // Add all currencies header
    const allHeader = document.createElement('div');
    allHeader.className = 'currency-group-header';
    allHeader.textContent = 'All Currencies';
    currencyList.appendChild(allHeader);
    
    // Add all currencies
    Object.keys(this.rates).sort().forEach(code => {
      if (!popularCurrencies.includes(code)) {
        const item = document.createElement('a');
        item.className = 'currency-item';
        item.dataset.currency = code;
        item.href = '#';
        if (code === activeCurrency) {
          item.classList.add('active');
        }
        item.textContent = `${code} - ${this.getCurrencyName(code)}`;
        currencyList.appendChild(item);
      }
    });
    
    // Toggle dropdown on button click
    toggleButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (dropdown.style.display === 'none') {
        // Calculate and set the position dynamically
        const operatorRect = operatorMenu.getBoundingClientRect();
        
        // Position dropdown below the operator menu
        dropdown.style.position = 'fixed';
        dropdown.style.top = operatorRect.bottom + 'px';
        dropdown.style.left = (operatorRect.left - 50) + 'px';
        
        dropdown.style.display = 'block';
        
        // Ensure the dropdown is visible within the viewport
        setTimeout(() => {
          const dropdownRect = dropdown.getBoundingClientRect();
          
          // If dropdown extends beyond right edge of the screen
          if (dropdownRect.right > window.innerWidth) {
            const overflow = dropdownRect.right - window.innerWidth;
            dropdown.style.left = (parseInt(dropdown.style.left) - overflow - 10) + 'px';
          }
          
          // If dropdown extends beyond left edge of the screen
          if (dropdownRect.left < 0) {
            dropdown.style.left = '10px';
          }
          
          // If dropdown extends beyond bottom of the screen
          if (dropdownRect.bottom > window.innerHeight) {
            dropdown.style.maxHeight = (window.innerHeight - dropdownRect.top - 20) + 'px';
          }
          
          // Focus the search input
          searchInput.focus();
        }, 0);
      } else {
        dropdown.style.display = 'none';
      }
    });
    
    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!currencySelector.contains(e.target) && !dropdown.contains(e.target)) {
        dropdown.style.display = 'none';
      }
    });
    
    // Ensure dropdown position updates when window is resized
    window.addEventListener('resize', () => {
      if (dropdown.style.display !== 'none') {
        const operatorRect = operatorMenu.getBoundingClientRect();
        
        dropdown.style.top = operatorRect.bottom + 'px';
        dropdown.style.left = (operatorRect.left - 50) + 'px';
        
        // Check boundaries
        const dropdownRect = dropdown.getBoundingClientRect();
        
        if (dropdownRect.right > window.innerWidth) {
          const overflow = dropdownRect.right - window.innerWidth;
          dropdown.style.left = (parseInt(dropdown.style.left) - overflow - 10) + 'px';
        }
        
        if (dropdownRect.left < 0) {
          dropdown.style.left = '10px';
        }
      }
    });
    
    // Currency search functionality
    searchInput.addEventListener('input', function() {
      const searchTerm = this.value.trim().toLowerCase();
      const items = currencyList.querySelectorAll('.currency-item');
      const headers = currencyList.querySelectorAll('.currency-group-header');
      
      let popularVisible = false;
      let othersVisible = false;
      
      items.forEach(item => {
        const text = item.textContent.toLowerCase();
        const isVisible = text.includes(searchTerm);
        item.style.display = isVisible ? 'block' : 'none';
        
        // Track which sections have visible items
        if (isVisible) {
          const isPrevDivider = item.previousElementSibling && 
                               item.previousElementSibling.classList.contains('currency-divider');
          
          if (isPrevDivider || item.nextElementSibling === divider) {
            popularVisible = true;
          } else {
            othersVisible = true;
          }
        }
      });
      
      // Show/hide section headers and divider based on content visibility
      headers[0].style.display = popularVisible ? 'block' : 'none';
      headers[1].style.display = othersVisible ? 'block' : 'none';
      divider.style.display = (popularVisible && othersVisible) ? 'block' : 'none';
    });
    
    // Currency selection
    currencyList.addEventListener('click', (e) => {
      if (e.target.classList.contains('currency-item')) {
        e.preventDefault();
        
        const selectedCurrency = e.target.dataset.currency;
        localStorage.setItem('activeCurrency', selectedCurrency);
        
        // Close dropdown
        dropdown.style.display = 'none';
        
        // Reload page to update all currency values
        window.location.reload();
      }
    });
    
    // Initialize feather icons
    setTimeout(() => {
      if (window.feather) {
        feather.replace();
      }
    }, 100);
    
    // Add comprehensive styles for the currency selector
    const style = document.createElement('style');
    style.textContent = `
      /* Currency Selector Styles */
      .currency-selector {
        display: inline-block;
        vertical-align: middle;
        margin-left: 5px;
      }
      
      .currency-toggle-btn {
        padding: 2px 5px;
        font-size: 0.75rem;
        color: var(--text-muted, #999);
        text-decoration: none;
        border: none;
      }
      
      .currency-toggle-btn:hover {
        color: var(--text-primary, #333);
        background: transparent;
      }
      
      .currency-dropdown {
        position: fixed;
        z-index: 9999;
        width: 280px;
        background-color: var(--bg-card, #fff);
        border: 1px solid var(--border-color, #ddd);
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        overflow: hidden;
        max-height: calc(100vh - 100px); /* Prevent overflow beyond viewport */
        display: none;
      }
      
      .currency-dropdown-header {
        padding: 10px 15px;
        font-size: 12px;
        font-weight: 600;
        color: var(--text-muted, #777);
        background-color: var(--bg-light, #f8f9fa);
        border-bottom: 1px solid var(--border-color, #ddd);
        text-transform: uppercase;
      }
      
      .currency-search {
        padding: 10px;
        border-bottom: 1px solid var(--border-color, #ddd);
      }
      
      .currency-list {
        max-height: 250px;
        overflow-y: auto;
      }
      
      .currency-group-header {
        padding: 8px 15px;
        font-size: 11px;
        font-weight: 600;
        color: var(--text-muted, #777);
        background-color: var(--bg-light, #f8f9fa);
        text-transform: uppercase;
      }
      
      .currency-divider {
        height: 1px;
        background-color: var(--border-color, #ddd);
        margin: 5px 0;
      }
      
      .currency-item {
        display: block;
        padding: 8px 15px;
        color: var(--text-primary, #333);
        text-decoration: none;
        transition: background-color 0.2s;
      }
      
      .currency-item:hover {
        background-color: var(--bg-hover, #f0f0f0);
        text-decoration: none;
        color: var(--text-primary, #333);
      }
      
      .currency-item.active {
        background-color: var(--color-primary, #0d6efd);
        color: white;
      }
      
      /* Dark mode adjustments */
      [data-theme="dark"] .currency-dropdown {
        background-color: var(--bg-card, #222);
        border-color: var(--border-color, #444);
      }
      
      [data-theme="dark"] .currency-dropdown-header,
      [data-theme="dark"] .currency-group-header {
        background-color: var(--bg-dark, #333);
        color: var(--text-muted, #aaa);
      }
      
      [data-theme="dark"] .currency-divider {
        background-color: var(--border-color, #444);
      }
      
      [data-theme="dark"] .currency-item {
        color: var(--text-primary, #eee);
      }
      
      [data-theme="dark"] .currency-item:hover {
        background-color: rgba(255, 255, 255, 0.1);
        color: var(--text-primary, #fff);
      }
    `;
    document.head.appendChild(style);
  },
  
  // Get currency name
  getCurrencyName: function(code) {
    const currencyNames = {
      'USD': 'US Dollar',
      'EUR': 'Euro',
      'GBP': 'British Pound',
      'JPY': 'Japanese Yen',
      'CAD': 'Canadian Dollar',
      'AUD': 'Australian Dollar',
      'CHF': 'Swiss Franc',
      'CNY': 'Chinese Yuan',
      'INR': 'Indian Rupee',
      'RUB': 'Russian Ruble',
      'BRL': 'Brazilian Real',
      'KRW': 'South Korean Won',
      'SGD': 'Singapore Dollar',
      'NZD': 'New Zealand Dollar',
      'MXN': 'Mexican Peso',
      'HKD': 'Hong Kong Dollar',
      'TRY': 'Turkish Lira',
      'ZAR': 'South African Rand',
      'SEK': 'Swedish Krona',
      'NOK': 'Norwegian Krone'
      // Add more currencies as needed
    };
    
    return currencyNames[code] || code;
  }
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  Dashboard.init();
  
  // Initialize currency converter
  CurrencyConverter.init();
  
  // Add notification CSS
  const style = document.createElement('style');
  style.textContent = `
    .notifications-container {
      position: fixed;
      top: 1rem;
      right: 1rem;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
      max-width: 450px;
    }
    
    .notification {
      display: flex;
      align-items: flex-start;
      padding: 1rem;
      border-radius: 0.375rem;
      background-color: var(--bg-card);
      box-shadow: var(--shadow);
      border-left: 4px solid var(--color-primary);
      transform: translateX(100%);
      opacity: 0;
      transition: transform 0.3s ease, opacity 0.3s ease;
    }
    
    .notification.show {
      transform: translateX(0);
      opacity: 1;
    }
    
    .notification.hide {
      transform: translateX(100%);
      opacity: 0;
    }
    
    .notification-icon {
      margin-right: 0.75rem;
      font-size: 1.25rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .notification-content {
      flex: 1;
      font-size: 0.875rem;
    }
    
    .notification-close {
      background: none;
      border: none;
      font-size: 1rem;
      cursor: pointer;
      color: var(--text-secondary);
      padding: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: color 0.2s ease;
    }
    
    .notification-close:hover {
      color: var(--text-primary);
    }
    
    .notification-success {
      border-left-color: var(--color-success);
    }
    
    .notification-success .notification-icon {
      color: var(--color-success);
    }
    
    .notification-error {
      border-left-color: var(--color-danger);
    }
    
    .notification-error .notification-icon {
      color: var(--color-danger);
    }
    
    .notification-warning {
      border-left-color: var(--color-warning);
    }
    
    .notification-warning .notification-icon {
      color: var(--color-warning);
    }
    
    .is-invalid {
      border-color: var(--color-danger) !important;
    }
    
    .form-error-message {
      color: var(--color-danger);
      font-size: 0.75rem;
      margin-top: 0.25rem;
    }
    
    @media (max-width: 576px) {
      .notifications-container {
        top: auto;
        bottom: 1rem;
        left: 1rem;
        right: 1rem;
      }
      
      .notification {
        max-width: 100%;
      }
    }
  `;
  
  document.head.appendChild(style);
});

// Export Dashboard for use in other modules
window.Dashboard = Dashboard; 
