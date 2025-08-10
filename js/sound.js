// Sound Effects Manager for Reversi
class SoundManager {
    constructor() {
        this.sounds = {};
        this.audioContext = null;
        this.enabled = true;
        
        this.initializeAudioContext();
        this.createSounds();
    }

    initializeAudioContext() {
        try {
            // Modern browsers
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported, falling back to HTML5 audio');
            this.audioContext = null;
        }
    }

    // Create sound effects using Web Audio API
    createSounds() {
        if (this.audioContext) {
            this.createWebAudioSounds();
        } else {
            this.createHtmlAudioSounds();
        }
    }

    // Generate sounds using Web Audio API (no external files needed)
    createWebAudioSounds() {
        this.sounds = {
            move: () => this.playTone(800, 0.1, 0.05),      // Stone placement
            flip: () => this.playTone(600, 0.08, 0.03),     // Stone flip
            pass: () => this.playTone(400, 0.2, 0.1),       // Pass turn
            gameEnd: () => this.playChord([523, 659, 784], 0.3, 0.1), // Game end
            invalid: () => this.playTone(200, 0.15, 0.05),  // Invalid move
            buttonClick: () => this.playTone(1000, 0.05, 0.02) // Button click
        };
    }

    // Fallback to simple beep sounds
    createHtmlAudioSounds() {
        this.sounds = {
            move: () => this.playBeep(800, 100),
            flip: () => this.playBeep(600, 80),
            pass: () => this.playBeep(400, 200),
            gameEnd: () => this.playBeep(523, 300),
            invalid: () => this.playBeep(200, 150),
            buttonClick: () => this.playBeep(1000, 50)
        };
    }

    // Play a tone using Web Audio API
    playTone(frequency, duration, volume = 0.1) {
        if (!this.audioContext || !this.enabled) return;

        try {
            // Resume audio context if suspended (required by some browsers)
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }

            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
            oscillator.type = 'sine';

            // Envelope for smooth sound
            gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
            gainNode.gain.linearRampToValueAtTime(volume, this.audioContext.currentTime + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + duration);
        } catch (e) {
            console.warn('Failed to play tone:', e);
        }
    }

    // Play a chord (multiple tones)
    playChord(frequencies, duration, volume = 0.1) {
        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                this.playTone(freq, duration * 0.8, volume * 0.7);
            }, index * 50);
        });
    }

    // Fallback beep using oscillator
    playBeep(frequency, duration) {
        if (!this.enabled) return;

        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = frequency;
            oscillator.type = 'square';
            gainNode.gain.value = 0.1;

            oscillator.start();
            oscillator.stop(audioContext.currentTime + duration / 1000);
        } catch (e) {
            // If all else fails, try the old-school beep
            console.warn('Audio playback failed:', e);
        }
    }

    // Play a specific sound effect
    play(soundName) {
        if (!this.enabled || !this.sounds[soundName]) return;

        try {
            this.sounds[soundName]();
        } catch (e) {
            console.warn(`Failed to play sound: ${soundName}`, e);
        }
    }

    // Enable/disable sound
    setEnabled(enabled) {
        this.enabled = enabled;
    }

    // Get current state
    isEnabled() {
        return this.enabled;
    }

    // Initialize audio context on first user interaction
    initializeOnUserGesture() {
        if (!this.audioContext) return;

        const initAudio = () => {
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume().then(() => {
                    console.log('Audio context resumed');
                }).catch(e => {
                    console.warn('Failed to resume audio context:', e);
                });
            }
            
            // Remove the event listeners after first interaction
            document.removeEventListener('click', initAudio);
            document.removeEventListener('keydown', initAudio);
            document.removeEventListener('touchstart', initAudio);
        };

        // Add listeners for user gestures
        document.addEventListener('click', initAudio);
        document.addEventListener('keydown', initAudio);
        document.addEventListener('touchstart', initAudio);
    }

    // Test all sounds
    testSounds() {
        const soundNames = Object.keys(this.sounds);
        let index = 0;

        const playNext = () => {
            if (index < soundNames.length) {
                console.log(`Playing: ${soundNames[index]}`);
                this.play(soundNames[index]);
                index++;
                setTimeout(playNext, 500);
            }
        };

        playNext();
    }
}

// Export for use in other modules
window.SoundManager = SoundManager;