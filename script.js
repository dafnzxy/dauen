const messages = [
    "Are you sure? 🥺",
    "Really sure?? 😭",
    "Are you positive? 💕",
    "Pookie please... ❤️",
    "Just think about it!",
    "If you say no, I will be really sad... 💔",
    "I will be very sad...",
    "I will be very very very sad...",
    "Ok fine, I will stop asking... 😔",
    "Just kidding, say yes please! ❤️"
];

let messageIndex = 0;
let clickCount = 0;

// Music Synthesizer & State Variables
let audioPlayer = null; // HTML5 Audio for custom MP3
let audioCtx = null;
let isPlaying = false;
let schedulerTimer = null;
let currentChordIndex = 0;
let currentStepIndex = 0;
let nextNoteTime = 0.0;
const tempo = 100.0; // BPM
const beatDuration = 60.0 / tempo; // Seconds per beat (0.6s)
const lookahead = 25.0; // ms
const scheduleAheadTime = 0.1; // seconds

// Frequencies for notes
const freqs = {
    "C3": 130.81, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "D6": 1174.66, "E6": 1318.51
};

// Chord Progression: Cmaj7 - Am9 - Fmaj7 - G7
const bassMelody = ["C3", "A3", "F3", "G3"];
const trebleMelody = [
    ["E5", "G5", "C6", "E5"], // Cmaj7 arpeggio
    ["E5", "A5", "C6", "B5"], // Am9 arpeggio
    ["E5", "F5", "A5", "C6"], // Fmaj7 arpeggio
    ["D5", "G5", "B5", "D6"]  // G7 arpeggio
];

function initAudio() {
    // 1. Try loading custom MP3 file
    if (!audioPlayer) {
        audioPlayer = new Audio('ssstik.io_1780293725294.mp3');
        audioPlayer.loop = true;
        
        // If custom MP3 fails to load (e.g. doesn't exist), fallback to the synth!
        audioPlayer.addEventListener('error', () => {
            console.log("ssstik.io_1780293725294.mp3 not found or failed to load. Falling back to synthesized music box.");
            audioPlayer = null;
            // If it failed while we were trying to play, initialize the synth
            if (isPlaying && !schedulerTimer) {
                if (!audioCtx) {
                    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                }
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                nextNoteTime = audioCtx.currentTime + 0.05;
                currentStepIndex = 0;
                currentChordIndex = 0;
                scheduler();
            }
        });
    }

    // 2. Initialize synth audio context as a backup
    if (!audioCtx && !audioPlayer) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
}

function playTone(freq, time, isBass = false) {
    if (!audioCtx) return;

    // Create oscillators
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    // Triangle wave for soft, sweet music box timbre
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    // Envelope
    gainNode.gain.setValueAtTime(0.0001, time);
    if (isBass) {
        // Bass notes: softer, slower attack and decay
        gainNode.gain.linearRampToValueAtTime(0.12, time + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 2.0);
    } else {
        // Melody notes: crisp plucked attack
        gainNode.gain.linearRampToValueAtTime(0.18, time + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
    }

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    // Chime overtone for realism (sine wave at double freq)
    if (!isBass) {
        const chime = audioCtx.createOscillator();
        const chimeGain = audioCtx.createGain();
        chime.type = 'sine';
        chime.frequency.setValueAtTime(freq * 2, time);
        chimeGain.gain.setValueAtTime(0.0001, time);
        chimeGain.gain.linearRampToValueAtTime(0.04, time + 0.005);
        chimeGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.15);

        chime.connect(chimeGain);
        chimeGain.connect(audioCtx.destination);

        chime.start(time);
        chime.stop(time + 0.2);
    }

    osc.start(time);
    osc.stop(time + (isBass ? 2.1 : 1.3));
}

function scheduleNextNote() {
    // Schedule bass notes at the beginning of each chord bar (step 0)
    if (currentStepIndex === 0) {
        const bassNote = bassMelody[currentChordIndex];
        playTone(freqs[bassNote], nextNoteTime, true);
    }

    // Schedule melody arpeggio note
    const melodyNote = trebleMelody[currentChordIndex][currentStepIndex];
    playTone(freqs[melodyNote], nextNoteTime, false);

    // Increment indices
    currentStepIndex++;
    if (currentStepIndex >= 4) {
        currentStepIndex = 0;
        currentChordIndex = (currentChordIndex + 1) % bassMelody.length;
    }

    // Advance time
    nextNoteTime += beatDuration / 2; // eighth notes (0.3s per step)
}

function scheduler() {
    while (nextNoteTime < audioCtx.currentTime + scheduleAheadTime) {
        scheduleNextNote();
    }
    schedulerTimer = setTimeout(scheduler, lookahead);
}

function toggleMusic() {
    initAudio();
    const musicBtn = document.getElementById('musicBtn');

    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    if (isPlaying) {
        // Stop music
        isPlaying = false;
        musicBtn.classList.remove('playing');
        
        if (audioPlayer) {
            audioPlayer.pause();
        } else {
            clearTimeout(schedulerTimer);
            schedulerTimer = null;
        }
        localStorage.setItem('musicEnabled', 'false');
    } else {
        // Start music
        isPlaying = true;
        musicBtn.classList.add('playing');
        
        if (audioPlayer) {
            audioPlayer.play().catch(err => {
                console.log("Autoplay blocked or play failed. Waiting for gesture.", err);
            });
        } else {
            nextNoteTime = audioCtx.currentTime + 0.05;
            currentStepIndex = 0;
            currentChordIndex = 0;
            scheduler();
        }
        localStorage.setItem('musicEnabled', 'true');
    }
}

