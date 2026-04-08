/**
 * ============================================================================
 * Student Record Keeping System - Dashboard JavaScript
 * ============================================================================
 * Handles dashboard metrics, chart visualization, and quick actions
 */

let attendanceChart = null;
let marksChart = null;
let dashboardData = {
    students: [],
    attendance: [],
    marks: []
};

/**
 * Initialize dashboard on page load
 */
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Dashboard: DOMContentLoaded fired');
    console.log('DEBUG: API object available?', typeof API !== 'undefined');
    
    // Wait a bit for app.js to load
    setTimeout(async () => {
        console.log('Dashboard: Starting data load...');
        await loadDashboardData();
    }, 500);
});

/**
 * Load all dashboard data
 */
async function loadDashboardData() {
    try {
        // Wait a bit to ensure API object is loaded
        if (typeof API === 'undefined') {
            console.error('API object not initialized');
            showErrorToast('API not initialized. Retrying...');
            setTimeout(loadDashboardData, 500);
            return;
        }

        // Fetch students with timeout
        try {
            const studentsRes = await Promise.race([
                API.apiGet('/students'),
                new Promise((_, reject) => setTimeout(() => reject(new Error('API timeout')), 10000))
            ]);
            dashboardData.students = studentsRes.data || [];
        } catch (error) {
            console.warn('Failed to load students:', error);
            dashboardData.students = [];
            showWarningToast('Could not load student list: ' + error.message);
        }

        // Load marks - optional, don't block if it fails
        try {
            if (dashboardData.students.length > 0) {
                const marksRes = await API.apiGet(`/students/${dashboardData.students[0].student_id}/marks`).catch(() => ({ data: [] }));
                dashboardData.marks = marksRes.data || [];
            }
        } catch (error) {
            console.warn('Failed to load marks:', error);
            dashboardData.marks = [];
        }

        // Load attendance for today
        await loadTodayAttendance();
        
        // Update metrics and charts
        updateDashboardMetrics();
        initializeAndLoadCharts();
        
    } catch (error) {
        console.error('Dashboard load error:', error);
        showErrorToast('Failed to load dashboard data: ' + (error.message || 'Unknown error'));
    }
}

/**
 * Load today's attendance records
 */
async function loadTodayAttendance() {
    try {
        dashboardData.attendance = [];
        
        // Only load attendance if we have students
        if (dashboardData.students.length === 0) {
            return;
        }

        // Load attendance for first student only (for performance)
        try {
            const studentId = dashboardData.students[0].student_id;
            const res = await Promise.race([
                API.apiGet(`/students/${studentId}/attendance?page=1&per_page=5`),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
            ]);
            
            if (res && res.data) {
                dashboardData.attendance = res.data.slice(0, 5);
            }
        } catch (error) {
            console.warn('Error loading attendance:', error);
            dashboardData.attendance = [];
        }
    } catch (error) {
        console.error('Error loading today attendance:', error);
    }
}

/**
 * Update dashboard metric cards
 */
function updateDashboardMetrics() {
    const totalStudentsEl = document.getElementById('totalStudents');
    const presentTodayEl = document.getElementById('presentToday');
    const absentTodayEl = document.getElementById('absentToday');
    const averageMarksEl = document.getElementById('averageMarks');
    
    // Total Students
    if (totalStudentsEl) {
        totalStudentsEl.textContent = dashboardData.students.length;
    }
    
    // Present Today
    const presentCount = dashboardData.attendance.filter(a => a.status === 'Present').length;
    if (presentTodayEl) {
        presentTodayEl.textContent = presentCount;
    }
    
    // Absent Today
    const absentCount = dashboardData.attendance.filter(a => a.status === 'Absent').length;
    if (absentTodayEl) {
        absentTodayEl.textContent = absentCount;
    }
    
    // Average Marks
    if (dashboardData.marks.length > 0) {
        let totalPercentage = 0;
        dashboardData.marks.forEach(record => {
            const percentage = (record.marks_obtained / record.total_marks) * 100;
            totalPercentage += percentage;
        });
        const avgMarks = (totalPercentage / dashboardData.marks.length).toFixed(1);
        if (averageMarksEl) {
            averageMarksEl.textContent = avgMarks + '%';
        }
    } else {
        if (averageMarksEl) {
            averageMarksEl.textContent = 'N/A';
        }
    }
}

/**
 * Initialize and load charts
 */
async function initializeAndLoadCharts() {
    // Initialize attendance chart
    const attendanceChartEl = document.getElementById('attendanceChart');
    if (attendanceChartEl) {
        if (attendanceChart) {
            attendanceChart.destroy();
        }
        
        const chartData = await getAttendanceChartData();
        attendanceChart = new Chart(attendanceChartEl, {
            type: 'line',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: dashboardData.students.length
                    }
                }
            }
        });
    }
    
    // Initialize marks chart
    const marksChartEl = document.getElementById('marksChart');
    if (marksChartEl) {
        if (marksChart) {
            marksChart.destroy();
        }
        
        const chartData = getMarksChartData();
        marksChart = new Chart(marksChartEl, {
            type: 'doughnut',
            data: chartData,
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: true,
                        position: 'bottom'
                    }
                }
            }
        });
    }
}

