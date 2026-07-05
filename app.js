/**
 * ATHLETA '26 | College SportsFest Event Portal
 * Core Client-side Router and State Manager
 */

// ==========================================================================
// STATE MANAGEMENT
// ==========================================================================
const state = {
    user: {
        name: '',
        college: '',
        email: ''
    },
    selectedSport: '',
    registrationId: '',
    isRegistered: false
};

// LocalStorage Keys
const STORAGE_KEY = 'athleta_2026_reg_state';

// Load initial state from LocalStorage if exists
function loadState() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            Object.assign(state, parsed);
        } catch (e) {
            console.error('Error parsing stored registration state:', e);
        }
    }
}

// Persist state to LocalStorage
function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Clear state and storage
function clearState() {
    state.user.name = '';
    state.user.college = '';
    state.user.email = '';
    state.selectedSport = '';
    state.registrationId = '';
    state.isRegistered = false;
    localStorage.removeItem(STORAGE_KEY);
}

// ==========================================================================
// CLIENT-SIDE ROUTER (SPA HASH ROUTING)
// ==========================================================================
const routes = {
    '#login': {
        sectionId: 'login-section',
        navLinkId: 'nav-login',
        validate: () => true
    },
    '#sports': {
        sectionId: 'sports-section',
        navLinkId: 'nav-sports',
        validate: () => {
            // Must have valid login details
            return validateField(document.getElementById('user-name')) &&
                   validateField(document.getElementById('college-name')) &&
                   validateField(document.getElementById('email-id'));
        }
    },
    '#confirm': {
        sectionId: 'confirm-section',
        navLinkId: 'nav-confirm',
        validate: () => {
            // Must have valid details and a selected sport
            const hasDetails = validateField(document.getElementById('user-name')) &&
                              validateField(document.getElementById('college-name')) &&
                              validateField(document.getElementById('email-id'));
            return hasDetails && !!state.selectedSport;
        }
    },
    '#success': {
        sectionId: 'success-section',
        navLinkId: 'nav-success',
        validate: () => {
            // Must be fully registered with generated ID
            return state.isRegistered && !!state.registrationId;
        }
    }
};

function handleRouting() {
    let hash = window.location.hash || '#login';
    
    // Fallback if hash is invalid route
    if (!routes[hash]) {
        hash = '#login';
        window.location.hash = hash;
        return;
    }

    // Check routing guard validation
    if (!routes[hash].validate()) {
        // Find first invalid step and fall back to it
        if (!routes['#sports'].validate()) {
            window.location.hash = '#login';
        } else if (!routes['#confirm'].validate()) {
            window.location.hash = '#sports';
        } else {
            window.location.hash = '#confirm';
        }
        return;
    }

    // Update SPA Views
    document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
    });
    
    const targetSection = document.getElementById(routes[hash].sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }

    // Update Navigation links state
    updateNavbarState(hash);

    // Run view-specific layout setups
    onRouteEnter(hash);
}

function updateNavbarState(activeHash) {
    // Enable/disable links based on valid state
    const navLogin = document.getElementById('nav-login');
    const navSports = document.getElementById('nav-sports');
    const navConfirm = document.getElementById('nav-confirm');
    const navSuccess = document.getElementById('nav-success');

    // Reset all nav link states
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    // Login is always enabled
    navLogin.classList.remove('disabled');
    
    // Sports enabled if form valid
    if (routes['#sports'].validate()) {
        navSports.classList.remove('disabled');
    } else {
        navSports.classList.add('disabled');
    }

    // Confirm enabled if sport selected
    if (routes['#confirm'].validate()) {
        navConfirm.classList.remove('disabled');
    } else {
        navConfirm.classList.add('disabled');
    }

    // Success enabled only if registered
    if (routes['#success'].validate()) {
        navSuccess.classList.remove('disabled');
    } else {
        navSuccess.classList.add('disabled');
    }

    // Highlight active link
    const activeLink = document.getElementById(routes[activeHash].navLinkId);
    if (activeLink) {
        activeLink.classList.add('active');
    }
}

