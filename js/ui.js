// UI Controller for Reversi
class ReversiUI {
    constructor(gameState, rules, ai) {
        this.gameState = gameState;
        this.rules = rules;
        this.ai = ai;
        this.isAnimating = false;
        this.selectedCell = null;
        this.currentFocus = { x: 3, y: 3 }; // Start focus at center
        this.soundManager = new SoundManager();
        
        this.initializeBoard();
        this.bindEvents();
        this.updateDisplay();
        this.initializeSound();
    }

    // Initialize the board UI
    initializeBoard() {
        const board = document.getElementById('board');
        board.innerHTML = '';
        
        // Create 64 cells
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.x = x;
                cell.dataset.y = y;
                cell.setAttribute('role', 'gridcell');
                cell.setAttribute('tabindex', '-1');
                
                // Set accessibility label
                this.updateCellAriaLabel(cell, x, y);
                
                board.appendChild(cell);
            }
        }
        
        this.updateBoardDisplay();
    }

    // Update aria-label for accessibility
    updateCellAriaLabel(cell, x, y) {
        const col = String.fromCharCode(65 + x); // A-H
        const row = y + 1; // 1-8
        const state = this.gameState.board[y][x];
        
        let stateText = 'empty';
        if (state === 1) stateText = 'black stone';
        else if (state === -1) stateText = 'white stone';
        
        const isLegal = this.rules.isLegalMove(this.gameState.board, x, y, this.gameState.turn);
        if (state === 0 && isLegal) stateText = 'legal move';
        
        cell.setAttribute('aria-label', `${col}${row}: ${stateText}`);
    }

    // Initialize sound system
    initializeSound() {
        this.soundManager.initializeOnUserGesture();
        this.updateSoundSettings();
    }

    // Update sound settings based on game state
    updateSoundSettings() {
        this.soundManager.setEnabled(this.gameState.settings.soundEnabled);
    }

    // Bind event listeners
    bindEvents() {
        // Board clicks
        document.getElementById('board').addEventListener('click', this.handleBoardClick.bind(this));
        
        // Keyboard navigation
        document.getElementById('board').addEventListener('keydown', this.handleKeydown.bind(this));
        
        // Button events - add sound effects
        document.getElementById('btnNew').addEventListener('click', (e) => {
            this.soundManager.play('buttonClick');
            this.startNewGame();
        });
        document.getElementById('btnUndo').addEventListener('click', (e) => {
            this.soundManager.play('buttonClick');
            this.undoMove();
        });
        document.getElementById('btnSettings').addEventListener('click', (e) => {
            this.soundManager.play('buttonClick');
            this.showSettings();
        });
        document.getElementById('btnHelp').addEventListener('click', (e) => {
            this.soundManager.play('buttonClick');
            this.showHelp();
        });
        
        // Modal events
        this.bindModalEvents();
        
        // Settings events
        this.bindSettingsEvents();
    }

    // Bind modal events
    bindModalEvents() {
        // Settings modal
        document.getElementById('closeSettings').addEventListener('click', this.hideSettings.bind(this));
        document.getElementById('cancelSettings').addEventListener('click', this.hideSettings.bind(this));
        document.getElementById('saveSettings').addEventListener('click', this.saveSettings.bind(this));
        
        // Help modal
        document.getElementById('closeHelp').addEventListener('click', this.hideHelp.bind(this));
        document.getElementById('btnHelp').addEventListener('click', this.showHelp.bind(this));
        
        // Game end modal
        document.getElementById('newGameFromEnd').addEventListener('click', this.startNewGame.bind(this));
        document.getElementById('closeGameEnd').addEventListener('click', this.hideGameEnd.bind(this));
        
        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideAllModals();
                }
            });
        });
    }

    // Bind settings events
    bindSettingsEvents() {
        const animSpeedSlider = document.getElementById('animSpeed');
        const animSpeedValue = document.getElementById('animSpeedValue');
        
        animSpeedSlider.addEventListener('input', () => {
            animSpeedValue.textContent = animSpeedSlider.value + 'ms';
        });
    }

    // Handle board clicks
    handleBoardClick(event) {
        if (this.isAnimating) return;
        
        const cell = event.target.closest('.cell');
        if (!cell) return;
        
        const x = parseInt(cell.dataset.x);
        const y = parseInt(cell.dataset.y);
        
        this.attemptMove(x, y);
    }

    // Handle keyboard navigation
    handleKeydown(event) {
        if (this.isAnimating) return;
        
        const { x, y } = this.currentFocus;
        let newX = x, newY = y;
        
        switch (event.key) {
            case 'ArrowRight':
                newX = Math.min(7, x + 1);
                break;
            case 'ArrowLeft':
                newX = Math.max(0, x - 1);
                break;
            case 'ArrowDown':
                newY = Math.min(7, y + 1);
                break;
            case 'ArrowUp':
                newY = Math.max(0, y - 1);
                break;
            case 'Enter':
            case ' ':
                this.attemptMove(x, y);
                return;
            case 'u':
            case 'U':
                this.undoMove();
                return;
            case 'n':
            case 'N':
                this.startNewGame();
                return;
            default:
                return;
        }
        
        if (newX !== x || newY !== y) {
            this.setFocus(newX, newY);
            event.preventDefault();
        }
    }

    // Set focus to a specific cell
    setFocus(x, y) {
        // Remove focus from previous cell
        const prevCell = this.getCellElement(this.currentFocus.x, this.currentFocus.y);
        if (prevCell) prevCell.setAttribute('tabindex', '-1');
        
        // Set focus to new cell
        this.currentFocus = { x, y };
        const newCell = this.getCellElement(x, y);
        if (newCell) {
            newCell.setAttribute('tabindex', '0');
            newCell.focus();
        }
    }

    // Get cell element by coordinates
    getCellElement(x, y) {
        return document.querySelector(`[data-x="${x}"][data-y="${y}"]`);
    }

    // Attempt to make a move
    attemptMove(x, y) {
        if (this.gameState.isGameEnded()) return;
        
        const result = this.rules.applyMove(this.gameState, x, y);
        
        if (result.success) {
            this.soundManager.play('move');
            this.playMoveAnimation(result).then(() => {
                this.processTurnChange();
            });
        } else {
            this.soundManager.play('invalid');
            this.showInvalidMoveEffect(x, y);
        }
    }

    // Process turn change after a move
    processTurnChange() {
        const turnResult = this.rules.processTurnChange(this.gameState);
        
        this.updateDisplay();
        
        if (turnResult.type === 'game_end') {
            this.soundManager.play('gameEnd');
            setTimeout(() => this.showGameEnd(turnResult), 500);
        } else if (turnResult.type === 'pass') {
            this.soundManager.play('pass');
            this.showPassMessage(turnResult.player);
            setTimeout(() => this.checkCPUMove(), 1000);
        } else {
            this.checkCPUMove();
        }
    }

    // Check if CPU should make a move
    checkCPUMove() {
        if (this.gameState.gameMode !== 'player' && !this.gameState.isGameEnded()) {
            const isAITurn = (this.gameState.gameMode === 'cpu-easy' || this.gameState.gameMode === 'cpu-normal');
            const isWhiteTurn = this.gameState.turn === -1;
            
            // AI plays as white by default
            if (isAITurn && isWhiteTurn) {
                setTimeout(() => this.makeCPUMove(), 500);
            }
        }
    }

    // Make CPU move
    makeCPUMove() {
        if (this.gameState.isGameEnded()) return;
        
        const difficulty = this.gameState.gameMode.replace('cpu-', '');
        const move = this.ai.getBestMove(this.gameState, difficulty);
        
        if (move) {
            this.attemptMove(move.x, move.y);
        }
    }

    // Play move animation
    async playMoveAnimation(result) {
        this.isAnimating = true;
        
        const { placedAt, captures } = result;
        const animSpeed = this.gameState.settings.animSpeed;
        
        // Animate stone placement
        const placedCell = this.getCellElement(placedAt.x, placedAt.y);
        if (placedCell) {
            const stone = placedCell.querySelector('.stone');
            if (stone) {
                stone.classList.add('placing');
            }
        }
        
        // Animate stone flips
        const flipPromises = captures.map((capture, index) => {
            return new Promise(resolve => {
                const cell = this.getCellElement(capture.x, capture.y);
                if (cell) {
                    const stone = cell.querySelector('.stone');
                    if (stone) {
                        // Play flip sound for each stone with slight delay
                        setTimeout(() => {
                            this.soundManager.play('flip');
                        }, index * 50);
                        
                        stone.classList.add('flipping');
                        setTimeout(() => {
                            stone.classList.remove('flipping');
                            resolve();
                        }, animSpeed);
                    } else {
                        resolve();
                    }
                } else {
                    resolve();
                }
            });
        });
        
        await Promise.all(flipPromises);
        
        // Update display after animations
        this.updateBoardDisplay();
        this.isAnimating = false;
    }

    // Show invalid move effect
    showInvalidMoveEffect(x, y) {
        const cell = this.getCellElement(x, y);
        if (cell) {
            cell.style.background = '#ff6b6b';
            setTimeout(() => {
                cell.style.background = '';
            }, 200);
        }
    }

    // Update the entire display
    updateDisplay() {
        this.updateBoardDisplay();
        this.updateScoreDisplay();
        this.updateTurnDisplay();
        this.updateButtons();
    }

    // Update board display
    updateBoardDisplay() {
        const legalMoves = this.rules.getLegalMoves(this.gameState.board, this.gameState.turn);
        
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                const cell = this.getCellElement(x, y);
                if (!cell) continue;
                
                // Clear existing content and classes
                cell.innerHTML = '';
                cell.classList.remove('legal-move');
                
                const cellValue = this.gameState.board[y][x];
                
                // Add stones
                if (cellValue !== 0) {
                    const stone = document.createElement('div');
                    stone.className = `stone ${cellValue === 1 ? 'black' : 'white'}`;
                    
                    // Mark last move
                    if (this.gameState.lastMove && 
                        this.gameState.lastMove.x === x && 
                        this.gameState.lastMove.y === y) {
                        stone.classList.add('last-move');
                    }
                    
                    cell.appendChild(stone);
                }
                
                // Mark legal moves
                const isLegal = legalMoves.some(move => move.x === x && move.y === y);
                if (isLegal && cellValue === 0) {
                    cell.classList.add('legal-move');
                }
                
                // Update accessibility
                this.updateCellAriaLabel(cell, x, y);
            }
        }
    }

    // Update score display
    updateScoreDisplay() {
        const scoreElement = document.getElementById('score');
        scoreElement.textContent = `●${this.gameState.scores.black} ○${this.gameState.scores.white}`;
    }

    // Update turn display
    updateTurnDisplay() {
        const turnBadge = document.getElementById('turnBadge');
        const currentPlayer = this.gameState.getCurrentPlayerName();
        
        if (this.gameState.isGameEnded()) {
            turnBadge.textContent = 'ゲーム終了';
        } else {
            const symbol = currentPlayer === 'black' ? '●' : '○';
            const name = currentPlayer === 'black' ? '黒' : '白';
            turnBadge.textContent = `${symbol} ${name}の手番`;
        }
    }

    // Update button states
    updateButtons() {
        const undoBtn = document.getElementById('btnUndo');
        undoBtn.disabled = !this.gameState.canUndo();
    }

    // Game controls
    startNewGame() {
        this.hideAllModals();
        this.gameState.initializeGame();
        this.updateDisplay();
        this.setFocus(3, 3); // Reset focus to center
    }

    undoMove() {
        if (this.gameState.undo()) {
            this.updateDisplay();
        }
    }

    // Modal management
    showSettings() {
        this.loadSettingsToUI();
        document.getElementById('modalSettings').classList.remove('hidden');
    }

    hideSettings() {
        document.getElementById('modalSettings').classList.add('hidden');
    }

    showHelp() {
        document.getElementById('modalHelp').classList.remove('hidden');
    }

    hideHelp() {
        document.getElementById('modalHelp').classList.add('hidden');
    }

    showGameEnd(result) {
        const modal = document.getElementById('modalGameEnd');
        const resultDiv = document.getElementById('gameResult');
        const scoreDiv = document.getElementById('finalScore');
        
        let resultText = '';
        if (result.winner === 'black') resultText = '● 黒の勝利!';
        else if (result.winner === 'white') resultText = '○ 白の勝利!';
        else resultText = '引き分け';
        
        resultDiv.textContent = resultText;
        scoreDiv.textContent = `最終スコア: ●${result.finalScores.black} ○${result.finalScores.white}`;
        
        modal.classList.remove('hidden');
    }

    hideGameEnd() {
        document.getElementById('modalGameEnd').classList.add('hidden');
    }

    hideAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.add('hidden');
        });
    }

    // Settings management
    loadSettingsToUI() {
        const settings = this.gameState.settings;
        
        document.getElementById('firstPlayer').value = settings.firstPlayer;
        document.getElementById('gameMode').value = settings.gameMode;
        document.getElementById('soundEnabled').checked = settings.soundEnabled;
        document.getElementById('animSpeed').value = settings.animSpeed;
        document.getElementById('animSpeedValue').textContent = settings.animSpeed + 'ms';
    }

    saveSettings() {
        const newSettings = {
            firstPlayer: document.getElementById('firstPlayer').value,
            gameMode: document.getElementById('gameMode').value,
            soundEnabled: document.getElementById('soundEnabled').checked,
            animSpeed: parseInt(document.getElementById('animSpeed').value)
        };
        
        this.gameState.saveSettings(newSettings);
        this.updateSoundSettings(); // Update sound manager settings
        this.soundManager.play('buttonClick');
        this.hideSettings();
    }

    // Show pass message
    showPassMessage(player) {
        const passInfo = document.getElementById('passInfo');
        const playerName = player === 'black' ? '黒' : '白';
        passInfo.textContent = `${playerName}はパス`;
        passInfo.classList.remove('hidden');
        
        setTimeout(() => {
            passInfo.classList.add('hidden');
        }, 2000);
    }

    // Play sound effect (legacy method - now uses SoundManager)
    playSound(type) {
        this.soundManager.play(type);
    }

    // Debug method
    debugState() {
        console.log('Current game state:', {
            board: this.gameState.board,
            turn: this.gameState.turn,
            scores: this.gameState.scores,
            gameEnded: this.gameState.gameEnded
        });
    }
}

// Export for use in other modules
window.ReversiUI = ReversiUI;