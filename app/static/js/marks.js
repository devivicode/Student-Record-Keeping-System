/**
 * ============================================================================
 * Student Record Keeping System - Marks/Academic Records Management JavaScript
 * ============================================================================
 * Handles academic record CRUD operations with filtering and sorting
 */

let allMarks = [];
let filteredMarks = [];
let allStudents = [];
let currentMarksPage = 1;
let itemsPerPage = 10;
let currentSortField = 'student';
let sortDirection = 'asc';

/**
 * Initialize marks page on load
 */
document.addEventListener('DOMContentLoaded', async function() {
    await Promise.all([
        loadMarks(),
        loadStudentsList()
    ]);
    
    setupEventListeners();
});

/**
 * Setup event listeners
 */
function setupEventListeners() {
    const subjectFilter = document.getElementById('subjectFilter');
    const termFilter = document.getElementById('termFilter');
    const marksSearchInput = document.getElementById('marksSearchInput');
    
    if (subjectFilter) {
        subjectFilter.addEventListener('change', filterMarks);
    }
    if (termFilter) {
        termFilter.addEventListener('change', filterMarks);
    }
    if (marksSearchInput) {
        marksSearchInput.addEventListener('keyup', debounce(filterMarks, 300));
    }
}

/**
 * Debounce helper
 */
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

/**
 * Load all marks from API
 */
async function loadMarks() {
    try {
        const tableBody = document.getElementById('marksTableBody');
        if (tableBody) {
            UI.showLoading(tableBody, 'Loading academic records...');
        }
        
        // Load marks for ALL students in ONE call
        const res = await API.apiGet('/marks');
        allMarks = res.data || [];
        
        filteredMarks = [...allMarks];
        displayMarks();
    } catch (error) {
        Notifications.showErrorToast('Failed to load marks: ' + error.message);
        console.error('Load marks error:', error);
    }
}

/**
 * Load all students for dropdown and initial data
 */
