/**
 * ============================================================================
 * Student Record Keeping System - Attendance Management JavaScript
 * ============================================================================
 * Handles attendance marking, viewing, and statistics
 */

let allAttendance = [];
let filteredAttendance = [];
let allStudents = [];
let currentAttendancePage = 1;
let itemsPerPage = 10;
let selectedStudents = new Set();
let currentEditAttendanceId = null;

/**
 * Initialize attendance page on load
 */
document.addEventListener('DOMContentLoaded', async function() {
    // Set today's date as default
    const attendanceDateInput = document.getElementById('attendanceDate');
    if (attendanceDateInput) {
        attendanceDateInput.value = DateTime.getToday();
    }
    
    await Promise.all([
        loadAttendanceData(),
        loadStudentsList()
    ]);
    
    setupEventListeners();
});

/**
 * Setup event listeners for the page
 */
function setupEventListeners() {
    const attendanceDateInput = document.getElementById('attendanceDate');
    if (attendanceDateInput) {
        attendanceDateInput.addEventListener('change', loadAttendanceData);
    }
    
    const bulkDateInput = document.getElementById('bulkDate');
    if (bulkDateInput) {
        bulkDateInput.value = DateTime.getToday();
    }
}

/**
 * Load attendance data
 */
async function loadAttendanceData() {
    try {
        const tableBody = document.getElementById('attendanceTableBody');
        if (tableBody) {
            UI.showLoading(tableBody, 'Loading students...');
        }
        
        // Load students list
        const response = await API.apiGet('/students');
        allStudents = response.data || [];
        
        displayAttendance();
        updateAttendanceStats();
    } catch (error) {
        Notifications.showErrorToast('Failed to load attendance data: ' + error.message);
        console.error('Load attendance error:', error);
    }
}

/**
 * Load all students
 */
async function loadStudentsList() {
    try {
        const response = await API.apiGet('/students');
        allStudents = response.data || [];
    } catch (error) {
        console.error('Error loading students list:', error);
    }
}

/**
 * Display attendance in table
 */
