/**
 * Chenait School Management System
 * Bundled Application Logic for file:// protocol support
 */

/**
 * Data Store - Manages LocalStorage
 */
class Store {
    constructor() {
        this.initStore();
    }

    initStore() {
        if (!localStorage.getItem('chenait_students')) {
            localStorage.setItem('chenait_students', JSON.stringify([]));
        }
        if (!localStorage.getItem('chenait_teachers')) {
            localStorage.setItem('chenait_teachers', JSON.stringify([]));
        }
        if (!localStorage.getItem('chenait_classes')) {
            localStorage.setItem('chenait_classes', JSON.stringify([]));
        }
        if (!localStorage.getItem('chenait_finance')) {
            localStorage.setItem('chenait_finance', JSON.stringify([]));
        }
        if (!localStorage.getItem('chenait_attendance')) {
            localStorage.setItem('chenait_attendance', JSON.stringify({}));
        }
    }

    // Generic Getters
    getStudents() { return JSON.parse(localStorage.getItem('chenait_students')); }
    getTeachers() { return JSON.parse(localStorage.getItem('chenait_teachers')); }
    getClasses() { return JSON.parse(localStorage.getItem('chenait_classes')); }
    getFinance() { return JSON.parse(localStorage.getItem('chenait_finance')); }

    // Generic Setters
    saveStudents(data) { localStorage.setItem('chenait_students', JSON.stringify(data)); }
    saveTeachers(data) { localStorage.setItem('chenait_teachers', JSON.stringify(data)); }
    saveClasses(data) { localStorage.setItem('chenait_classes', JSON.stringify(data)); }
    saveFinance(data) { localStorage.setItem('chenait_finance', JSON.stringify(data)); }

    // Utility: Generate ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }
}

/**
 * Student Management Module
 */
class StudentManager {
    constructor(store) {
        this.store = store;
        this.currentPhotoBase64 = null;
    }

    // Helper: Normalize Arabic Text
    normalizeArabic(text) {
        if (!text) return '';
        return text.replace(/[أإآ]/g, 'ا').replace(/[ى]/g, 'ي').replace(/[ة]/g, 'ه');
    }

    // Helper: Resize Image to Base64
    resizeImage(file, maxWidth = 150) {
        return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ratio = maxWidth / img.width;
                    if (ratio < 1) {
                        canvas.width = maxWidth;
                        canvas.height = img.height * ratio;
                    } else {
                        canvas.width = img.width;
                        canvas.height = img.height;
                    }
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve(canvas.toDataURL('image/jpeg', 0.8));
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
    }

    render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h2>إدارة الطلاب</h2>
                <button id="add-student-btn" class="btn btn-primary">
                    <i class="fa-solid fa-user-plus"></i> تسجيل طالب جديد
                </button>
            </div>

            <div class="filters-section" style="margin: 1.5rem 0; display: flex; gap: 1rem;">
                <input type="text" id="student-search" placeholder="بحث بالاسم..." style="padding: 0.5rem; border-radius: 0.5rem; border: 1px solid #ddd; flex: 1;">
                <select id="level-filter" style="padding: 0.5rem; border-radius: 0.5rem; border: 1px solid #ddd;">
                    <option value="all">كل المستويات</option>
                    <option value="primary">ابتدائي</option>
                    <option value="middle">متوسط</option>
                    <option value="secondary">ثانوي</option>
                </select>
            </div>

            <div class="table-container" style="background: white; border-radius: 0.75rem; box-shadow: var(--shadow-sm); overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: right;">
                            <th style="padding: 1rem;">الصورة</th>
                            <th style="padding: 1rem;">الاسم</th>
                            <th style="padding: 1rem;">المستوى</th>
                            <th style="padding: 1rem;">ولي الأمر</th>
                            <th style="padding: 1rem;">نوع الاشتراك</th>
                            <th style="padding: 1rem;">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="students-table-body"></tbody>
                </table>
            </div>

            <!-- Modal for New Student -->
            <div id="student-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center;">
                <div class="modal-content" style="background: white; padding: 2rem; border-radius: 1rem; width: 500px; max-width: 90%;">
                    <h3 style="margin-bottom: 1.5rem;">تسجيل طالب جديد</h3>
                    <form id="student-form" style="display: flex; flex-direction: column; gap: 1rem;">
                        
                        <!-- Photo Upload -->
                        <div style="display: flex; flex-direction: column; align-items: center; gap: 0.5rem;">
                            <div id="photo-preview" style="width: 100px; height: 100px; border-radius: 50%; background: #eee; display: flex; align-items: center; justify-content: center; overflow: hidden; border: 2px solid #ddd;">
                                <i class="fa-solid fa-user" style="font-size: 2rem; color: #ccc;"></i>
                            </div>
                            <label for="student-photo-input" style="cursor: pointer; color: var(--primary-color); font-size: 0.9rem;">
                                <i class="fa-solid fa-camera"></i> تغيير الصورة
                            </label>
                            <input type="file" id="student-photo-input" accept="image/*" style="display: none;">
                        </div>

                        <input type="text" name="name" placeholder="اسم الطالب الثلاثي" required style="padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        
                        <div style="display: flex; gap: 1rem;">
                            <select name="level" required style="flex: 1; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                                <option value="" disabled selected>المستوى الدراسي</option>
                                <option value="primary">ابتدائي</option>
                                <option value="middle">متوسط</option>
                                <option value="secondary">ثانوي</option>
                            </select>
                            <input type="tel" name="parentPhone" placeholder="رقم ولي الأمر" required style="flex: 1; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        </div>

                        <div style="border: 1px solid #e2e8f0; padding: 1rem; border-radius: 0.5rem; background: #f8fafc;">
                            <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem; color: var(--text-secondary);">تفاصيل الدفع</h4>
                            
                            <label style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; cursor: pointer;">
                                <input type="checkbox" name="payRegistration" checked>
                                <span>دفع حقوق التسجيل (مبلغ رمزي)</span>
                            </label>