async function loadStudentsList() {
    try {
        const response = await API.apiGet('/students');
        allStudents = response.data || [];
        
        // Populate student select dropdown for add form
        const studentSelect = document.getElementById('studentSelect');
        if (studentSelect) {
            studentSelect.innerHTML = '<option value="">Select Student</option>';
            allStudents.forEach(student => {
                const option = document.createElement('option');
                option.value = student.student_id;
                option.textContent = `${student.first_name} ${student.last_name} (#${student.student_id})`;
                studentSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

/**
 * Display marks in table
 */
function displayMarks() {
    const tableBody = document.getElementById('marksTableBody');
    if (!tableBody) return;
    
    if (filteredMarks.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i>No academic records found
                </td>
            </tr>
        `;
        document.getElementById('marksPaginationContainer').innerHTML = '';
        return;
    }
    
    // Calculate pagination
    const totalPages = Math.ceil(filteredMarks.length / itemsPerPage);
    const startIndex = (currentMarksPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedMarks = filteredMarks.slice(startIndex, endIndex);
    
    // Build table rows
    tableBody.innerHTML = paginatedMarks.map(record => {
        const percentage = (record.marks_obtained / record.total_marks) * 100;
        const grade = Format.calculateGrade(percentage);
        const gradeColorClass = Format.getGradeColorClass(grade);
        
        const student = allStudents.find(s => s.student_id === record.student_id);
        const studentName = student ? `${UI.escapeHtml(student.first_name)} ${UI.escapeHtml(student.last_name)}` : 'Unknown';
        
        return `
            <tr>
                <td>${studentName}</td>
                <td>${UI.escapeHtml(record.subject_name)}</td>
                <td>${UI.escapeHtml(record.exam_term)}</td>
                <td><strong>${record.marks_obtained}</strong></td>
                <td>${record.total_marks}</td>
                <td>
                    <strong>${percentage.toFixed(1)}%</strong>
                    <div class="progress mt-1" style="height: 5px;">
                        <div class="progress-bar" style="width: ${percentage}%"></div>
                    </div>
                </td>
                <td>
                    <span class="badge ${gradeColorClass}" style="font-size: 0.9rem;">
                        ${grade}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-warning" onclick="openEditMarksModal(${record.record_id})" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteMarks(${record.record_id})" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    // Display pagination
    const paginationContainer = document.getElementById('marksPaginationContainer');
    if (paginationContainer) {
        paginationContainer.innerHTML = Tables.generatePagination(currentMarksPage, totalPages, 'goToMarksPage');
    }
}

/**
 * Navigate to marks page
 */
function goToMarksPage(pageNum) {
    const totalPages = Math.ceil(filteredMarks.length / itemsPerPage);
    if (pageNum >= 1 && pageNum <= totalPages) {
        currentMarksPage = pageNum;
        displayMarks();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

/**
 * Filter marks based on selected filters
 */
function filterMarks() {
    const subject = document.getElementById('subjectFilter')?.value || '';
    const term = document.getElementById('termFilter')?.value || '';
    const search = document.getElementById('marksSearchInput')?.value?.toLowerCase() || '';
    
    filteredMarks = allMarks.filter(record => {
        const subjectMatch = !subject || record.subject_name === subject;
        const termMatch = !term || record.exam_term === term;
        
        let studentMatch = true;
        if (search) {
            const student = allStudents.find(s => s.student_id === record.student_id);
            const studentName = student ? `${student.first_name} ${student.last_name}`.toLowerCase() : '';
            const studentEmail = student ? student.contact_email.toLowerCase() : '';
            studentMatch = studentName.includes(search) || studentEmail.includes(search);
        }
        
        return subjectMatch && termMatch && studentMatch;
    });
    
    currentMarksPage = 1;
    displayMarks();
}

/**
 * Sort marks table
 */
function sortMarksTable(field) {
    if (currentSortField === field) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortField = field;
        sortDirection = 'asc';
    }
    
    if (field === 'percentage') {
        filteredMarks.sort((a, b) => {
            const aPerc = a.marks_obtained / a.total_marks;
            const bPerc = b.marks_obtained / b.total_marks;
            return sortDirection === 'asc' ? aPerc - bPerc : bPerc - aPerc;
        });
    } else {
        filteredMarks = Tables.sortArray(filteredMarks, field, sortDirection);
    }
    
    currentMarksPage = 1;
    displayMarks();
}

/**
 * Open add marks modal
 */
function openAddMarksModal() {
    Forms.clearFormErrors('addMarksForm');
    Forms.resetForm('addMarksForm');
    UI.openModal('addMarksModal');
}

/**
 * Submit add marks form
 */
async function submitAddMarks(btn) {
    try {
        const studentId = document.getElementById('studentSelect')?.value;
        const subject = document.getElementById('marksSubject')?.value?.trim();
        const term = document.getElementById('marksTerm')?.value?.trim();
        const marksObtained = parseFloat(document.getElementById('marksObtained')?.value || 0);
        const totalMarks = parseFloat(document.getElementById('totalMarks')?.value || 100);
        
        if (!studentId || !subject || !term || !marksObtained || !totalMarks) {
            Notifications.showWarningToast('Please fill all required fields');
            return;
        }
        
        if (marksObtained > totalMarks) {
            Notifications.showWarningToast('Marks obtained cannot exceed total marks');
            return;
        }
        
        const submitBtn = btn || event?.target;
        if (submitBtn) UI.disableButton(submitBtn);
        
        await API.apiPost(`/students/${studentId}/marks`, {
            subject_name: subject,
            exam_term: term,
            marks_obtained: marksObtained,
            total_marks: totalMarks
        });
        
        Notifications.showSuccessToast('Academic record added successfully!');
        UI.closeModal('addMarksModal');
        UI.enableButton(submitBtn, 'Add Record');
        
        await loadMarks();
    } catch (error) {
        UI.enableButton(event.target, 'Add Record');
        Notifications.showErrorToast(error.message || 'Failed to add records');
    }
}

/**
 * Open edit marks modal
 */
async function openEditMarksModal(recordId) {
    try {
        const record = allMarks.find(m => m.record_id === recordId);
        if (!record) {
            Notifications.showErrorToast('Record not found');
            return;
        }
        
        document.getElementById('editMarksRecordId').value = recordId;
        document.getElementById('editMarksStudent').value = record.student_id;
        document.getElementById('editMarksSubject').value = record.subject_name;
        document.getElementById('editMarksTerm').value = record.exam_term;
        document.getElementById('editMarksObtained').value = record.marks_obtained;
        document.getElementById('editMarksTotalMarks').value = record.total_marks;
        
        Forms.clearFormErrors('editMarksForm');
        UI.openModal('editMarksModal');
    } catch (error) {
        Notifications.showErrorToast('Failed to load record for editing');
    }
}

/**
 * Submit edit marks form
 */
async function submitEditMarks(btn) {
    try {
        const recordId = document.getElementById('editMarksRecordId')?.value;
        const studentId = document.getElementById('editMarksStudent')?.value;
        const subject = document.getElementById('editMarksSubject')?.value?.trim();
        const term = document.getElementById('editMarksTerm')?.value?.trim();
        const marksObtained = parseFloat(document.getElementById('editMarksObtained')?.value || 0);
        const totalMarks = parseFloat(document.getElementById('editMarksTotalMarks')?.value || 100);
        
        if (!subject || !term || !marksObtained || !totalMarks) {
            Notifications.showWarningToast('Please fill all required fields');
            return;
        }
        
        if (marksObtained > totalMarks) {
            Notifications.showWarningToast('Marks obtained cannot exceed total marks');
            return;
        }
        
        const submitBtn = btn || event?.target;
        if (submitBtn) UI.disableButton(submitBtn);
        
        await API.apiPut(`/marks/${recordId}`, {
            subject_name: subject,
            exam_term: term,
            marks_obtained: marksObtained,
            total_marks: totalMarks
        });
        
        Notifications.showSuccessToast('Academic record updated successfully!');
        UI.closeModal('editMarksModal');
        UI.enableButton(submitBtn, 'Update Record');
        
        await loadMarks();
    } catch (error) {
        UI.enableButton(event.target, 'Update Record');
        Notifications.showErrorToast(error.message || 'Failed to update record');
    }
}

/**
 * Delete marks record
 */
async function deleteMarks(recordId) {
    if (!confirm('Are you sure you want to delete this academic record? This action cannot be undone.')) {
        return;
    }
    
    try {
        await API.apiDelete(`/marks/${recordId}`);
        Notifications.showSuccessToast('Academic record deleted successfully!');
        await loadMarks();
    } catch (error) {
        Notifications.showErrorToast(error.message || 'Failed to delete record');
    }
}
