/**
 * Private Flights - Operator Dashboard
 * Registration Page JavaScript
 * © 2024 Private Flights Ltd, Company No. 15448311
 */

document.addEventListener('DOMContentLoaded', function () {
    // Replace feather icons
    feather.replace();

    // Handle form submission
    const registerForm = document.getElementById('register-form');
    const registerAlert = document.getElementById('register-alert');
    const registerButton = document.getElementById('register-button');
    const registerSpinner = document.getElementById('register-spinner');

    registerForm.addEventListener('submit', async function (e) {
        e.preventDefault();

        // Hide previous alerts
        registerAlert.classList.add('d-none');

        // Show loading indicator
        registerButton.disabled = true;
        registerSpinner.classList.remove('d-none');

        // Validate form
        if (!Dashboard.validateForm(registerForm)) {
            registerButton.disabled = false;
            registerSpinner.classList.add('d-none');
            return;
        }

        // Validate password match
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirm-password').value;

        // Validate password requirements
        const passwordRegex = /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])[A-Za-z\d!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]{8,}$/;
        if (!passwordRegex.test(password)) {
            registerAlert.textContent = 'Password must be at least 8 characters long and contain at least one uppercase letter, one number, and one special character';
            registerAlert.classList.remove('d-none');
            registerButton.disabled = false;
            registerSpinner.classList.add('d-none');
            return;
        }

        if (password !== confirmPassword) {
            registerAlert.textContent = 'Passwords do not match.';
            registerAlert.classList.remove('d-none');
            registerButton.disabled = false;
            registerSpinner.classList.add('d-none');
            return;
        }

        // Validate email format
        const email = document.getElementById('email').value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            registerAlert.textContent = 'Please enter a valid email address.';
            registerAlert.classList.remove('d-none');
            registerButton.disabled = false;
            registerSpinner.classList.add('d-none');
            return;
        }

        // Get form values
        const requestData = {
            username: document.getElementById('username').value,
            password: password,
            email: email,
            companyName: document.getElementById('company-name').value
        };

        try {
            // Make API call to register operator
            const response = await fetch(`${Dashboard.api.baseUrl}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });

            // Parse the response
            const data = await response.json();

            // Handle errors
            if (!response.ok) {
                throw new Error(data.error || `Server error: ${response.status}`);
            }

            // Show success message - account is pending approval
            const successMessage = data.message || 'Registration successful! Your account is pending approval. Our team will contact you shortly.';
            
            Dashboard.showNotification(
                successMessage, 
                'success',
                5000
            );

            // Redirect to login page after a delay
            setTimeout(() => {
                window.location.href = '/login.html';
            }, 5000);

        } catch (error) {
            console.error('Registration error:', error);

            // Show specific error messages based on error type
            if (error.message.includes('Username already exists')) {
                registerAlert.textContent = 'This username is already taken. Please choose another one.';
            } else if (error.message.includes('Email already registered')) {
                registerAlert.textContent = 'This email is already registered. Please use another email or contact support.';
            } else {
                registerAlert.textContent = error.message || 'Registration failed. Please try again later.';
            }
            
            registerAlert.classList.remove('d-none');

            // Reset form state
            registerButton.disabled = false;
            registerSpinner.classList.add('d-none');
        }
    });

    // Optional formatting for email validation on input
    const emailInput = document.getElementById('email');
    emailInput.addEventListener('blur', function() {
        // Basic validation on blur
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (this.value && !emailRegex.test(this.value)) {
            this.classList.add('is-invalid');
        } else {
            this.classList.remove('is-invalid');
        }
    });

    // Optional formatting for phone number input
    const phoneInput = document.getElementById('phone');
    phoneInput.addEventListener('input', function () {
        // Basic formatting - you can enhance this as needed
        let input = this.value.replace(/\D/g, '');
        if (input.length > 0 && input[0] !== '+') {
            input = '+' + input;
        }
        this.value = input;
    });
}); 
