// Main entry point for Reversi game
class ReversiGame {
    constructor() {
        this.gameState = null;
        this.rules = null;
        this.ai = null;
        this.ui = null;
        
        this.init();
    }

    init() {
        // Wait for DOM to be ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.start());
        } else {
            this.start();
        }
    }

    start() {
        try {
            // Initialize game components
            this.gameState = new GameState();
            this.rules = new ReversiRules();
            this.ai = new ReversiAI(this.rules);
            this.ui = new ReversiUI(this.gameState, this.rules, this.ai);
            
            // Try to load previous game state
            if (this.gameState.loadGameState()) {
                console.log('Resumed previous game');
                this.ui.updateDisplay();
            }
            
            // Add global keyboard shortcuts
            this.bindGlobalEvents();
            
            console.log('Reversi game initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Reversi game:', error);
            this.showErrorMessage('ゲームの初期化に失敗しました。ページを再読み込みしてください。');
        }
    }

    bindGlobalEvents() {
        // Global keyboard shortcuts (when not focused on the board)
        document.addEventListener('keydown', (event) => {
            // Don't interfere with modal interactions
            if (document.querySelector('.modal:not(.hidden)')) return;
            
            // Don't interfere with board focus
            if (document.activeElement && document.activeElement.closest('#board')) return;
            
            switch (event.key) {
                case 'n':
                case 'N':
                    if (event.ctrlKey) break; // Don't interfere with Ctrl+N (new window)
                    this.ui.startNewGame();
                    event.preventDefault();
                    break;
                    
                case 'u':
                case 'U':
                    this.ui.undoMove();
                    event.preventDefault();
                    break;
                    
                case 'h':
                case 'H':
                case '?':
                    this.ui.showHelp();
                    event.preventDefault();
                    break;
                    
                case 's':
                case 'S':
                    if (event.ctrlKey) break; // Don't interfere with Ctrl+S (save)
                    this.ui.showSettings();
                    event.preventDefault();
                    break;
                    
                case 'Escape':
                    this.ui.hideAllModals();
                    break;
            }
        });

        // Handle visibility change (pause game when tab is hidden)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                // Game is hidden, save state
                this.gameState.saveGameState();
            } else {
                // Game is visible again, update display
                this.ui.updateDisplay();
            }
        });

        // Handle beforeunload (save game state before leaving)
        window.addEventListener('beforeunload', () => {
            this.gameState.saveGameState();
        });

        // Handle window resize for responsive adjustments
        window.addEventListener('resize', this.debounce(() => {
            this.adjustLayoutForScreen();
        }, 250));
    }

    adjustLayoutForScreen() {
        // Adjust board size for different screen sizes
        const board = document.getElementById('board');
        const app = document.getElementById('app');
        const screenWidth = window.innerWidth;
        const screenHeight = window.innerHeight;
        
        if (screenWidth < 500) {
            // Small screens - make board smaller
            board.style.width = '280px';
            board.style.height = '280px';
            app.style.padding = '10px';
        } else if (screenWidth < 700) {
            // Medium screens
            board.style.width = '360px';
            board.style.height = '360px';
            app.style.padding = '15px';
        } else {
            // Large screens - default size
            board.style.width = '400px';
            board.style.height = '400px';
            app.style.padding = '20px';
        }
    }

    showErrorMessage(message) {
        // Create error display
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: #ff6b6b;
            color: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 10000;
            text-align: center;
            font-family: system-ui, sans-serif;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }

    // Utility function for debouncing
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Debug methods for development
    debug() {
        return {
            gameState: this.gameState,
            rules: this.rules,
            ai: this.ai,
            ui: this.ui
        };
    }

    // Get game statistics for analysis
    getStats() {
        if (!this.rules || !this.gameState) return null;
        
        return this.rules.getGameStats(this.gameState);
    }
}

// Initialize the game when script loads
const reversiGame = new ReversiGame();

// Make game accessible globally for debugging
window.reversiGame = reversiGame;

// Export classes for potential external use
window.ReversiGame = ReversiGame;