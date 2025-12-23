// Check Auth
const params = new URLSearchParams(window.location.search);
const currentUser = AuthService.checkAuth('admin');
document.getElementById('admin-name-display').textContent = currentUser.name;

// Navigation Logic
function showSection(id) {
    document.querySelectorAll('.content-section').forEach(el => el.style.display = 'none');
    document.getElementById(id).style.display = 'block';
    document.querySelectorAll('.nav-link').forEach(el => el.classList.remove('active'));
    document.querySelector(`a[href="#${id}"]`).classList.add('active');
    renderSection(id);
}

function renderSection(id) {
    if (id === 'dashboard') renderDashboard();
    if (id === 'students') renderUsers('student');
    if (id === 'masters') renderUsers('master');
    if (id === 'courses') renderCourses();
    if (id === 'certificates') renderCertificates();
    if (id === 'feedbacks') renderFeedback();
}

// Initial Render
showSection('dashboard');

// --- Render Functions ---

function renderDashboard() {
    const users = DataService.getUsers();
    const students = users.filter(u => u.role === 'student').length;
    const courses = DataService.getCourses().length;
    const certs = DataService.getCertificates().length;

    document.getElementById('stat-students').innerText = students;
    document.getElementById('stat-courses').innerText = courses;
    document.getElementById('stat-certs').innerText = certs;
}

