// Othello/Reversi Game Rules Implementation
class ReversiRules {
    constructor() {
        // Direction vectors for 8 directions (horizontal, vertical, diagonal)
        this.DIRECTIONS = [
            [1, 0],   // right
            [-1, 0],  // left
            [0, 1],   // down
            [0, -1],  // up
            [1, 1],   // down-right
            [1, -1],  // up-right
            [-1, 1],  // down-left
            [-1, -1]  // up-left
        ];
    }

    // Check if coordinates are within the board
    isValidPosition(x, y) {
        return x >= 0 && x < 8 && y >= 0 && y < 8;
    }

    // Get all legal moves for the current player
    getLegalMoves(board, turn) {
        const moves = [];
        
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (board[y][x] !== 0) continue; // Cell must be empty
                
                const captures = this.getCaptures(board, x, y, turn);
                if (captures.length > 0) {
                    moves.push({ x, y, captures });
                }
            }
        }
        
        return moves;
    }

    // Get all stones that would be captured by placing a stone at (x, y)
    getCaptures(board, x, y, turn) {
        const captured = [];
        
        // Check all 8 directions
        for (const [dx, dy] of this.DIRECTIONS) {
            const lineCaptures = this.getCapturesInDirection(board, x, y, turn, dx, dy);
            captured.push(...lineCaptures);
        }
        
        return captured;
    }

    // Get captures in a specific direction
    getCapturesInDirection(board, x, y, turn, dx, dy) {
        const line = [];
        let nx = x + dx;
        let ny = y + dy;
        
        // Collect opponent stones in this direction
        while (this.isValidPosition(nx, ny) && board[ny][nx] === -turn) {
            line.push({ x: nx, y: ny });
            nx += dx;
            ny += dy;
        }
        
        // Check if the line is closed by our stone
        if (this.isValidPosition(nx, ny) && board[ny][nx] === turn && line.length > 0) {
            return line;
        }
        
        return [];
    }

    // Check if a move is legal
    isLegalMove(board, x, y, turn) {
        if (!this.isValidPosition(x, y) || board[y][x] !== 0) {
            return false;
        }
        
        return this.getCaptures(board, x, y, turn).length > 0;
    }

    // Apply a move to the board and return the result
    applyMove(gameState, x, y) {
        const { board, turn } = gameState;
        
        // Validate the move
        if (!this.isLegalMove(board, x, y, turn)) {
            return {
                success: false,
                error: 'Invalid move'
            };
        }
        
        // Get all captures
        const captures = this.getCaptures(board, x, y, turn);
        
        // Save current state for undo
        gameState.pushHistory();
        
        // Place the stone
        board[y][x] = turn;
        
        // Flip captured stones
        for (const capture of captures) {
            board[capture.y][capture.x] = turn;
        }
        
        // Update game state
        gameState.lastMove = { x, y };
        gameState.updateScores();
        
        return {
            success: true,
            captures: captures,
            placedAt: { x, y }
        };
    }

    // Check if the current player has any legal moves
    hasLegalMoves(board, turn) {
        return this.getLegalMoves(board, turn).length > 0;
    }

    // Handle turn switching with pass detection
    processTurnChange(gameState) {
        gameState.switchTurn();
        
        // Check if the new player has legal moves
        if (!this.hasLegalMoves(gameState.board, gameState.turn)) {
            gameState.pass();
            
            // Check if the original player also can't move (game end)
            if (!this.hasLegalMoves(gameState.board, gameState.turn)) {
                gameState.endGame();
                return {
                    type: 'game_end',
                    winner: gameState.getWinner(),
                    finalScores: gameState.scores
                };
            }
            
            return {
                type: 'pass',
                player: gameState.getOpponentPlayerName()
            };
        }
        
        gameState.passCount = 0;
        return {
            type: 'continue',
            player: gameState.getCurrentPlayerName()
        };
    }

    // Get a hint for the current player (best move suggestion)
    getHint(board, turn) {
        const legalMoves = this.getLegalMoves(board, turn);
        
        if (legalMoves.length === 0) return null;
        
        // Simple hinting: prefer corners, then edges, then moves that capture more stones
        const scoredMoves = legalMoves.map(move => ({
            ...move,
            score: this.evaluatePosition(move.x, move.y) + move.captures.length
        }));
        
        // Sort by score descending
        scoredMoves.sort((a, b) => b.score - a.score);
        
        return scoredMoves[0];
    }

    // Evaluate position quality (corners > edges > center)
    evaluatePosition(x, y) {
        // Corner positions are highly valuable
        if ((x === 0 || x === 7) && (y === 0 || y === 7)) {
            return 100;
        }
        
        // Edge positions are good
        if (x === 0 || x === 7 || y === 0 || y === 7) {
            return 10;
        }
        
        // Positions adjacent to corners (X-squares) are dangerous early game
        if ((x === 1 && (y === 0 || y === 1 || y === 6 || y === 7)) ||
            (x === 6 && (y === 0 || y === 1 || y === 6 || y === 7)) ||
            (y === 1 && (x === 0 || x === 1 || x === 6 || x === 7)) ||
            (y === 6 && (x === 0 || x === 1 || x === 6 || x === 7))) {
            return -25;
        }
        
        // Center positions are neutral
        return 0;
    }

    // Calculate stability (stones that cannot be flipped)
    calculateStability(board, turn) {
        let stable = 0;
        
        // Simple stability: corners and stones connected to stable stones
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (board[y][x] === turn) {
                    if (this.isStablePosition(board, x, y, turn)) {
                        stable++;
                    }
                }
            }
        }
        
        return stable;
    }

    // Check if a position is stable (simplified version)
    isStablePosition(board, x, y, turn) {
        // Corners are always stable
        if ((x === 0 || x === 7) && (y === 0 || y === 7)) {
            return true;
        }
        
        // For simplicity, only count corners as stable in this implementation
        // A full implementation would check all directions for unflippable stones
        return false;
    }

    // Get game statistics
    getGameStats(gameState) {
        const legalMoves = this.getLegalMoves(gameState.board, gameState.turn);
        const opponentMoves = this.getLegalMoves(gameState.board, -gameState.turn);
        
        return {
            currentPlayerMoves: legalMoves.length,
            opponentMoves: opponentMoves.length,
            mobility: legalMoves.length - opponentMoves.length,
            emptySquares: this.countEmptySquares(gameState.board),
            gameProgress: (64 - this.countEmptySquares(gameState.board)) / 64
        };
    }

    // Count empty squares on the board
    countEmptySquares(board) {
        let empty = 0;
        for (let y = 0; y < 8; y++) {
            for (let x = 0; x < 8; x++) {
                if (board[y][x] === 0) empty++;
            }
        }
        return empty;
    }

    // Debug: Visualize legal moves
    debugLegalMoves(board, turn) {
        const moves = this.getLegalMoves(board, turn);
        console.log(`Legal moves for ${turn === 1 ? 'black' : 'white'}:`);
        moves.forEach(move => {
            console.log(`  ${String.fromCharCode(97 + move.x)}${move.y + 1}: ${move.captures.length} captures`);
        });
        return moves;
    }
}

// Export for use in other modules
window.ReversiRules = ReversiRules;