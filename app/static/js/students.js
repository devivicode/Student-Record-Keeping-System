/**
 * ============================================================================
 * Student Record Keeping System - Students Management JavaScript
 * ============================================================================
 * Handles CRUD operations for student management with API integration
 */

let allStudents = [];
let filteredStudents = [];
let currentPage = 1;
let itemsPerPage = 10;
let currentSortField = 'name';
let sortDirection = 'asc';

/**
 * Initialize students page on load
 */
document.addEventListener('DOMContentLoaded', async function() {
    await loadStudents();
    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keyup', debounce(searchStudents, 300));
    }
}

/**
 * Debounce helper function
 */
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

/**
 * Load all students from API
 */
async function loadStudents() {
    try {
        const tableBody = document.getElementById('studentsTableBody');
        if (tableBody) {
            UI.showLoading(tableBody, 'Loading students...');
        }
        
        const response = await API.apiGet('/students');
        allStudents = response.data || [];
        filteredStudents = [...allStudents];
        
        displayStudents();
    } catch (error) {
        Notifications.showErrorToast('Failed to load students: ' + error.message);
        console.error('Load students error:', error);
    }
}

/**
 * Display students in table with pagination
 */
function displayStudents() {
    const tableBody = document.getElementById('studentsTableBody');
    if (!tableBody) return;
    
    if (filteredStudents.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i>No students found
                </td>
            </tr>
        `;
        document.getElementById('paginationContainer').innerHTML = '';
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedStudents = filteredStudents.slice(startIndex, endIndex);
    
    // Build table rows
    tableBody.innerHTML = paginatedStudents.map(student => `
        <tr>
            <td><strong>#${student.student_id}</strong></td>
            <td>
                <div class="d-flex align-items-center">
                    <div class="avatar-circle bg-primary text-white rounded-circle d-flex align-items-center justify-content-center" style="width: 36px; height: 36px; font-weight: bold;">
                        ${student.first_name.charAt(0)}${student.last_name.charAt(0)}
                    </div>
                    <div class="ms-2">
                        ${UI.escapeHtml(student.first_name)} ${UI.escapeHtml(student.last_name)}
                    </div>
                </div>
            </td>
            <td>${UI.escapeHtml(student.contact_email)}</td>
            <td>${Format.formatDateDisplay(student.date_of_birth)}</td>
            <td>${Format.formatDateDisplay(student.enrollment_date)}</td>
            <td>
                <button class="btn btn-sm btn-info" onclick="openViewStudentModal(${student.student_id})" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-sm btn-warning" onclick="openEditStudentModal(${student.student_id})" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteStudent(${student.student_id})" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    
    // Display pagination
    const paginationContainer = document.getElementById('paginationContainer');
    if (paginationContainer) {
        paginationContainer.innerHTML = Tables.generatePagination(currentPage, totalPages, 'goToPageNumber');
    }
}

/**
 * Navigate to specific page number
 */
function goToPageNumber(pageNum) {
    const totalPages = Math.ceil(filteredStudents.length / itemsPerPage);
    if (pageNum >= 1 && pageNum <= totalPages) {
        currentPage = pageNum;
        displayStudents();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/**
 * Search students by name or email
 */
function searchStudents() {
    const searchTerm = document.getElementById('searchInput')?.value?.toLowerCase() || '';
    
    if (!searchTerm) {
        filteredStudents = [...allStudents];
    } else {
        filteredStudents = Tables.filterArray(allStudents, searchTerm, ['first_name', 'last_name', 'contact_email']);
    }
    
    currentPage = 1;
    displayStudents();
}

/**
 * Reset all filters
 */
function resetFilters() {
    document.getElementById('searchInput').value = '';
    filteredStudents = [...allStudents];
    currentPage = 1;
    currentSortField = 'name';
    sortDirection = 'asc';
    displayStudents();
    Notifications.showInfoToast('Filters reset', 2000);
}

/**
 * Sort table by field
 */
function sortTable(field) {
    if (currentSortField === field) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortField = field;
        sortDirection = 'asc';
    }
    
    switch(field) {
        case 'name':
            filteredStudents = Tables.sortArray(filteredStudents, 'first_name', sortDirection);
            break;
        case 'dob':
            filteredStudents = Tables.sortArray(filteredStudents, 'date_of_birth', sortDirection);
            break;
        case 'enrollment':
            filteredStudents = Tables.sortArray(filteredStudents, 'enrollment_date', sortDirection);
            break;
    }
    
    currentPage = 1;
    displayStudents();
}

/**
 * Open add student modal
 */
function openAddStudentModal() {
    Forms.clearFormErrors('addStudentForm');
    Forms.resetForm('addStudentForm');
    UI.openModal('addStudentModal');
}

/**
 * Submit add student form
 */
async function submitAddStudent(btn) {
    try {
        const firstName = document.getElementById('firstName')?.value?.trim();
        const lastName = document.getElementById('lastName')?.value?.trim();
        const dateOfBirth = document.getElementById('dateOfBirth')?.value;
        const contactEmail = document.getElementById('contactEmail')?.value?.trim();
        const enrollmentDate = document.getElementById('enrollmentDate')?.value;
        
        // Validate required fields
        if (!firstName || !lastName || !dateOfBirth || !contactEmail || !enrollmentDate) {
            Notifications.showWarningToast('Please fill all required fields');
            return;
        }
        
        const submitBtn = btn || event?.target;
        if (submitBtn) UI.disableButton(submitBtn);
        
        const response = await API.apiPost('/students', {
            first_name: firstName,
            last_name: lastName,
            date_of_birth: dateOfBirth,
            contact_email: contactEmail,
            enrollment_date: enrollmentDate
        });
        
        Notifications.showSuccessToast('Student added successfully!');
        UI.closeModal('addStudentModal');
        UI.enableButton(submitBtn, 'Add Student');
        
        await loadStudents();
    } catch (error) {
        UI.enableButton(event.target, 'Add Student');
        Notifications.showErrorToast(error.message || 'Failed to add student');
    }
}

/**
 * Open view student modal
 */
async function openViewStudentModal(studentId) {
    try {
        const response = await API.apiGet(`/students/${studentId}`);
        const student = response.data;
        
        if (student) {
            document.getElementById('viewStudentId').textContent = student.student_id;
            document.getElementById('viewName').textContent = `${UI.escapeHtml(student.first_name)} ${UI.escapeHtml(student.last_name)}`;
            document.getElementById('viewEmail').textContent = UI.escapeHtml(student.contact_email);
            document.getElementById('viewDOB').textContent = Format.formatDateDisplay(student.date_of_birth);
            document.getElementById('viewEnrollment').textContent = Format.formatDateDisplay(student.enrollment_date);
            
            UI.openModal('viewStudentModal');
        }
    } catch (error) {
        Notifications.showErrorToast('Failed to load student details');
    }
}

/**
 * Open edit student modal
 */
async function openEditStudentModal(studentId) {
    try {
        const response = await API.apiGet(`/students/${studentId}`);
        const student = response.data;
        
        if (student) {
            document.getElementById('editStudentId').value = student.student_id;
            document.getElementById('editFirstName').value = student.first_name;
            document.getElementById('editLastName').value = student.last_name;
            document.getElementById('editDateOfBirth').value = student.date_of_birth;
            document.getElementById('editContactEmail').value = student.contact_email;
            document.getElementById('editEnrollmentDate').value = student.enrollment_date;
            
            Forms.clearFormErrors('editStudentForm');
            UI.openModal('editStudentModal');
        }
    } catch (error) {
        Notifications.showErrorToast('Failed to load student for editing');
    }
}

/**
 * Submit edit student form
 */
async function submitEditStudent(btn) {
    try {
        const studentId = document.getElementById('editStudentId').value;
        const firstName = document.getElementById('editFirstName')?.value?.trim();
        const lastName = document.getElementById('editLastName')?.value?.trim();
        const dateOfBirth = document.getElementById('editDateOfBirth')?.value;
        const contactEmail = document.getElementById('editContactEmail')?.value?.trim();
        const enrollmentDate = document.getElementById('editEnrollmentDate')?.value;
        
        if (!firstName || !lastName || !dateOfBirth || !contactEmail || !enrollmentDate) {
            Notifications.showWarningToast('Please fill all required fields');
            return;
        }
        
        const submitBtn = btn || event?.target;
        if (submitBtn) UI.disableButton(submitBtn);
        
        await API.apiPut(`/students/${studentId}`, {
            first_name: firstName,
            last_name: lastName,
            date_of_birth: dateOfBirth,
            contact_email: contactEmail,
            enrollment_date: enrollmentDate
        });
        
        Notifications.showSuccessToast('Student updated successfully!');
        UI.closeModal('editStudentModal');
        UI.enableButton(submitBtn, 'Update Student');
        
        await loadStudents();
    } catch (error) {
        UI.enableButton(event.target, 'Update Student');
        Notifications.showErrorToast(error.message || 'Failed to update student');
    }
}

/**
 * Delete student
 */
async function deleteStudent(studentId) {
    if (!confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
        return;
    }
    
    try {
        await API.apiDelete(`/students/${studentId}`);
        Notifications.showSuccessToast('Student deleted successfully!');
        await loadStudents();
    } catch (error) {
        Notifications.showErrorToast(error.message || 'Failed to delete student');
    }
}
