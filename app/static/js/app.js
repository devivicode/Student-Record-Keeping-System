/**
 * ============================================================================
 * Student Record Keeping System - Application Utilities
 * ============================================================================
 * Centralized JavaScript utilities for API interactions, error handling,
 * and UI management across the admin panel
 */

// ============================================================================
// API Configuration
// ============================================================================

const API_BASE_URL = '/api';
const TOAST_DURATION = 4000; // milliseconds

/**
 * Debug mode flag - set to true to log all API calls
 */
const DEBUG_MODE = false;

// ============================================================================
// Toast Notification System
// ============================================================================

/**
 * Show toast notification for success messages
 * @param {string} message - The success message to display
 * @param {number} duration - Duration in milliseconds (default: 4000)
 */
function showSuccessToast(message, duration = TOAST_DURATION) {
    showToast(message, 'success', duration);
}

/**
 * Show toast notification for error messages
 * @param {string} message - The error message to display
 * @param {number} duration - Duration in milliseconds (default: 5000)
 */
function showErrorToast(message, duration = 5000) {
    showToast(message, 'danger', duration);
}

/**
 * Show toast notification for warning messages
 * @param {string} message - The warning message to display
 * @param {number} duration - Duration in milliseconds (default: 4000)
 */
function showWarningToast(message, duration = TOAST_DURATION) {
    showToast(message, 'warning', duration);
}

/**
 * Show toast notification for info messages
 * @param {string} message - The info message to display
 * @param {number} duration - Duration in milliseconds (default: 4000)
 */
function showInfoToast(message, duration = TOAST_DURATION) {
    showToast(message, 'info', duration);
}

/**
 * Generic toast notification function
 * Creates and displays a Bootstrap toast notification
 * @param {string} message - The message to display
 * @param {string} type - 'success', 'danger', 'warning', 'info'
 * @param {number} duration - Duration in milliseconds
 */
