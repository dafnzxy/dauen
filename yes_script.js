// Relationship anniversary date (Change this to your actual anniversary date!)
const anniversaryDate = new Date("2026-02-22T00:00:00");

// Music Synthesizer & State Variables (Synchronized with localStorage)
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

const freqs = {
    "C3": 130.81, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "D6": 1174.66, "E6": 1318.51
};

// Chord Progression: Cmaj7 - Am9 - Fmaj7 - G7
const bassMelody = ["C3", "A3", "F3", "G3"];
const trebleMelody = [
    ["E5", "G5", "C6", "E5"],
    ["E5", "A5", "C6", "B5"],
    ["E5", "F5", "A5", "C6"],
    ["D5", "G5", "B5", "D6"]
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

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gainNode.gain.setValueAtTime(0.0001, time);
    if (isBass) {
        gainNode.gain.linearRampToValueAtTime(0.12, time + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 2.0);
    } else {
        gainNode.gain.linearRampToValueAtTime(0.18, time + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 1.2);
    }

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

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
    if (currentStepIndex === 0) {
        const bassNote = bassMelody[currentChordIndex];
        playTone(freqs[bassNote], nextNoteTime, true);
    }

    const melodyNote = trebleMelody[currentChordIndex][currentStepIndex];
    playTone(freqs[melodyNote], nextNoteTime, false);

    currentStepIndex++;
    if (currentStepIndex >= 4) {
        currentStepIndex = 0;
        currentChordIndex = (currentChordIndex + 1) % bassMelody.length;
    }

    nextNoteTime += beatDuration / 2;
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

// 1. Counter Logic
function updateCounter() {
    const now = new Date();
    const difference = now - anniversaryDate;

    if (difference < 0) {
        // If anniversary is in the future, display zeros
        document.getElementById("days").textContent = "00";
        document.getElementById("hours").textContent = "00";
        document.getElementById("minutes").textContent = "00";
        document.getElementById("seconds").textContent = "00";
        return;
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((difference / (1000 * 60)) % 60);
    const seconds = Math.floor((difference / 1000) % 60);

    document.getElementById("days").textContent = String(days).padStart(2, "0");
    document.getElementById("hours").textContent = String(hours).padStart(2, "0");
    document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
    document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");
}

setInterval(updateCounter, 1000);
updateCounter();

// 2. Canvas Background Particles (Hearts)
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
        this.y = Math.random() * canvas.height;
    }

    reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + Math.random() * 40;
        this.size = Math.random() * 10 + 5;
        this.speedY = -(Math.random() * 1.2 + 0.4);
        this.speedX = Math.random() * 0.4 - 0.2;
        this.alpha = Math.random() * 0.4 + 0.1;
        this.decay = Math.random() * 0.0015 + 0.001;
        this.swaySpeed = Math.random() * 0.015 + 0.005;
        this.swayValue = Math.random() * Math.PI * 2;
    }

    update() {
        this.y += this.speedY;
        this.swayValue += this.swaySpeed;
        this.x += this.speedX + Math.sin(this.swayValue) * 0.3;
        this.alpha -= this.decay;

        if (this.alpha <= 0 || this.y < -30) {
            this.reset();
        }
    }

    draw() {
        ctx.save();
        ctx.fillStyle = `rgba(255, 51, 102, ${this.alpha})`;
        ctx.shadowBlur = 8;
        ctx.shadowColor = 'rgba(255, 51, 102, 0.2)';
        
        ctx.beginPath();
        const size = this.size;
        const x = this.x;
        const y = this.y;
        
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - size / 2, y - size / 2, x - size, y + size / 3, x, y + size);
        ctx.bezierCurveTo(x + size, y + size / 3, x + size / 2, y - size / 2, x, y);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}

