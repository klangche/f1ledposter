// Resolution configurations
const resolutions = {
    '384x1080': { width: 384, height: 1080 },
    '768x1080': { width: 768, height: 1080 },
    '1152x1080': { width: 1152, height: 1080 },
    '1536x1080': { width: 1536, height: 1080 },
    '1920x1080': { width: 1920, height: 1080 },
    '1080x1920': { width: 1080, height: 1920 }
};

// DOM elements
const container = document.getElementById('main-container');
const clockElement = document.getElementById('current-time-top');
const clockTimeElement = clockElement.querySelector('.clock-time');
const raceLocationElement = document.getElementById('race-location-text');
const raceNumberElement = document.getElementById('race-number');
const raceLocalTimeElement = document.getElementById('race-local-time');
const lapsTotalElement = document.getElementById('laps-total');
const lapsRemainingElement = document.getElementById('laps-remaining');
const adminPanel = document.getElementById('admin-panel');
const adminClose = document.getElementById('admin-close');
const resolutionSelector = document.getElementById('resolution-selector');
const actionSelector = document.getElementById('action-selector');
const helpButton = document.getElementById('help-button');
const helpModal = document.getElementById('help-modal');
const helpOverlay = document.getElementById('help-overlay');
const helpClose = document.getElementById('help-close');
const currentResolution = document.getElementById('current-resolution');
const borderSegments = document.getElementById('border-segments');
const driversContainer = document.querySelector('.drivers-container');
const errorMessageElement = document.getElementById('error-message');
const errorTitleElement = document.getElementById('error-title');
const errorDetailsElement = document.getElementById('error-details');
const retryTimerElement = document.getElementById('retry-timer');
const retryCountElement = document.getElementById('retry-count');

const raceStatusElement = document.getElementById('race-status-value');
const nextRaceInfoElement = document.getElementById('next-race-info');



// Variables
let activeEffect = null;
let activeTimer = null;
let borderSegmentsArray = [];
let topSegmentsArray = [];
let bottomSegmentsArray = [];
let leftSegmentsArray = [];
let rightSegmentsArray = [];
let segmentThickness = 10;
let isGrayscaleMode = false;
let resolutionHideTimer = null;
let currentRaceLocation = "Loading...";
let lastDriverPositions = {};
let pitTimers = {};
let currentSessionStatus = "NO_SESSION";
let driverStartPositions = {};
// Whether the user has manually paused/cleared an active action with ESC
let actionPausedByUser = false;
// Last API-derived session state to detect changes
let lastAPISessionState = null;
let currentRaceNumber = "--/--";
let totalRacesInSeason = 24;
let retryCount = 0;
let retryTimer = null;
let retryCountdownTimer = null;
let hasValidStartPositions = false;
let dataLoadAttempts = 0;
const MAX_RETRY_ATTEMPTS = 100;

// Track current laps
let currentLap = 0;
let totalLaps = 0;
let lapsRemaining = 0;
let currentSessionKey = null;
let currentSessionEnd = null;
let raceLocalTime = "";
let currentRaceTimezoneOffset = 0; // For tracking race location timezone

// Team logo mapping
const teamLogos = {
    'Red Bull Racing': 'redbull',
    'Mercedes': 'mercedes',
    'Ferrari': 'ferrari',
    'McLaren': 'mclaren',
    'Aston Martin': 'astonmartin',
    'Alpine': 'alpine',
    'Williams': 'williams',
    'AlphaTauri': 'alphatauri',
    'Alfa Romeo': 'alfaromeo',
    'Haas': 'haas',
    'RB': 'rb',
    'Kick Sauber': 'kicksauber',
    'Racing Bulls': 'racingbulls',
    'Red Bull': 'redbull',
    'Mercedes-AMG': 'mercedes',
    'Scuderia Ferrari': 'ferrari',
    'McLaren F1 Team': 'mclaren',
    'Aston Martin Aramco': 'astonmartin',
    'BWT Alpine F1 Team': 'alpine',
    'Williams Racing': 'williams',
    'Visa Cash App RB': 'rb',
    'Stake F1 Team Kick Sauber': 'kicksauber',
    'Andretti Global': 'andretti',
    'Panthera Team Asia': 'panthera',
    'Hitech Grand Prix': 'hitech',
    'Lola': 'lola',
    'F2 Team': 'f2team',
    'F3 Team': 'f3team'
};

// Circuit timezone mapping (approximate)
const circuitTimezones = {
    'monaco': 7200, // CEST: UTC+2
    'silverstone': 3600, // BST: UTC+1
    'spa': 7200, // CEST: UTC+2
    'monza': 7200, // CEST: UTC+2
    'interlagos': -10800, // BRT: UTC-3
    'suzuka': 32400, // JST: UTC+9
    'singapore': 28800, // SGT: UTC+8
    'austin': -18000, // CDT: UTC-5
    'mexico_city': -18000, // CDT: UTC-5
    'abudhabi': 14400, // GST: UTC+4
    'melbourne': 36000, // AEST: UTC+10
    'shanghai': 28800, // CST: UTC+8
    'bahrain': 10800, // AST: UTC+3
    'jeddah': 10800, // AST: UTC+3
    'imola': 7200, // CEST: UTC+2
    'montreal': -14400, // EDT: UTC-4
    'barcelona': 7200, // CEST: UTC+2
    'red_bull_ring': 7200, // CEST: UTC+2
    'hungaroring': 7200, // CEST: UTC+2
    'zandvoort': 7200, // CEST: UTC+2
    'mugello': 7200, // CEST: UTC+2
    'sochi': 10800, // MSK: UTC+3
    'istanbul': 10800, // TRT: UTC+3
    'portimao': 0, // WET: UTC+0
    'nurburgring': 7200, // CEST: UTC+2
    'hockenheim': 7200, // CEST: UTC+2
    'yas_marina': 14400 // GST: UTC+4
};

// Function to get current local time for race location
function getCurrentRaceLocalTime() {
    try {
        // Get current UTC time
        const now = new Date();
        const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
        
        // Adjust for race location timezone
        const raceLocalTime = new Date(utcTime + (currentRaceTimezoneOffset * 1000));
        
        return raceLocalTime.toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    } catch (error) {
        console.warn("Error getting current race local time:", error);
        return "";
    }
}