                            <div style="margin-top: 1rem;">
                                <label style="display: block; margin-bottom: 0.5rem;">نظام الدفع:</label>
                                <div style="display: flex; gap: 1rem;">
                                    <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;">
                                        <input type="radio" name="paymentType" value="monthly" checked> 
                                        <span>شهري (اشتراك)</span>
                                    </label>
                                    <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;">
                                        <input type="radio" name="paymentType" value="session">
                                        <span>بالحصة</span>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                            <button type="button" id="close-modal" class="btn" style="background: #e2e8f0;">إلغاء</button>
                            <button type="submit" class="btn btn-primary" style="flex: 1;">حفظ وتسجيل</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        this.attachEvents();
        this.renderList();
    }

    attachEvents() {
        const modal = document.getElementById('student-modal');
        const btn = document.getElementById('add-student-btn');
        // Clear photo when opening modal
        if (btn) btn.onclick = () => {
            this.currentPhotoBase64 = null;
            const preview = document.getElementById('photo-preview');
            if (preview) preview.innerHTML = '<i class="fa-solid fa-user" style="font-size: 2rem; color: #ccc;"></i>';
            modal.style.display = 'flex';
        };

        const closeBtn = document.getElementById('close-modal');
        if (closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; };

        window.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };

        // Photo Upload Handling
        const photoInput = document.getElementById('student-photo-input');
        if (photoInput) {
            photoInput.onchange = async (e) => {
                if (e.target.files && e.target.files[0]) {
                    this.currentPhotoBase64 = await this.resizeImage(e.target.files[0]);
                    const preview = document.getElementById('photo-preview');
                    if (preview && this.currentPhotoBase64) {
                        preview.innerHTML = `<img src="${this.currentPhotoBase64}" style="width: 100%; height: 100%; object-fit: cover;">`;
                    }
                }
            };
        }

        const form = document.getElementById('student-form');
        if (form) {
            form.onsubmit = (e) => {
                e.preventDefault();
                this.handleRegistration(new FormData(e.target));
                modal.style.display = 'none';
                e.target.reset();
                this.renderList();
            };
        }

        const searchInput = document.getElementById('student-search');
        if (searchInput) {
            searchInput.oninput = (e) => {
                this.renderList(e.target.value);
            };
        }
    }

    handleRegistration(formData) {
        const student = {
            id: this.store.generateId(),
            name: formData.get('name'),
            level: formData.get('level'),
            parentPhone: formData.get('parentPhone'),
            paymentType: formData.get('paymentType'),
            photo: this.currentPhotoBase64 || null, // Store photo
            joinDate: new Date().toISOString(),
            active: true
        };

        const students = this.store.getStudents();
        students.push(student);
        this.store.saveStudents(students);

        if (formData.get('payRegistration')) {
            const payments = this.store.getFinance();
            payments.push({
                id: this.store.generateId(),
                type: 'income',
                category: 'registration',
                amount: 1000,
                studentId: student.id,
                date: new Date().toISOString(),
                description: `حقوق تسجيل - ${student.name}`
            });
            this.store.saveFinance(payments);
        }

        console.log('Student Registered:', student);
        alert('تم تسجيل الطالب بنجاح!');
        this.currentPhotoBase64 = null; // Reset
    }

    renderList(searchTerm = '') {
        const tbody = document.getElementById('students-table-body');
        if (!tbody) return;

        const students = this.store.getStudents();
        const normalizedSearch = this.normalizeArabic(searchTerm.toLowerCase());

        const filtered = students.filter(s => {
            const normName = this.normalizeArabic(s.name.toLowerCase());
            return normName.includes(normalizedSearch);
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #888;">لا يوجد طلاب مسجلين</td></tr>';
            return;
        }

        tbody.innerHTML = filtered.map(s => `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem;">
                    <div style="width: 40px; height: 40px; border-radius: 50%; background: #f1f5f9; overflow: hidden; display: flex; align-items: center; justify-content: center;">
                        ${s.photo ? `<img src="${s.photo}" style="width: 100%; height: 100%; object-fit: cover;">` : '<i class="fa-solid fa-user" style="color: #cbd5e1;"></i>'}
                    </div>
                </td>
                <td style="padding: 1rem;"><strong>${s.name}</strong></td>
                <td style="padding: 1rem;">
                    <span style="background: #eff6ff; color: var(--primary-color); padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.85rem;">
                        ${this.translateLevel(s.level)}
                    </span>
                </td>
                <td style="padding: 1rem;">${s.parentPhone}</td>
                <td style="padding: 1rem;">${s.paymentType === 'monthly' ? 'اشتراك شهري' : 'بالحصة'}</td>
                <td style="padding: 1rem;">
                    <button class="btn print-card-btn" data-id="${s.id}" style="padding: 0.25rem 0.5rem; color: var(--primary-color);" title="طباعة البطاقة"><i class="fa-solid fa-id-card"></i></button>
                    <button class="btn delete-btn" data-id="${s.id}" style="padding: 0.25rem 0.5rem; color: var(--danger-color);"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');

        document.querySelectorAll('.print-card-btn').forEach(btn => {
            btn.onclick = () => this.openCardModal(btn.dataset.id);
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.onclick = () => {
                if (confirm('هل أنت متأكد من حذف هذا الطالب؟')) {
                    const id = btn.dataset.id;
                    const students = this.store.getStudents().filter(s => s.id !== id);
                    this.store.saveStudents(students);
                    this.renderList();
                }
            };
        });
    }

    openCardModal(studentId) {
        const student = this.store.getStudents().find(s => s.id === studentId);
        if (!student) return;

        const photoHtml = student.photo
            ? `<img src="${student.photo}" style="width: 100%; height: 100%; object-fit: cover;">`
            : '<i class="fa-solid fa-user"></i>';

        const modalHtml = `
            <div id="card-modal" class="modal" style="display: flex; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 200; justify-content: center; align-items: center;">
                <div class="id-card-modal-content">
                    <div id="id-card-container">
                        <div class="id-card">
                            <div class="id-card-header">
                                <i class="fa-solid fa-graduation-cap id-card-logo"></i>
                                <span class="id-card-title">مدرسة شنيت</span>
                            </div>
                            <div class="id-card-body">
                                <div class="id-card-photo">
                                    ${photoHtml}
                                </div>
                                <div class="id-card-info">
                                    <h3>${student.name}</h3>
                                    <p>${this.translateLevel(student.level)}</p>
                                    <p style="font-size: 0.8rem; margin-top: 5px;">ID: ${student.id.substr(0, 6).toUpperCase()}</p>
                                </div>
                            </div>
                            <div class="id-card-footer">
                                <span>2025/2026</span>
                                <div class="qr-placeholder" style="background-image: url('https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${student.id}'); background-size: cover;"></div>
                            </div>
                        </div>
                    </div>
                    <div style="margin-top: 1.5rem; display: flex; gap: 1rem; justify-content: center;">
                        <button class="btn" onclick="document.getElementById('card-modal').remove()">إغلاق</button>
                        <button class="btn btn-primary" onclick="window.print()"><i class="fa-solid fa-print"></i> طباعة</button>
                    </div>
                </div>
            </div>
        `;

        const div = document.createElement('div');
        div.innerHTML = modalHtml;
        document.body.appendChild(div.firstElementChild);
    }

    translateLevel(level) {
        const map = { 'primary': 'ابتدائي', 'middle': 'متوسط', 'secondary': 'ثانوي' };
        return map[level] || level;
    }
}

/**
 * Teacher Management Module
 */
class TeacherManager {
    constructor(store) {
        this.store = store;
    }

    render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h2>إدارة الأساتذة</h2>
                <button id="add-teacher-btn" class="btn btn-primary">
                    <i class="fa-solid fa-chalkboard-user"></i> إضافة أستاذ جديد
                </button>
            </div>

            <div class="table-container" style="background: white; border-radius: 0.75rem; box-shadow: var(--shadow-sm); overflow-x: auto; margin-top: 1.5rem;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: right;">
                            <th style="padding: 1rem;">الأستاذ</th>
                            <th style="padding: 1rem;">المادة</th>
                            <th style="padding: 1rem;">نظام التعاقد</th>
                            <th style="padding: 1rem;">النسبة / السعر</th>
                            <th style="padding: 1rem;">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="teachers-table-body"></tbody>
                </table>
            </div>

            <!-- Modal for New Teacher -->
            <div id="teacher-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center;">
                <div class="modal-content" style="background: white; padding: 2rem; border-radius: 1rem; width: 500px; max-width: 90%;">
                    <h3 style="margin-bottom: 1.5rem;">إضافة أستاذ جديد</h3>
                    <form id="teacher-form" style="display: flex; flex-direction: column; gap: 1rem;">
                        <input type="text" name="name" placeholder="اسم الأستاذ" required style="padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        <input type="text" name="subject" placeholder="المادة (مثال: رياضيات)" required style="padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        
                        <div style="border: 1px solid #e2e8f0; padding: 1rem; border-radius: 0.5rem; background: #f8fafc;">
                            <h4 style="margin-bottom: 0.5rem; font-size: 0.9rem; color: var(--text-secondary);">نظام التعاقد</h4>
                            
                            <div style="display: flex; gap: 1rem; margin-bottom: 1rem;">
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;">
                                    <input type="radio" name="contractType" value="percentage" checked id="contract-percentage-radio"> 
                                    <span>نسـبة (Percentage)</span>
                                </label>
                                <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem;">
                                    <input type="radio" name="contractType" value="rent" id="contract-rent-radio">
                                    <span>كراء (Rent)</span>
                                </label>
                            </div>

                            <div id="percentage-input-group">
                                <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem;">نسبة الأستاذ (%)</label>
                                <input type="number" name="percentageRate" placeholder="مثال: 50" min="0" max="100" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 0.5rem; width: 100%;">
                            </div>

                            <div id="rent-input-group" style="display: none;">
                                <label style="display: block; margin-bottom: 0.25rem; font-size: 0.85rem;">سعر الكراء للساعة (د.ج)</label>
                                <input type="number" name="rentRate" placeholder="مثال: 1000" min="0" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 0.5rem; width: 100%;">
                            </div>
                        </div>

                        <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                            <button type="button" id="close-teacher-modal" class="btn" style="background: #e2e8f0;">إلغاء</button>
                            <button type="submit" class="btn btn-primary" style="flex: 1;">حفظ</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        this.attachEvents();
        this.renderList();
    }

    attachEvents() {
        const modal = document.getElementById('teacher-modal');
        const btn = document.getElementById('add-teacher-btn');
        const closeBtn = document.getElementById('close-teacher-modal');
        const form = document.getElementById('teacher-form');
        const percentageRadio = document.getElementById('contract-percentage-radio');
        const rentRadio = document.getElementById('contract-rent-radio');
        const percentageGroup = document.getElementById('percentage-input-group');
        const rentGroup = document.getElementById('rent-input-group');

        if (btn) btn.onclick = () => { modal.style.display = 'flex'; };
        if (closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; };

        window.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };

        if (percentageRadio) percentageRadio.onchange = () => {
            percentageGroup.style.display = 'block';
            rentGroup.style.display = 'none';
        };
        if (rentRadio) rentRadio.onchange = () => {
            percentageGroup.style.display = 'none';
            rentGroup.style.display = 'block';
        };

        if (form) form.onsubmit = (e) => {
            e.preventDefault();
            this.handleRegistration(new FormData(e.target));
            modal.style.display = 'none';
            e.target.reset();
            percentageRadio.checked = true;
            percentageGroup.style.display = 'block';
            rentGroup.style.display = 'none';
            this.renderList();
        };
    }

    handleRegistration(formData) {
        const type = formData.get('contractType');
        const teacher = {
            id: this.store.generateId(),
            name: formData.get('name'),
            subject: formData.get('subject'),
            contractType: type,
            rate: type === 'percentage' ? formData.get('percentageRate') : formData.get('rentRate'),
            joinDate: new Date().toISOString(),
            active: true
        };

        const teachers = this.store.getTeachers();
        teachers.push(teacher);
        this.store.saveTeachers(teachers);
    }

    renderList() {
        const tbody = document.getElementById('teachers-table-body');
        if (!tbody) return;

        const teachers = this.store.getTeachers();

        if (teachers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 2rem; color: #888;">لا يوجد أساتذة مسجلين</td></tr>';
            return;
        }

        tbody.innerHTML = teachers.map(t => `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem;"><strong>${t.name}</strong></td>
                <td style="padding: 1rem;"><span style="background: #f0fdf4; color: var(--success-color); padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.85rem;">${t.subject}</span></td>
                <td style="padding: 1rem;">${t.contractType === 'percentage' ? 'نسبة مئوية' : 'كراء قاعة'}</td>
                <td style="padding: 1rem;">${t.contractType === 'percentage' ? t.rate + '%' : t.rate + ' د.ج/ساعة'}</td>
                <td style="padding: 1rem;">
                    <button class="btn" style="padding: 0.25rem 0.5rem; color: var(--primary-color);"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn" style="padding: 0.25rem 0.5rem; color: var(--danger-color);"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    }
}

/**
 * Class (Session) Management Module
 */
class ClassManager {
    constructor(store) {
        this.store = store;
    }

    render(container) {
        container.innerHTML = `
            <div class="page-header">
                <h2>إدارة الحصص (الأفواج)</h2>
                <button id="add-class-btn" class="btn btn-primary">
                    <i class="fa-solid fa-plus"></i> إنشاء فوج جديد
                </button>
            </div>

            <div class="table-container" style="background: white; border-radius: 0.75rem; box-shadow: var(--shadow-sm); overflow-x: auto; margin-top: 1.5rem;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: right;">
                            <th style="padding: 1rem;">اسم الفوج</th>
                            <th style="padding: 1rem;">المادة</th>
                            <th style="padding: 1rem;">المستوى</th>
                            <th style="padding: 1rem;">الأستاذ</th>
                            <th style="padding: 1rem;">عدد الطلاب</th>
                            <th style="padding: 1rem;">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody id="classes-table-body"></tbody>
                </table>
            </div>

            <!-- Modal for New Class -->
            <div id="class-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center;">
                <div class="modal-content" style="background: white; padding: 2rem; border-radius: 1rem; width: 500px; max-width: 90%;">
                    <h3 style="margin-bottom: 1.5rem;">إنشاء فوج جديد</h3>
                    <form id="class-form" style="display: flex; flex-direction: column; gap: 1rem;">
                        <input type="text" name="name" placeholder="اسم الفوج (مثال: رياضيات - ثانوي 3)" required style="padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        
                        <div style="display: flex; gap: 1rem;">
                            <select name="level" required style="flex: 1; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                                <option value="" disabled selected>المستوى</option>
                                <option value="primary">ابتدائي</option>
                                <option value="middle">متوسط</option>
                                <option value="secondary">ثانوي</option>
                            </select>
                        </div>

                        <select name="teacherId" required style="padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                            <option value="" disabled selected>اختر الأستاذ</option>
                            ${this.store.getTeachers().map(t => `<option value="${t.id}">${t.name} (${t.subject})</option>`).join('')}
                        </select>

                        <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                            <button type="button" id="close-class-modal" class="btn" style="background: #e2e8f0;">إلغاء</button>
                            <button type="submit" class="btn btn-primary" style="flex: 1;">حفظ</button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Modal for Class Details -->
            <div id="class-details-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center;">
                <div class="modal-content" style="background: white; padding: 2rem; border-radius: 1rem; width: 600px; max-width: 95%; max-height: 90vh; overflow-y: auto;">
                    <div id="class-details-content"></div>
                </div>
            </div>
        `;

        this.attachEvents();
        this.renderList();
    }

    attachEvents() {
        const modal = document.getElementById('class-modal');
        const btn = document.getElementById('add-class-btn');
        const closeBtn = document.getElementById('close-class-modal');
        const form = document.getElementById('class-form');

        if (btn) btn.onclick = () => { modal.style.display = 'flex'; };
        if (closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; };

        window.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
            if (e.target === document.getElementById('class-details-modal')) {
                document.getElementById('class-details-modal').style.display = 'none';
            }
        };

        if (form) form.onsubmit = (e) => {
            e.preventDefault();
            this.handleCreateClass(new FormData(e.target));
            modal.style.display = 'none';
            e.target.reset();
            this.renderList();
        };
    }

    handleCreateClass(formData) {
        const newClass = {
            id: this.store.generateId(),
            name: formData.get('name'),
            level: formData.get('level'),
            teacherId: formData.get('teacherId'),
            students: [],
            sessions: [] // Array of { date, absentees: [] }
        };

        const classes = this.store.getClasses();
        classes.push(newClass);
        this.store.saveClasses(classes);
        this.renderList();
    }

    renderList() {
        const tbody = document.getElementById('classes-table-body');
        if (!tbody) return;

        const classes = this.store.getClasses();
        const teachers = this.store.getTeachers();

        if (classes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #888;">لا توجد أفواج مسجلة</td></tr>';
            return;
        }

        tbody.innerHTML = classes.map(c => {
            const teacher = teachers.find(t => t.id === c.teacherId);
            return `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem;"><strong>${c.name}</strong></td>
                <td style="padding: 1rem;">${teacher ? teacher.subject : '-'}</td>
                <td style="padding: 1rem;">${this.translateLevel(c.level)}</td>
                <td style="padding: 1rem;">${teacher ? teacher.name : 'غير محدد'}</td>
                <td style="padding: 1rem;">${c.students.length}</td>
                <td style="padding: 1rem;">
                    <button class="btn view-class-btn" data-id="${c.id}" style="padding: 0.25rem 0.5rem; color: var(--primary-color);" title="التفاصيل"><i class="fa-solid fa-eye"></i></button>
                    <button class="btn delete-class-btn" data-id="${c.id}" style="padding: 0.25rem 0.5rem; color: var(--danger-color);"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
            `;
        }).join('');

        document.querySelectorAll('.view-class-btn').forEach(btn => {
            btn.onclick = () => this.openClassDetails(btn.dataset.id);
        });

        document.querySelectorAll('.delete-class-btn').forEach(btn => {
            btn.onclick = () => {
                if (confirm('هل أنت متأكد من حذف هذا الفوج؟')) {
                    const id = btn.dataset.id;
                    const classes = this.store.getClasses().filter(c => c.id !== id);
                    this.store.saveClasses(classes);
                    this.renderList();
                }
            };
        });
    }

    openClassDetails(classId) {
        const classes = this.store.getClasses();
        const cls = classes.find(c => c.id === classId);
        if (!cls) return;

        const allStudents = this.store.getStudents();
        const enrolledStudents = allStudents.filter(s => cls.students.includes(s.id));
        const availableStudents = allStudents.filter(s => !cls.students.includes(s.id) && s.level === cls.level);

        const modal = document.getElementById('class-details-modal');
        const content = document.getElementById('class-details-content');

        // Sessions List
        const sessionsHtml = (cls.sessions || []).map(sess => {
            const absenteeNames = sess.absentees.map(id => {
                const s = allStudents.find(st => st.id === id);
                return s ? s.name : 'طالب محذوف';
            }).join('، ');

            return `
            <div style="background: #f8fafc; border: 1px solid #eee; padding: 0.75rem; margin-bottom: 0.5rem; border-radius: 0.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                    <strong>${sess.date}</strong>
                    <span style="font-size: 0.9rem; color: var(--danger-color); font-weight: bold;">غياب: ${sess.absentees.length}</span>
                </div>
                ${sess.absentees.length > 0 ? `<div style="font-size: 0.85rem; color: #666;">الغائبون: ${absenteeNames}</div>` : ''}
            </div>
            `;
        }).join('');

        content.innerHTML = `
            <h3 style="margin-bottom: 1rem;">${cls.name}</h3>
            
            <div style="margin-bottom: 2rem;">
                <h4 style="margin-bottom: 0.5rem;">إضافة حصة اليوم/الغياب</h4>
                <div style="display: flex; gap: 0.5rem; align-items: center; background: #fff; border: 1px solid #ddd; padding: 1rem; border-radius: 0.5rem;">
                    <input type="date" id="session-date" value="${new Date().toISOString().split('T')[0]}" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                    <button id="add-session-btn" class="btn btn-primary">تسجيل الحصة</button>
                </div>
                
                <div id="absentee-selection" style="display: none; margin-top: 1rem; border: 1px solid #ffe4e6; background: #fff5f5; padding: 1rem; border-radius: 0.5rem;">
                    <h5 style="color: var(--danger-color); margin-bottom: 0.5rem;">حدد الطلاب الغائبين في حصة <span id="selected-session-date"></span>:</h5>
                    <div style="max-height: 150px; overflow-y: auto;">
                        ${enrolledStudents.map(s => `
                            <label style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; cursor: pointer;">
                                <input type="checkbox" class="absentee-check" value="${s.id}">
                                ${s.name}
                            </label>
                        `).join('')}
                    </div>
                    <button id="save-session-btn" class="btn btn-danger" style="margin-top: 0.5rem; width: 100%;">حفظ الغيابات وإنهاء</button>
                </div>
            </div>

            <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem; background: #f0fdf4; padding: 1rem; border-radius: 0.5rem;">
                <div style="flex: 1;">
                    <label style="display: block; font-size: 0.85rem; color: #666;">إضافة طالب للفوج</label>
                    <div style="display: flex; gap: 0.5rem;">
                        <select id="student-to-enroll" style="flex: 1; padding: 0.5rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                            <option value="">اختر طالباً...</option>
                            ${availableStudents.map(s => `<option value="${s.id}">${s.name}</option>`).join('')}
                        </select>
                        <button id="enroll-btn" class="btn btn-primary" style="padding: 0.5rem 1rem;">إضافة</button>
                    </div>
                </div>
            </div>

            <h4 style="margin-bottom: 0.5rem;">الطلاب المسجلين (${enrolledStudents.length})</h4>
            <div style="max-height: 200px; overflow-y: auto; border: 1px solid #eee; border-radius: 0.5rem; margin-bottom: 1.5rem;">
                <table style="width: 100%; border-collapse: collapse;">
                    <tbody>
                        ${enrolledStudents.map(s => `
                            <tr style="border-bottom: 1px solid #f1f1f1;">
                                <td style="padding: 0.75rem;">${s.name}</td>
                                <td style="padding: 0.75rem; text-align: left;">
                                    <button class="remove-student-btn" data-id="${s.id}" style="color: var(--danger-color); background: none; border: none; cursor: pointer;">
                                        <i class="fa-solid fa-times"></i> حذف
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                        ${enrolledStudents.length === 0 ? '<tr><td colspan="2" style="padding: 1rem; text-align: center; color: #888;">لا يوجد طلاب في هذا الفوج</td></tr>' : ''}
                    </tbody>
                </table>
            </div>
            
            <h4 style="margin-bottom: 0.5rem;">سجل الحصص السابقة</h4>
            <div style="max-height: 250px; overflow-y: auto;">
                ${sessionsHtml.length > 0 ? sessionsHtml : '<p style="color: #888;">لم يتم تسجيل حصص بعد.</p>'}
            </div>

            <div style="border-top: 1px solid #eee; padding-top: 1rem; display: flex; justify-content: flex-end;">
                <button onclick="document.getElementById('class-details-modal').style.display='none'" class="btn">إغلاق</button>
            </div>
        `;

        modal.style.display = 'flex';

        // Add Session Button Logic
        document.getElementById('add-session-btn').onclick = () => {
            const date = document.getElementById('session-date').value;
            if (!date) return alert('الرجاء اختيار التاريخ');

            document.getElementById('selected-session-date').textContent = date;
            document.getElementById('absentee-selection').style.display = 'block';
        };

        // Save Session Logic
        document.getElementById('save-session-btn').onclick = () => {
            const date = document.getElementById('session-date').value;
            const absentees = Array.from(document.querySelectorAll('.absentee-check:checked')).map(cb => cb.value);

            if (!cls.sessions) cls.sessions = [];
            cls.sessions.push({
                date: date,
                absentees: absentees
            });

            this.store.saveClasses(classes);
            this.openClassDetails(classId); // Refresh
        };

        // Bind Enroll
        document.getElementById('enroll-btn').onclick = () => {
            const studentId = document.getElementById('student-to-enroll').value;
            if (studentId) {
                cls.students.push(studentId);
                this.store.saveClasses(classes);
                this.openClassDetails(classId);
                this.renderList();
            }
        };

        // Bind Remove
        content.querySelectorAll('.remove-student-btn').forEach(btn => {
            btn.onclick = () => {
                if (confirm('إزالة الطالب من الفوج؟')) {
                    cls.students = cls.students.filter(id => id !== btn.dataset.id);
                    this.store.saveClasses(classes);
                    this.openClassDetails(classId);
                    this.renderList();
                }
            };
        });
    }

    translateLevel(level) {
        const map = { 'primary': 'ابتدائي', 'middle': 'متوسط', 'secondary': 'ثانوي' };
        return map[level] || level;
    }
}

/**
 * Financial Management Module
 */
class FinanceManager {
    constructor(store) {
        this.store = store;
    }

    render(container) {
        const finance = this.store.getFinance();
        const today = new Date().toISOString().split('T')[0];
        const dailyIncome = finance
            .filter(t => t.date.startsWith(today) && t.amount > 0)
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        const totalIncome = finance
            .filter(t => t.amount > 0)
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        const totalExpenses = finance
            .filter(t => t.amount < 0)
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        container.innerHTML = `
            <div class="page-header">
                <h2>الإدارة المالية</h2>
                <div style="display: flex; gap: 0.5rem;">
                    <button id="add-payment-btn" class="btn btn-success" style="background: var(--success-color); color: white;">
                        <i class="fa-solid fa-plus"></i> استلام دفعة
                    </button>
                    <button id="add-expense-btn" class="btn btn-danger" style="background: var(--danger-color); color: white;">
                        <i class="fa-solid fa-minus"></i> تسجيل مصروف
                    </button>
                </div>
            </div>

            <!-- Financial Stats -->
            <div class="stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-top: 1.5rem;">
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--primary-color);">
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">الدخل اليومي</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--text-primary);">${dailyIncome.toLocaleString()} د.ج</div>
                </div>
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--success-color);">
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">إجمالي المقبوضات</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--success-color);">${totalIncome.toLocaleString()} د.ج</div>
                </div>
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--danger-color);">
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">المصاريف</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--danger-color);">${Math.abs(totalExpenses).toLocaleString()} د.ج</div>
                </div>
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--text-primary);">
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">الصافي</div>
                    <div style="font-size: 1.5rem; font-weight: 700; color: var(--text-primary);">${(totalIncome + totalExpenses).toLocaleString()} د.ج</div>
                </div>
            </div>

            <div class="table-container" style="background: white; border-radius: 0.75rem; box-shadow: var(--shadow-sm); overflow-x: auto; margin-top: 1.5rem;">
                <h3 style="padding: 1rem; border-bottom: 1px solid #eee; font-size: 1.1rem;">سجل المعاملات</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: right;">
                            <th style="padding: 1rem;">التاريخ</th>
                            <th style="padding: 1rem;">النوع</th>
                            <th style="padding: 1rem;">التفاصيل</th>
                            <th style="padding: 1rem;">المبلغ</th>
                        </tr>
                    </thead>
                    <tbody id="finance-table-body">
                        <!-- Rows rendered here -->
                    </tbody>
                </table>
            </div>

            <!-- Modal for Payment/Expense -->
            <div id="finance-modal" class="modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 100; justify-content: center; align-items: center;">
                <div class="modal-content" style="background: white; padding: 2rem; border-radius: 1rem; width: 400px; max-width: 90%;">
                    <h3 id="modal-title" style="margin-bottom: 1.5rem;">تسجيل معاملة</h3>
                    <form id="finance-form" style="display: flex; flex-direction: column; gap: 1rem;">
                        <input type="hidden" name="type" id="transaction-type">
                        
                        <div id="student-select-group">
                            <label style="display: block; margin-bottom: 0.25rem;">الطالب</label>
                            <select name="studentId" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                                ${this.getStudentOptions()}
                            </select>
                        </div>
                        
                        <div id="payment-category-group" style="display: none;">
                             <label style="display: block; margin-bottom: 0.25rem;">نوع الدفعة</label>
                             <select name="category" style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                                <option value="monthly">اشتراك شهري</option>
                                <option value="session">دفعة حصة</option>
                                <option value="registration">حقوق تسجيل</option>
                                <option value="other">أخرى</option>
                            </select>
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 0.25rem;">المبلغ (د.ج)</label>
                            <input type="number" name="amount" required style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        </div>

                        <div>
                            <label style="display: block; margin-bottom: 0.25rem;">الوصف</label>
                            <input type="text" name="description" required style="width: 100%; padding: 0.75rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                        </div>

                        <div style="display: flex; gap: 1rem; margin-top: 1rem;">
                            <button type="button" id="close-finance-modal" class="btn" style="background: #e2e8f0;">إلغاء</button>
                            <button type="submit" class="btn btn-primary" style="flex: 1;">حفظ</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        this.attachEvents();
        this.renderList();
    }

    getStudentOptions() {
        return this.store.getStudents().map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    }

    attachEvents() {
        const modal = document.getElementById('finance-modal');
        const paymentBtn = document.getElementById('add-payment-btn');
        const expenseBtn = document.getElementById('add-expense-btn');
        const closeBtn = document.getElementById('close-finance-modal');
        const form = document.getElementById('finance-form');
        const modalTitle = document.getElementById('modal-title');
        const typeInput = document.getElementById('transaction-type');
        const studentGroup = document.getElementById('student-select-group');
        const categoryGroup = document.getElementById('payment-category-group');

        const openModal = (isExpense) => {
            modal.style.display = 'flex';
            modalTitle.textContent = isExpense ? 'تسجيل مصروف' : 'استلام دفعة';
            typeInput.value = isExpense ? 'expense' : 'income';
            studentGroup.style.display = isExpense ? 'none' : 'block';
            categoryGroup.style.display = isExpense ? 'none' : 'block';
        };

        if (paymentBtn) paymentBtn.onclick = () => openModal(false);
        if (expenseBtn) expenseBtn.onclick = () => openModal(true);
        if (closeBtn) closeBtn.onclick = () => { modal.style.display = 'none'; };

        window.onclick = (e) => {
            if (e.target === modal) modal.style.display = 'none';
        };

        if (form) form.onsubmit = (e) => {
            e.preventDefault();
            this.handleTransaction(new FormData(e.target));
            modal.style.display = 'none';
            e.target.reset();
            this.render(document.getElementById('page-content'));
        };
    }

    handleTransaction(formData) {
        const type = formData.get('type');
        const category = formData.get('category'); // may be null for expenses
        const amount = parseFloat(formData.get('amount'));

        const transaction = {
            id: this.store.generateId(),
            type: type,
            category: category || (type === 'expense' ? 'expense' : 'other'),
            // Expenses are negative
            amount: type === 'expense' ? -Math.abs(amount) : Math.abs(amount),
            studentId: formData.get('studentId') || null,
            description: formData.get('description'),
            date: new Date().toISOString()
        };

        const finance = this.store.getFinance();
        finance.push(transaction);
        this.store.saveFinance(finance);

        console.log('Transaction Saved:', transaction);
    }

    renderList() {
        const tbody = document.getElementById('finance-table-body');
        if (!tbody) return;

        const finance = this.store.getFinance().sort((a, b) => new Date(b.date) - new Date(a.date));

        if (finance.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align: center; padding: 2rem; color: #888;">لا توجد معاملات مسجلة</td></tr>';
            return;
        }

        tbody.innerHTML = finance.map(t => `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem; color: var(--text-secondary); font-size: 0.9rem;">
                    ${new Date(t.date).toLocaleDateString('ar-DZ')}
                </td>
                <td style="padding: 1rem;">
                    <span style="background: ${t.amount > 0 ? '#f0fdf4' : '#fef2f2'}; color: ${t.amount > 0 ? 'var(--success-color)' : 'var(--danger-color)'}; padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.85rem;">
                        ${t.amount > 0 ? 'مقبوضات' : 'مصروفات'}
                    </span>
                </td>
                <td style="padding: 1rem; font-weight: 600;">${t.description}</td>
                <td style="padding: 1rem; direction: ltr; text-align: right; color: ${t.amount > 0 ? 'var(--success-color)' : 'var(--danger-color)'};">
                    ${Math.abs(t.amount).toLocaleString()}
                </td>
            </tr>
        `).join('');
    }
}