for (let i = 0; i < 35; i++) {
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

// 3. Interactive 3D Polaroid Memory Deck
const cards = Array.from(document.querySelectorAll('.electric-card'));
let isShifting = false;

function updateCardClasses() {
    cards.forEach((card, index) => {
        // Clear card placement classes
        for (let i = 0; i < 6; i++) {
            card.classList.remove(`card-${i}`);
        }
        card.classList.remove('card-hidden');
        
        // Assign new active placement class
        if (index < 6) {
            card.classList.add(`card-${index}`);
        } else {
            card.classList.add('card-hidden');
        }
    });
}

// Initial positioning
updateCardClasses();

const wrapper = document.querySelector('.electric-wrapper');
wrapper.addEventListener('click', () => {
    if (isShifting || cards.length === 0) return;
    isShifting = true;

    const topCard = cards[0];
    topCard.classList.add('sliding-out');

    // After animation finishes, move card to back
    setTimeout(() => {
        topCard.classList.remove('sliding-out');
        // Push the first card to the end of the array
        cards.push(cards.shift());
        updateCardClasses();
        isShifting = false;
    }, 600); // match CSS transition duration
});

// 4. Scroll Reveal (Intersection Observer)
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('active');
            
            // If the intersecting element is the letter section, start typewriter
            if (entry.target.classList.contains('letter-section')) {
                startTypewriter();
            }
        }
    });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal').forEach(el => {
    revealObserver.observe(el);
});

// 5. Typewriter Love Letter
const letterText = `makasi ya sayangkuh udahh jadi rumahh buattt akuuuu, makasii udahh nemeninnn prosess darii awalll sampeee akhirrr, makasiii yaa udahh mauuu nemeninnn prosess akuu makasiii banyakkk jugaaa yaaa udahh mauuu tempatt ternyamannn akuu yaaa sayangggg, aku beruntung banget punya kamu.

akuu harappp hubungann kitaaa terusss sampee akhirrr yaaa sayangggg, ntahh lahh ntahh kenapaaa, dihubungann akuu yangg hariiniii ngerasaaa nyamannnnn bangettt, bisaa bahagiaaa bangettt punyaaa kamuuu sayangggg, makasiii yaa sayangggg.`;

let typewriterStarted = false;

function startTypewriter() {
    if (typewriterStarted) return;
    typewriterStarted = true;

    const element = document.getElementById("typewriter-text");
    let index = 0;
    
    function type() {
        if (index < letterText.length) {
            element.textContent += letterText.charAt(index);
            index++;
            // Calculate a slightly organic speed (slower for newlines/punctuation)
            const char = letterText.charAt(index - 1);
            let speed = 40;
            if (char === '\n') speed = 350;
            else if (char === ',' || char === '.') speed = 200;
            
            setTimeout(type, speed);
        } else {
            // Remove cursor blink border once done typing
            element.style.borderRight = "none";
        }
    }
    
    type();
}

// Auto-play music when landing on yes page
window.addEventListener('DOMContentLoaded', () => {
    // Flag music to be enabled automatically when entering this page
    localStorage.setItem('musicEnabled', 'true');
    
    const startAudio = () => {
        initAudio();
        
        if (audioPlayer) {
            audioPlayer.play().then(() => {
                // Success! Music is playing. Now we can remove listeners.
                isPlaying = true;
                const musicBtn = document.getElementById('musicBtn');
                if (musicBtn) musicBtn.classList.add('playing');
                
                document.removeEventListener('click', startAudio);
                document.removeEventListener('touchstart', startAudio);
                document.removeEventListener('scroll', startAudio);
            }).catch(err => {
                console.log("Autoplay blocked by browser. Waiting for gesture to start music.", err);
            });
        } else {
            // Synth fallback
            if (audioCtx) {
                if (audioCtx.state === 'suspended') {
                    audioCtx.resume();
                }
                if (!isPlaying) {
                    isPlaying = true;
                    const musicBtn = document.getElementById('musicBtn');
                    if (musicBtn) musicBtn.classList.add('playing');
                    nextNoteTime = audioCtx.currentTime + 0.05;
                    currentStepIndex = 0;
                    currentChordIndex = 0;
                    scheduler();
                }
                // Success! Remove listeners.
                document.removeEventListener('click', startAudio);
                document.removeEventListener('touchstart', startAudio);
                document.removeEventListener('scroll', startAudio);
            }
        }
    };

    // Try starting immediately (some browsers allow if navigated via click on previous page)
    startAudio();

    // Fallback: start on first user interaction
    document.addEventListener('click', startAudio);
    document.addEventListener('touchstart', startAudio);
    document.addEventListener('scroll', startAudio);
});