function showToast(message, type = 'info', duration = TOAST_DURATION) {
    // Ensure toast container exists
    let toastContainer = document.getElementById('toastContainer');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toastContainer';
        toastContainer.style.position = 'fixed';
        toastContainer.style.top = '20px';
        toastContainer.style.right = '20px';
        toastContainer.style.zIndex = '9999';
        document.body.appendChild(toastContainer);
    }

    // Create toast element
    const toastId = 'toast_' + Date.now();
    const toastHTML = `
        <div id="${toastId}" class="toast align-items-center text-white bg-${type} border-0" role="alert">
            <div class="d-flex">
                <div class="toast-body">
                    ${escapeHtml(message)}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { delay: duration });
    toast.show();

    // Remove toast element after it's hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// ============================================================================
// API Fetch Functions
// ============================================================================

/**
 * Generic fetch wrapper for API calls
 * Handles common error scenarios and logging
 * @param {string} endpoint - API endpoint (without base URL)
 * @param {object} options - Fetch options (method, body, headers, etc.)
 * @returns {Promise<object>} - Parsed JSON response
 */
async function apiFetch(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultHeaders = {
        'Content-Type': 'application/json',
    };

    const config = {
        headers: { ...defaultHeaders, ...options.headers },
        ...options,
    };

    if (DEBUG_MODE) {
        console.log(`[API] ${config.method || 'GET'} ${url}`, config);
    }

    try {
        const response = await fetch(url, config);
        const data = await response.json().catch(() => ({}));

        if (DEBUG_MODE) {
            console.log(`[API Response] ${response.status}`, data);
        }

        if (!response.ok) {
            const errorMessage = data.message || data.error || 'An error occurred';
            throw new APIError(errorMessage, response.status, data);
        }

        return data;
    } catch (error) {
        if (error instanceof APIError) {
            throw error;
        }
        throw new APIError(error.message || 'Network error', 0, {});
    }
}

/**
 * GET request to API
 * @param {string} endpoint - API endpoint
 * @param {object} options - Additional fetch options
 * @returns {Promise<object>} - API response data
 */
async function apiGet(endpoint, options = {}) {
    return apiFetch(endpoint, { method: 'GET', ...options });
}

/**
 * POST request to API
 * @param {string} endpoint - API endpoint
 * @param {object} data - Request body data
 * @param {object} options - Additional fetch options
 * @returns {Promise<object>} - API response data
 */
async function apiPost(endpoint, data = {}, options = {}) {
    return apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(data),
        ...options,
    });
}

/**
 * PUT request to API
 * @param {string} endpoint - API endpoint
 * @param {object} data - Request body data
 * @param {object} options - Additional fetch options
 * @returns {Promise<object>} - API response data
 */
async function apiPut(endpoint, data = {}, options = {}) {
    return apiFetch(endpoint, {
        method: 'PUT',
        body: JSON.stringify(data),
        ...options,
    });
}

/**
 * DELETE request to API
 * @param {string} endpoint - API endpoint
 * @param {object} options - Additional fetch options
 * @returns {Promise<object>} - API response data
 */
async function apiDelete(endpoint, options = {}) {
    return apiFetch(endpoint, {
        method: 'DELETE',
        ...options,
    });
}

// ============================================================================
// Custom Error Class
// ============================================================================

class APIError extends Error {
    constructor(message, status, data) {
        super(message);
        this.name = 'APIError';
        this.status = status;
        this.data = data;
    }
}

// ============================================================================
// UI Utility Functions
// ============================================================================

/**
 * Show loading state on an element
 * @param {string|Element} element - Element ID or DOM element
 * @param {string} message - Loading message
 */
function showLoading(element, message = 'Loading...') {
    const el = typeof element === 'string' ? document.getElementById(element) : element;
    if (el) {
        el.innerHTML = `<div class="text-center py-4">
            <div class="spinner-border text-primary me-2" role="status"></div>
            <span class="text-muted">${escapeHtml(message)}</span>
        </div>`;
    }
}

/**
 * Hide loading state on an element
 * @param {string|Element} element - Element ID or DOM element
 */
function hideLoading(element) {
    const el = typeof element === 'string' ? document.getElementById(element) : element;
    if (el) {
        el.style.display = 'none';
    }
}

/**
 * Disable a button and show loading state
 * @param {string|Element} button - Button ID or DOM element
 */
function disableButton(button) {
    const btn = typeof button === 'string' ? document.getElementById(button) : button;
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span>Loading...';
    }
}

/**
 * Enable a button and restore text
 * @param {string|Element} button - Button ID or DOM element
 * @param {string} text - Text to display
 */
function enableButton(button, text = 'Submit') {
    const btn = typeof button === 'string' ? document.getElementById(button) : button;
    if (btn) {
        btn.disabled = false;
        btn.textContent = text;
    }
}

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} - Escaped text
 */
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
}

// ============================================================================
// Data Formatting Functions
// ============================================================================

/**
 * Format date to YYYY-MM-DD
 * @param {Date|string} date - Date object or date string
 * @returns {string} - Formatted date
 */
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
}

/**
 * Format date for display (e.g., "Jan 15, 2024")
 * @param {Date|string} date - Date object or date string
 * @returns {string} - Formatted date
 */
function formatDateDisplay(date) {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

/**
 * Format datetime for display (e.g., "Jan 15, 2024 10:30 AM")
 * @param {Date|string} datetime - DateTime object or string
 * @returns {string} - Formatted datetime
 */
function formatDateTimeDisplay(datetime) {
    if (!datetime) return '';
    return new Date(datetime).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Calculate attendance percentage
 * @param {number} presentDays - Number of days present
 * @param {number} totalDays - Total days
 * @returns {string} - Percentage string (e.g., "95.5%")
 */
function calculateAttendancePercentage(presentDays, totalDays) {
    if (totalDays === 0) return '0%';
    const percentage = ((presentDays / totalDays) * 100).toFixed(1);
    return `${percentage}%`;
}

/**
 * Calculate grade based on percentage
 * @param {number} percentage - Marks percentage
 * @returns {string} - Grade (A, B, C, D, F)
 */
function calculateGrade(percentage) {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

/**
 * Get color class for grade
 * @param {string} grade - Grade letter
 * @returns {string} - Bootstrap color class
 */
function getGradeColorClass(grade) {
    const colors = {
        'A': 'bg-success',
        'B': 'bg-info',
        'C': 'bg-warning',
        'D': 'bg-danger',
        'F': 'bg-dark'
    };
    return colors[grade] || 'bg-secondary';
}

/**
 * Format currency
 * @param {number} amount - Amount to format
 * @returns {string} - Formatted amount
 */
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

// ============================================================================
// Form Utilities
// ============================================================================

/**
 * Get form data as object
 * @param {string|HTMLFormElement} form - Form ID or form element
 * @returns {object} - Form data as object
 */
function getFormData(form) {
    const formElement = typeof form === 'string' ? document.getElementById(form) : form;
    if (!formElement) return {};

    const formData = new FormData(formElement);
    const data = {};

    for (let [key, value] of formData.entries()) {
        data[key] = value;
    }

    return data;
}

/**
 * Reset form to initial state
 * @param {string|HTMLFormElement} form - Form ID or form element
 */
function resetForm(form) {
    const formElement = typeof form === 'string' ? document.getElementById(form) : form;
    if (formElement) {
        formElement.reset();
    }
}

/**
 * Show form validation error
 * @param {string|Element} field - Field ID or element
 * @param {string} message - Error message
 */
function showFieldError(field, message) {
    const fieldElement = typeof field === 'string' ? document.getElementById(field) : field;
    if (fieldElement) {
        fieldElement.classList.add('is-invalid');
        const feedback = fieldElement.parentElement.querySelector('.invalid-feedback');
        if (feedback) {
            feedback.textContent = message;
            feedback.style.display = 'block';
        }
    }
}

/**
 * Clear form validation errors
 * @param {string|HTMLFormElement} form - Form ID or form element
 */
function clearFormErrors(form) {
    const formElement = typeof form === 'string' ? document.getElementById(form) : form;
    if (!formElement) return;

    formElement.querySelectorAll('.form-control, .form-select').forEach(input => {
        input.classList.remove('is-invalid', 'is-valid');
        const feedback = input.parentElement.querySelector('.invalid-feedback, .valid-feedback');
        if (feedback) {
            feedback.style.display = 'none';
        }
    });
}

/**
 * Validate required fields in form
 * @param {string|HTMLFormElement} form - Form ID or form element
 * @param {array} fields - Array of field names/IDs to validate
 * @returns {boolean} - True if all fields are valid
 */
function validateRequiredFields(form, fields) {
    const formElement = typeof form === 'string' ? document.getElementById(form) : form;
    if (!formElement) return false;

    clearFormErrors(formElement);
    let isValid = true;

    fields.forEach(fieldName => {
        const field = document.getElementById(fieldName);
        if (!field || !field.value.trim()) {
            showFieldError(field, 'This field is required');
            isValid = false;
        }
    });

    return isValid;
}

// ============================================================================
// Pagination Utilities
// ============================================================================

/**
 * Generate pagination HTML
 * @param {number} currentPage - Current page number
 * @param {number} totalPages - Total number of pages
 * @param {function} callback - Callback function when page is clicked
 * @returns {string} - HTML string for pagination
 */
function generatePagination(currentPage, totalPages, callback) {
    if (totalPages <= 1) return '';

    let html = '';

    // Previous button
    if (currentPage > 1) {
        html += `<li class="page-item"><a class="page-link" href="#" onclick="event.preventDefault(); ${callback}(${currentPage - 1})">Previous</a></li>`;
    } else {
        html += '<li class="page-item disabled"><span class="page-link">Previous</span></li>';
    }

    // Page numbers
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);

    if (startPage > 1) {
        html += `<li class="page-item"><a class="page-link" href="#" onclick="event.preventDefault(); ${callback}(1)">1</a></li>`;
        if (startPage > 2) {
            html += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
    }

    for (let i = startPage; i <= endPage; i++) {
        if (i === currentPage) {
            html += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
        } else {
            html += `<li class="page-item"><a class="page-link" href="#" onclick="event.preventDefault(); ${callback}(${i})">${i}</a></li>`;
        }
    }

    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            html += '<li class="page-item disabled"><span class="page-link">...</span></li>';
        }
        html += `<li class="page-item"><a class="page-link" href="#" onclick="event.preventDefault(); ${callback}(${totalPages})">${totalPages}</a></li>`;
    }

    // Next button
    if (currentPage < totalPages) {
        html += `<li class="page-item"><a class="page-link" href="#" onclick="event.preventDefault(); ${callback}(${currentPage + 1})">Next</a></li>`;
    } else {
        html += '<li class="page-item disabled"><span class="page-link">Next</span></li>';
    }

    return html;
}

// ============================================================================
// Table Utilities
// ============================================================================

/**
 * Sort array of objects by key
 * @param {array} array - Array to sort
 * @param {string} key - Key to sort by
 * @param {string} order - 'asc' or 'desc'
 * @returns {array} - Sorted array
 */
function sortArray(array, key, order = 'asc') {
    const sorted = [...array].sort((a, b) => {
        const aVal = a[key];
        const bVal = b[key];

        if (aVal < bVal) return order === 'asc' ? -1 : 1;
        if (aVal > bVal) return order === 'asc' ? 1 : -1;
        return 0;
    });

    return sorted;
}

/**
 * Filter array of objects by keyword in multiple fields
 * @param {array} array - Array to filter
 * @param {string} keyword - Search keyword
 * @param {array} fields - Fields to search in
 * @returns {array} - Filtered array
 */
function filterArray(array, keyword, fields) {
    if (!keyword) return array;

    const lowerKeyword = keyword.toLowerCase();
    return array.filter(item => {
        return fields.some(field => {
            const value = item[field];
            return value && value.toString().toLowerCase().includes(lowerKeyword);
        });
    });
}

// ============================================================================
// Modal Utilities
// ============================================================================

/**
 * Open a Bootstrap modal
 * @param {string} modalId - Modal ID
 */
function openModal(modalId) {
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
    }
}

/**
 * Close a Bootstrap modal
 * @param {string} modalId - Modal ID
 */
function closeModal(modalId) {
    const modalElement = document.getElementById(modalId);
    if (modalElement) {
        const modal = bootstrap.Modal.getInstance(modalElement);
        if (modal) {
            modal.hide();
        }
    }
}

// ============================================================================
// Date/Time Utilities
// ============================================================================

/**
 * Get today's date in YYYY-MM-DD format
 * @returns {string} - Today's date
 */
function getToday() {
    return formatDate(new Date());
}

/**
 * Get yesterday's date in YYYY-MM-DD format
 * @returns {string} - Yesterday's date
 */
function getYesterday() {
    const date = new Date();
    date.setDate(date.getDate() - 1);
    return formatDate(date);
}

/**
 * Set today's date to a date input field
 * @param {string|Element} field - Field ID or element
 */
function setTodayDate(field) {
    const fieldElement = typeof field === 'string' ? document.getElementById(field) : field;
    if (fieldElement) {
        fieldElement.value = getToday();
    }
}

/**
 * Get date range (last N days)
 * @param {number} days - Number of days
 * @returns {object} - Object with startDate and endDate
 */
function getDateRange(days) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    return {
        startDate: formatDate(startDate),
        endDate: formatDate(endDate)
    };
}

// ============================================================================
// Common Initialization
// ============================================================================

/**
 * Initialize page - called on document ready
 * Sets up common event listeners and initial state
 */
function initializePage() {
    // Set current date in dashboard if element exists
    const currentDateElement = document.getElementById('currentDate');
    if (currentDateElement) {
        currentDateElement.textContent = formatDateDisplay(new Date());
    }

    // Set today's date in attendance date picker if it exists
    const attendanceDateElement = document.getElementById('attendanceDate');
    if (attendanceDateElement) {
        attendanceDateElement.value = getToday();
    }

    // Log when page initialized
    if (DEBUG_MODE) {
        console.log('[App] Page initialized at', new Date().toISOString());
    }
}

/**
 * Initialize all tooltips on page
 */
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map((tooltipTriggerEl) => new bootstrap.Tooltip(tooltipTriggerEl));
}

/**
 * Initialize all popovers on page
 */
function initializePopovers() {
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map((popoverTriggerEl) => new bootstrap.Popover(popoverTriggerEl));
}

// ============================================================================
// Export functions
// ============================================================================

// Make all functions available globally
window.API = {
    apiFetch,
    apiGet,
    apiPost,
    apiPut,
    apiDelete,
    APIError
};

window.UI = {
    showLoading,
    hideLoading,
    disableButton,
    enableButton,
    escapeHtml,
    openModal,
    closeModal,
    initializeTooltips,
    initializePopovers
};

window.Notifications = {
    showSuccessToast,
    showErrorToast,
    showWarningToast,
    showInfoToast,
    showToast
};

window.Format = {
    formatDate,
    formatDateDisplay,
    formatDateTimeDisplay,
    calculateAttendancePercentage,
    calculateGrade,
    getGradeColorClass,
    formatCurrency
};

window.Forms = {
    getFormData,
    resetForm,
    showFieldError,
    clearFormErrors,
    validateRequiredFields
};

window.Tables = {
    sortArray,
    filterArray,
    generatePagination
};

window.DateTime = {
    getToday,
    getYesterday,
    setTodayDate,
    getDateRange
};

// Initialize page when DOM is ready
document.addEventListener('DOMContentLoaded', initializePage);