/**
 * Attendance Management Module
 */
class AttendanceManager {
    constructor(store) {
        this.store = store;
    }

    render(container) {
        const today = new Date().toISOString().split('T')[0];

        container.innerHTML = `
            <div class="page-header">
                <h2>تسجيل الحضور</h2>
                <div style="display: flex; gap: 1rem; align-items: center;">
                    <label>التاريخ:</label>
                    <input type="date" id="attendance-date" value="${today}" style="padding: 0.5rem; border: 1px solid #ddd; border-radius: 0.5rem;">
                </div>
            </div>

            <div class="table-container" style="background: white; border-radius: 0.75rem; box-shadow: var(--shadow-sm); overflow-x: auto; margin-top: 1.5rem;">
                <table style="width: 100%; border-collapse: collapse;">
                    <thead>
                        <tr style="background: #f8fafc; text-align: right;">
                            <th style="padding: 1rem;">الطالب</th>
                            <th style="padding: 1rem;">المستوى</th>
                            <th style="padding: 1rem;">الحالة</th>
                        </tr>
                    </thead>
                    <tbody id="attendance-table-body">
                        <!-- Rows rendered here -->
                    </tbody>
                </table>
            </div>

            <div style="margin-top: 1.5rem; text-align: left;">
                <button id="save-attendance-btn" class="btn btn-primary">
                    <i class="fa-solid fa-save"></i> حفظ الحضور
                </button>
            </div>
        `;

        this.attachEvents();
        this.loadAttendance(today);
    }

