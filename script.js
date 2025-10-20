// Color palette for fireworks
const fireworkColors = [
    '#ff7e00', // Diya Orange (Deep Gold/Red)
    '#ffbf00', // Festive Gold
    '#ffeb3b', // Sparkle Yellow
    '#f87171', // Red (from Tailwind red-400)
    '#ffffff', // White
    '#8b5cf6', // Purple
    '#3b82f6', // Blue
];

// --- Custom Message Data ---
const DIWALI_MESSAGES = {
    traditional: "May the divine light of Diwali shine upon your life, bringing peace, prosperity, and spiritual fulfillment.",
    formal: "Wishing you and your family abundant prosperity and health this Diwali. May your year be filled with success.",
    casual: "Happy Diwali! Hope you have the most amazing time celebrating with friends and family. Stay blessed!",
    funny: "May your diet this year be 90% sweets, 10% willpower! Wishing you a sweet and bright Diwali!",
    default: "May your life be illuminated with the light of a thousand lamps. Wishing you prosperity and joy!", // Fallback message
};

// DOM Elements
const formView = document.getElementById('form-view');
const greetingView = document.getElementById('greeting-view');
const nameInput = document.getElementById('viewer-name-input');
const submitButton = document.getElementById('submit-name-btn');
const selectTone = document.getElementById('message-tone-select');
const recipientTextElement = document.getElementById('recipient-text');
const messageTextElement = document.getElementById('message-text');
const fireworksContainer = document.getElementById('fireworks-background');

let fireworkInterval;
let lanternInterval;
let confettiInterval;

// --- TONE.JS SETUP ---
const pluckSynth = new Tone.PluckSynth().toDestination();
const noiseSynth = new Tone.NoiseSynth({
    noise: { type: "white" },
    envelope: {
        attack: 0.005,
        decay: 0.1,
        release: 0.3
    }
}).toDestination();

function playFireworkSound() {
    if (Tone.context.state !== 'running') {
        Tone.start();
    }
    const now = Tone.now();
    noiseSynth.triggerAttackRelease(0.1, now); 
    pluckSynth.triggerAttackRelease("C5", "8n", now + 0.1); 
}
// --- END TONE.JS SETUP ---

// === FIREWORK ANIMATION SETUP (Including Dynamic Keyframe Injection) ===

// The document.styleSheets array might be empty initially, so we check for it.
let styleSheet = document.styleSheets[0];
if (!styleSheet) {
    // Create a style element if none exists (for local file usage robustness)
    const styleEl = document.createElement('style');
    document.head.appendChild(styleEl);
    styleSheet = styleEl.sheet;
}

// REVISED KEYFRAMES FOR WILLOW EFFECT (Massive vertical drop for a realistic cascade)
const sparkKeyframes = `@keyframes firework-spark {
    0% { transform: translate(-50%, -50%); opacity: 1; }
    5% { transform: translate(calc(-50% + var(--x-end) * 0.05), calc(-50% + var(--y-end) * 0.05)); opacity: 1; } 
    100% { 
        /* Key change: Increase spread and significantly increase the forced vertical drop (e.g., to 4000px) 
           This simulates gravity pulling the sparks down heavily */
        transform: translate(calc(-50% + var(--x-end) * 3), calc(-50% + var(--y-end) * 3 + 4000px)); 
        opacity: 0;
        box-shadow: 0 0 0 currentColor; 
    }
}`;

try {
    // Clear old rule if it exists to ensure no conflicts
    let ruleIndex = -1;
    for (let i = 0; i < styleSheet.cssRules.length; i++) {
        if (styleSheet.cssRules[i].name === 'firework-spark') {
            ruleIndex = i;
            break;
        }
    }
    if (ruleIndex !== -1) {
        styleSheet.deleteRule(ruleIndex);
    }
    
    // Inject the custom keyframe rule necessary for firework animation
    styleSheet.insertRule(sparkKeyframes, styleSheet.cssRules.length);
} catch (e) {
    // This warning is fine if the keyframe is already set by Tailwind or another mechanism
    console.warn("Could not insert dynamic firework-spark keyframe. Ensure your environment allows dynamic rule insertion.", e);
}


function createSpark(x, y, color, endXOffset, endYOffset, duration) {
    const spark = document.createElement('div');
    spark.className = 'firework-spark';
    spark.style.backgroundColor = color;
    spark.style.color = color;
    spark.style.left = `${x}vw`;
    spark.style.top = `${y}vh`;
    spark.style.setProperty('--x-end', `${endXOffset}px`);
    spark.style.setProperty('--y-end', `${endYOffset}px`);
    
    // Using a custom cubic-bezier that simulates initial velocity and then a quick slowdown/gravity pull
    spark.style.animation = `
        firework-spark ${duration}s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards
    `;
    
    fireworksContainer.appendChild(spark);
    // Cleanup based on animation duration
    setTimeout(() => spark.remove(), duration * 1000 + 500); 
}

