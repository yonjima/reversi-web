// Game State Management
class GameState {
    constructor() {
        this.board = this.createEmptyBoard();
        this.turn = 1; // 1: black, -1: white
        this.history = [];
        this.lastMove = null;
        this.passCount = 0;
        this.gameMode = 'player'; // 'player', 'cpu-easy', 'cpu-normal'
        this.gameEnded = false;
        this.settings = this.loadSettings();
        this.scores = { black: 2, white: 2 };
        
        this.initializeGame();
    }

    createEmptyBoard() {
        return Array(8).fill(null).map(() => Array(8).fill(0));
    }

    initializeGame() {
        // Reset board
        this.board = this.createEmptyBoard();
        
        // Set initial stones (standard Othello setup)
        // d4(3,3), e5(4,4) = black; e4(4,3), d5(3,4) = white
        this.board[3][3] = 1;  // black
        this.board[4][4] = 1;  // black
        this.board[3][4] = -1; // white
        this.board[4][3] = -1; // white
        
        // Set starting player based on settings
        this.turn = this.settings.firstPlayer === 'white' ? -1 : 
                   this.settings.firstPlayer === 'random' ? (Math.random() < 0.5 ? 1 : -1) : 1;
        
        this.history = [];
        this.lastMove = null;
        this.passCount = 0;
        this.gameEnded = false;
        this.gameMode = this.settings.gameMode;
        
        this.updateScores();
        this.saveGameState();
    }

    updateScores() {
        let black = 0, white = 0;
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (this.board[y][x] === 1) black++;
                else if (this.board[y][x] === -1) white++;
            }
        }
        this.scores = { black, white };
    }

    pushHistory() {
        // Deep copy current state for undo functionality
        const historyEntry = {
            board: this.board.map(row => [...row]),
            turn: this.turn,
            lastMove: this.lastMove ? { ...this.lastMove } : null,
            passCount: this.passCount,
            scores: { ...this.scores }
        };
        
        // Limit history size to prevent memory issues
        if (this.history.length >= 50) {
            this.history.shift();
        }
        
        this.history.push(historyEntry);
    }

    canUndo() {
        return this.history.length > 0 && !this.gameEnded;
    }

    undo() {
        if (!this.canUndo()) return false;
        
        const previousState = this.history.pop();
        this.board = previousState.board;
        this.turn = previousState.turn;
        this.lastMove = previousState.lastMove;
        this.passCount = previousState.passCount;
        this.scores = previousState.scores;
        
        this.saveGameState();
        return true;
    }

    isValidPosition(x, y) {
        return x >= 0 && x < 8 && y >= 0 && y < 8;
    }

    getCurrentPlayerName() {
        if (this.turn === 1) return 'black';
        return 'white';
    }

    getOpponentPlayerName() {
        if (this.turn === 1) return 'white';
        return 'black';
    }

    switchTurn() {
        this.turn *= -1;
        this.passCount = 0;
    }

    pass() {
        this.passCount++;
        this.switchTurn();
    }

    isBoardFull() {
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (this.board[y][x] === 0) return false;
            }
        }
        return true;
    }

    isGameEnded() {
        return this.gameEnded || this.passCount >= 2 || this.isBoardFull();
    }

    endGame() {
        this.gameEnded = true;
        this.saveGameState();
    }

    getWinner() {
        if (this.scores.black > this.scores.white) return 'black';
        if (this.scores.white > this.scores.black) return 'white';
        return 'draw';
    }

    // Settings management
    loadSettings() {
        const defaultSettings = {
            firstPlayer: 'black',
            gameMode: 'player',
            soundEnabled: true,
            animSpeed: 200
        };

        try {
            const saved = localStorage.getItem('reversi.settings');
            return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings;
        } catch (e) {
            console.warn('Failed to load settings:', e);
            return defaultSettings;
        }
    }

    saveSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        try {
            localStorage.setItem('reversi.settings', JSON.stringify(this.settings));
        } catch (e) {
            console.warn('Failed to save settings:', e);
        }
    }

    // Game state persistence
    saveGameState() {
        const gameData = {
            board: this.board,
            turn: this.turn,
            lastMove: this.lastMove,
            scores: this.scores,
            gameMode: this.gameMode,
            gameEnded: this.gameEnded,
            timestamp: Date.now()
        };

        try {
            localStorage.setItem('reversi.lastGame', JSON.stringify(gameData));
        } catch (e) {
            console.warn('Failed to save game state:', e);
        }
    }

    loadGameState() {
        try {
            const saved = localStorage.getItem('reversi.lastGame');
            if (!saved) return false;

            const gameData = JSON.parse(saved);
            
            // Only load if the save is recent (within 24 hours)
            if (Date.now() - gameData.timestamp > 24 * 60 * 60 * 1000) {
                return false;
            }

            this.board = gameData.board;
            this.turn = gameData.turn;
            this.lastMove = gameData.lastMove;
            this.scores = gameData.scores;
            this.gameMode = gameData.gameMode;
            this.gameEnded = gameData.gameEnded;

            return true;
        } catch (e) {
            console.warn('Failed to load game state:', e);
            return false;
        }
    }

    // Debug helpers
    printBoard() {
        console.log('Current board state:');
        const symbols = { '-1': '○', '0': '·', '1': '●' };
        for (let y = 0; y < 8; y++) {
            console.log(this.board[y].map(cell => symbols[cell]).join(' '));
        }
        console.log(`Turn: ${this.getCurrentPlayerName()}, Scores: ●${this.scores.black} ○${this.scores.white}`);
    }
}

// Export for use in other modules
window.GameState = GameState;