// Function to get timezone offset for circuit
function getTimezoneForCircuit(circuitKey) {
    if (!circuitKey) return 0; // Default to UTC
    
    const key = circuitKey.toLowerCase();
    for (const [circuit, offset] of Object.entries(circuitTimezones)) {
        if (key.includes(circuit) || circuit.includes(key)) {
            return offset;
        }
    }
    return 0; // Default to UTC if not found
}

// Function to show error message
function showErrorMessage(title, details, retrySeconds) {
    errorTitleElement.textContent = title;
    errorDetailsElement.textContent = details;
    errorMessageElement.style.display = 'block';
    
    // Update laps display to show error state
    lapsTotalElement.textContent = '--/--';
    lapsRemainingElement.textContent = '--';
    lapsRemainingElement.classList.remove('negative', 'finished');
    
    // Update retry count
    retryCountElement.textContent = `Attempt ${dataLoadAttempts}`;
    
    // Start countdown if we haven't exceeded max attempts
    if (dataLoadAttempts < MAX_RETRY_ATTEMPTS && retrySeconds > 0) {
        startRetryCountdown(retrySeconds);
    } else if (dataLoadAttempts >= MAX_RETRY_ATTEMPTS) {
        retryTimerElement.textContent = "Max attempts reached. Refreshing page...";
        retryCountElement.textContent = `Attempt ${dataLoadAttempts} of ${MAX_RETRY_ATTEMPTS}`;
        
        // Clear localStorage and refresh page after 3 seconds
        setTimeout(() => {
            localStorage.clear();
            location.reload(true);
        }, 3000);
    }
}

// Function to hide error message
function hideErrorMessage() {
    errorMessageElement.style.display = 'none';
    retryCount = 0;
}

// Function to start retry countdown
function startRetryCountdown(seconds) {
    let timeLeft = seconds;
    
    // Clear any existing countdown timer
    if (retryCountdownTimer) {
        clearInterval(retryCountdownTimer);
    }
    
    retryTimerElement.textContent = `Retrying in ${timeLeft} seconds...`;
    
    retryCountdownTimer = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
            clearInterval(retryCountdownTimer);
            hideErrorMessage();
            loadF1Data();
        } else {
            retryTimerElement.textContent = `Retrying in ${timeLeft} seconds...`;
        }
    }, 1000);
}

// Function to update laps display
function updateLapsDisplay(isRaceFinished = false) {
    if (currentLap === 0 && totalLaps === 0) {
        lapsTotalElement.textContent = '--/--';
        lapsRemainingElement.textContent = '--';
        lapsRemainingElement.classList.remove('negative', 'finished');
        return;
    }
    
    // If race is finished, show current lap / total laps (both should be equal)
    if (isRaceFinished) {
        // When race is finished, current lap should equal total laps
        const displayLap = Math.min(currentLap, totalLaps);
        lapsTotalElement.textContent = 
            `${String(displayLap).padStart(2, '0')}/${String(totalLaps).padStart(2, '0')}`;
        
        lapsRemainingElement.textContent = '-00';
        lapsRemainingElement.classList.remove('negative');
        lapsRemainingElement.classList.add('finished');
        return;
    }
    
    // Calculate remaining laps for ongoing race
    lapsRemaining = totalLaps - currentLap;
    
    // Format laps as two digits
    lapsTotalElement.textContent = 
        `${String(currentLap).padStart(2, '0')}/${String(totalLaps).padStart(2, '0')}`;
    
    // Update remaining laps
    if (lapsRemaining >= 0) {
        lapsRemainingElement.textContent = `-${String(lapsRemaining).padStart(2, '0')}`;
        lapsRemainingElement.classList.remove('negative', 'finished');
    } else {
        // If race has more laps than planned
        lapsRemainingElement.textContent = `+${String(Math.abs(lapsRemaining)).padStart(2, '0')}`;
        lapsRemainingElement.classList.add('negative');
        lapsRemainingElement.classList.remove('finished');
    }
}

// Function to get lap information from API
async function updateLapsFromAPI() {
    if (!currentSessionKey) {
        currentLap = 0;
        totalLaps = 0;
        updateLapsDisplay();
        return;
    }
    
    try {
        // Get session info
        const sessionInfo = await fetch(`${API}/sessions?session_key=${currentSessionKey}`).then(r => {
            if (!r.ok) throw new Error(`Session API: ${r.status}`);
            return r.json();
        });
        
        if (!sessionInfo || sessionInfo.length === 0) {
            currentLap = 0;
            totalLaps = 0;
            updateLapsDisplay();
            return;
        }
        
        const session = sessionInfo[0];
        const now = new Date();
        const sessionEnd = new Date(session.date_end);
        const isRaceFinished = now > sessionEnd;
        

        
        // Get total laps from session info
        if (session.total_laps) {
            totalLaps = parseInt(session.total_laps);
        } else {
            // Default total laps
            totalLaps = 58;
        }
        
        // Get the latest lap data
        const lapsData = await fetch(`${API}/laps?session_key=${currentSessionKey}`).then(r => {
            if (!r.ok) return []; // Return empty array if no lap data
            return r.json();
        });
        
        if (!lapsData || lapsData.length === 0) {
            // No lap data
            if (isRaceFinished) {
                currentLap = totalLaps;
            } else {
                currentLap = 0;
            }
        } else {
            // Find the highest lap number
            let maxLap = 0;
            lapsData.forEach(lap => {
                const lapNum = parseInt(lap.lap_number);
                if (lapNum > maxLap) {
                    maxLap = lapNum;
                }
            });
            
            currentLap = maxLap;
            
            // For finished races, cap at total laps
            if (isRaceFinished && currentLap > totalLaps) {
                currentLap = totalLaps;
            }
        }
        
        updateLapsDisplay(isRaceFinished);
        
    } catch (error) {
        console.warn("Could not update laps from API:", error);
        // Keep current values
    }
}

// Function to show resolution display temporarily
function showResolutionTemporarily() {
    currentResolution.classList.remove('hidden');
    
    if (resolutionHideTimer) {
        clearTimeout(resolutionHideTimer);
    }
    
    resolutionHideTimer = setTimeout(() => {
        currentResolution.classList.add('hidden');
    }, 3000);
}