/**
 * Creates a generic firework burst at a specified location.
 * @param {number} x X-coordinate (vw)
 * @param {number} y Y-coordinate (vh)
 * @param {string} color Color hex
 * @param {number} sparkCount Number of sparks
 * @param {number} duration Animation duration in seconds (MUST be long for Willow)
 * @param {number} maxRadius Max spread radius in pixels
 * @param {number} [delay=0] Delay before starting burst in milliseconds
 */
function createBurst(x, y, color, sparkCount, duration, maxRadius, delay = 0) {
    setTimeout(() => {
        for (let i = 0; i < sparkCount; i++) {
            // Using a full 360-degree spread
            const angle = (i / sparkCount) * 360; 
            // Distribute radius from small to max for a dense effect
            const radius = Math.random() * maxRadius; 
            const angleRad = angle * (Math.PI / 180);

            // Calculate final position offset. Multiplier adjusted for the forced vertical rain effect in keyframes.
            const endXOffset = radius * Math.cos(angleRad); 
            const endYOffset = radius * Math.sin(angleRad);
            
            createSpark(x, y, color, endXOffset, endYOffset, duration);
        }
    }, delay);
}

// --- STAR FIREWORK FUNCTION (Keeping original logic for variety, but using the new keyframes) ---
function launchStarFirework() {
    playFireworkSound();

    const burstDuration = 7.0; 
    const burstX = Math.random() * 70 + 15;
    const burstY = Math.random() * 40 + 10;
    const burstColor = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];
    const centralRadius = 70; 

    // 1. Initial Small Burst (Cracke/Pop)
    createBurst(burstX, burstY, burstColor, 20, 0.5, 40, 0); 

    // 2. Main Star Burst (Delayed)
    setTimeout(() => {
        const numPoints = 5;
        const sparksPerPoint = 20;

        const startAngleOffset = -90 * (Math.PI / 180); 

        for (let p = 0; p < numPoints; p++) {
            const pointAngle = startAngleOffset + (p / numPoints) * 360 * (Math.PI / 180);

            for (let i = 0; i < sparksPerPoint; i++) {
                const angleRad = pointAngle + (Math.random() - 0.5) * 0.4;
                const radius = centralRadius + Math.random() * 40; 

                // Offset multipliers removed here as the keyframe handles the large drop/spread
                const endXOffset = radius * Math.cos(angleRad); 
                const endYOffset = radius * Math.sin(angleRad);

                createSpark(burstX, burstY, burstColor, endXOffset, endYOffset, burstDuration);
            }
        }
    }, 100); 
}
// --- END STAR FIREWORK FUNCTION ---

// Function to start the firework display (Includes the enhanced Circular/Willow burst)
function startFireworks() {
    const WILLOW_DURATION = 8.0; // The primary feature: very long duration for sparks to fall

    function launchWillowFirework() {
        playFireworkSound();

        const burstX = Math.random() * 70 + 15;
        const burstY = Math.random() * 40 + 10;
        // Use a color from the video (Orange/Gold/Red/White) for the main effect
        const colorIndex = Math.floor(Math.random() * 5); // 0: Orange, 1: Gold, 2: Yellow, 3: Red, 4: White
        const burstColor = fireworkColors[colorIndex];
        
        // --- IMPLEMENTATION OF WILLOW BURST (Dense, long cascade) ---
        
        // 1. Initial Small Burst (Crack/Pop) - Short duration, small radius
        createBurst(burstX, burstY, burstColor, 20, 0.5, 30, 0);

        // 2. Secondary Main Willow Burst (Delayed, Dense, Long duration)
        // Increased sparks to 120 and radius to 150 for a dense, full canopy effect
        createBurst(burstX, burstY, burstColor, 120, WILLOW_DURATION, 150, 100); 
    }

    fireworkInterval = setInterval(() => {
        const delay = Math.random() * 1000 + 500;
        
        // Reduce Star firework frequency to focus on the circular/willow effect
        if (Math.random() < 0.1) { // 10% chance for Star
            setTimeout(launchStarFirework, delay);
        } else { // 90% chance for Willow/Circular
            setTimeout(launchWillowFirework, delay);
        }
    }, 1500);
}

// === FLOATING LANTERN/PARTICLE LOGIC (Unchanged) ===