// Canvas Floating Heart Particles System
const canvas = document.getElementById('heartCanvas');
const ctx = canvas.getContext('2d');
let particles = [];

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class HeartParticle {
    constructor() {
        this.reset();
        this.y = Math.random() * canvas.height; // Distribute vertically at startup
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 40;
        this.size = Math.random() * 12 + 6;
        this.speedY = -(Math.random() * 1.5 + 0.5);
        this.speedX = Math.random() * 0.6 - 0.3;
        this.alpha = Math.random() * 0.5 + 0.1;
        this.decay = Math.random() * 0.002 + 0.0015;
        this.swaySpeed = Math.random() * 0.02 + 0.01;
        this.swayValue = Math.random() * Math.PI * 2;
    }

    update() {
        this.y += this.speedY;
        this.swayValue += this.swaySpeed;
        this.x += this.speedX + Math.sin(this.swayValue) * 0.4;
        this.alpha -= this.decay;

        if (this.alpha <= 0 || this.y < -30) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.fillStyle = `rgba(255, 51, 102, ${this.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(255, 51, 102, 0.3)';
        
        ctx.beginPath();
        const size = this.size;
        const x = this.x;
        const y = this.y;
        
        // Drawing heart path
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - size / 2, y - size / 2, x - size, y + size / 3, x, y + size);
        ctx.bezierCurveTo(x + size, y + size / 3, x + size / 2, y - size / 2, x, y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}

// Initialize particles
for (let i = 0; i < 40; i++) {
    particles.push(new HeartParticle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();

// Interactive "No" Button Behavior
const noButton = document.querySelector('.no-button');
const yesButton = document.querySelector('.yes-button');

// Function to move the "No" button away to a random position
function moveNoButton() {
    const padding = 60;
    // Calculate boundaries within viewport
    const container = document.querySelector('.glass-card');
    const containerRect = container.getBoundingClientRect();
    
    // Choose random displacement inside the page
    const maxX = window.innerWidth - noButton.offsetWidth - padding;
    const maxY = window.innerHeight - noButton.offsetHeight - padding;
    
    const randomX = Math.max(padding, Math.floor(Math.random() * maxX));
    const randomY = Math.max(padding, Math.floor(Math.random() * maxY));
    
    noButton.style.position = 'fixed';
    noButton.style.left = `${randomX}px`;
    noButton.style.top = `${randomY}px`;
    noButton.style.zIndex = '99';
}

function handleNoHover() {
    moveNoButton();
}

function handleNoClick() {
    // Move it away
    moveNoButton();
    
    // Update button text and show dramatic messages
    noButton.textContent = messages[messageIndex];
    messageIndex = (messageIndex + 1) % messages.length;
    
    // Make the "Yes" button progressively larger
    clickCount++;
    const currentSize = parseFloat(window.getComputedStyle(yesButton).fontSize);
    yesButton.style.fontSize = `${currentSize * 1.2}px`;
    yesButton.style.padding = `${parseFloat(window.getComputedStyle(yesButton).paddingTop) * 1.1}px ${parseFloat(window.getComputedStyle(yesButton).paddingLeft) * 1.15}px`;
    
    // Optional shake effect on card
    const card = document.querySelector('.glass-card');
    card.style.animation = 'none';
    void card.offsetWidth; // Trigger reflow
    card.style.animation = 'fade-in-up 0.5s ease-out';
}

function handleYesClick() {
    // Enable music automatically for the next page
    localStorage.setItem('musicEnabled', 'true');
    
    // Beautiful splash of heart particles before loading
    for (let i = 0; i < 50; i++) {
        const p = new HeartParticle();
        p.x = yesButton.getBoundingClientRect().left + yesButton.offsetWidth / 2 + (Math.random() * 100 - 50);
        p.y = yesButton.getBoundingClientRect().top + yesButton.offsetHeight / 2 + (Math.random() * 60 - 30);
        p.speedY = -(Math.random() * 4 + 2);
        p.speedX = Math.random() * 6 - 3;
        p.alpha = 1.0;
        p.decay = Math.random() * 0.02 + 0.01;
        particles.push(p);
    }
    
    setTimeout(() => {
        window.location.href = "yes_page.html";
    }, 600);
}

// Auto-play music on start if previously enabled, or when user interacts
window.addEventListener('DOMContentLoaded', () => {
    const savedMusicState = localStorage.getItem('musicEnabled');
    if (savedMusicState === 'true') {
        // We attempt to autoplay, though browsers might block it until a click
        // To be safe, we'll try it, and if it fails, it will wait for the first click
        const tryPlay = () => {
            toggleMusic();
            document.removeEventListener('click', tryPlay);
        };
        document.addEventListener('click', tryPlay);
    }
});