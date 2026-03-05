// Initialize Dexie database
const db = new Dexie('HomeworkManager');
db.version(1).stores({
    assignments: '++id,title,subject,dueDate,priority,status,description,createdAt,completedAt'
});

// DOM Elements
const assignmentsContainer = document.getElementById('assignmentsContainer');
const addAssignmentBtn = document.getElementById('addAssignmentBtn');
const backupBtn = document.getElementById('backupBtn');
const restoreBtn = document.getElementById('restoreBtn');
const assignmentModal = document.getElementById('assignmentModal');
const closeModal = document.querySelector('.close');
const cancelModal = document.getElementById('cancelModal');
const assignmentForm = document.getElementById('assignmentForm');
const searchInput = document.getElementById('searchInput');

// Filter elements
const filterSubject = document.getElementById('filterSubject');
const filterStatus = document.getElementById('filterStatus');
const filterDueDate = document.getElementById('filterDueDate');

// Stat elements
const totalAssignmentsEl = document.getElementById('totalAssignments');
const pendingAssignmentsEl = document.getElementById('pendingAssignments');
const overdueAssignmentsEl = document.getElementById('overdueAssignments');
const completedAssignmentsEl = document.getElementById('completedAssignments');

let currentAssignmentId = null;

// Initialize the app
document.addEventListener('DOMContentLoaded', async () => {
    await initializeApp();
    loadAssignments();
    setupEventListeners();
    updateStats();
});

async function initializeApp() {
    try {
        await db.open();
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        showNotification('Error initializing database', 'error');
    }
}

function setupEventListeners() {
    // Modal open/close
    addAssignmentBtn.addEventListener('click', openAddModal);
    closeModal.addEventListener('click', closeModals);
    cancelModal.addEventListener('click', closeModals);

    // Backup and restore
    backupBtn.addEventListener('click', backupData);
    restoreBtn.addEventListener('click', () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = handleRestoreFile;
        input.click();
    });

    // Search functionality
    searchInput.addEventListener('input', loadAssignments);

    // Form submission
    assignmentForm.addEventListener('submit', handleFormSubmit);

    // Close modal when clicking outside
    window.addEventListener('click', (event) => {
        if (event.target === assignmentModal) {
            closeModals();
        }
    });

    // Filter event listeners
    filterSubject.addEventListener('change', loadAssignments);
    filterStatus.addEventListener('change', loadAssignments);
    filterDueDate.addEventListener('change', loadAssignments);
}

function openAddModal() {
    document.getElementById('modalTitle').textContent = 'Add New Assignment';
    assignmentForm.reset();
    // Set default due date to next day
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('dueDate').value = formatDateForInput(tomorrow);
    currentAssignmentId = null;
    assignmentModal.style.display = 'block';

    // Focus on the first input field
    setTimeout(() => {
        document.getElementById('title').focus();
    }, 100);
}

function openEditModal(assignment) {
    document.getElementById('modalTitle').textContent = 'Edit Assignment';
    document.getElementById('title').value = assignment.title;
    document.getElementById('subject').value = assignment.subject;
    document.getElementById('priority').value = assignment.priority;
    document.getElementById('dueDate').value = formatDateForInput(new Date(assignment.dueDate));
    document.getElementById('description').value = assignment.description || '';
    currentAssignmentId = assignment.id;
    assignmentModal.style.display = 'block';

    // Focus on the first input field
    setTimeout(() => {
        document.getElementById('title').focus();
    }, 100);
}

function closeModals() {
    assignmentModal.style.display = 'none';
    currentAssignmentId = null;
}

function handleFormSubmit(e) {
    e.preventDefault();

    const formData = {
        title: document.getElementById('title').value.trim(),
        subject: document.getElementById('subject').value.trim(),
        priority: document.getElementById('priority').value,
        dueDate: new Date(document.getElementById('dueDate').value).toISOString(),
        description: document.getElementById('description').value.trim(),
        createdAt: new Date().toISOString()
    };

    if (currentAssignmentId) {
        // Update existing assignment
        updateAssignment(currentAssignmentId, formData);
    } else {
        // Add new assignment
        addAssignment(formData);
    }

    closeModals();
}