function onRouteEnter(hash) {
    if (hash === '#sports') {
        // Setup greeting header details
        document.getElementById('greeting-username').textContent = state.user.name;
        document.getElementById('greeting-college').textContent = state.user.college;
        
        // Highlight active card visual if selection already exists
        highlightSelectedSportCard();
    }
    
    if (hash === '#confirm') {
        // Populate receipt values
        document.getElementById('confirm-name').textContent = state.user.name;
        document.getElementById('confirm-college').textContent = state.user.college;
        document.getElementById('confirm-email').textContent = state.user.email;
        document.getElementById('confirm-sport').textContent = state.selectedSport;
        
        // Reset terms validation style
        const termsGroup = document.querySelector('.terms-group');
        termsGroup.classList.remove('error-state');
        document.getElementById('terms-checkbox').checked = false;
    }
    
    if (hash === '#success') {
        // Populate ticket values
        document.getElementById('ticket-name').textContent = state.user.name;
        document.getElementById('ticket-college').textContent = state.user.college;
        document.getElementById('ticket-email').textContent = state.user.email;
        document.getElementById('ticket-sport-badge').textContent = state.selectedSport;
        document.getElementById('ticket-id').textContent = state.registrationId;
        document.getElementById('ticket-stub-id').textContent = 'ID: ' + state.registrationId;
        
        // Generate simulated dynamic QR code stub
        generateQRStub(state.registrationId);
        
        // Trigger canvas confetti celebration
        initConfetti();
    }
}

// ==========================================================================
// FORM VALIDATION & INTERACTIVE STATE LOGIC
// ==========================================================================
const validators = {
    'user-name': (val) => {
        if (!val || val.trim().length < 3) return 'Name must be at least 3 characters.';
        if (!/^[a-zA-Z\s]+$/.test(val)) return 'Name can only contain alphabetic characters and spaces.';
        return null;
    },
    'college-name': (val) => {
        if (!val || val.trim().length < 3) return 'College / University name must be at least 3 characters.';
        return null;
    },
    'email-id': (val) => {
        if (!val) return 'Please enter an email address.';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(val)) return 'Please enter a valid email address.';
        return null;
    }
};

function validateField(inputElement) {
    if (!inputElement) return false;
    const id = inputElement.id;
    const val = inputElement.value;
    const validator = validators[id];
    
    if (!validator) return true;
    
    const errorMsg = validator(val);
    const formGroup = inputElement.closest('.form-group');
    const errorDisplay = formGroup.querySelector('.error-msg');
    
    if (errorMsg) {
        formGroup.classList.remove('success-state');
        formGroup.classList.add('error-state');
        if (errorDisplay) errorDisplay.textContent = errorMsg;
        return false;
    } else {
        formGroup.classList.remove('error-state');
        formGroup.classList.add('success-state');
        return true;
    }
}

function initFormValidation() {
    const form = document.getElementById('registration-form');
    const inputs = ['user-name', 'college-name', 'email-id'];
    
    // Fill inputs from loaded state if returning
    if (state.user.name) document.getElementById('user-name').value = state.user.name;
    if (state.user.college) document.getElementById('college-name').value = state.user.college;
    if (state.user.email) document.getElementById('email-id').value = state.user.email;
    
    inputs.forEach(id => {
        const input = document.getElementById(id);
        if (!input) return;
        
        // Pre-validate on load if values exist
        if (input.value) {
            validateField(input);
        }

        // Live input validation
        input.addEventListener('input', () => {
            validateField(input);
            // Dynamic save details to temp state
            if (id === 'user-name') state.user.name = input.value;
            if (id === 'college-name') state.user.college = input.value;
            if (id === 'email-id') state.user.email = input.value;
            saveState();
        });

        // Blur event validation
        input.addEventListener('blur', () => {
            validateField(input);
        });
    });

    // Form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let isValid = true;
        inputs.forEach(id => {
            const input = document.getElementById(id);
            if (!validateField(input)) {
                isValid = false;
            }
        });

        if (isValid) {
            // Save state data
            state.user.name = document.getElementById('user-name').value.trim();
            state.user.college = document.getElementById('college-name').value.trim();
            state.user.email = document.getElementById('email-id').value.trim();
            saveState();
            
            // Navigate to sports selection
            window.location.hash = '#sports';
        }
    });
}