    attachEvents() {
        const dateInput = document.getElementById('attendance-date');
        const saveBtn = document.getElementById('save-attendance-btn');

        if (dateInput) dateInput.onchange = (e) => {
            this.loadAttendance(e.target.value);
        };

        if (saveBtn) saveBtn.onclick = () => {
            this.saveAttendance();
        };
    }

    loadAttendance(date) {
        const students = this.store.getStudents();
        const tbody = document.getElementById('attendance-table-body');

        let attendanceRecords = JSON.parse(localStorage.getItem('chenait_attendance') || '{}');
        const dailyRecord = attendanceRecords[date] || {};

        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align: center; padding: 2rem; color: #888;">لا يوجد طلاب مسجلين</td></tr>';
            return;
        }

        tbody.innerHTML = students.map(s => `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding: 1rem; font-weight: 600;">${s.name}</td>
                <td style="padding: 1rem;">${this.translateLevel(s.level)}</td>
                <td style="padding: 1rem;">
                    <div style="display: flex; gap: 1rem;">
                        <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem; color: var(--success-color);">
                            <input type="radio" name="status-${s.id}" value="present" ${dailyRecord[s.id] === 'present' ? 'checked' : ''}>
                             حاضر
                        </label>
                        <label style="cursor: pointer; display: flex; align-items: center; gap: 0.5rem; color: var(--danger-color);">
                            <input type="radio" name="status-${s.id}" value="absent" ${dailyRecord[s.id] === 'absent' ? 'checked' : ''}>
                             غائب
                        </label>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    saveAttendance() {
        const date = document.getElementById('attendance-date').value;
        const students = this.store.getStudents();
        const dailyRecord = {};

        students.forEach(s => {
            const presentRadio = document.querySelector(`input[name="status-${s.id}"][value="present"]`);
            const absentRadio = document.querySelector(`input[name="status-${s.id}"][value="absent"]`);

            if (presentRadio && presentRadio.checked) dailyRecord[s.id] = 'present';
            else if (absentRadio && absentRadio.checked) dailyRecord[s.id] = 'absent';
        });

        let attendanceRecords = JSON.parse(localStorage.getItem('chenait_attendance') || '{}');
        attendanceRecords[date] = dailyRecord;
        localStorage.setItem('chenait_attendance', JSON.stringify(attendanceRecords));

        alert('تم حفظ الحضور بنجاح!');
    }

    translateLevel(level) {
        const map = { 'primary': 'ابتدائي', 'middle': 'متوسط', 'secondary': 'ثانوي' };
        return map[level] || level;
    }
}

/**
 * Router - Handles Page Navigation
 */
class Router {
    constructor(store) {
        this.store = store;
        this.contentDiv = document.getElementById('page-content');
        this.studentManager = new StudentManager(store);
        this.teacherManager = new TeacherManager(store);
        this.financeManager = new FinanceManager(store);
        this.attendanceManager = new AttendanceManager(store);
        this.classManager = new ClassManager(store);
    }

    loadRoute(route) {
        if (!route) route = 'dashboard';

        console.log(`Navigating to: ${route}`);
        this.contentDiv.innerHTML = '';

        switch (route) {
            case 'dashboard':
                this.renderDashboard();
                break;
            case 'students':
                this.studentManager.render(this.contentDiv);
                break;
            case 'teachers':
                this.teacherManager.render(this.contentDiv);
                break;
            case 'classes':
                this.classManager.render(this.contentDiv);
                break;
            case 'finance':
                this.financeManager.render(this.contentDiv);
                break;
            case 'attendance':
                this.attendanceManager.render(this.contentDiv);
                break;
            default:
                this.renderDashboard();
        }
    }

    renderDashboard() {
        const studentsCount = this.store.getStudents().length;
        const teachersCount = this.store.getTeachers().length;

        const today = new Date().toISOString().split('T')[0];
        const finance = this.store.getFinance();
        const dailyIncome = finance
            .filter(t => t.date.startsWith(today) && t.amount > 0)
            .reduce((sum, t) => sum + parseFloat(t.amount), 0);

        // Calculate Subscription Alerts Only for 'monthly' active students
        const alerts = new Set();
        const students = this.store.getStudents();

        students.forEach(s => {
            if (s.active && s.paymentType === 'monthly') {
                // Find LAST monthly payment
                const lastPayment = finance
                    .filter(t => t.studentId === s.id && (t.category === 'monthly' || (t.category === undefined && t.description.includes('شهر'))))
                    .sort((a, b) => new Date(b.date) - new Date(a.date))[0];

                if (lastPayment) {
                    const diffTime = Math.abs(new Date() - new Date(lastPayment.date));
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    if (diffDays > 30) {
                        alerts.add(`الاشتراك الشهري للطالب **${s.name}** انتهى (آخر دفع: ${new Date(lastPayment.date).toLocaleDateString('ar-DZ')})`);
                    }
                } else if (!lastPayment && s.joinDate) {
                    // If no payment found ever, check join date
                    const diffTime = Math.abs(new Date() - new Date(s.joinDate));
                    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                    if (diffDays > 30) {
                        alerts.add(`الطالب **${s.name}** مشترك شهرياً ولم يسجل أي دفعة منذ أكثر من 30 يوماً!`);
                    }
                }
            }
        });

        const alertHtml = Array.from(alerts).map(msg => `
            <div style="background: #fef2f2; border: 1px solid #fee2e2; color: #b91c1c; padding: 1rem; border-radius: 0.5rem; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <p>${msg}</p>
            </div>
        `).join('') || '<p style="color: var(--text-secondary); margin-top: 1rem;">لا توجد تنبيهات جديدة.</p>';

        this.contentDiv.innerHTML = `
            <div class="dashboard-header">
                <h2>لوحة التحكم</h2>
            </div>
            <div class="stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; margin-top: 2rem;">
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--primary-color);">
                    <div style="color: var(--text-secondary); margin-bottom: 0.5rem;">الطلاب المسجلين</div>
                    <div style="font-size: 2rem; font-weight: 700; color: var(--primary-color);">${studentsCount}</div>
                </div>
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--success-color);">
                    <div style="color: var(--text-secondary); margin-bottom: 0.5rem;">الأساتذة</div>
                    <div style="font-size: 2rem; font-weight: 700; color: var(--success-color);">${teachersCount}</div>
                </div>
                <div class="stat-card" style="background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm); border-right: 4px solid var(--warning-color);">
                    <div style="color: var(--text-secondary); margin-bottom: 0.5rem;">الدخل اليومي</div>
                    <div style="font-size: 2rem; font-weight: 700; color: var(--warning-color);">${dailyIncome.toLocaleString()} د.ج</div>
                </div>
            </div>

            <div style="margin-top: 2rem; background: white; padding: 1.5rem; border-radius: 0.75rem; box-shadow: var(--shadow-sm);">
                <h3><i class="fa-solid fa-bullhorn" style="color: var(--primary-color); margin-left: 0.5rem;"></i> تنبيهات الاشتراكات (Monthly Alerts)</h3>
                <div style="margin-top: 1rem;">
                    ${alertHtml}
                </div>
            </div>
        `;
    }
}

/**
 * Main App
 */
class App {
    constructor() {
        this.store = new Store();
        this.router = new Router(this.store);
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.router.loadRoute(window.location.hash.slice(1) || 'dashboard');
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-item').forEach(link => {
            link.addEventListener('click', (e) => {
                document.querySelectorAll('.nav-item').forEach(l => l.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        window.addEventListener('hashchange', () => {
            const page = window.location.hash.slice(1);
            this.router.loadRoute(page);
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