function displayAttendance() {
    const tableBody = document.getElementById('attendanceTableBody');
    if (!tableBody) return;
    
    if (allStudents.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i>No students found
                </td>
            </tr>
        `;
        document.getElementById('attendancePaginationContainer').innerHTML = '';
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(allStudents.length / itemsPerPage);
    const startIndex = (currentAttendancePage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedStudents = allStudents.slice(startIndex, endIndex);
    
    // Build table rows
    tableBody.innerHTML = paginatedStudents.map(student => `
        <tr>
            <td>
                <input type="checkbox" class="student-checkbox" value="${student.student_id}" 
                       onchange="updateSelectedStudents()">
            </td>
            <td><strong>#${student.student_id}</strong></td>
            <td>${UI.escapeHtml(student.first_name)} ${UI.escapeHtml(student.last_name)}</td>
            <td>${UI.escapeHtml(student.contact_email)}</td>
            <td id="status-${student.student_id}">
                <span class="badge bg-secondary">Not Marked</span>
            </td>
            <td>
                <button class="btn btn-sm btn-outline-primary" onclick="openEditAttendanceModal(${student.student_id}, '${UI.escapeHtml(student.first_name)} ${UI.escapeHtml(student.last_name)}')">
                    <i class="fas fa-edit me-1"></i>Mark
                </button>
            </td>
        </tr>
    `).join('');
    
    // Display pagination
    const paginationContainer = document.getElementById('attendancePaginationContainer');
    if (paginationContainer) {
        paginationContainer.innerHTML = Tables.generatePagination(currentAttendancePage, totalPages, 'goToAttendancePage');
    }
    
    // Load attendance status for all students
    loadAttendanceStatusForStudents();
}

/**
 * Navigate to attendance page
 */
function goToAttendancePage(pageNum) {
    const totalPages = Math.ceil(allStudents.length / itemsPerPage);
    if (pageNum >= 1 && pageNum <= totalPages) {
        currentAttendancePage = pageNum;
        displayAttendance();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/**
 * Load attendance status for all students and update badges
 */
async function loadAttendanceStatusForStudents() {
    const attendanceDate = document.getElementById('attendanceDate')?.value || DateTime.getToday();
    
    try {
        // Fetch all attendance for this date in ONE call
        const res = await API.apiGet(`/attendance?date=${attendanceDate}`);
        const dayAttendanceMap = {};
        (res.data || []).forEach(a => {
            dayAttendanceMap[a.student_id] = a.status;
        });

        allStudents.forEach(student => {
            const statusEl = document.getElementById(`status-${student.student_id}`);
            if (statusEl) {
                const status = dayAttendanceMap[student.student_id];
                if (status) {
                    const statusClass = status === 'Present' ? 'success' :
                        status === 'Absent' ? 'danger' : 'warning';
                    statusEl.innerHTML = `<span class="badge bg-${statusClass}">${status}</span>`;
                } else {
                    statusEl.innerHTML = `<span class="badge bg-secondary">Not Marked</span>`;
                }
            }
        });
    } catch (error) {
        console.error(`Error loading attendance for date ${attendanceDate}:`, error);
    }
}

/**
 * Update attendance statistics
 */
async function updateAttendanceStats() {
    const attendanceDate = document.getElementById('attendanceDate')?.value || DateTime.getToday();
    
    try {
        const res = await API.apiGet(`/attendance?date=${attendanceDate}`);
        const records = res.data || [];
        
        let presentCount = 0, absentCount = 0, excusedCount = 0;
        records.forEach(a => {
            if (a.status === 'Present') presentCount++;
            else if (a.status === 'Absent') absentCount++;
            else if (a.status === 'Excused') excusedCount++;
        });

        // Update stats display
        document.getElementById('presentCount').textContent = presentCount;
        document.getElementById('absentCount').textContent = absentCount;
        document.getElementById('excusedCount').textContent = excusedCount;
        
        const total = presentCount + absentCount + excusedCount;
        const rate = total > 0 ? ((presentCount / total) * 100).toFixed(1) : 0;
        document.getElementById('attendanceRate').textContent = `${rate}%`;
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

/**
 * Filter attendance by status
 */
function filterAttendance() {
    // This would filter displayed records
    // Currently showing all students with their individual status
    updateAttendanceStats();
}

/**
 * Update selected students count
 */
function updateSelectedStudents() {
    const checkboxes = document.querySelectorAll('.student-checkbox:checked');
    selectedStudents.clear();
    checkboxes.forEach(checkbox => {
        selectedStudents.add(parseInt(checkbox.value));
    });
    
    document.getElementById('selectedCount').textContent = selectedStudents.size;
}

/**
 * Select all students
 */
function selectAllStudents() {
    const checkboxes = document.querySelectorAll('.student-checkbox');
    const selectAllCheckbox = document.getElementById('selectAllCheckbox');
    
    checkboxes.forEach(checkbox => {
        checkbox.checked = selectAllCheckbox?.checked ?? false;
    });
    
    updateSelectedStudents();
}

/**
 * Mark all present
 */
function markAllPresent() {
    const checkboxes = document.querySelectorAll('.student-checkbox');
    checkboxes.forEach(checkbox => checkbox.checked = true);
    updateSelectedStudents();
    openMarkBulkAttendanceModal();
}

/**
 * Clear all attendance
 */
function clearAllAttendance() {
    selectedStudents.clear();
    document.querySelectorAll('.student-checkbox').forEach(checkbox => checkbox.checked = false);
    document.getElementById('selectAllCheckbox').checked = false;
    updateSelectedStudents();
}

/**
 * Open mark bulk attendance modal
 */
function markBulkAttendance() {
    if (selectedStudents.size === 0) {
        Notifications.showWarningToast('Please select at least one student');
        return;
    }
    openMarkBulkAttendanceModal();
}

/**
 * Open bulk attendance marking modal
 */
function openMarkBulkAttendanceModal() {
    const bulkDate = document.getElementById('bulkDate');
    if (bulkDate) {
        bulkDate.value = document.getElementById('attendanceDate')?.value || DateTime.getToday();
    }
    UI.openModal('markBulkAttendanceModal');
}

/**
 * Submit bulk attendance marking
 */
async function submitBulkAttendance(btn) {
    try {
        const status = document.getElementById('bulkStatus')?.value;
        const bulkDate = document.getElementById('bulkDate')?.value;
        
        if (!status || !bulkDate) {
            Notifications.showWarningToast('Please select status and date');
            return;
        }
        
        if (selectedStudents.size === 0) {
            Notifications.showWarningToast('No students selected');
            return;
        }
        
        const submitBtn = btn || event?.target;
        if (submitBtn) UI.disableButton(submitBtn);
        
        let successCount = 0;
        for (const studentId of selectedStudents) {
            try {
                await API.apiPost(`/students/${studentId}/attendance`, {
                    date: bulkDate,
                    status: status
                });
                successCount++;
            } catch (error) {
                console.error(`Failed to mark attendance for student ${studentId}:`, error);
            }
        }
        
        Notifications.showSuccessToast(`Attendance marked for ${successCount} student(s)!`);
        UI.closeModal('markBulkAttendanceModal');
        UI.enableButton(submitBtn, 'Mark Attendance');
        
        // Clear selections and reload data
        selectedStudents.clear();
        clearAllAttendance();
        await loadAttendanceData();
        
    } catch (error) {
        UI.enableButton(event.target, 'Mark Attendance');
        Notifications.showErrorToast(error.message || 'Failed to mark attendance');
    }
}

/**
 * Open edit attendance modal
 */
function openEditAttendanceModal(studentId, studentName) {
    currentEditAttendanceId = studentId;
    document.getElementById('editStudentName').textContent = UI.escapeHtml(studentName);
    document.getElementById('editAttendanceDate').value = document.getElementById('attendanceDate')?.value || DateTime.getToday();
    
    // Set initial status if attendance already exists, otherwise reset
    document.getElementById('editAttendanceStatus').value = '';
    
    UI.openModal('editAttendanceModal');
}

/**
 * Submit individual attendance edit
 */
async function submitEditAttendance() {
    try {
        const status = document.getElementById('editAttendanceStatus')?.value;
        const attendanceDate = document.getElementById('editAttendanceDate')?.value;
        
        if (!status || !attendanceDate || !currentEditAttendanceId) {
            Notifications.showWarningToast('Please select status and date');
            return;
        }
        
        const submitBtn = document.getElementById('submitEditAttendanceBtn');
        UI.disableButton(submitBtn);
        
        await API.apiPost(`/students/${currentEditAttendanceId}/attendance`, {
            date: attendanceDate,
            status: status
        });
        
        Notifications.showSuccessToast('Attendance marked successfully!');
        UI.closeModal('editAttendanceModal');
        UI.enableButton(submitBtn, 'Update');
        
        await loadAttendanceData();
        
    } catch (error) {
        UI.enableButton(event.target, 'Update');
        Notifications.showErrorToast(error.message || 'Failed to update attendance');
    }
}
