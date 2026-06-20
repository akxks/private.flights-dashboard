/**
 * Private Flights - Operator Dashboard
 * Login Page JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Check if already authenticated - redirect to dashboard if so
    const token = localStorage.getItem('token');
    if (token) {
        console.log('User already authenticated, redirecting to dashboard...');
        window.location.href = '/index.html';
        return;
    }

    // Replace feather icons
    feather.replace();

    // Handle form submission
    const loginForm = document.getElementById('login-form');
    const loginAlert = document.getElementById('login-alert');
    const loginButton = document.getElementById('login-button');
    const loginSpinner = document.getElementById('login-spinner');

    loginForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Hide previous alerts
        loginAlert.classList.add('d-none');

        // Show loading indicator
        loginButton.disabled = true;
        loginSpinner.classList.remove('d-none');
        document.getElementById('login-button-text').textContent = "Logging in...";

        // Get form values
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        // Validate fields before submitting
        if (!Dashboard.validateForm(loginForm)) {
            loginButton.disabled = false;
            loginSpinner.classList.add('d-none');
            return;
        }

        try {
            console.log('Starting login process for user:', username);
            
            // Call API service for login
            const response = await ApiService.auth.login(username, password);

            console.log('Authentication successful:', response);

            // Store token in localStorage
            if (response.token) {
                localStorage.setItem('token', response.token);
                console.log('Token stored in localStorage');
            }

            // Success - Show success notification and redirect
            Dashboard.showNotification('Login successful, redirecting...', 'success');

            // Give a moment for token to be stored before redirecting
            setTimeout(() => {
                // Ensure token is saved before redirecting
                if (localStorage.getItem('token')) {
                    window.location.href = '/index.html';
                } else {
                    console.error('Token not saved properly. Please try again.');
                    loginAlert.textContent = 'Login error: Session could not be created. Please try again.';
                    loginAlert.classList.remove('d-none');
                    loginButton.disabled = false;
                    loginSpinner.classList.add('d-none');
                    document.getElementById('login-button-text').textContent = "Sign in";
                }
            }, 500);  // Half-second delay to ensure token is properly saved

        } catch (error) {
            console.error('Authentication error:', error);

            // Handle specific error messages based on error type
            if (error.message.includes('pending approval')) {
                loginAlert.textContent = 'Your account is pending approval. Our team will contact you shortly.';
                loginAlert.className = 'alert alert-warning';
            } else if (error.message.includes('does not have access')) {
                loginAlert.textContent = 'Your account does not have operator dashboard access. Please contact support for assistance.';
                loginAlert.className = 'alert alert-warning';
            } else if (error.message.includes('Invalid credentials') || error.message.includes('Invalid username or password')) {
                loginAlert.textContent = 'Invalid username or password.';
                loginAlert.className = 'alert alert-danger';
            } else {
                loginAlert.textContent = error.message || 'Login failed. Please try again later.';
                loginAlert.className = 'alert alert-danger';
            }
            
            loginAlert.classList.remove('d-none');

            // Reset form state
            loginButton.disabled = false;
            loginSpinner.classList.add('d-none');
            document.getElementById('login-button-text').textContent = "Sign in";
        }
    });

    // Handle "Remember me" checkbox
    const rememberMeCheckbox = document.getElementById('remember-me');

    // Check localStorage for remember me preference
    const rememberedUser = localStorage.getItem('rememberedUser');
    if (rememberedUser) {
        const userData = JSON.parse(rememberedUser);
        document.getElementById('username').value = userData.username || '';
        rememberMeCheckbox.checked = true;
    }

    // Update remember me storage when form is submitted
    loginForm.addEventListener('submit', function() {
        if (rememberMeCheckbox.checked) {
            const userData = {
                username: document.getElementById('username').value
            };
            localStorage.setItem('rememberedUser', JSON.stringify(userData));
        } else {
            localStorage.removeItem('rememberedUser');
        }
    });
}); 