// ==========================================================================
// SPORTS SELECTION LOGIC
// ==========================================================================
function initSportsSelection() {
    const cards = document.querySelectorAll('.sports-card');
    
    cards.forEach(card => {
        const selectBtn = card.querySelector('.btn-select-sport');
        const sportName = card.getAttribute('data-sport');
        
        // Select sport on card click or button click
        const handleSelection = (e) => {
            e.stopPropagation();
            state.selectedSport = sportName;
            saveState();
            
            // Highlight selected card visually
            highlightSelectedSportCard();
            
            // Auto navigate to confirmation page
            window.location.hash = '#confirm';
        };

        if (selectBtn) {
            selectBtn.addEventListener('click', handleSelection);
        }
        card.addEventListener('click', handleSelection);
    });

    // Edit Details btn
    const editBtn = document.getElementById('btn-edit-details');
    if (editBtn) {
        editBtn.addEventListener('click', () => {
            window.location.hash = '#login';
        });
    }
}

function highlightSelectedSportCard() {
    document.querySelectorAll('.sports-card').forEach(card => {
        const sportName = card.getAttribute('data-sport');
        if (sportName === state.selectedSport) {
            card.classList.add('selected');
            const selectBtn = card.querySelector('.btn-select-sport span');
            if (selectBtn) selectBtn.textContent = 'Selected ✓';
        } else {
            card.classList.remove('selected');
            const selectBtn = card.querySelector('.btn-select-sport span');
            if (selectBtn) selectBtn.textContent = 'Register for ' + sportName;
        }
    });
}

// ==========================================================================
// CONFIRMATION FORM & ID GENERATOR
// ==========================================================================
function initConfirmation() {
    const confirmForm = document.getElementById('confirmation-form');
    const termsCheckbox = document.getElementById('terms-checkbox');
    const termsGroup = document.querySelector('.terms-group');
    const backBtn = document.getElementById('btn-back-to-sports');

    termsCheckbox.addEventListener('change', () => {
        if (termsCheckbox.checked) {
            termsGroup.classList.remove('error-state');
        }
    });

    confirmForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        if (!termsCheckbox.checked) {
            termsGroup.classList.add('error-state');
            return;
        }
        
        termsGroup.classList.remove('error-state');
        
        // Generate Unique Registration Ticket ID
        state.registrationId = generateRegistrationID();
        state.isRegistered = true;
        saveState();
        
        // Route to Success page
        window.location.hash = '#success';
    });

    if (backBtn) {
        backBtn.addEventListener('click', () => {
            window.location.hash = '#sports';
        });
    }
}

