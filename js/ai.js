// AI Implementation for Reversi
class ReversiAI {
    constructor(rules) {
        this.rules = rules;
        this.maxThinkTime = 300; // Maximum thinking time in ms
    }

    // Get the best move for the AI
    getBestMove(gameState, difficulty = 'easy') {
        const startTime = Date.now();
        
        switch (difficulty) {
            case 'easy':
                return this.getRandomMove(gameState);
            case 'normal':
                return this.getMinimaxMove(gameState, 2, startTime);
            default:
                return this.getRandomMove(gameState);
        }
    }

    // Easy AI: Random legal move
    getRandomMove(gameState) {
        const legalMoves = this.rules.getLegalMoves(gameState.board, gameState.turn);
        
        if (legalMoves.length === 0) return null;
        
        const randomIndex = Math.floor(Math.random() * legalMoves.length);
        return legalMoves[randomIndex];
    }

    // Normal AI: Minimax with alpha-beta pruning
    getMinimaxMove(gameState, depth, startTime) {
        const legalMoves = this.rules.getLegalMoves(gameState.board, gameState.turn);
        
        if (legalMoves.length === 0) return null;
        if (legalMoves.length === 1) return legalMoves[0];
        
        let bestMove = legalMoves[0];
        let bestScore = -Infinity;
        
        for (const move of legalMoves) {
            // Check if we're running out of time
            if (Date.now() - startTime > this.maxThinkTime) break;
            
            // Create a copy of the game state to test this move
            const testState = this.copyGameState(gameState);
            this.rules.applyMove(testState, move.x, move.y);
            
            // Evaluate this move using minimax
            const score = this.minimax(testState, depth - 1, -Infinity, Infinity, false, startTime);
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        
        return bestMove;
    }

    // Minimax algorithm with alpha-beta pruning
    minimax(gameState, depth, alpha, beta, isMaximizing, startTime) {
        // Time limit check
        if (Date.now() - startTime > this.maxThinkTime) {
            return this.evaluateBoard(gameState);
        }
        
        // Terminal cases
        if (depth === 0 || gameState.isGameEnded()) {
            return this.evaluateBoard(gameState);
        }
        
        const currentTurn = isMaximizing ? gameState.turn : -gameState.turn;
        const legalMoves = this.rules.getLegalMoves(gameState.board, currentTurn);
        
        // If no legal moves, pass and continue
        if (legalMoves.length === 0) {
            const newState = this.copyGameState(gameState);
            newState.pass();
            return this.minimax(newState, depth - 1, alpha, beta, !isMaximizing, startTime);
        }
        
        if (isMaximizing) {
            let maxEval = -Infinity;
            
            for (const move of legalMoves) {
                if (Date.now() - startTime > this.maxThinkTime) break;
                
                const testState = this.copyGameState(gameState);
                testState.turn = currentTurn;
                this.rules.applyMove(testState, move.x, move.y);
                
                const eval_ = this.minimax(testState, depth - 1, alpha, beta, false, startTime);
                maxEval = Math.max(maxEval, eval_);
                alpha = Math.max(alpha, eval_);
                
                if (beta <= alpha) break; // Alpha-beta pruning
            }
            
            return maxEval;
        } else {
            let minEval = Infinity;
            
            for (const move of legalMoves) {
                if (Date.now() - startTime > this.maxThinkTime) break;
                
                const testState = this.copyGameState(gameState);
                testState.turn = currentTurn;
                this.rules.applyMove(testState, move.x, move.y);
                
                const eval_ = this.minimax(testState, depth - 1, alpha, beta, true, startTime);
                minEval = Math.min(minEval, eval_);
                beta = Math.min(beta, eval_);
                
                if (beta <= alpha) break; // Alpha-beta pruning
            }
            
            return minEval;
        }
    }

    // Evaluate the board position
    evaluateBoard(gameState) {
        const aiTurn = gameState.turn;
        const opponentTurn = -aiTurn;
        
        // Game ended - return definitive score
        if (gameState.isGameEnded()) {
            const winner = gameState.getWinner();
            if (winner === (aiTurn === 1 ? 'black' : 'white')) return 10000;
            if (winner === (aiTurn === -1 ? 'black' : 'white')) return -10000;
            return 0; // Draw
        }
        
        let score = 0;
        
        // 1. Coin parity (difference in stone count)
        const aiStones = aiTurn === 1 ? gameState.scores.black : gameState.scores.white;
        const opponentStones = aiTurn === 1 ? gameState.scores.white : gameState.scores.black;
        score += (aiStones - opponentStones) * 10;
        
        // 2. Positional advantage
        score += this.evaluatePositions(gameState.board, aiTurn);
        
        // 3. Mobility (number of legal moves)
        const aiMoves = this.rules.getLegalMoves(gameState.board, aiTurn).length;
        const opponentMoves = this.rules.getLegalMoves(gameState.board, opponentTurn).length;
        score += (aiMoves - opponentMoves) * 20;
        
        // 4. Corner control
        score += this.evaluateCorners(gameState.board, aiTurn) * 100;
        
        // 5. Stability
        score += this.evaluateStability(gameState.board, aiTurn) * 50;
        
        return score;
    }

    // Evaluate positional advantages
    evaluatePositions(board, turn) {
        let score = 0;
        
        const weights = [
            [100, -20,  10,   5,   5,  10, -20, 100],
            [-20, -50,  -2,  -2,  -2,  -2, -50, -20],
            [ 10,  -2,  -1,  -1,  -1,  -1,  -2,  10],
            [  5,  -2,  -1,  -1,  -1,  -1,  -2,   5],
            [  5,  -2,  -1,  -1,  -1,  -1,  -2,   5],
            [ 10,  -2,  -1,  -1,  -1,  -1,  -2,  10],
            [-20, -50,  -2,  -2,  -2,  -2, -50, -20],
            [100, -20,  10,   5,   5,  10, -20, 100]
        ];
        
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (board[y][x] === turn) {
                    score += weights[y][x];
                } else if (board[y][x] === -turn) {
                    score -= weights[y][x];
                }
            }
        }
        
        return score;
    }

    // Evaluate corner control
    evaluateCorners(board, turn) {
        const corners = [[0, 0], [0, 7], [7, 0], [7, 7]];
        let score = 0;
        
        for (const [x, y] of corners) {
            if (board[y][x] === turn) score += 1;
            else if (board[y][x] === -turn) score -= 1;
        }
        
        return score;
    }

    // Evaluate stone stability (simplified)
    evaluateStability(board, turn) {
        let stable = 0;
        
        // Count corner stones as stable
        const corners = [[0, 0], [0, 7], [7, 0], [7, 7]];
        for (const [x, y] of corners) {
            if (board[y][x] === turn) stable += 1;
            else if (board[y][x] === -turn) stable -= 1;
        }
        
        return stable;
    }

    // Create a deep copy of game state for testing moves
    copyGameState(gameState) {
        const copy = new GameState();
        copy.board = gameState.board.map(row => [...row]);
        copy.turn = gameState.turn;
        copy.scores = { ...gameState.scores };
        copy.lastMove = gameState.lastMove ? { ...gameState.lastMove } : null;
        copy.passCount = gameState.passCount;
        copy.gameEnded = gameState.gameEnded;
        copy.gameMode = gameState.gameMode;
        return copy;
    }

    // Get difficulty name for display
    getDifficultyName(difficulty) {
        switch (difficulty) {
            case 'easy': return 'Easy';
            case 'normal': return 'Normal';
            default: return 'Unknown';
        }
    }
}

// Export for use in other modules
window.ReversiAI = ReversiAI;