async function addAssignment(data) {
    try {
        const assignment = {
            ...data,
            status: 'pending',
            completedAt: null
        };

        const id = await db.assignments.add(assignment);
        showNotification('Assignment added successfully!');
        loadAssignments();
        updateStats();

        // Scroll to the newly added assignment
        setTimeout(() => {
            const newAssignmentElement = document.querySelector(`.assignment-item[data-id="${id}"]`);
            if (newAssignmentElement) {
                newAssignmentElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                // Highlight the new assignment
                newAssignmentElement.style.transition = 'background-color 0.3s ease';
                newAssignmentElement.style.backgroundColor = '#e8f5e8';
                setTimeout(() => {
                    if (newAssignmentElement) {
                        newAssignmentElement.style.backgroundColor = '';
                    }
                }, 2000);
            }
        }, 100);
    } catch (error) {
        console.error('Error adding assignment:', error);
        showNotification('Error adding assignment', 'error');
    }
}

async function updateAssignment(id, data) {
    try {
        await db.assignments.update(id, data);
        showNotification('Assignment updated successfully!');
        loadAssignments();
        updateStats();
    } catch (error) {
        console.error('Error updating assignment:', error);
        showNotification('Error updating assignment', 'error');
    }
}

async function deleteAssignment(id) {
    if (!confirm('Are you sure you want to delete this assignment?')) {
        return;
    }

    try {
        await db.assignments.delete(id);
        showNotification('Assignment deleted successfully!');
        loadAssignments();
        updateStats();
    } catch (error) {
        console.error('Error deleting assignment:', error);
        showNotification('Error deleting assignment', 'error');
    }
}

async function toggleComplete(id) {
    try {
        const assignment = await db.assignments.get(id);
        const newStatus = assignment.status === 'completed' ? 'pending' : 'completed';
        const completedAt = newStatus === 'completed' ? new Date().toISOString() : null;

        await db.assignments.update(id, {
            status: newStatus,
            completedAt: completedAt
        });

        showNotification(`Assignment marked as ${newStatus}!`);
        loadAssignments();
        updateStats();
    } catch (error) {
        console.error('Error toggling completion:', error);
        showNotification('Error updating assignment', 'error');
    }
}

async function loadAssignments() {
    try {
        let assignments = await db.assignments.toArray();

        // Apply filters
        const subjectFilter = filterSubject.value;
        const statusFilter = filterStatus.value;
        const dueDateFilter = filterDueDate.value;
        const searchTerm = searchInput.value.toLowerCase().trim();

        // Apply subject filter
        if (subjectFilter) {
            assignments = assignments.filter(a => a.subject.toLowerCase().includes(subjectFilter.toLowerCase()));
        }

        // Apply status filter
        if (statusFilter) {
            assignments = assignments.filter(a => a.status === statusFilter);
        }

        // Apply due date filter
        if (dueDateFilter) {
            const filterDate = new Date(dueDateFilter);
            assignments = assignments.filter(a => {
                const assignmentDate = new Date(a.dueDate);
                return assignmentDate.toDateString() === filterDate.toDateString();
            });
        }

        // Apply search term filter
        if (searchTerm) {
            assignments = assignments.filter(a =>
                a.title.toLowerCase().includes(searchTerm) ||
                a.subject.toLowerCase().includes(searchTerm) ||
                (a.description && a.description.toLowerCase().includes(searchTerm))
            );
        }

        // Sort by due date (soonest first)
        assignments.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

        renderAssignments(assignments);
        updateSubjectFilterOptions(assignments);
    } catch (error) {
        console.error('Error loading assignments:', error);
        showNotification('Error loading assignments', 'error');
    }
}