function generateRegistrationID() {
    // Pattern: SF-2026-XXXX where XXXX is random alphanumeric
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Avoid ambiguous chars
    let randomPart = '';
    for (let i = 0; i < 4; i++) {
        randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SF-2026-${randomPart}`;
}

// ==========================================================================
// SUCCESS EVENT ACTIONS
// ==========================================================================
function initSuccessActions() {
    const printBtn = document.getElementById('btn-print-ticket');
    const newRegBtn = document.getElementById('btn-new-registration');
    
    if (printBtn) {
        printBtn.addEventListener('click', () => {
            window.print();
        });
    }

    if (newRegBtn) {
        newRegBtn.addEventListener('click', () => {
            clearState();
            // Reset input values in document
            document.getElementById('registration-form').reset();
            document.querySelectorAll('.form-group').forEach(group => {
                group.classList.remove('success-state', 'error-state');
            });
            // Redirect
            window.location.hash = '#login';
        });
    }
}

// Simulated QR pattern creator for ticket stub
function generateQRStub(registrationId) {
    const qrContainer = document.getElementById('ticket-qr-pattern');
    if (!qrContainer) return;
    qrContainer.innerHTML = '';
    
    // Compute simple checksum from ID
    const hash = Array.from(registrationId).reduce((acc, char) => acc + char.charCodeAt(0), 0);
    
    for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 12; col++) {
            const dot = document.createElement('div');
            dot.classList.add('qr-dot');
            
            // Finder squares in corners (top-left, top-right, bottom-left)
            const isTopLeft = (row < 4 && col < 4);
            const isTopRight = (row < 4 && col >= 8);
            const isBottomLeft = (row >= 8 && col < 4);
            
            if (isTopLeft || isTopRight || isBottomLeft) {
                // Finder box borders and solids
                const isBorder = (row === 0 || row === 3 || col === 0 || col === 3 || 
                                  row === 0 || row === 3 || col === 8 || col === 11 ||
                                  row === 8 || row === 11 || col === 0 || col === 3);
                
                const isCenter = ((row === 1 || row === 2) && (col === 1 || col === 2)) ||
                                 ((row === 1 || row === 2) && (col === 9 || col === 10)) ||
                                 ((row === 9 || row === 10) && (col === 1 || col === 2));
                                 
                if (isBorder || isCenter) {
                    dot.classList.add('active');
                } else {
                    dot.classList.add('inactive');
                }
            } else {
                // Procedural generation based on string hash
                const seed = (row * 12 + col) * hash;
                const isActive = (seed % 7 === 0 || seed % 3 === 0 || seed % 5 === 0);
                if (isActive) {
                    dot.classList.add('active');
                } else {
                    dot.classList.add('inactive');
                }
            }
            qrContainer.appendChild(dot);
        }
    }
}

// Custom Confetti Particle System using Canvas HTML5
function initConfetti() {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    
    window.addEventListener('resize', () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    });
    
    const colors = ['#2563eb', '#10b981', '#3b82f6', '#06b6d4', '#f59e0b', '#ec4899', '#8b5cf6'];
    const particles = [];
    
    // Spawn particles
    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * width,
            y: Math.random() * height - height,
            r: Math.random() * 6 + 4,
            d: Math.random() * height,
            color: colors[Math.floor(Math.random() * colors.length)],
            tilt: Math.random() * 10 - 5,
            tiltAngleIncremental: Math.random() * 0.07 + 0.02,
            tiltAngle: 0
        });
    }
    
    let animationFrameId;
    let runTime = 0;
    
    function draw() {
        ctx.clearRect(0, 0, width, height);
        runTime++;
        
        particles.forEach((p, index) => {
            p.tiltAngle += p.tiltAngleIncremental;
            p.y += (Math.cos(p.d) + 3 + p.r / 2) / 2.2;
            p.x += Math.sin(p.tiltAngle);
            p.tilt = Math.sin(p.tiltAngle - index / 3) * 15;
            
            // Loop particles back to top if they exit bottom bounds during runtime
            if (p.y > height) {
                if (runTime < 180) { // Only loop back for first 3 seconds
                    p.y = -20;
                    p.x = Math.random() * width;
                }
            }
            
            ctx.beginPath();
            ctx.lineWidth = p.r;
            ctx.strokeStyle = p.color;
            ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
            ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
            ctx.stroke();
        });
        
        if (runTime < 240) { // Limit duration to ~4 seconds total
            animationFrameId = requestAnimationFrame(draw);
        } else {
            ctx.clearRect(0, 0, width, height);
        }
    }
    
    draw();
}

// ==========================================================================
// ACCESSIBILITY & LAYOUT DECORATIVE TOGGLES
// ==========================================================================
function initThemeToggle() {
    const toggleBtn = document.getElementById('theme-toggle');
    if (!toggleBtn) return;
    
    // Check saved theme or system preference
    const savedTheme = localStorage.getItem('athleta_theme');
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (savedTheme === 'light') {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
    } else if (savedTheme === 'dark') {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
    } else if (!systemPrefersDark) {
        // Fallback default light if OS is light
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
    }

    toggleBtn.addEventListener('click', () => {
        if (document.body.classList.contains('dark-theme')) {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
            localStorage.setItem('athleta_theme', 'light');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
            localStorage.setItem('athleta_theme', 'dark');
        }
    });
}

function initMobileMenu() {
    const menuToggle = document.getElementById('mobile-menu-toggle');
    const navbar = document.getElementById('app-navbar');
    
    if (!menuToggle || !navbar) return;
    
    menuToggle.addEventListener('click', () => {
        menuToggle.classList.toggle('active');
        navbar.classList.toggle('mobile-active');
    });

    // Close menu when clicking nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', () => {
            menuToggle.classList.remove('active');
            navbar.classList.remove('mobile-active');
        });
    });
}

// ==========================================================================
// INITIALIZATION
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    // Load persisted state data
    loadState();

    // Setup interactive events
    initThemeToggle();
    initMobileMenu();
    initFormValidation();
    initSportsSelection();
    initConfirmation();
    initSuccessActions();

    // Enable Hash Routing
    window.addEventListener('hashchange', handleRouting);
    
    // Run router on first load
    // Check if user is already registered on reload
    if (state.isRegistered && state.registrationId) {
        window.location.hash = '#success';
    } else {
        handleRouting();
    }
});
