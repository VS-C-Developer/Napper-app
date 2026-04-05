// ============================================
// Napper App - Baby Sleep Tracker
// ============================================

class NapperApp {
    constructor() {
        this.babies = JSON.parse(localStorage.getItem('babies')) || [];
        this.currentBabyId = localStorage.getItem('currentBabyId') || null;
        this.activities = JSON.parse(localStorage.getItem('activities')) || [];
        this.currentActivityType = null;
        this.activeSounds = {};
        this.aiSession = null;
        this.aiInitialized = false;

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadBabies();
        this.renderTabs();
        this.updateUI();
        this.setupSounds();
        this.updateSchedule();

        // Set default time for activity modal
        this.setDefaultActivityTime();

        // Update UI every minute
        setInterval(() => this.updateCurrentStatus(), 60000);
    }

    // ============================================
    // Event Listeners
    // ============================================
    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Add baby button
        document.getElementById('addBabyBtn').addEventListener('click', () => this.openAddBabyModal());

        // Baby selector
        document.getElementById('babySelect').addEventListener('change', (e) => {
            this.currentBabyId = e.target.value;
            localStorage.setItem('currentBabyId', this.currentBabyId);
            this.updateUI();
        });

        // Quick action buttons
        document.querySelectorAll('.action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.currentTarget.dataset.action;
                this.openActivityModal(action);
            });
        });

        // Modal close buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.target.closest('.modal').classList.remove('active');
            });
        });

        // Close modal when clicking outside
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.remove('active');
            }
        });

        // Add baby form
        document.getElementById('addBabyForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addBaby();
        });

        // Activity form
        document.getElementById('activityForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addActivity();
        });

        // Stats range selector
        document.getElementById('statsRange').addEventListener('change', () => {
            this.updateStatistics();
        });

        // Sound controls
        document.querySelectorAll('.sound-card').forEach(card => {
            card.querySelector('.btn-play').addEventListener('click', (e) => {
                e.stopPropagation();
                const soundType = card.dataset.sound;
                this.playSound(soundType);
            });
        });

        document.getElementById('volumeSlider').addEventListener('input', (e) => {
            const volume = e.target.value;
            document.getElementById('volumeValue').textContent = volume + '%';
            this.updateVolume(volume / 100);
        });

        document.getElementById('stopSound').addEventListener('click', () => {
            this.stopAllSounds();
        });

        // Baby age selector for schedule
        document.getElementById('babyAge').addEventListener('change', () => {
            this.updateSchedule();
        });

        // AI chat form
        document.getElementById('aiForm').addEventListener('submit', (e) => {
            e.preventDefault();
            const input = document.getElementById('aiInput');
            const text = input.value.trim();
            if (text) {
                input.value = '';
                this.sendAIMessage(text);
            }
        });

        // AI suggestion buttons
        document.querySelectorAll('.ai-suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.sendAIMessage(btn.dataset.prompt);
            });
        });

        // Submit AI form on Ctrl+Enter
        document.getElementById('aiInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                document.getElementById('aiForm').dispatchEvent(new Event('submit'));
            }
        });
    }

    // ============================================
    // Tab Management
    // ============================================
    renderTabs() {
        // Tabs are already rendered in HTML
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.tab === tabName) {
                btn.classList.add('active');
            }
        });

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Update content based on tab
        if (tabName === 'stats') {
            this.updateStatistics();
        } else if (tabName === 'schedule') {
            this.updateSchedule();
        } else if (tabName === 'tracker') {
            this.updateCurrentStatus();
            this.renderActivities();
        } else if (tabName === 'ai') {
            this.initGeminiNano();
        }
    }

    // ============================================
    // Baby Management
    // ============================================
    loadBabies() {
        const select = document.getElementById('babySelect');
        select.innerHTML = '<option value="">Baby auswählen</option>';

        this.babies.forEach(baby => {
            const option = document.createElement('option');
            option.value = baby.id;
            option.textContent = baby.name;
            select.appendChild(option);
        });

        if (this.currentBabyId) {
            select.value = this.currentBabyId;
        }
    }

    openAddBabyModal() {
        document.getElementById('addBabyModal').classList.add('active');
    }

    addBaby() {
        const name = document.getElementById('babyName').value;
        const birthdate = document.getElementById('babyBirthdate').value;
        const gender = document.getElementById('babyGender').value;

        const baby = {
            id: Date.now().toString(),
            name,
            birthdate,
            gender,
            createdAt: new Date().toISOString()
        };

        this.babies.push(baby);
        localStorage.setItem('babies', JSON.stringify(this.babies));

        this.currentBabyId = baby.id;
        localStorage.setItem('currentBabyId', this.currentBabyId);

        this.loadBabies();
        document.getElementById('addBabyForm').reset();
        document.getElementById('addBabyModal').classList.remove('active');

        this.updateUI();
    }

    getCurrentBaby() {
        return this.babies.find(b => b.id === this.currentBabyId);
    }

    getBabyAgeInMonths() {
        const baby = this.getCurrentBaby();
        if (!baby) return 0;

        const birthdate = new Date(baby.birthdate);
        const now = new Date();
        const months = (now.getFullYear() - birthdate.getFullYear()) * 12 +
                      (now.getMonth() - birthdate.getMonth());
        return months;
    }

    // ============================================
    // Activity Management
    // ============================================
    openActivityModal(type) {
        if (!this.currentBabyId) {
            alert('Bitte wähle zuerst ein Baby aus oder füge ein neues hinzu.');
            return;
        }

        this.currentActivityType = type;
        const modal = document.getElementById('activityModal');
        const title = document.getElementById('activityModalTitle');
        const specificFields = document.getElementById('activitySpecificFields');

        // Set modal title
        const titles = {
            sleep: 'Schlaf beginnen',
            wake: 'Aufwachen',
            feed: 'Fütterung',
            diaper: 'Windelwechsel',
            medicine: 'Medizin',
            note: 'Notiz'
        };
        title.textContent = titles[type] || 'Aktivität hinzufügen';

        // Clear and populate specific fields
        specificFields.innerHTML = '';

        if (type === 'feed') {
            specificFields.innerHTML = `
                <div class="form-group">
                    <label for="feedType">Fütterungsart:</label>
                    <select id="feedType">
                        <option value="breast">Stillen</option>
                        <option value="bottle">Flasche</option>
                        <option value="solid">Feste Nahrung</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="feedDuration">Dauer (Minuten):</label>
                    <input type="number" id="feedDuration" min="1" value="15">
                </div>
            `;
        } else if (type === 'diaper') {
            specificFields.innerHTML = `
                <div class="form-group">
                    <label for="diaperType">Art:</label>
                    <select id="diaperType">
                        <option value="wet">Nass</option>
                        <option value="dirty">Schmutzig</option>
                        <option value="both">Beides</option>
                    </select>
                </div>
            `;
        } else if (type === 'medicine') {
            specificFields.innerHTML = `
                <div class="form-group">
                    <label for="medicineName">Medikament:</label>
                    <input type="text" id="medicineName" required>
                </div>
                <div class="form-group">
                    <label for="medicineDose">Dosierung:</label>
                    <input type="text" id="medicineDose">
                </div>
            `;
        } else if (type === 'sleep') {
            specificFields.innerHTML = `
                <div class="form-group">
                    <label for="sleepType">Schlafart:</label>
                    <select id="sleepType">
                        <option value="nap">Nickerchen</option>
                        <option value="night">Nachtschlaf</option>
                    </select>
                </div>
            `;
        }

        this.setDefaultActivityTime();
        modal.classList.add('active');
    }

    setDefaultActivityTime() {
        const timeInput = document.getElementById('activityTime');
        if (timeInput) {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            const hours = String(now.getHours()).padStart(2, '0');
            const minutes = String(now.getMinutes()).padStart(2, '0');
            timeInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
        }
    }

    addActivity() {
        const time = new Date(document.getElementById('activityTime').value);
        const notes = document.getElementById('activityNotes').value;

        const activity = {
            id: Date.now().toString(),
            babyId: this.currentBabyId,
            type: this.currentActivityType,
            timestamp: time.toISOString(),
            notes
        };

        // Add type-specific data
        if (this.currentActivityType === 'feed') {
            activity.feedType = document.getElementById('feedType').value;
            activity.duration = parseInt(document.getElementById('feedDuration').value);
        } else if (this.currentActivityType === 'diaper') {
            activity.diaperType = document.getElementById('diaperType').value;
        } else if (this.currentActivityType === 'medicine') {
            activity.medicineName = document.getElementById('medicineName').value;
            activity.medicineDose = document.getElementById('medicineDose').value;
        } else if (this.currentActivityType === 'sleep') {
            activity.sleepType = document.getElementById('sleepType').value;
            activity.endTime = null; // Will be set when wake is logged
        }

        // If this is a wake event, find the last sleep and set its end time
        if (this.currentActivityType === 'wake') {
            const lastSleep = this.activities
                .filter(a => a.babyId === this.currentBabyId && a.type === 'sleep' && !a.endTime)
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

            if (lastSleep) {
                lastSleep.endTime = time.toISOString();
                const duration = (new Date(time) - new Date(lastSleep.timestamp)) / (1000 * 60);
                lastSleep.duration = Math.round(duration);
            }
        }

        this.activities.push(activity);
        this.saveActivities();

        document.getElementById('activityForm').reset();
        document.getElementById('activityModal').classList.remove('active');

        this.updateUI();
    }

    deleteActivity(activityId) {
        if (confirm('Möchtest du diese Aktivität wirklich löschen?')) {
            this.activities = this.activities.filter(a => a.id !== activityId);
            this.saveActivities();
            this.updateUI();
        }
    }

    saveActivities() {
        localStorage.setItem('activities', JSON.stringify(this.activities));
    }

    // ============================================
    // UI Updates
    // ============================================
    updateUI() {
        this.updateCurrentStatus();
        this.renderActivities();
        this.updateNextSleepPrediction();
        this.updateStatistics();
    }

    updateCurrentStatus() {
        if (!this.currentBabyId) {
            document.getElementById('currentStatus').innerHTML = '<p>Bitte wähle ein Baby aus</p>';
            return;
        }

        const currentSleep = this.activities
            .filter(a => a.babyId === this.currentBabyId && a.type === 'sleep' && !a.endTime)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

        if (currentSleep) {
            const duration = Math.floor((Date.now() - new Date(currentSleep.timestamp)) / (1000 * 60));
            const hours = Math.floor(duration / 60);
            const minutes = duration % 60;

            document.getElementById('currentStatus').innerHTML = `
                <p style="font-size: 1.2rem; font-weight: 600; color: var(--primary);">
                    😴 Baby schläft
                </p>
                <p style="margin-top: 0.5rem;">
                    Seit ${hours}h ${minutes}m
                </p>
            `;
        } else {
            const lastWake = this.activities
                .filter(a => a.babyId === this.currentBabyId && a.type === 'wake')
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

            if (lastWake) {
                const duration = Math.floor((Date.now() - new Date(lastWake.timestamp)) / (1000 * 60));
                const hours = Math.floor(duration / 60);
                const minutes = duration % 60;

                document.getElementById('currentStatus').innerHTML = `
                    <p style="font-size: 1.2rem; font-weight: 600; color: var(--warning);">
                        ☀️ Baby ist wach
                    </p>
                    <p style="margin-top: 0.5rem;">
                        Seit ${hours}h ${minutes}m
                    </p>
                `;
            } else {
                document.getElementById('currentStatus').innerHTML = `
                    <p>Noch keine Aktivitäten heute</p>
                `;
            }
        }
    }

    renderActivities() {
        if (!this.currentBabyId) {
            document.getElementById('activityList').innerHTML = '<p>Bitte wähle ein Baby aus</p>';
            return;
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const todayActivities = this.activities
            .filter(a => {
                if (a.babyId !== this.currentBabyId) return false;
                const activityDate = new Date(a.timestamp);
                activityDate.setHours(0, 0, 0, 0);
                return activityDate.getTime() === today.getTime();
            })
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        if (todayActivities.length === 0) {
            document.getElementById('activityList').innerHTML = '<p>Noch keine Aktivitäten heute</p>';
            return;
        }

        const html = todayActivities.map(activity => this.renderActivity(activity)).join('');
        document.getElementById('activityList').innerHTML = html;

        // Add delete event listeners
        document.querySelectorAll('.activity-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const activityId = e.target.dataset.id;
                this.deleteActivity(activityId);
            });
        });
    }

    renderActivity(activity) {
        const icons = {
            sleep: '😴',
            wake: '☀️',
            feed: '🍼',
            diaper: '🧷',
            medicine: '💊',
            note: '📝'
        };

        const labels = {
            sleep: 'Schlaf',
            wake: 'Aufwachen',
            feed: 'Fütterung',
            diaper: 'Windel',
            medicine: 'Medizin',
            note: 'Notiz'
        };

        const time = new Date(activity.timestamp);
        const timeStr = time.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

        let details = '';
        if (activity.type === 'sleep' && activity.duration) {
            const hours = Math.floor(activity.duration / 60);
            const minutes = activity.duration % 60;
            details = `<span class="activity-duration">${hours}h ${minutes}m</span>`;
        } else if (activity.type === 'feed') {
            const types = { breast: 'Stillen', bottle: 'Flasche', solid: 'Feste Nahrung' };
            details = `<span class="activity-duration">${types[activity.feedType]} - ${activity.duration}min</span>`;
        } else if (activity.type === 'diaper') {
            const types = { wet: 'Nass', dirty: 'Schmutzig', both: 'Beides' };
            details = `<span class="activity-duration">${types[activity.diaperType]}</span>`;
        } else if (activity.type === 'medicine') {
            details = `<span class="activity-duration">${activity.medicineName}</span>`;
        }

        return `
            <div class="activity-item">
                <div class="activity-icon">${icons[activity.type]}</div>
                <div class="activity-details">
                    <div class="activity-type">${labels[activity.type]}</div>
                    <div class="activity-time">${timeStr}</div>
                    ${details}
                    ${activity.notes ? `<div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.25rem;">${activity.notes}</div>` : ''}
                </div>
                <button class="activity-delete" data-id="${activity.id}">×</button>
            </div>
        `;
    }

    updateNextSleepPrediction() {
        if (!this.currentBabyId) {
            document.getElementById('nextSleep').innerHTML = '<p class="time">--:--</p><p class="description">Bitte wähle ein Baby aus</p>';
            return;
        }

        // Get average wake window from recent data
        const recentSleeps = this.activities
            .filter(a => a.babyId === this.currentBabyId && a.type === 'sleep' && a.duration)
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
            .slice(0, 5);

        if (recentSleeps.length < 2) {
            const ageMonths = this.getBabyAgeInMonths();
            let recommendedWake = 60; // default 1 hour

            if (ageMonths <= 3) recommendedWake = 60;
            else if (ageMonths <= 6) recommendedWake = 90;
            else if (ageMonths <= 12) recommendedWake = 120;
            else recommendedWake = 150;

            const lastWake = this.activities
                .filter(a => a.babyId === this.currentBabyId && (a.type === 'wake' || (a.type === 'sleep' && a.endTime)))
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

            if (lastWake) {
                const lastWakeTime = lastWake.type === 'wake' ?
                    new Date(lastWake.timestamp) :
                    new Date(lastWake.endTime);
                const nextSleep = new Date(lastWakeTime.getTime() + recommendedWake * 60 * 1000);

                const timeStr = nextSleep.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
                document.getElementById('nextSleep').innerHTML = `
                    <p class="time">${timeStr}</p>
                    <p class="description">Basierend auf Altersempfehlungen (${recommendedWake} min Wachphase)</p>
                `;
            } else {
                document.getElementById('nextSleep').innerHTML = `
                    <p class="time">--:--</p>
                    <p class="description">Nicht genug Daten für Vorhersage</p>
                `;
            }
            return;
        }

        // Calculate average wake window
        const wakeWindows = [];
        for (let i = 0; i < recentSleeps.length - 1; i++) {
            const sleep1End = new Date(recentSleeps[i + 1].endTime);
            const sleep2Start = new Date(recentSleeps[i].timestamp);
            const wakeWindow = (sleep2Start - sleep1End) / (1000 * 60);
            wakeWindows.push(wakeWindow);
        }

        const avgWakeWindow = wakeWindows.reduce((a, b) => a + b, 0) / wakeWindows.length;

        // Find last wake time
        const lastWake = this.activities
            .filter(a => a.babyId === this.currentBabyId && (a.type === 'wake' || (a.type === 'sleep' && a.endTime)))
            .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

        if (lastWake) {
            const lastWakeTime = lastWake.type === 'wake' ?
                new Date(lastWake.timestamp) :
                new Date(lastWake.endTime);
            const nextSleep = new Date(lastWakeTime.getTime() + avgWakeWindow * 60 * 1000);

            const timeStr = nextSleep.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            const avgMinutes = Math.round(avgWakeWindow);
            document.getElementById('nextSleep').innerHTML = `
                <p class="time">${timeStr}</p>
                <p class="description">Basierend auf durchschnittlicher Wachphase (${avgMinutes} min)</p>
            `;
        }
    }

    // ============================================
    // Statistics
    // ============================================
    updateStatistics() {
        if (!this.currentBabyId) return;

        const range = document.getElementById('statsRange').value;
        const now = new Date();
        let startDate = new Date();

        if (range === 'today') {
            startDate.setHours(0, 0, 0, 0);
        } else if (range === 'week') {
            startDate.setDate(now.getDate() - 7);
        } else if (range === 'month') {
            startDate.setDate(now.getDate() - 30);
        }

        const filteredActivities = this.activities.filter(a =>
            a.babyId === this.currentBabyId && new Date(a.timestamp) >= startDate
        );

        // Calculate statistics
        const sleeps = filteredActivities.filter(a => a.type === 'sleep' && a.duration);
        const feeds = filteredActivities.filter(a => a.type === 'feed');
        const diapers = filteredActivities.filter(a => a.type === 'diaper');

        const totalSleepMinutes = sleeps.reduce((sum, s) => sum + s.duration, 0);
        const daysCount = range === 'today' ? 1 : (range === 'week' ? 7 : 30);

        const avgSleepMinutes = totalSleepMinutes / daysCount;
        const avgSleepHours = Math.floor(avgSleepMinutes / 60);
        const avgSleepMins = Math.round(avgSleepMinutes % 60);

        document.getElementById('totalSleep').textContent = `${avgSleepHours}h ${avgSleepMins}m`;
        document.getElementById('napCount').textContent = Math.round(sleeps.length / daysCount);
        document.getElementById('feedCount').textContent = Math.round(feeds.length / daysCount);
        document.getElementById('diaperCount').textContent = Math.round(diapers.length / daysCount);

        this.renderSleepChart(filteredActivities, range);
        this.render24HourTimeline();
    }

    renderSleepChart(activities, range) {
        const canvas = document.getElementById('sleepChart');
        const ctx = canvas.getContext('2d');

        // Set canvas size
        canvas.width = canvas.offsetWidth;
        canvas.height = 300;

        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const sleeps = activities.filter(a => a.type === 'sleep' && a.duration);

        if (sleeps.length === 0) {
            ctx.fillStyle = '#6C757D';
            ctx.font = '16px Poppins';
            ctx.textAlign = 'center';
            ctx.fillText('Keine Schlafdaten verfügbar', canvas.width / 2, canvas.height / 2);
            return;
        }

        // Group sleeps by day
        const sleepsByDay = {};
        sleeps.forEach(sleep => {
            const date = new Date(sleep.timestamp);
            const dayKey = date.toISOString().split('T')[0];
            if (!sleepsByDay[dayKey]) {
                sleepsByDay[dayKey] = [];
            }
            sleepsByDay[dayKey].push(sleep);
        });

        // Calculate total sleep per day
        const days = Object.keys(sleepsByDay).sort();
        const sleepData = days.map(day => {
            const totalMinutes = sleepsByDay[day].reduce((sum, s) => sum + s.duration, 0);
            return totalMinutes / 60;
        });

        // Draw chart
        const padding = 40;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;
        const maxSleep = Math.max(...sleepData, 12);
        const barWidth = chartWidth / sleepData.length;

        // Draw axes
        ctx.strokeStyle = '#DEE2E6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();

        // Draw bars
        sleepData.forEach((hours, i) => {
            const barHeight = (hours / maxSleep) * chartHeight;
            const x = padding + i * barWidth + barWidth * 0.1;
            const y = canvas.height - padding - barHeight;
            const width = barWidth * 0.8;

            // Gradient
            const gradient = ctx.createLinearGradient(x, y, x, canvas.height - padding);
            gradient.addColorStop(0, '#6B5CE7');
            gradient.addColorStop(1, '#8c7df3');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, width, barHeight);

            // Label
            ctx.fillStyle = '#212529';
            ctx.font = '12px Poppins';
            ctx.textAlign = 'center';
            const label = new Date(days[i]).getDate();
            ctx.fillText(label, x + width / 2, canvas.height - padding + 20);

            // Value
            ctx.fillStyle = '#6B5CE7';
            ctx.font = 'bold 12px Poppins';
            ctx.fillText(hours.toFixed(1) + 'h', x + width / 2, y - 5);
        });

        // Y-axis labels
        ctx.fillStyle = '#6C757D';
        ctx.font = '12px Poppins';
        ctx.textAlign = 'right';
        for (let i = 0; i <= 4; i++) {
            const value = (maxSleep / 4) * i;
            const y = canvas.height - padding - (chartHeight / 4) * i;
            ctx.fillText(value.toFixed(0) + 'h', padding - 10, y + 5);
        }
    }

    render24HourTimeline() {
        if (!this.currentBabyId) return;

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const todayActivities = this.activities.filter(a => {
            if (a.babyId !== this.currentBabyId) return false;
            const timestamp = new Date(a.timestamp);
            return timestamp >= today && timestamp < tomorrow;
        });

        const timeline = document.getElementById('timeline24h');
        let html = '';

        for (let hour = 0; hour < 24; hour++) {
            const hourStart = new Date(today);
            hourStart.setHours(hour);
            const hourEnd = new Date(today);
            hourEnd.setHours(hour + 1);

            html += `
                <div class="timeline-hour">
                    <div class="hour-label">${hour.toString().padStart(2, '0')}:00</div>
                    <div class="hour-bar">
            `;

            // Find sleeps in this hour
            const sleeps = todayActivities.filter(a => {
                if (a.type !== 'sleep' || !a.endTime) return false;
                const start = new Date(a.timestamp);
                const end = new Date(a.endTime);
                return (start < hourEnd && end > hourStart);
            });

            sleeps.forEach(sleep => {
                const start = new Date(sleep.timestamp);
                const end = new Date(sleep.endTime);

                const displayStart = start < hourStart ? hourStart : start;
                const displayEnd = end > hourEnd ? hourEnd : end;

                const startPercent = ((displayStart - hourStart) / (60 * 60 * 1000)) * 100;
                const width = ((displayEnd - displayStart) / (60 * 60 * 1000)) * 100;

                html += `<div class="sleep-block" style="left: ${startPercent}%; width: ${width}%;"></div>`;
            });

            // Find feeds in this hour
            const feeds = todayActivities.filter(a => {
                if (a.type !== 'feed') return false;
                const timestamp = new Date(a.timestamp);
                return timestamp >= hourStart && timestamp < hourEnd;
            });

            feeds.forEach(feed => {
                const timestamp = new Date(feed.timestamp);
                const position = ((timestamp - hourStart) / (60 * 60 * 1000)) * 100;
                html += `<div class="feed-block" style="left: ${position}%;"></div>`;
            });

            html += `
                    </div>
                </div>
            `;
        }

        timeline.innerHTML = html;
    }

    // ============================================
    // Sounds
    // ============================================
    setupSounds() {
        // Initialize Web Audio API context
        this.audioContext = null;

        // We'll use oscillators and noise for sounds
        // In a real app, you'd load actual audio files
    }

    playSound(type) {
        // Stop all other sounds
        this.stopAllSounds();

        // Create audio context if it doesn't exist
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Create sound based on type
        let oscillator, gainNode;

        switch(type) {
            case 'whitenoise':
                this.playWhiteNoise();
                break;
            case 'rain':
                this.playRain();
                break;
            case 'ocean':
                this.playOcean();
                break;
            case 'forest':
                this.playForest();
                break;
            case 'heartbeat':
                this.playHeartbeat();
                break;
            case 'lullaby':
                this.playLullaby();
                break;
        }

        // Update UI
        const soundNames = {
            whitenoise: 'White Noise',
            rain: 'Regen',
            ocean: 'Ozean',
            forest: 'Wald',
            heartbeat: 'Herzschlag',
            lullaby: 'Schlaflied'
        };

        document.getElementById('activeSound').textContent = `Spielt: ${soundNames[type]}`;

        // Mark card as playing
        document.querySelectorAll('.sound-card').forEach(card => {
            card.classList.remove('playing');
        });
        document.querySelector(`[data-sound="${type}"]`).classList.add('playing');
    }

    playWhiteNoise() {
        const bufferSize = 4096;
        const whiteNoise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

        whiteNoise.onaudioprocess = (e) => {
            const output = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
        };

        const gainNode = this.audioContext.createGain();
        const volume = document.getElementById('volumeSlider').value / 100;
        gainNode.gain.value = volume * 0.3;

        whiteNoise.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        this.activeSounds.whitenoise = { node: whiteNoise, gain: gainNode };
    }

    playRain() {
        // Similar to white noise but filtered
        const bufferSize = 4096;
        const noise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

        noise.onaudioprocess = (e) => {
            const output = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
        };

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1000;

        const gainNode = this.audioContext.createGain();
        const volume = document.getElementById('volumeSlider').value / 100;
        gainNode.gain.value = volume * 0.3;

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        this.activeSounds.rain = { node: noise, gain: gainNode };
    }

    playOcean() {
        // Low frequency oscillation with noise
        const bufferSize = 4096;
        const noise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

        noise.onaudioprocess = (e) => {
            const output = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
        };

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 500;

        const lfo = this.audioContext.createOscillator();
        lfo.frequency.value = 0.2;
        const lfoGain = this.audioContext.createGain();
        lfoGain.gain.value = 200;
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        lfo.start();

        const gainNode = this.audioContext.createGain();
        const volume = document.getElementById('volumeSlider').value / 100;
        gainNode.gain.value = volume * 0.3;

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        this.activeSounds.ocean = { node: noise, gain: gainNode, lfo: lfo };
    }

    playForest() {
        // Similar to rain but with different filtering
        const bufferSize = 4096;
        const noise = this.audioContext.createScriptProcessor(bufferSize, 1, 1);

        noise.onaudioprocess = (e) => {
            const output = e.outputBuffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                output[i] = Math.random() * 2 - 1;
            }
        };

        const filter = this.audioContext.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;

        const gainNode = this.audioContext.createGain();
        const volume = document.getElementById('volumeSlider').value / 100;
        gainNode.gain.value = volume * 0.2;

        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        this.activeSounds.forest = { node: noise, gain: gainNode };
    }

    playHeartbeat() {
        const osc = this.audioContext.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 60;

        const gainNode = this.audioContext.createGain();
        const volume = document.getElementById('volumeSlider').value / 100;
        gainNode.gain.value = 0;

        osc.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        osc.start();

        // Heartbeat pattern
        const beatInterval = setInterval(() => {
            const now = this.audioContext.currentTime;
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(volume * 0.5, now + 0.1);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.2);
            gainNode.gain.setValueAtTime(0, now + 0.3);
            gainNode.gain.linearRampToValueAtTime(volume * 0.3, now + 0.35);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.45);
        }, 1000);

        this.activeSounds.heartbeat = { node: osc, gain: gainNode, interval: beatInterval };
    }

    playLullaby() {
        // Simple melody
        const notes = [523.25, 587.33, 659.25, 523.25, 587.33, 659.25, 783.99, 783.99]; // C D E C D E G G
        let currentNote = 0;

        const playNote = () => {
            const osc = this.audioContext.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = notes[currentNote];

            const gainNode = this.audioContext.createGain();
            const volume = document.getElementById('volumeSlider').value / 100;
            gainNode.gain.value = volume * 0.3;

            const now = this.audioContext.currentTime;
            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.linearRampToValueAtTime(volume * 0.3, now + 0.1);
            gainNode.gain.linearRampToValueAtTime(0, now + 0.9);

            osc.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            osc.start(now);
            osc.stop(now + 1);

            currentNote = (currentNote + 1) % notes.length;
        };

        playNote();
        const melodyInterval = setInterval(playNote, 1000);
        this.activeSounds.lullaby = { interval: melodyInterval };
    }

    updateVolume(volume) {
        Object.values(this.activeSounds).forEach(sound => {
            if (sound.gain) {
                sound.gain.gain.value = volume * 0.3;
            }
        });
    }

    stopAllSounds() {
        Object.entries(this.activeSounds).forEach(([type, sound]) => {
            if (sound.node) {
                try {
                    if (sound.node.stop) {
                        sound.node.stop();
                    }
                    if (sound.node.disconnect) {
                        sound.node.disconnect();
                    }
                } catch (e) {
                    // Ignore errors
                }
            }
            if (sound.lfo) {
                try {
                    sound.lfo.stop();
                    sound.lfo.disconnect();
                } catch (e) {
                    // Ignore errors
                }
            }
            if (sound.interval) {
                clearInterval(sound.interval);
            }
        });

        this.activeSounds = {};
        document.getElementById('activeSound').textContent = 'Kein Sound aktiv';
        document.querySelectorAll('.sound-card').forEach(card => {
            card.classList.remove('playing');
        });
    }

    // ============================================
    // Schedule
    // ============================================
    updateSchedule() {
        const ageRange = document.getElementById('babyAge').value;

        const scheduleData = {
            '0-3': {
                totalSleep: '14-17 Stunden',
                naps: '4-5 pro Tag',
                wakeWindow: '45-90 Minuten',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Füttern' },
                    { time: '07:45', activity: 'Nickerchen 1 (30-45 min)' },
                    { time: '09:00', activity: 'Füttern' },
                    { time: '10:00', activity: 'Nickerchen 2 (1-2 Std)' },
                    { time: '12:00', activity: 'Füttern' },
                    { time: '13:00', activity: 'Nickerchen 3 (1-2 Std)' },
                    { time: '15:00', activity: 'Füttern' },
                    { time: '16:00', activity: 'Nickerchen 4 (30-45 min)' },
                    { time: '18:00', activity: 'Füttern & Baden' },
                    { time: '19:00', activity: 'Nachtschlaf beginnt' }
                ]
            },
            '4-6': {
                totalSleep: '12-15 Stunden',
                naps: '3-4 pro Tag',
                wakeWindow: '1.5-2.5 Stunden',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Füttern' },
                    { time: '08:30', activity: 'Nickerchen 1 (45-60 min)' },
                    { time: '10:00', activity: 'Füttern' },
                    { time: '11:30', activity: 'Nickerchen 2 (1-2 Std)' },
                    { time: '13:30', activity: 'Füttern' },
                    { time: '15:00', activity: 'Nickerchen 3 (45-60 min)' },
                    { time: '17:00', activity: 'Füttern' },
                    { time: '18:30', activity: 'Baden & Abendroutine' },
                    { time: '19:00', activity: 'Nachtschlaf beginnt' }
                ]
            },
            '7-9': {
                totalSleep: '12-14 Stunden',
                naps: '2-3 pro Tag',
                wakeWindow: '2-3 Stunden',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Frühstück' },
                    { time: '09:00', activity: 'Nickerchen 1 (1-1.5 Std)' },
                    { time: '11:00', activity: 'Mittagessen' },
                    { time: '13:30', activity: 'Nickerchen 2 (1.5-2 Std)' },
                    { time: '16:00', activity: 'Snack' },
                    { time: '18:00', activity: 'Abendessen' },
                    { time: '19:00', activity: 'Baden & Abendroutine' },
                    { time: '19:30', activity: 'Nachtschlaf beginnt' }
                ]
            },
            '10-12': {
                totalSleep: '11-14 Stunden',
                naps: '2 pro Tag',
                wakeWindow: '2.5-3.5 Stunden',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Frühstück' },
                    { time: '09:30', activity: 'Nickerchen 1 (1-1.5 Std)' },
                    { time: '12:00', activity: 'Mittagessen' },
                    { time: '14:30', activity: 'Nickerchen 2 (1-2 Std)' },
                    { time: '17:00', activity: 'Snack' },
                    { time: '18:30', activity: 'Abendessen' },
                    { time: '19:30', activity: 'Baden & Abendroutine' },
                    { time: '20:00', activity: 'Nachtschlaf beginnt' }
                ]
            },
            '13-18': {
                totalSleep: '11-14 Stunden',
                naps: '1-2 pro Tag',
                wakeWindow: '3-5 Stunden',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Frühstück' },
                    { time: '10:00', activity: 'Snack' },
                    { time: '12:30', activity: 'Mittagessen' },
                    { time: '13:30', activity: 'Nickerchen (1.5-2.5 Std)' },
                    { time: '16:00', activity: 'Snack' },
                    { time: '18:30', activity: 'Abendessen' },
                    { time: '19:30', activity: 'Baden & Abendroutine' },
                    { time: '20:00', activity: 'Nachtschlaf beginnt' }
                ]
            },
            '19-24': {
                totalSleep: '11-14 Stunden',
                naps: '1 pro Tag',
                wakeWindow: '4-6 Stunden',
                schedule: [
                    { time: '07:00', activity: 'Aufwachen & Frühstück' },
                    { time: '10:00', activity: 'Snack' },
                    { time: '12:30', activity: 'Mittagessen' },
                    { time: '13:30', activity: 'Nickerchen (1.5-2 Std)' },
                    { time: '15:30', activity: 'Snack' },
                    { time: '18:30', activity: 'Abendessen' },
                    { time: '19:30', activity: 'Baden & Abendroutine' },
                    { time: '20:00', activity: 'Nachtschlaf beginnt' }
                ]
            }
        };

        const data = scheduleData[ageRange];

        document.getElementById('recommendedSleep').textContent = data.totalSleep;
        document.getElementById('recommendedNaps').textContent = data.naps;
        document.getElementById('recommendedWake').textContent = data.wakeWindow;

        const scheduleHtml = data.schedule.map(item => `
            <div class="schedule-item">
                <div class="schedule-time">${item.time}</div>
                <div class="schedule-activity">${item.activity}</div>
            </div>
        `).join('');

        document.getElementById('scheduleTimeline').innerHTML = scheduleHtml;
    }

    // ============================================
    // Gemini Nano Integration
    // ============================================

    async initGeminiNano() {
        if (this.aiInitialized) return;

        const statusEl = document.getElementById('aiStatus');
        const unavailableEl = document.getElementById('aiUnavailable');
        const downloadingEl = document.getElementById('aiDownloading');
        const chatEl = document.getElementById('aiChat');

        const setStatus = (state, text) => {
            statusEl.className = `ai-status ai-status--${state}`;
            statusEl.querySelector('.ai-status__icon').textContent =
                state === 'checking' ? '⏳' : state === 'ready' ? '✅' : '❌';
            statusEl.querySelector('.ai-status__text').textContent = text;
        };

        // Detect available API (new LanguageModel API or legacy window.ai)
        const getLanguageModelAPI = () => {
            if (typeof LanguageModel !== 'undefined') return LanguageModel;
            if (window.ai && window.ai.languageModel) return window.ai.languageModel;
            return null;
        };

        const api = getLanguageModelAPI();

        if (!api) {
            setStatus('error', 'Gemini Nano nicht unterstützt');
            unavailableEl.classList.remove('hidden');
            return;
        }

        try {
            setStatus('checking', 'Prüfe Gemini Nano Verfügbarkeit...');

            const availability = await (api.availability ? api.availability() : api.capabilities().then(c => c.available));

            if (availability === 'no' || availability === 'after-download') {
                if (availability === 'after-download') {
                    setStatus('checking', 'Gemini Nano wird heruntergeladen...');
                    downloadingEl.classList.remove('hidden');
                } else {
                    setStatus('error', 'Gemini Nano nicht verfügbar');
                    unavailableEl.classList.remove('hidden');
                    return;
                }
            }

            setStatus('checking', 'Erstelle KI-Session...');

            const systemPrompt = this.buildAISystemPrompt();
            this.aiSession = await api.create({ systemPrompt });

            setStatus('ready', 'Gemini Nano bereit – läuft lokal auf deinem Gerät');
            downloadingEl.classList.add('hidden');
            chatEl.classList.remove('hidden');
            this.aiInitialized = true;

        } catch (err) {
            console.error('Gemini Nano init error:', err);
            setStatus('error', `Fehler: ${err.message}`);
            unavailableEl.classList.remove('hidden');
        }
    }

    buildAISystemPrompt() {
        const baby = this.getCurrentBaby();
        const ageMonths = this.getBabyAgeInMonths();

        let context = `Du bist ein einfühlsamer Babyschaf-Assistent. Antworte immer auf Deutsch, kurz und klar.`;

        if (baby) {
            context += `\n\nAktuelles Baby: ${baby.name}, ${ageMonths} Monate alt (Geschlecht: ${baby.gender === 'male' ? 'Junge' : baby.gender === 'female' ? 'Mädchen' : 'Divers'}).`;
        }

        const now = new Date();
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const recentActivities = this.activities
            .filter(a => !baby || a.babyId === baby?.id)
            .filter(a => new Date(a.timestamp) >= new Date(now - 7 * 24 * 60 * 60 * 1000))
            .slice(-50);

        if (recentActivities.length > 0) {
            const activityLines = recentActivities.map(a => {
                const time = new Date(a.timestamp).toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
                const typeMap = { sleep: 'Schlaf begonnen', wake: 'Aufgewacht', feed: 'Gefüttert', diaper: 'Windel', medicine: 'Medizin', note: 'Notiz' };
                let line = `${time}: ${typeMap[a.type] || a.type}`;
                if (a.details?.duration) line += ` (${a.details.duration} min)`;
                if (a.notes) line += ` – "${a.notes}"`;
                return line;
            });
            context += `\n\nAktivitäten der letzten 7 Tage:\n${activityLines.join('\n')}`;
        } else {
            context += `\n\nNoch keine Aktivitäten erfasst.`;
        }

        context += `\n\nHeute ist ${now.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr.`;

        return context;
    }

    async sendAIMessage(text) {
        if (!this.aiSession) return;

        // Show user message
        this.appendAIMessage('user', text);

        const sendBtn = document.getElementById('aiSendBtn');
        sendBtn.disabled = true;

        // Create streaming assistant message
        const msgEl = this.appendAIMessage('assistant', '', true);
        const bubbleEl = msgEl.querySelector('.ai-message__bubble');

        try {
            let fullText = '';
            const stream = this.aiSession.promptStreaming(text);
            for await (const chunk of stream) {
                fullText = chunk;
                bubbleEl.textContent = fullText;
                const messagesEl = document.getElementById('aiMessages');
                messagesEl.scrollTop = messagesEl.scrollHeight;
            }
            msgEl.classList.remove('ai-message--streaming');
        } catch (err) {
            console.error('AI prompt error:', err);
            bubbleEl.textContent = `Fehler: ${err.message}`;
            msgEl.classList.remove('ai-message--streaming');
        } finally {
            sendBtn.disabled = false;
        }
    }

    appendAIMessage(role, text, streaming = false) {
        const messagesEl = document.getElementById('aiMessages');
        const msgEl = document.createElement('div');
        msgEl.className = `ai-message ai-message--${role}${streaming ? ' ai-message--streaming' : ''}`;
        msgEl.innerHTML = `<div class="ai-message__bubble">${this.escapeHtml(text)}</div>`;
        messagesEl.appendChild(msgEl);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return msgEl;
    }

    escapeHtml(text) {
        return text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}

// ============================================
// Initialize App
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const app = new NapperApp();
    window.napperApp = app; // For debugging
});