/**
 * Get attendance chart data for last 7 days
 */
async function getAttendanceChartData() {
    const days = 7;
    const labels = [];
    const presentData = [];
    const absentData = [];
    const excusedData = [];
    
    const dateRange = DateTime.getDateRange(days);
    const startDate = new Date(dateRange.startDate);
    const endDate = new Date(dateRange.endDate);
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        const dateStr = Format.formatDate(new Date(d));
        labels.push(Format.formatDateDisplay(dateStr));
        
        // Count attendance for this date in ONE call
        let presentCount = 0, absentCount = 0, excusedCount = 0;
        try {
            const res = await API.apiGet(`/attendance?date=${dateStr}`);
            const dayRecords = res.data || [];
            dayRecords.forEach(a => {
                if (a.status === 'Present') presentCount++;
                else if (a.status === 'Absent') absentCount++;
                else if (a.status === 'Excused') excusedCount++;
            });
        } catch (error) {
            console.warn(`Error loading chart data for ${dateStr}:`, error);
        }
        
        presentData.push(presentCount);
        absentData.push(absentCount);
        excusedData.push(excusedCount);
    }
    
    return {
        labels: labels,
        datasets: [
            {
                label: 'Present',
                data: presentData,
                borderColor: '#198754',
                backgroundColor: 'rgba(25, 135, 84, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true
            },
            {
                label: 'Absent',
                data: absentData,
                borderColor: '#dc3545',
                backgroundColor: 'rgba(220, 53, 69, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true
            },
            {
                label: 'Excused',
                data: excusedData,
                borderColor: '#ffc107',
                backgroundColor: 'rgba(255, 193, 7, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true
            }
        ]
    };
}

/**
 * Get marks distribution chart data
 */
function getMarksChartData() {
    const grades = { 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'F': 0 };
    
    dashboardData.marks.forEach(record => {
        const percentage = (record.marks_obtained / record.total_marks) * 100;
        const grade = Format.calculateGrade(percentage);
        grades[grade]++;
    });
    
    return {
        labels: ['A (90-100%)', 'B (80-89%)', 'C (70-79%)', 'D (60-69%)', 'F (<60%)'],
        datasets: [
            {
                data: [grades.A, grades.B, grades.C, grades.D, grades.F],
                backgroundColor: [
                    '#198754',  // A - Green
                    '#0dcaf0',  // B - Cyan
                    '#ffc107',  // C - Yellow
                    '#fd7e14',  // D - Orange
                    '#dc3545'   // F - Red
                ],
                borderColor: '#fff',
                borderWidth: 2
            }
        ]
    };
}

/**
 * Open add student modal from dashboard
 */
function openAddStudentModal() {
    UI.openModal('addStudentModal');
}

/**
 * Submit add student form
 */
async function submitAddStudent(btn) {
    try {
        const form = document.getElementById('addStudentForm');
        if (!form) return;
        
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
        
        // Create student via API
        const response = await API.apiPost('/students', {
            first_name: firstName,
            last_name: lastName,
            date_of_birth: dateOfBirth,
            contact_email: contactEmail,
            enrollment_date: enrollmentDate
        });
        
        Notifications.showSuccessToast('Student added successfully!');
        Forms.resetForm(form);
        UI.enableButton(submitBtn, 'Add Student');
        
        // Close modal and reload data
        UI.closeModal('addStudentModal');
        
        setTimeout(() => loadDashboardData(), 500);
        
    } catch (error) {
        UI.enableButton(event.target, 'Add Student');
        Notifications.showErrorToast(error.message || 'Failed to add student');
    }
}

/**
 * Navigate to a page
 */
function goToPage(path) {
    window.location.href = path;
}

/**
 * Export dashboard data
 */
function exportData() {
    try {
        if (dashboardData.students.length === 0) {
            Notifications.showWarningToast('No student data to export');
            return;
        }

        // CSV Headers
        const headers = ['Student ID', 'First Name', 'Last Name', 'Email', 'Date of Birth', 'Enrollment Date'];
        const rows = [headers.join(',')];

        // Format rows
        dashboardData.students.forEach(s => {
            const row = [
                s.student_id,
                `"${s.first_name.replace(/"/g, '""')}"`,
                `"${s.last_name.replace(/"/g, '""')}"`,
                `"${s.contact_email.replace(/"/g, '""')}"`,
                s.date_of_birth,
                s.enrollment_date
            ];
            rows.push(row.join(','));
        });

        const csvContent = rows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `student_records_${DateTime.getToday()}.csv`;
        a.click();
        
        Notifications.showSuccessToast('Data exported successfully as CSV!');
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Export error:', error);
        Notifications.showErrorToast('Failed to export data');
    }
}

/**
 * Calculate average marks
 */
function calculateAverageMarks() {
    if (dashboardData.marks.length === 0) return 0;
    let total = 0;
    dashboardData.marks.forEach(record => {
        total += (record.marks_obtained / record.total_marks) * 100;
    });
    return (total / dashboardData.marks.length).toFixed(1);
}