// Function to update clock color based on race status
function updateClockColor() {
    if (isGrayscaleMode) {
        clockElement.style.color = '#888';
        return;
    }
    
    switch(currentSessionStatus) {
        case 'RED_FLAG':
            clockElement.style.color = '#ff0000';
            break;
        case 'YELLOW_FLAG':
        case 'SAFETY_CAR':
        case 'VIRTUAL_SAFETY_CAR':
            clockElement.style.color = '#ffd700';
            break;
        case 'RACE_IN_PROGRESS':
            clockElement.style.color = '#32cd32';
            break;
        case 'RACE_START':
            clockElement.style.color = '#32cd32';
            break;
        case 'NO_SESSION':
        default:
            clockElement.style.color = '#ffffff';
            break;
    }
}

// Function to handle PIT timer
function handlePitTimer(driverNumber, rowElement) {
    if (pitTimers[driverNumber]) {
        clearTimeout(pitTimers[driverNumber]);
    }
    
    const timeElement = rowElement.querySelector('.time');
    if (timeElement) {
        timeElement.textContent = "PIT";
        timeElement.classList.add('pit');
        timeElement.classList.remove('dnf');
    }
    
    pitTimers[driverNumber] = setTimeout(() => {
        const currentTimeElement = document.querySelector(`.row[data-driver-number="${driverNumber}"] .time`);
        if (currentTimeElement && currentTimeElement.textContent === "PIT") {
            currentTimeElement.textContent = "0.0.000";
            currentTimeElement.classList.remove('pit');
        }
        delete pitTimers[driverNumber];
    }, 120000);
}

// Function to find the closest resolution
function findClosestResolution() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const windowAspect = windowWidth / windowHeight;
    
    let closestResolution = '1920x1080';
    let smallestDifference = Infinity;
    
    for (const [key, res] of Object.entries(resolutions)) {
        const widthDiff = Math.abs(windowWidth - res.width);
        const heightDiff = Math.abs(windowHeight - res.height);
        const totalDiff = widthDiff + heightDiff;
        
        const resAspect = res.width / res.height;
        const aspectDiff = Math.abs(windowAspect - resAspect);
        
        const differenceScore = totalDiff + aspectDiff * 500;
        
        if (differenceScore < smallestDifference) {
            smallestDifference = differenceScore;
            closestResolution = key;
        }
    }
    
    return closestResolution;
}

// Function to create border segments
function createBorderSegments(width, height) {
    borderSegments.innerHTML = '';
    borderSegmentsArray = [];
    topSegmentsArray = [];
    bottomSegmentsArray = [];
    leftSegmentsArray = [];
    rightSegmentsArray = [];
    
    const segmentHorizontalSize = 96;
    const segmentVerticalSize = 135;
    
    const horizontalSegments = Math.ceil(width / segmentHorizontalSize);
    const verticalSegments = Math.ceil(height / segmentVerticalSize);
    
    // Top segments
    for (let i = 0; i < horizontalSegments; i++) {
        const segment = document.createElement('div');
        segment.classList.add('border-segment', 'top-bottom-segment', 'top-segment');
        segment.style.left = `${i * segmentHorizontalSize}px`;
        segment.style.width = `${Math.min(segmentHorizontalSize, width - i * segmentHorizontalSize)}px`;
        segment.style.height = `${segmentThickness}px`;
        segment.style.top = '0';
        segment.dataset.position = `top-${i}`;
        borderSegments.appendChild(segment);
        borderSegmentsArray.push(segment);
        topSegmentsArray.push(segment);
    }
    
    // Bottom segments
    for (let i = 0; i < horizontalSegments; i++) {
        const segment = document.createElement('div');
        segment.classList.add('border-segment', 'top-bottom-segment', 'bottom-segment');
        segment.style.left = `${i * segmentHorizontalSize}px`;
        segment.style.width = `${Math.min(segmentHorizontalSize, width - i * segmentHorizontalSize)}px`;
        segment.style.height = `${segmentThickness}px`;
        segment.style.bottom = '0';
        segment.dataset.position = `bottom-${i}`;
        borderSegments.appendChild(segment);
        borderSegmentsArray.push(segment);
        bottomSegmentsArray.push(segment);
    }
    
    // Left segments
    for (let i = 0; i < verticalSegments; i++) {
        const segment = document.createElement('div');
        segment.classList.add('border-segment', 'side-segment', 'left-segment');
        segment.style.top = `${i * segmentVerticalSize + segmentThickness}px`;
        segment.style.height = `${Math.min(segmentVerticalSize, height - i * segmentVerticalSize - segmentThickness * 2)}px`;
        segment.style.width = `${segmentThickness}px`;
        segment.style.left = '0';
        segment.dataset.position = `left-${i}`;
        borderSegments.appendChild(segment);
        borderSegmentsArray.push(segment);
        leftSegmentsArray.push(segment);
    }
    
    // Right segments
    for (let i = 0; i < verticalSegments; i++) {
        const segment = document.createElement('div');
        segment.classList.add('border-segment', 'side-segment', 'right-segment');
        segment.style.top = `${i * segmentVerticalSize + segmentThickness}px`;
        segment.style.height = `${Math.min(segmentVerticalSize, height - i * segmentVerticalSize - segmentThickness * 2)}px`;
        segment.style.width = `${segmentThickness}px`;
        segment.style.right = '0';
        segment.dataset.position = `right-${i}`;
        borderSegments.appendChild(segment);
        borderSegmentsArray.push(segment);
        rightSegmentsArray.push(segment);
    }
}

// Function to apply a resolution
function applyResolution(resolutionKey) {
    const res = resolutions[resolutionKey];
    
    container.style.width = `${res.width}px`;
    container.style.height = `${res.height}px`;
    
    currentResolution.textContent = `${res.width} × ${res.height}`;
    showResolutionTemporarily();
    
    resolutionSelector.value = resolutionKey;
    createBorderSegments(res.width, res.height);
    
    localStorage.setItem('selectedResolution', resolutionKey);
}

// Function to clear all border effects
function clearBorderEffects() {
    activeEffect = null;
    if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
    }
    borderSegmentsArray.forEach(segment => {
        segment.style.opacity = '0';
        segment.style.backgroundColor = '';
        segment.classList.remove('active');
    });

    // Ensure clock color reflects the (possibly unchanged) session status
    try { updateClockColor(); } catch (e) { /* ignore if not ready */ }
}