function renderUsers(role) {
    const list = DataService.getUsers().filter(u => u.role === role);
    const tbody = document.getElementById(role === 'student' ? 'table-students' : 'table-masters');
    tbody.innerHTML = ''; // Clear

    list.forEach(u => {
        const enrollments = role === 'student' ? DataService.getEnrollments().filter(e => e.studentId === u.id).length : '-';
        const coursesTaught = role === 'master' ? DataService.getCourses().filter(c => c.masterId === u.id).length : '-';

        const row = `
            <tr>
                <td>${u.name}</td>
                <td>${u.email}</td>
                <td>${role === 'student' ? (u.regNo || 'N/A') : (u.title || 'Instructor')}</td>
                <td>${role === 'student' ? enrollments : coursesTaught}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteUser('${u.id}', '${role}')">Delete</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function renderCourses() {
    const courses = DataService.getCourses();
    const users = DataService.getUsers();
    const tbody = document.getElementById('table-courses');
    tbody.innerHTML = '';

    courses.forEach(c => {
        const master = users.find(u => u.id === c.masterId)?.name || 'Unassigned';
        const count = DataService.getEnrollments().filter(e => e.courseId === c.id).length;
        const row = `
            <tr>
                <td>${c.code}</td>
                <td>${c.name}</td>
                <td>${c.credits}</td>
                <td>${master}</td>
                <td>${count}</td>
                <td><button class="btn btn-sm btn-danger" onclick="deleteCourse('${c.id}')">Delete</button></td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

function renderCertificates() {
    // Populate Selects
    const students = DataService.getUsers().filter(u => u.role === 'student');
    const courses = DataService.getCourses();

    const selStudent = document.getElementById('cert-student');
    const selCourse = document.getElementById('cert-course');

    // Refresh options
    if (selStudent.options.length === 1) { // lazy check
        students.forEach(u => {
            selStudent.innerHTML += `<option value="${u.id}">${u.name} (${u.regNo})</option>`;
        });
    }
    selCourse.innerHTML = '<option>Select Course...</option>'; // Reset course options
    courses.forEach(c => {
        selCourse.innerHTML += `<option value="${c.id}">${c.code} - ${c.name}</option>`;
    });

    // Render Table
    const certs = DataService.getCertificates();
    const tbody = document.getElementById('table-certs');
    tbody.innerHTML = '';

    // Sort Newest first
    [...certs].reverse().forEach(crt => {
        const sName = students.find(s => s.id === crt.studentId)?.name || 'Unknown';
        const cName = courses.find(c => c.id === crt.courseId)?.code || 'Unknown';
        tbody.innerHTML += `<tr><td>${crt.id}</td><td>${sName}</td><td>${cName}</td><td>${new Date(crt.issueDate).toLocaleDateString()}</td></tr>`;
    });
}

function renderFeedback() {
    const list = DataService.getFeedback();
    const tbody = document.getElementById('table-feedback');
    tbody.innerHTML = '';

    // Newest first
    [...list].reverse().forEach(f => {
        tbody.innerHTML += `
            <tr>
                <td>${new Date(f.date).toLocaleString()}</td>
                <td>${f.userName}</td>
                <td><span class="badge badge-warning">${f.userRole}</span></td>
                <td>${f.message}</td>
            </tr>
        `;
    });
}

// --- Action Functions ---

function openModal(id) {
    document.getElementById(id).style.display = 'flex';
    if (id === 'modal-course') {
        // Pop Master Select
        const masters = DataService.getUsers().filter(u => u.role === 'master');
        const sel = document.getElementById('course-master');
        sel.innerHTML = '';
        masters.forEach(m => sel.innerHTML += `<option value="${m.id}">${m.name}</option>`);
    }
}
function closeModal() { document.querySelectorAll('.modal').forEach(m => m.style.display = 'none'); }

function addUser() {
    const name = document.getElementById('add-name').value;
    const email = document.getElementById('add-email').value;
    const role = document.getElementById('add-role').value; // logic needs fixing in HTML to choose which modal or use one general modal. 
    // Wait, I used specific Modals in HTML but `modal-student` has a role select. I'll rely on that.

    if (!name || !email) return alert('Fill all fields');

    const newUser = {
        id: 'u' + Date.now(),
        name, email,
        password: '123',
        role,
        regNo: role === 'student' ? 'REG' + Date.now() : undefined
    };
    DataService.add('vg_users', newUser);
    closeModal();
    renderUsers(role); // Refresh
    renderDashboard();
}

function deleteUser(id, role) {
    if (confirm('Are you sure?')) {
        DataService.remove('vg_users', id);
        renderUsers(role);
        renderDashboard();
    }
}

function addCourse() {
    const name = document.getElementById('course-name').value;
    const code = document.getElementById('course-code').value;
    const credits = document.getElementById('course-credits').value;
    const masterId = document.getElementById('course-master').value;

    if (!name || !code) return alert('Fill all fields');

    DataService.add('vg_courses', {
        id: 'c' + Date.now(),
        name, code, credits, masterId
    });
    closeModal();
    renderCourses();
    renderDashboard();
}

// --- Certificates & QR ---

function generateCertificate() {
    const studentId = document.getElementById('cert-student').value;
    const courseId = document.getElementById('cert-course').value;

    if (!studentId || !courseId) return alert('Select Student and Course');

    const certId = 'CERT-' + Math.random().toString(36).substr(2, 6).toUpperCase();

    const newCert = {
        id: certId,
        studentId,
        courseId,
        issueDate: new Date().toISOString()
    };

    DataService.issueCertificate(newCert);

    // Show Preview
    document.getElementById('cert-preview').style.display = 'block';
    document.getElementById('cert-id-display').textContent = certId;

    const qrContainer = document.getElementById('qr-container');
    qrContainer.innerHTML = ''; // Clear previous
    new QRCode(qrContainer, {
        text: certId,
        width: 128,
        height: 128
    });

    renderCertificates();
    renderDashboard();
}

function postAnnouncement() {
    const title = document.getElementById('announce-title').value;
    const content = document.getElementById('announce-content').value;
    const type = document.getElementById('announce-type').value;

    if (!title || !content) return;

    DataService.addPost({
        id: 'p' + Date.now(),
        title, content, type,
        authorId: currentUser.id,
        authorRole: 'admin',
        courseId: 'GLOBAL', // System wide
        date: new Date().toISOString(),
        comments: []
    });

    alert('Announcement Posted System-Wide');
    document.getElementById('announce-title').value = '';
    document.getElementById('announce-content').value = '';
}
