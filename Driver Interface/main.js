// LOGIN CODE
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    const togglePwd = document.querySelector('.toggle-password');
    if (togglePwd) {
        togglePwd.addEventListener('click', function() {
            const pwd = document.getElementById('password');
            if (pwd) {
                pwd.type = pwd.type === 'password' ? 'text' : 'password';
                this.classList.toggle('fa-eye-slash');
            }
        });
    }

    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const email = document.getElementById('email')?.value.trim();
        const password = document.getElementById('password')?.value;
        const user = JSON.parse(localStorage.getItem('registeredUser'));
        if (user && user.email === email && user.password === password) {
            localStorage.setItem('driverName', email);
            window.location.href = 'index.html';
        } else {
            const loginError = document.getElementById('login-error');
            if (loginError) {
                loginError.textContent = 'Incorrect email or password.';
                loginError.style.display = 'block';
            }
        }
    });
}

//#######################################################################

// REGISTER CODE
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    const togglePwd = document.querySelector('.toggle-password');
    if (togglePwd) {
        togglePwd.addEventListener('click', function() {
            const pwd = document.getElementById('reg-password');
            if (pwd) {
                pwd.type = pwd.type === 'password' ? 'text' : 'password';
                this.classList.toggle('fa-eye-slash');
            }
        });
    }

    registerForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const name = document.getElementById('reg-name')?.value.trim();
        const email = document.getElementById('reg-email')?.value.trim();
        const phone = document.getElementById('reg-phone')?.value.trim();
        const password = document.getElementById('reg-password')?.value;

        const registerError = document.getElementById('register-error');
        const registerSuccess = document.getElementById('register-success');

        if (!/^09\d{9}$/.test(phone)) {
            if (registerError && registerSuccess) {
                registerError.textContent = 'Please enter a valid phone number (09XXXXXXXXX).';
                registerError.style.display = 'block';
                registerSuccess.style.display = 'none';
            }
            return;
        }

        const existing = JSON.parse(localStorage.getItem('registeredUser'));
        if (existing && existing.email === email) {
            if (registerError && registerSuccess) {
                registerError.textContent = 'This email is already registered.';
                registerError.style.display = 'block';
                registerSuccess.style.display = 'none';
            }
            return;
        }

        localStorage.setItem('registeredUser', JSON.stringify({
            name, email, phone, password
        }));

        if (registerSuccess && registerError) {
            registerSuccess.textContent = 'Registration successful! You can now login.';
            registerSuccess.style.display = 'block';
            registerError.style.display = 'none';
        }
        setTimeout(() => { window.location.href = 'login.html'; }, 1500);
    });
}

//#######################################################################