// All race effect functions remain the same...
// Race Start effect
function raceStartEffect() {
    clearBorderEffects();
    activeEffect = 'race-start';
    
    borderSegmentsArray.forEach(segment => {
        segment.style.backgroundColor = '#32cd32';
        segment.style.opacity = '1';
        segment.classList.add('active');
    });
    
    activeTimer = setTimeout(() => {
        if (activeEffect === 'race-start') {
            clearBorderEffects();
        }
    }, 5000);
}

// Yellow flag effect
function yellowFlagEffect() {
    clearBorderEffects();
    activeEffect = 'yellow';
    
    let isOn = true;
    
    function blink() {
        if (activeEffect !== 'yellow') return;
        
        if (isOn) {
            borderSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ffd700';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        } else {
            borderSegmentsArray.forEach(segment => {
                segment.style.opacity = '0';
                segment.classList.remove('active');
            });
        }
        
        isOn = !isOn;
        setTimeout(blink, 1000);
    }
    
    blink();
}

// Red flag effect
function redFlagEffect() {
    clearBorderEffects();
    activeEffect = 'red';
    
    let isOn = true;
    
    function blink() {
        if (activeEffect !== 'red') return;
        
        if (isOn) {
            borderSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ff0000';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        } else {
            borderSegmentsArray.forEach(segment => {
                segment.style.opacity = '0';
                segment.classList.remove('active');
            });
        }
        
        isOn = !isOn;
        setTimeout(blink, 1000);
    }
    
    blink();
}