function renderAssignments(assignments) {
    if (assignments.length === 0) {
        assignmentsContainer.innerHTML = `
            <div class="empty-state">
                <p>No assignments found. ${filterSubject.value || filterStatus.value || filterDueDate.value || searchInput.value ? 'Try changing your filters or search term.' : 'Click "Add Assignment" to get started!'}</p>
            </div>
        `;
        return;
    }

    const now = new Date();
    assignmentsContainer.innerHTML = assignments.map(assignment => {
        const dueDate = new Date(assignment.dueDate);
        const isOverdue = assignment.status !== 'completed' && dueDate < now;
        const daysUntilDue = Math.ceil((dueDate - now) / (1000 * 60 * 60 * 24));

        let dueDateDisplay = dueDate.toLocaleDateString() + ' ' + dueDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        if (isOverdue) {
            dueDateDisplay += ' (OVERDUE)';
        } else if (daysUntilDue === 0) {
            dueDateDisplay += ' (TODAY)';
        } else if (daysUntilDue === 1) {
            dueDateDisplay += ' (TOMORROW)';
        }

        return `
            <div class="assignment-item" data-id="${assignment.id}">
                <div class="assignment-header">
                    <h3 class="assignment-title">${assignment.title}</h3>
                    <span class="assignment-subject">${assignment.subject}</span>
                    <span class="assignment-status">${assignment.status}</span>
                </div>
                <div class="assignment-due">Due: ${dueDateDisplay}</div>
                ${assignment.description ? `<div class="assignment-description">${assignment.description}</div>` : ''}
                <div class="assignment-actions">
                    <button class="action-btn complete-btn" onclick="toggleComplete(${assignment.id})">
                        ${assignment.status === 'completed' ? 'Undo Complete' : 'Mark Complete'}
                    </button>
                    <button class="action-btn edit-btn" onclick="openEditModal(${JSON.stringify(assignment).replace(/"/g, '&quot;')})">
                        Edit
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteAssignment(${assignment.id})">
                        Delete
                    </button>
                </div>
            </div>
        `;
    }).join('');
}

function updateSubjectFilterOptions(assignments) {
    const subjects = [...new Set(assignments.map(a => a.subject))];
    const datalist = document.getElementById('subjectsList');

    // Clear existing options except defaults
    Array.from(datalist.children).forEach(child => {
        if (!['Mathematics', 'Science', 'English', 'History', 'Geography', 'Art', 'Music', 'Physical Education'].includes(child.value)) {
            child.remove();
        }
    });

    // Add unique subjects from assignments
    subjects.forEach(subject => {
        if (!['Mathematics', 'Science', 'English', 'History', 'Geography', 'Art', 'Music', 'Physical Education'].includes(subject)) {
            const option = document.createElement('option');
            option.value = subject;
            datalist.appendChild(option);
        }
    });
}

async function updateStats() {
    try {
        const assignments = await db.assignments.toArray();
        const total = assignments.length;
        const pending = assignments.filter(a => a.status === 'pending').length;
        const completed = assignments.filter(a => a.status === 'completed').length;
        const overdue = assignments.filter(a => {
            const now = new Date();
            const dueDate = new Date(a.dueDate);
            return a.status !== 'completed' && dueDate < now;
        }).length;

        totalAssignmentsEl.textContent = total;
        pendingAssignmentsEl.textContent = pending;
        overdueAssignmentsEl.textContent = overdue;
        completedAssignmentsEl.textContent = completed;
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function showNotification(message, type = 'success') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(n => n.remove());

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    // Auto remove after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Backup and restore functionality
async function backupData() {
    try {
        const assignments = await db.assignments.toArray();
        const data = {
            assignments: assignments,
            exportedAt: new Date().toISOString()
        };

        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `homework-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();

        // Clean up
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);

        showNotification('Data backed up successfully!');
    } catch (error) {
        console.error('Error backing up data:', error);
        showNotification('Error backing up data', 'error');
    }
}

function handleRestoreFile(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const data = JSON.parse(e.target.result);

            if (!data.assignments) {
                throw new Error('Invalid backup file format');
            }

            // Confirm before restoring
            if (!confirm(`This will replace all current assignments with ${data.assignments.length} assignments from the backup. Continue?`)) {
                return;
            }

            // Clear current data and import new data
            await db.assignments.clear();
            await db.assignments.bulkAdd(data.assignments);

            showNotification('Data restored successfully!');
            loadAssignments();
            updateStats();
        } catch (error) {
            console.error('Error restoring data:', error);
            showNotification('Error restoring data. Invalid file format.', 'error');
        }
    };
    reader.readAsText(file);
}

// Make functions available globally for inline handlers
window.toggleComplete = toggleComplete;
window.deleteAssignment = deleteAssignment;
window.openEditModal = openEditModal;