// INDEX CODE
document.addEventListener('DOMContentLoaded', function () {
    // MAP LOGIC
    const mapHolder = document.getElementById('map-holder');
    if (mapHolder) {
        let userLat = 14.5995; // fallback Manila
        let userLon = 120.9842;
        let map;

        navigator.geolocation.getCurrentPosition(function (position) {
            userLat = position.coords.latitude;
            userLon = position.coords.longitude;
            initMap(userLat, userLon);
        }, function () {
            initMap(userLat, userLon);
        });

        function initMap(lat, lon) {
            map = L.map('map-holder', {
                zoomControl: false,
                attributionControl: false,
                touchZoom: true,
                scrollWheelZoom: true
            }).setView([lat, lon], 13);

            if (/Mobi|Android/i.test(navigator.userAgent)) {
                map.scrollWheelZoom.disable();
                map.touchZoom.enable();
            } else {
                map.scrollWheelZoom.enable();
                map.touchZoom.disable();
            }

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; OpenStreetMap contributors'
            }).addTo(map);

            L.marker([lat, lon]).addTo(map)
                .bindPopup('You are here!')
                .openPopup();

            let routeLayer;
            const mapSearchForm = document.getElementById('map-search-form');
            if (mapSearchForm) {
                mapSearchForm.addEventListener('submit', async function (e) {
                    e.preventDefault();
                    const destinationInput = document.getElementById('destination-input');
                    if (!destinationInput) return;
                    const destination = destinationInput.value.trim();
                    if (!destination) return;

                    const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destination)}`;
                    const response = await fetch(geocodeUrl);
                    const results = await response.json();

                    if (results.length === 0) {
                        alert('Destination not found.');
                        return;
                    }

                    const destLat = parseFloat(results[0].lat);
                    const destLon = parseFloat(results[0].lon);

                    const routeUrl = `https://router.project-osrm.org/route/v1/driving/${lon},${lat};${destLon},${destLat}?overview=full&geometries=geojson`;
                    const routeRes = await fetch(routeUrl);
                    const routeData = await routeRes.json();

                    if (routeData.code !== "Ok") {
                        alert('Route not found.');
                        return;
                    }

                    const routeCoords = routeData.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);

                    if (routeLayer) {
                        map.removeLayer(routeLayer);
                    }

                    routeLayer = L.polyline(routeCoords, { color: 'blue', weight: 5 }).addTo(map);
                    map.fitBounds(routeLayer.getBounds());

                    L.marker([destLat, destLon]).addTo(map)
                        .bindPopup('Destination: ' + destination)
                        .openPopup();
                });
            }
        }
    }

    // --- DRIVER INFO ---
    const driverInfo = JSON.parse(localStorage.getItem('registeredUser'));
    if (driverInfo && driverInfo.name) {
        const driverNameElem = document.querySelector('.driver-name');
        if (driverNameElem) driverNameElem.textContent = driverInfo.name;

        const initials = driverInfo.name.split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase();
        const profilePicElem = document.getElementById('profilePic');
        if (profilePicElem) profilePicElem.textContent = initials;

        const modalProfilePicElem = document.querySelector('.modal-profile-pic');
        if (modalProfilePicElem) modalProfilePicElem.textContent = initials;

        const profileHeaderElem = document.querySelector('.profile-header h2');
        if (profileHeaderElem) profileHeaderElem.textContent = driverInfo.name;
    }

    // --- TRANSACTION HISTORY ---
    const transactions = [
        {
            date: '2025-08-01',
            trip: 'Manila to Makati',
            duration: '35 min',
            earnings: '₱250.00',
            status: 'Completed',
            details: 'Pickup: 123 Rizal Ave<br>Dropoff: 456 Ayala Ave<br>Payment: GCash',
            proof: null
        },
        {
            date: '2025-08-02',
            trip: 'Makati to BGC',
            duration: '20 min',
            earnings: '₱180.00',
            status: 'Completed',
            details: 'Pickup: 789 Salcedo St<br>Dropoff: 101 High St<br>Payment: Cash',
            proof: null
        },
        {
            date: '2025-08-03',
            trip: 'BGC to Ortigas',
            duration: '40 min',
            earnings: '₱300.00',
            status: 'Cancelled',
            details: 'Pickup: 202 Market Ave<br>Dropoff: 303 Emerald Ave<br>Reason: Rider Cancelled',
            proof: null
        }
    ];

    const historyList = document.getElementById('historyList');
    const historyModal = document.getElementById('historyModal');
    const historyModalDetails = document.getElementById('historyModalDetails');
    const proofSection = document.getElementById('proofSection');
    const proofUpload = document.getElementById('proofUpload');
    const submitProofBtn = document.getElementById('submitProofBtn');
    const proofPreview = document.getElementById('proofPreview');
    const closeHistoryModal = document.getElementById('closeHistoryModal');

    function renderHistoryList() {
        if (!historyList) return;
        historyList.innerHTML = '';
        transactions.forEach((tx, idx) => {
            const card = document.createElement('div');
            card.className = 'history-card';
            card.innerHTML = `
                <div><strong>${tx.trip}</strong></div>
                <div>Date: ${tx.date}</div>
                <div>Duration: ${tx.duration}</div>
                <div>Earnings: ${tx.earnings}</div>
                <div class="history-status ${tx.status}">${tx.status}</div>
                <div>Details: ${tx.details}</div>
                <div class="history-proof">
                    ${tx.proof ? `<img src="${tx.proof}" alt="Proof" style="width:60px;height:60px;border-radius:8px;">` : (tx.status === 'Completed' ? 'No Proof' : '-')}
                </div>
                <div class="history-action">
                    ${tx.status === 'Completed' && !tx.proof ? `<button class="upload-proof-btn" data-idx="${idx}">Upload Proof</button>` : ''}
                </div>
            `;
            card.addEventListener('click', function (e) {
                if (e.target.classList.contains('upload-proof-btn')) return;
                if (historyModal) historyModal.classList.add('active');
                if (historyModalDetails) {
                    historyModalDetails.innerHTML = `
                        <strong>Date:</strong> ${tx.date}<br>
                        <strong>Trip:</strong> ${tx.trip}<br>
                        <strong>Duration:</strong> ${tx.duration}<br>
                        <strong>Earnings:</strong> ${tx.earnings}<br>
                        <strong>Status:</strong> ${tx.status}<br>
                        <strong>Details:</strong> <br>${tx.details}
                    `;
                }
                if (tx.proof && proofPreview) {
                    proofPreview.innerHTML = `<strong>Proof of Delivery:</strong><br><img src="${tx.proof}" style="max-width:100%;border-radius:8px;">`;
                } else if (proofPreview) {
                    proofPreview.innerHTML = '';
                }
                if (proofSection) proofSection.style.display = 'none';
            });

            const uploadBtn = card.querySelector('.upload-proof-btn');
            if (uploadBtn && proofSection && proofUpload && submitProofBtn) {
                uploadBtn.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (historyModal) historyModal.classList.add('active');
                    if (historyModalDetails) {
                        historyModalDetails.innerHTML = `
                            <strong>Date:</strong> ${tx.date}<br>
                            <strong>Trip:</strong> ${tx.trip}<br>
                            <strong>Duration:</strong> ${tx.duration}<br>
                            <strong>Earnings:</strong> ${tx.earnings}<br>
                            <strong>Status:</strong> ${tx.status}<br>
                            <strong>Details:</strong> <br>${tx.details}
                        `;
                    }
                    proofSection.style.display = 'block';
                    proofPreview.innerHTML = '';
                    proofUpload.value = '';
                    submitProofBtn.onclick = function () {
                        const file = proofUpload.files[0];
                        if (!file) {
                            alert('Please select an image as proof.');
                            return;
                        }
                        const reader = new FileReader();
                        reader.onload = function (ev) {
                            transactions[idx].proof = ev.target.result;
                            renderHistoryList();
                            if (historyModal) historyModal.classList.remove('active');
                        };
                        reader.readAsDataURL(file);
                    };
                });
            }

            historyList.appendChild(card);
        });
    }
    renderHistoryList();

    if (closeHistoryModal && historyModal && proofSection && proofPreview) {
        closeHistoryModal.addEventListener('click', function () {
            historyModal.classList.remove('active');
            proofSection.style.display = 'none';
            proofPreview.innerHTML = '';
        });
    }

    // --- SIDEBAR, SETTINGS, PROFILE, MENU, EMERGENCY, LOGOUT ---
    const hamburgerMenu = document.getElementById('hamburgerMenu');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');
    const settingsBtn = document.getElementById('settingsBtn');
    const settingsPanel = document.getElementById('settingsPanel');
    const closeSettings = document.getElementById('closeSettings');
    const saveSettings = document.getElementById('saveSettings');
    const menuItems = document.querySelectorAll('.menu-item');
    const contentSections = document.querySelectorAll('.content-section');
    const pageTitle = document.getElementById('pageTitle');
    const emergencyBtn = document.getElementById('emergencyBtn');
    const profilePic = document.getElementById('profilePic');
    const profileModal = document.getElementById('profileModal');
    const closeProfile = document.getElementById('closeProfile');
    const logoutBtn = document.getElementById('logoutBtn');

    if (hamburgerMenu && sidebar && overlay) {
        hamburgerMenu.addEventListener('click', function () {
            sidebar.classList.toggle('active');
            overlay.classList.toggle('active');
        });
        overlay.addEventListener('click', function () {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
        });
    }

    if (settingsBtn && settingsPanel) {
        settingsBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            settingsPanel.classList.toggle('active');
            settingsPanel.classList.add('active');
        });
    }
    if (closeSettings && settingsPanel) {
        closeSettings.addEventListener('click', function () {
            settingsPanel.classList.remove('active');
        });
    }
    if (saveSettings && settingsPanel) {
        saveSettings.addEventListener('click', function () {
            const theme = document.getElementById('themeSelect')?.value;
            const notifications = document.getElementById('notificationsSelect')?.value;
            const language = document.getElementById('languageSelect')?.value;
            const units = document.getElementById('unitsSelect')?.value;
            alert(`Settings saved:\nTheme: ${theme}\nNotifications: ${notifications}\nLanguage: ${language}\nUnits: ${units}`);
            settingsPanel.classList.remove('active');
        });
    }

    if (profilePic && profileModal) {
        profilePic.addEventListener('click', function () {
            profileModal.classList.add('active');
        });
    }
    if (closeProfile && profileModal) {
        closeProfile.addEventListener('click', function () {
            profileModal.classList.remove('active');
        });
    }

    if (menuItems && contentSections && pageTitle) {
        menuItems.forEach(item => {
            item.addEventListener('click', function () {
                const sectionId = this.getAttribute('data-section');
                contentSections.forEach(section => {
                    section.classList.remove('active');
                });
                const sectionElem = document.getElementById(sectionId);
                if (sectionElem) sectionElem.classList.add('active');
                pageTitle.textContent = this.textContent.trim();
                if (window.innerWidth < 768 && sidebar && overlay) {
                    sidebar.classList.remove('active');
                    overlay.classList.remove('active');
                }
            });
        });
    }

    if (emergencyBtn) {
        emergencyBtn.addEventListener('click', function () {
            if (confirm('Are you sure you want to request emergency assistance?')) {
                alert('Emergency assistance has been requested. Help is on the way!');
            }
        });
    }

    document.addEventListener('click', function (e) {
        if (settingsPanel && !settingsPanel.contains(e.target) && e.target !== settingsBtn) {
            settingsPanel.classList.remove('active');
        }
        if (profileModal && !profileModal.contains(e.target) && e.target !== profilePic) {
            profileModal.classList.remove('active');
        }
    });

    const driverInterfaceSection = document.getElementById('driver-interface');
    if (driverInterfaceSection) driverInterfaceSection.classList.add('active');

    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            localStorage.removeItem('driverName');
            window.location.href = 'login.html';
        });
    }
});