// Safety car effect
function safetyCarEffect() {
    clearBorderEffects();
    activeEffect = 'safety-car';
    
    let showLeftTop = true;
    
    function flash() {
        if (activeEffect !== 'safety-car') return;
        
        borderSegmentsArray.forEach(segment => {
            segment.style.opacity = '0';
            segment.classList.remove('active');
        });
        
        if (showLeftTop) {
            leftSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ffd700';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        } else {
            rightSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ffd700';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        }
        
        showLeftTop = !showLeftTop;
        setTimeout(flash, 500);
    }
    
    flash();
}

// Virtual safety car effect
function virtualSafetyCarEffect() {
    clearBorderEffects();
    activeEffect = 'virtual-safetycar';
    
    let showFirstCorner = true;
    
    function flash() {
        if (activeEffect !== 'virtual-safetycar') return;
        
        borderSegmentsArray.forEach(segment => {
            segment.style.opacity = '0';
            segment.classList.remove('active');
        });
        
        if (showFirstCorner) {
            topSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ffd700';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            const leftHalf = Math.floor(leftSegmentsArray.length / 2);
            for (let i = 0; i < leftHalf; i++) {
                leftSegmentsArray[i].style.backgroundColor = '#ffd700';
                leftSegmentsArray[i].style.opacity = '1';
                leftSegmentsArray[i].classList.add('active');
            }
        } else {
            bottomSegmentsArray.forEach(segment => {
                segment.style.backgroundColor = '#ffd700';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            const rightHalf = Math.ceil(rightSegmentsArray.length / 2);
            for (let i = rightHalf; i < rightSegmentsArray.length; i++) {
                rightSegmentsArray[i].style.backgroundColor = '#ffd700';
                rightSegmentsArray[i].style.opacity = '1';
                rightSegmentsArray[i].classList.add('active');
            }
        }
        
        showFirstCorner = !showFirstCorner;
        setTimeout(flash, 500);
    }
    
    flash();
}

// Black Flag effect
function blackFlagEffect() {
    clearBorderEffects();
    activeEffect = 'black-flag';
    
    isGrayscaleMode = true;
    document.body.classList.add('grayscale');
    container.classList.add('grayscale');
    updateClockColor();
    clearBorderEffects();
}

// Finish race effect
function finishRaceEffect() {
    clearBorderEffects();
    activeEffect = 'finish-race';
    
    // Ensure manual pauses are cleared when user intentionally runs finish
    actionPausedByUser = false;

    if (isGrayscaleMode) {
        isGrayscaleMode = false;
        document.body.classList.remove('grayscale');
        container.classList.remove('grayscale');
        updateClockColor();
    }
    
    borderSegmentsArray.forEach(segment => {
        segment.style.opacity = '0';
        segment.classList.remove('active');
    });
    
    let isPhase1 = true;
    
    function alternate() {
        if (activeEffect !== 'finish-race') return;
        
        borderSegmentsArray.forEach(segment => {
            segment.style.opacity = '0';
            segment.classList.remove('active');
        });
        
        if (isPhase1) {
            topSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#ffffff' : '#000000';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            bottomSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#000000' : '#ffffff';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            leftSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#ffffff' : '#000000';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            rightSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#000000' : '#ffffff';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        } else {
            topSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#000000' : '#ffffff';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            bottomSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#ffffff' : '#000000';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            leftSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#000000' : '#ffffff';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
            
            rightSegmentsArray.forEach((segment, index) => {
                segment.style.backgroundColor = (index % 2 === 0) ? '#ffffff' : '#000000';
                segment.style.opacity = '1';
                segment.classList.add('active');
            });
        }
        
        isPhase1 = !isPhase1;
        setTimeout(alternate, 2000);
    }
    
    // Auto-stop finish effect after 1 hour to avoid stuck state
    if (activeTimer) {
        clearTimeout(activeTimer);
        activeTimer = null;
    }
    activeTimer = setTimeout(() => {
        if (activeEffect === 'finish-race') {
            clearBorderEffects();
        }
    }, 3600 * 1000); // 3600s = 1 hour

    alternate();
}

// Function to execute an action
function executeAction(action) {
    // Running a manual action clears any user-paused state
    actionPausedByUser = false;

    if (isGrayscaleMode && action !== 'black-flag') {
        isGrayscaleMode = false;
        document.body.classList.remove('grayscale');
        container.classList.remove('grayscale');
        updateClockColor();
    }
    
    clearBorderEffects();
    
    switch(action) {
        case 'race-start':
            raceStartEffect();
            currentSessionStatus = 'RACE_START';
            updateClockColor();
            break;
        case 'yellow':
            yellowFlagEffect();
            currentSessionStatus = 'YELLOW_FLAG';
            updateClockColor();
            break;
        case 'red':
            redFlagEffect();
            currentSessionStatus = 'RED_FLAG';
            updateClockColor();
            break;
        case 'safety-car':
            safetyCarEffect();
            currentSessionStatus = 'SAFETY_CAR';
            updateClockColor();
            break;
        case 'virtual-safetycar':
            virtualSafetyCarEffect();
            currentSessionStatus = 'VIRTUAL_SAFETY_CAR';
            updateClockColor();
            break;
        case 'black-flag':
            blackFlagEffect();
            break;
        case 'finish-race':
            finishRaceEffect();
            currentSessionStatus = 'NO_SESSION';
            updateClockColor();
            break;
    }
}

// Initialize resolution
function initializeResolution() {
    const savedResolution = localStorage.getItem('selectedResolution');
    
    if (savedResolution && resolutions[savedResolution]) {
        applyResolution(savedResolution);
    } else {
        const closest = findClosestResolution();
        applyResolution(closest);
    }
}

// Open/close admin panel helpers
function openAdminPanel(hideClose = false) {
    adminPanel.classList.add('open');
    // Hide the close '✕' when requested (e.g., opened via clock click)
    if (hideClose) {
        adminClose.style.display = 'none';
    } else {
        adminClose.style.display = 'flex';
    }
}

function closeAdminPanel() {
    adminPanel.classList.remove('open');
    // Always restore close button when panel is closed
    adminClose.style.display = 'flex';
}

// Close admin panel when clicking outside
function closeAdminPanelOnClickOutside(event) {
    if (adminPanel.classList.contains('open') && 
        !adminPanel.contains(event.target) && 
        !clockElement.contains(event.target)) {
        closeAdminPanel();
    }
}

// Cycle to the next resolution
function cycleResolutionNext() {
    const keys = Object.keys(resolutions);
    const current = localStorage.getItem('selectedResolution') || resolutionSelector.value || keys[0];
    const idx = keys.indexOf(current);
    const next = keys[(idx + 1) % keys.length];
    applyResolution(next);
}

// Event listeners
// Clicking the clock opens the admin panel and hides the close button (user requested)
clockElement.addEventListener('click', () => openAdminPanel(true));
// Close button still works when visible
adminClose.addEventListener('click', closeAdminPanel);
// Clicking outside closes the panel
document.addEventListener('click', closeAdminPanelOnClickOutside);

resolutionSelector.addEventListener('change', function() {
    if (isGrayscaleMode) {
        isGrayscaleMode = false;
        document.body.classList.remove('grayscale');
        container.classList.remove('grayscale');
        updateClockColor();
    }
    
    clearBorderEffects();
    applyResolution(this.value);
});

actionSelector.addEventListener('change', function() {
    const action = this.value;
    
    if (action) {
        executeAction(action);
        setTimeout(() => {
            this.value = '';
        }, 100);
    }
});

// Help modal handlers
function showHelpModal() {
    if (!helpModal || !helpOverlay) return;
    helpOverlay.style.display = 'block';
    helpModal.style.display = 'block';
    helpModal.setAttribute('aria-hidden', 'false');


}

function hideHelpModal() {
    if (!helpModal || !helpOverlay) return;
    helpOverlay.style.display = 'none';
    helpModal.style.display = 'none';
    helpModal.setAttribute('aria-hidden', 'true');
}

if (helpButton) helpButton.addEventListener('click', showHelpModal);
if (helpClose) helpClose.addEventListener('click', hideHelpModal);
if (helpOverlay) helpOverlay.addEventListener('click', hideHelpModal);



// Close help modal or stop active effect on Escape
document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;

    // If help modal is open, close it first
    if (helpModal && helpModal.style.display === 'block') {
        hideHelpModal();
        return;
    }

    // If a late-run playback is active, pause it
    if (lateRunPlaying) {
        stopLateRunPlayback();
        lateRunStatus.textContent = 'Playback paused (Esc)';
        return;
    }

    // If there is an active effect, stop it and mark as paused by user
    if (activeEffect) {
        clearBorderEffects();
        actionPausedByUser = true;
    }
});

document.addEventListener('keydown', function(e) {
    const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    // Ignore typing in inputs/textareas/contenteditable areas
    if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;

    const key = e.key;
    let action = null;

    switch (key) {
        case '1': action = 'race-start'; break;
        case '2': action = 'yellow'; break;
        case '3': action = 'red'; break;
        case '4': action = 'safety-car'; break;
        case '5': action = 'virtual-safetycar'; break;
        case '6': action = 'black-flag'; break;
        case '7': action = 'finish-race'; break;

        case ' ': action = 'race-start'; break; // Space -> Race Start
        case ',': action = 'safety-car'; break; // Comma -> Safety Car
        case '.': action = 'virtual-safetycar'; break; // Period -> Virtual SC

        case 's': case 'S': action = 'safety-car'; break;
        case 'v': case 'V': action = 'virtual-safetycar'; break;
        case 'y': case 'Y': action = 'yellow'; break;
        case 'g': case 'G': action = 'yellow'; break;
        case 'r': case 'R': action = 'red'; break;
        case 'f': case 'F': action = 'finish-race'; break;
        // Q / Shift+Q -> cycle resolutions
        case 'q':
        case 'Q':
            e.preventDefault();
            cycleResolutionNext();
            break;
    }

    if (action) {
        e.preventDefault();
        executeAction(action);
        actionSelector.value = '';
    }
});

// ============================================
// F1 API FUNCTIONS
// ============================================
const API = "https://api.openf1.org/v1";

// Helper functions
function timeToMs(t) {
    if (!t || t === "0.0.000") return 0;
    if (typeof t !== 'string') return 0;
    
    try {
        const [m, rest] = t.split(":");
        const [s, ms] = rest.split(".");
        return (+m * 60 * 1000) + (+s * 1000) + (+ms);
    } catch (e) {
        return 0;
    }
}

function msToGap(ms) {
    if (ms === 0) return "0.0.000";
    if (ms < 0) return `-${Math.abs(ms)}`;
    
    const s = Math.floor(ms / 1000);
    const msRest = ms % 1000;
    return `+${s}.${String(msRest).padStart(3, "0")}`;
}

// Function to update current time
function updateCurrentTime() {
    const now = new Date();
    clockTimeElement.textContent = now.toLocaleTimeString([], {
        hour: '2-digit', 
        minute:'2-digit', 
        second:'2-digit', 
        hour12: false
    });
}

// Function to update race local time
function updateRaceLocalTime() {
    const timeStr = getCurrentRaceLocalTime();
    if (timeStr) {
        raceLocalTimeElement.textContent = `Local: ${timeStr}`;
    }
}

// Function to get sessions
async function getSessions() {
    try {
        const res = await fetch(`${API}/sessions`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const sessions = await res.json();
        return sessions;
    } catch (error) {
        console.warn("API fetch failed:", error);
        throw error;
    }
}

// Function to get meetings
async function getMeetings() {
    try {
        const res = await fetch(`${API}/meetings`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const meetings = await res.json();
        return meetings;
    } catch (error) {
        console.warn("Meetings API failed:", error);
        // Return empty array instead of throwing — callers already handle missing meetings
        return [];
    }
}

// Function to get latest race session
async function getLatestRaceSession() {
    try {
        const sessions = await getSessions();
        if (!sessions || sessions.length === 0) return null;
        
        sessions.sort((a, b) => new Date(b.date_start) - new Date(a.date_start));
        const raceSession = sessions.find(s => s.session_type === "Race");
        return raceSession || sessions[0];
    } catch (error) {
        console.error("Error getting latest race session:", error);
        throw error;
    }
}



// Function to determine race number
function determineRaceNumber(meetingName, sessions) {
    if (meetingName) {
        const match = meetingName.match(/(\d+)(?:\s*of\s*|\/)(\d+)/i);
        if (match) {
            return `${match[1]}/${match[2]}`;
        }
    }
    
    if (sessions && sessions.length > 0) {
        const raceSessions = sessions.filter(s => s.session_type === "Race");
        const currentYear = new Date().getFullYear();
        const currentYearRaces = raceSessions.filter(s => new Date(s.date_start).getFullYear() === currentYear);
        
        if (currentYearRaces.length > 0) {
            currentYearRaces.sort((a, b) => new Date(a.date_start) - new Date(b.date_start));
            
            const now = new Date();
            let currentRaceIndex = 0;
            
            for (let i = 0; i < currentYearRaces.length; i++) {
                if (new Date(currentYearRaces[i].date_start) <= now) {
                    currentRaceIndex = i + 1;
                }
            }
            
            if (currentRaceIndex === 0 && currentYearRaces.length > 0) {
                currentRaceIndex = 1;
            }
            
            return `${String(currentRaceIndex).padStart(2, '0')}/${String(currentYearRaces.length).padStart(2, '0')}`;
        }
    }
    
    return "01/24";
}

// Function to update race location and local time
async function updateRaceLocation() {
    try {
            const session = await getLatestRaceSession();
        const sessions = await getSessions();
        
        if (session) {
            // Try to fetch meetings but don't fail entirely if meetings API is unavailable
            let meetings = [];
            try {
                meetings = await getMeetings();
            } catch (err) {
                console.warn("Meetings API failed, falling back to session data:", err);
            }

            const meeting = meetings && meetings.find(m => m.meeting_key === session.meeting_key);
            
            let locationName = "No Active Session";
            
            if (meeting) {
                if (meeting.meeting_name) {
                    locationName = meeting.meeting_name.replace('Grand Prix', '').trim();
                    locationName = locationName.replace(/\(.*\)/, '').trim();
                } else if (meeting.circuit_short_name) {
                    locationName = meeting.circuit_short_name;
                } else if (meeting.circuit_key) {
                    const words = meeting.circuit_key.split('_');
                    locationName = words.map(word => 
                        word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ');
                }
                
                // Update race number
                currentRaceNumber = determineRaceNumber(meeting.meeting_name, sessions);
                raceNumberElement.textContent = currentRaceNumber;
                
                // Get timezone for circuit
                if (meeting.circuit_key) {
                    currentRaceTimezoneOffset = getTimezoneForCircuit(meeting.circuit_key);
                }
                
                // Get current local time for race location
                updateRaceLocalTime();
            } else {
                // If meetings are not available, derive location from the session object
                if (session.meeting_name) {
                    locationName = session.meeting_name.replace('Grand Prix', '').trim();
                    locationName = locationName.replace(/\(.*\)/, '').trim();
                } else if (session.circuit_short_name) {
                    locationName = session.circuit_short_name;
                } else if (session.circuit_key) {
                    const words = session.circuit_key.split('_');
                    locationName = words.map(word => 
                        word.charAt(0).toUpperCase() + word.slice(1)
                    ).join(' ');
                } else {
                    locationName = session.meeting_key || "Unknown";
                }

                // Update race number using session data as fallback
                currentRaceNumber = determineRaceNumber(session.meeting_name || session.meeting_key, sessions);
                raceNumberElement.textContent = currentRaceNumber;

                if (session.circuit_key) {
                    currentRaceTimezoneOffset = getTimezoneForCircuit(session.circuit_key);
                }

                updateRaceLocalTime();
            }
            
            currentRaceLocation = locationName;
            raceLocationElement.textContent = locationName;
        } else {
            currentRaceLocation = "No Active Session";
            raceLocationElement.textContent = "No Active Session";
            raceNumberElement.textContent = "--/--";
            raceLocalTimeElement.textContent = "";
        }
    } catch (error) {
        console.error("Error updating race location:", error);
        currentRaceLocation = "API Error";
        raceLocationElement.textContent = "API Error";
        currentRaceNumber = "--/--";
        raceNumberElement.textContent = currentRaceNumber;
        raceLocalTimeElement.textContent = "";
    }
}

// Function to update race status
async function updateRaceStatus() {
    try {
        const session = await getLatestRaceSession();
        if (session) {
            const now = new Date();
            const sessionStart = new Date(session.date_start);
            const sessionEnd = new Date(session.date_end);
            
            currentSessionEnd = sessionEnd;
            
            if (now < sessionStart) {
                const diffMs = sessionStart - now;
                const hours = Math.floor(diffMs / (1000 * 60 * 60));
                const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
                
                raceStatusElement.textContent = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
                currentSessionStatus = 'NO_SESSION';
            } else if (now <= sessionEnd) {
                raceStatusElement.textContent = "IN PROGRESS";
                currentSessionStatus = 'RACE_IN_PROGRESS';
            } else {
                raceStatusElement.textContent = "FINISHED";
                currentSessionStatus = 'NO_SESSION';
            }
        } else {
            raceStatusElement.textContent = "NO SESSION";
            currentSessionStatus = 'NO_SESSION';
        }
        
        updateClockColor();
    } catch (error) {
        console.error("Error updating race status:", error);
        raceStatusElement.textContent = "API ERROR";
        currentSessionStatus = 'NO_SESSION';
        updateClockColor();
    }
}

// Function to update next race info
async function updateNextRaceInfo() {
    try {
        const sessions = await getSessions();
        const meetings = await getMeetings();
        
        if (!sessions || !meetings) {
            nextRaceInfoElement.textContent = "API Error";
            return;
        }
        
        const now = new Date();
        const futureSessions = sessions.filter(s => {
            const sessionDate = new Date(s.date_start);
            return sessionDate > now && s.session_type === "Race";
        });
        
        if (futureSessions.length === 0) {
            nextRaceInfoElement.textContent = "Season Complete";
            return;
        }
        
        futureSessions.sort((a, b) => new Date(a.date_start) - new Date(b.date_start));
        const nextRace = futureSessions[0];
        const raceMeeting = meetings.find(m => m.meeting_key === nextRace.meeting_key);
        
        const timeStr = calculateTimeUntilNextRace(nextRace.date_start);
        let location = "TBD";
        
        if (raceMeeting) {
            if (raceMeeting.meeting_name) {
                location = raceMeeting.meeting_name.replace('Grand Prix', '').trim();
                location = location.replace(/\(.*\)/, '').trim();
            } else if (raceMeeting.circuit_short_name) {
                location = raceMeeting.circuit_short_name;
            }
        }
        
        nextRaceInfoElement.textContent = `${timeStr} | ${location}`;
    } catch (error) {
        console.error("Error updating next race info:", error);
        nextRaceInfoElement.textContent = "API Error | Next Race";
    }
}

// Helper function to calculate time until next race
function calculateTimeUntilNextRace(dateStart) {
    const now = new Date();
    const raceDate = new Date(dateStart);
    const diffMs = raceDate - now;
    
    if (diffMs <= 0) return "RACE START";
    
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) {
        return `${days}d ${hours.toString().padStart(2, '0')}h`;
    } else {
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}

// Function to get driver start positions
async function getDriverStartPositions(sessionKey) {
    try {
        const firstLapPositions = await fetch(`${API}/position?session_key=${sessionKey}&lap_number=1`).then(r => r.json());
        
        const startPositions = {};
        let hasValidData = false;
        
        if (firstLapPositions && firstLapPositions.length > 0) {
            firstLapPositions.forEach(pos => {
                if (pos.driver_number && pos.position) {
                    startPositions[pos.driver_number] = pos.position;
                    hasValidData = true;
                }
            });
        }
        
        if (!hasValidData) {
            throw new Error("No valid start position data");
        }
        
        return startPositions;
    } catch (error) {
        console.warn("Could not get start positions:", error);
        return null;
    }
}



// Load F1 data with retry logic (respects lateRunMode when set)
async function loadF1Data() {
    dataLoadAttempts++;
    
    try {
        const session = await getLatestRaceSession();
        
        if (!session) {
            throw new Error("No active session found");
        }
        
        const key = session.session_key;
        currentSessionKey = key;
        currentSessionEnd = new Date(session.date_end);
        
        // Check if race is finished
        const now = new Date();
        const isRaceFinished = now > currentSessionEnd;
        
        // Get start positions
        const startPositions = await getDriverStartPositions(key);
        
        if (!startPositions) {
            hasValidStartPositions = false;
        } else {
            hasValidStartPositions = true;
            driverStartPositions = startPositions;
        }
        
        // Fetch data
        const [drivers, positions, stints] = await Promise.all([
            fetch(`${API}/drivers?session_key=${key}`).then(r => {
                if (!r.ok) throw new Error(`Drivers API: ${r.status}`);
                return r.json();
            }),
            fetch(`${API}/position?session_key=${key}`).then(r => {
                if (!r.ok) throw new Error(`Positions API: ${r.status}`);
                return r.json();
            }),
            fetch(`${API}/stints?session_key=${key}`).then(r => {
                if (!r.ok) throw new Error(`Stints API: ${r.status}`);
                return r.json();
            })
        ]);

        if (!drivers || drivers.length === 0 || !positions || positions.length === 0) {
            throw new Error("No driver data available");
        }

        const posMap = {};
        positions.forEach(p => {
            if (!posMap[p.driver_number] || p.date > posMap[p.driver_number].date) {
                posMap[p.driver_number] = p;
            }
        });

        const stintMap = {};
        stints.forEach(s => {
            if (!stintMap[s.driver_number]) stintMap[s.driver_number] = [];
            stintMap[s.driver_number].push(s);
        });

        const ordered = drivers
            .filter(d => posMap[d.driver_number])
            .sort((a, b) =>
                posMap[a.driver_number].position -
                posMap[b.driver_number].position
            );

        // Success
        // Receiving fresh API data should clear any user-paused action
        actionPausedByUser = false;
        hideErrorMessage();
        renderF1List(ordered, posMap, stintMap, {}, {});
        dataLoadAttempts = 0;
        
        // Update laps
        await updateLapsFromAPI();
        
    } catch (error) {
        console.error("Error loading F1 data:", error);
        
        // Reset laps
        currentLap = 0;
        totalLaps = 0;
        updateLapsDisplay();
        
        if (retryCountdownTimer) {
            clearInterval(retryCountdownTimer);
        }
        
        showErrorMessage(
            "API Connection Error", 
            `Could not load F1 data: ${error.message}`, 
            5
        );
        
        driversContainer.innerHTML = '<div class="row">API Error - No data available</div>';
    }
}

// Function to get team logo path
function getTeamLogoPath(teamName) {
    if (!teamName) return null;
    
    let logoBaseName = null;
    
    if (teamLogos[teamName]) {
        logoBaseName = teamLogos[teamName];
    } else {
        for (const [key, value] of Object.entries(teamLogos)) {
            if (teamName.toLowerCase().includes(key.toLowerCase()) || 
                key.toLowerCase().includes(teamName.toLowerCase())) {
                logoBaseName = value;
                break;
            }
        }
    }
    
    if (!logoBaseName) return null;
    
    return `teamLogos/${logoBaseName}.svg`;
}

// Function to create team logo HTML
function createTeamLogoHtml(teamName) {
    const logoPath = getTeamLogoPath(teamName);
    let teamLogoHtml = '';
    
    if (logoPath) {
        const baseName = logoPath.replace('teamLogos/', '').replace('.svg', '');
        const pngPath = `teamLogos/${baseName}.png`;
        
        teamLogoHtml = `
            <div class="team-logo" title="Team: ${teamName}">
                <img src="${logoPath}" alt="${teamName}" class="team-logo-img" 
                     onerror="this.onerror=null; this.src='${pngPath}'; this.onerror=function(){this.parentElement.innerHTML='<div class=\\'team-name-fallback\\' title=\\'Team: ${teamName}\\'>${teamName}</div>'};">
            </div>
        `;
    } else {
        teamLogoHtml = `
            <div class="team-logo" title="Team: ${teamName}">
                <div class="team-name-fallback">${teamName}</div>
            </div>
        `;
    }
    
    return teamLogoHtml;
}

// Get tire compound abbreviation
function getTireAbbreviation(compound) {
    if (!compound) return "?";
    
    if (compound.startsWith('C') || compound.startsWith('F') || compound.startsWith('X')) {
        return compound.charAt(0);
    }
    
    return compound.charAt(0).toUpperCase();
}

// Render F1 list
function renderF1List(drivers, posMap, stintMap, intervalMap, inPit) {
    driversContainer.innerHTML = '';

    if (drivers.length === 0) {
        driversContainer.innerHTML = '<div class="row">No driver data available</div>';
        return;
    }

    const currentPositions = {};
    
    let prevMs = null;
    
    drivers.forEach((d, index) => {
        const pos = posMap[d.driver_number];
        if (!pos) return;
        
        currentPositions[d.driver_number] = pos.position;
        
        const row = document.createElement('div');
        row.className = 'row';
        row.dataset.driverNumber = d.driver_number;

        let displayTime = "0.0.000";
        let isDNF = pos.status === 'DNF';
        let isPIT = inPit[d.driver_number] || false;

        if (isDNF) {
            displayTime = "DNF";
        } else if (isPIT) {
            displayTime = "PIT";
        } else if (index === 0) {
            displayTime = "0.0.000";
            prevMs = timeToMs(pos.lap_time) || 0;
        } else {
            if (pos.lap_time && prevMs !== null) {
                const currentMs = timeToMs(pos.lap_time);
                if (currentMs > 0) {
                    displayTime = msToGap(currentMs - prevMs);
                    prevMs = currentMs;
                } else {
                    displayTime = "+?.??";
                }
            } else {
                displayTime = "+?.??";
            }
        }

        const stints = stintMap[d.driver_number] || [];
        let stintText = "";
        
        if (!hasValidStartPositions) {
            stintText += `<span class="start-pos na">n/a</span>`;
        } else {
            const startPos = driverStartPositions[d.driver_number];
            if (startPos) {
                stintText += `<span class="start-pos">P${String(startPos).padStart(2, "0")}</span>`;
            } else {
                stintText += `<span class="start-pos na">n/a</span>`;
            }
        }
        
        if (stints.length > 0) {
            stintText += stints.map(s => {
                const laps = s.lap_end ? (s.lap_end - s.lap_start + 1) : 1;
                const compound = s.compound || "?";
                const compoundAbbr = getTireAbbreviation(compound);
                const colorClass = compound.charAt(0).toUpperCase();
                return `<span class="tire ${colorClass}">${compoundAbbr}${String(laps).padStart(2, "0")}</span>`;
            }).join(", ");
        } else {
            stintText += "No stint data";
        }

        const teamLogoHtml = createTeamLogoHtml(d.team_name);
        
        let positionAnimationClass = '';
        if (lastDriverPositions[d.driver_number]) {
            const lastPos = lastDriverPositions[d.driver_number];
            const currentPos = pos.position;
            
            if (currentPos < lastPos) {
                positionAnimationClass = 'improving';
            } else if (currentPos > lastPos) {
                positionAnimationClass = 'worsening';
            }
        }

        row.innerHTML = `
            <div class="position-icon-container">
                <div class="pos ${positionAnimationClass}">${String(pos.position).padStart(2, "0")}</div>
                ${teamLogoHtml}
            </div>
            <div class="driver-main">
                <div class="driver-number-name">
                    <div class="num">${String(d.driver_number).padStart(2, "0")}</div>
                    <div class="name">${d.last_name}.${d.first_name ? d.first_name[0] : ''}</div>
                </div>
                <div class="time ${isDNF ? "dnf" : ""} ${isPIT ? "pit" : ""}">${displayTime}</div>
            </div>
            <div class="tire-info">
                ${stintText}
            </div>
        `;

        driversContainer.appendChild(row);
        
        if (isPIT) {
            handlePitTimer(d.driver_number, row);
        }
        
        if (positionAnimationClass) {
            setTimeout(() => {
                const posElement = row.querySelector('.pos');
                if (posElement) {
                    posElement.classList.remove(positionAnimationClass);
                }
            }, 300);
        }
    });
    
    lastDriverPositions = currentPositions;
}



// Initialize everything
window.addEventListener('load', function() {
    initializeResolution();
    updateCurrentTime();
    updateRaceLocation();
    updateRaceStatus();
    updateNextRaceInfo();
    loadF1Data();
    
    showResolutionTemporarily();
    
    setInterval(updateCurrentTime, 1000);
    setInterval(updateRaceStatus, 1000);
    setInterval(updateNextRaceInfo, 60000);
    setInterval(updateRaceLocation, 60000);
    setInterval(updateRaceLocalTime, 1000); // Update race local time every second
    
    // Update laps every 10 seconds
    setInterval(async () => {
        if (currentSessionKey) {
            await updateLapsFromAPI();
        }
    }, 10000);
});

window.addEventListener('resize', function() {
    if (!localStorage.getItem('selectedResolution')) {
        const closest = findClosestResolution();
        applyResolution(closest);
    }
});
