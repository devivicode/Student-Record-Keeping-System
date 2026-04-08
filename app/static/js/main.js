/* ============================================================================
   MAIN.JS - Core functionality and utilities
   ============================================================================ */

// API Base URL
const API_BASE_URL = '/api';

// Alert Container
const ALERT_CONTAINER = '#alertContainer';

/* ============================================================================
   UTILITY FUNCTIONS
   ============================================================================ */

/**
 * Show notification message
 * @param {string} message - Message to display
 * @param {string} type - alert, success, danger, warning, info
 * @param {number} duration - Duration in ms (0 = no auto-dismiss)
 */
function showAlert(message, type = 'success', duration = 4000) {
    const alertId = `alert-${Date.now()}`;
    const alertHTML = `
        <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show slide-up" role="alert">
            <i class="fas fa-info-circle me-2"></i>
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    $(ALERT_CONTAINER).append(alertHTML);
    
    if (duration > 0) {
        setTimeout(() => {
            $(`#${alertId}`).fadeOut(300, function() {
                $(this).remove();
            });
        }, duration);
    }
}

/**
 * Show loading spinner
 */
function showSpinner() {
    const spinner = `
        <div class="loading-spinner show">
            <div class="spinner-border" role="status">
                <span class="visually-hidden">Loading...</span>
            </div>
        </div>
    `;
    $('body').append(spinner);
}

/**
 * Hide loading spinner
 */
function hideSpinner() {
    $('.loading-spinner').remove();
}

/**
 * Format date to YYYY-MM-DD
 * @param {Date} date - Date object
 * @returns {string} Formatted date
 */
function formatDate(date) {
    if (!date) return '';
    if (typeof date === 'string') return date;
    
    const d = new Date(date);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${month}-${day}`;
}

/**
 * Parse date string to Date object
 * @param {string} dateString - Date string (YYYY-MM-DD or ISO format)
 * @returns {Date} Date object
 */
function parseDate(dateString) {
    return new Date(dateString);
}

/**
 * Format date for display
 * @param {string|Date} date - Date to format
 * @returns {string} Formatted date (DD/MM/YYYY)
 */
function displayDate(date) {
    if (!date) return '';
    
    const d = new Date(date);
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${day}/${month}/${d.getFullYear()}`;
}

/**
 * Calculate percentage
 * @param {number} obtained - Marks obtained
 * @param {number} total - Total marks
 * @returns {number} Percentage
 */
function calculatePercentage(obtained, total) {
    if (!total || total === 0) return 0;
    return ((obtained / total) * 100).toFixed(2);
}

/**
 * Get grade based on percentage
 * @param {number} percentage - Percentage
 * @returns {string} Grade (A, B, C, D, F)
 */
function getGrade(percentage) {
    percentage = parseFloat(percentage);
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

/**
 * Validate email format
 * @param {string} email - Email to validate
 * @returns {boolean} Is valid email
 */
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate date format (YYYY-MM-DD)
 * @param {string} dateString - Date string to validate
 * @returns {boolean} Is valid date
 */
function isValidDate(dateString) {
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(dateString)) return false;
    
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date);
}

/**
 * Check if date is in the past
 * @param {string} dateString - Date string (YYYY-MM-DD)
 * @returns {boolean} Is date in past
 */
function isPastDate(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
}

/**
 * Confirm action with user
 * @param {string} message - Confirmation message
 * @returns {boolean} User confirmed action
 */
function confirmAction(message = 'Are you sure you want to proceed?') {
    return confirm(message);
}

/**
 * Navigate to page
 * @param {string} url - URL to navigate to
 */
function goToPage(url) {
    window.location.href = url;
}

/**
 * Export data to CSV
 * @param {string} filename - Output filename
 * @param {Array} headers - CSV headers
 * @param {Array} data - CSV data rows
 */
function exportToCSV(filename, headers, data) {
    let csv = headers.join(',') + '\n';
    data.forEach(row => {
        csv += row.map(cell => {
            // Escape quotes and wrap in quotes if contains comma
            if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))) {
                return `"${cell.replace(/"/g, '""')}"`;
            }
            return cell;
        }).join(',') + '\n';
    });
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = $('<a></a>')
        .attr('href', window.URL.createObjectURL(blob))
        .attr('download', filename);
    link[0].click();
}

/**
 * Truncate text
 * @param {string} text - Text to truncate
 * @param {number} length - Max length
 * @returns {string} Truncated text
 */
function truncateText(text, length = 50) {
    if (!text) return '';
    if (text.length <= length) return text;
    return text.substring(0, length) + '...';
}

/* ============================================================================
   API FUNCTIONS
   ============================================================================ */

/**
 * Fetch API endpoint
 * @param {string} endpoint - API endpoint (/api/students, etc)
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE)
 * @param {object} data - Request body data
 * @returns {Promise} API response
 */
async function fetchAPI(endpoint, method = 'GET', data = null) {
    try {
        const options = {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };
        
        if (data) {
            options.body = JSON.stringify(data);
        }
        
        const response = await fetch(API_BASE_URL + endpoint, options);
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || `API Error: ${response.status}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

/**
 * GET request
 */
async function apiGet(endpoint) {
    return fetchAPI(endpoint, 'GET');
}

/**
 * POST request
 */
async function apiPost(endpoint, data) {
    return fetchAPI(endpoint, 'POST', data);
}

/**
 * PUT request
 */
async function apiPut(endpoint, data) {
    return fetchAPI(endpoint, 'PUT', data);
}

/**
 * DELETE request
 */
async function apiDelete(endpoint) {
    return fetchAPI(endpoint, 'DELETE');
}

/* ============================================================================
   DATE INITIALIZATION
   ============================================================================ */

// Set current date on page load
$(document).ready(function() {
    // Display current date in header if element exists
    const currentDateEl = $('#currentDate');
    if (currentDateEl.length) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date().toLocaleDateString('en-US', options);
        currentDateEl.text(today);
    }
    
    // Set today's date in date inputs
    const today = formatDate(new Date());
    $('input[type="date"]').not('[id*="edit"]').each(function() {
        if (!$(this).val()) {
            $(this).val(today);
        }
    });
});

/* ============================================================================
   ERROR HANDLING
   ============================================================================ */

/**
 * Handle API errors
 * @param {Error} error - Error object
 */
function handleError(error) {
    console.error('Error:', error);
    
    let message = 'An unexpected error occurred. Please try again.';
    
    if (error.message) {
        message = error.message;
    }
    
    showAlert(message, 'danger');
    hideSpinner();
}

/* ============================================================================
   EXPORT DATA
   ============================================================================ */

function exportData() {
    showAlert('Export feature coming soon!', 'info');
}