function startLanterns() {
    function createLantern() {
        const lantern = document.createElement('div');
        lantern.className = 'floating-lantern';
        const duration = Math.random() * 10 + 15;
        const delay = Math.random() * 10;

        lantern.style.left = `${Math.random() * 100}vw`; 
        lantern.style.top = `${Math.random() * 100}vh`; 

        lantern.style.animationDuration = `${duration}s`; 
        lantern.style.animationDelay = `-${delay}s`;
        
        const color = Math.random() < 0.5 ? fireworkColors[0] : fireworkColors[1];
        lantern.style.setProperty('--color', color); 

        fireworksContainer.appendChild(lantern);

        setTimeout(() => lantern.remove(), duration * 1000);
    }

    for (let i = 0; i < 30; i++) {
        createLantern();
    }

    lanternInterval = setInterval(createLantern, 800);
}

// === CONFETTI LOGIC (NEW - Unchanged) ===

function createConfettiPiece(x, y, color, type) {
    const confetti = document.createElement('div');
    confetti.className = 'confetti-element';
    
    if (type === 'star') {
        confetti.classList.add('confetti-star');
    } else {
        confetti.classList.add('confetti-line');
    }

    confetti.style.backgroundColor = color;
    confetti.style.setProperty('--color', color);
    
    confetti.style.left = `${x}vw`;
    confetti.style.top = `${y}vh`;

    const angle = Math.random() * 360;
    const distance = Math.random() * 150 + 100;
    const angleRad = angle * (Math.PI / 180);
    
    const endXOffset = distance * Math.cos(angleRad);
    const endYOffset = distance * Math.sin(angleRad);
    const duration = Math.random() * 2 + 1.5;

    confetti.style.setProperty('--x-end', `${endXOffset}px`);
    confetti.style.setProperty('--y-end', `${endYOffset}px`);
    // Uses the confetti-fall keyframe defined in index.html's Tailwind config
    confetti.style.animation = `confetti-fall ${duration}s ease-out forwards`; 

    fireworksContainer.appendChild(confetti);

    setTimeout(() => confetti.remove(), duration * 1000 + 500);
}

function launchConfettiBurst() {
    const burstX = Math.random() * 60 + 20;
    const burstY = Math.random() * 30 + 60;
    const numPieces = 20;

    for (let i = 0; i < numPieces; i++) {
        const color = fireworkColors[Math.floor(Math.random() * fireworkColors.length)];
        const type = Math.random() < 0.5 ? 'star' : 'line';
        createConfettiPiece(burstX, burstY, color, type);
    }
}

function startConfetti() {
    confettiInterval = setInterval(launchConfettiBurst, 2000);
}

// === VIEW TRANSITION LOGIC (Unchanged) ===

function startCelebration(name, tone) {
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    recipientTextElement.textContent = `to ${formattedName}!`;
    
    const message = DIWALI_MESSAGES[tone] || DIWALI_MESSAGES.default;
    messageTextElement.textContent = message;

    startFireworks();
    startLanterns();
    startConfetti(); 
}

function handleNameSubmission() {
    const name = nameInput.value.trim();
    const tone = selectTone.value;
    
    if (name && tone !== 'default') {
        formView.classList.add('opacity-0');
        
        setTimeout(() => {
            formView.classList.add('hidden');
            greetingView.classList.remove('hidden');
            setTimeout(() => greetingView.classList.add('opacity-100'), 50);
            
            startCelebration(name, tone);
        }, 500); 

    } else {
        if (!name) {
            nameInput.placeholder = "Name required to start the celebration!";
        }
        if (tone === 'default') {
            selectTone.style.borderColor = 'red';
            setTimeout(() => { selectTone.style.borderColor = ''; }, 2000);
        }
    }
}

function handleInputValidation() {
    const name = nameInput.value.trim();
    const tone = selectTone.value;
    
    if (name.length > 0 && tone !== 'default') {
        submitButton.removeAttribute('disabled');
        submitButton.classList.remove('button-disabled');
        submitButton.classList.add('hover:bg-festive-gold/80', 'hover:scale-[1.02]');
    } else {
        submitButton.setAttribute('disabled', 'true');
        submitButton.classList.add('button-disabled');
        submitButton.classList.remove('hover:bg-festive-gold/80', 'hover:scale-[1.02]');
    }
}


// Initial setup
window.onload = () => {
    formView.classList.remove('hidden');
    formView.classList.add('opacity-100');
    greetingView.classList.add('hidden', 'opacity-0');

    handleInputValidation();

    submitButton.addEventListener('click', handleNameSubmission);
    nameInput.addEventListener('input', handleInputValidation);
    selectTone.addEventListener('change', handleInputValidation);
    
    nameInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && nameInput.value.trim().length > 0 && selectTone.value !== 'default') {
            handleNameSubmission();
        }
    });
};