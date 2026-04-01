// ========================================
// Game Controller
// ========================================

const Game = {
    state: null,
    isActive: false,
    waitingForPlayer: false,
    gameType: 'cash',
    animationSpeed: 600,

    start(type) {
        this.gameType = type;
        this.isActive = true;

        const numPlayers = parseInt(UI.settings.players) || 6;
        const startingChips = parseInt(UI.settings.startingChips) || 10000;

        // Set animation speed
        const speed = UI.settings.speed || 'normal';
        this.animationSpeed = speed === 'fast' ? 300 : speed === 'slow' ? 1000 : 600;

        // Create players
        const players = [];
        for (let i = 0; i < numPlayers; i++) {
            if (i === 0) {
                // Human player always at seat 0 (bottom center)
                players.push({
                    id: 'human',
                    name: UI.settings.playerName || 'Player',
                    avatar: UI.settings.avatar || '😎',
                    isAI: false,
                    seatIndex: 0,
                    chips: startingChips,
                    holeCards: [],
                    currentBet: 0,
                    folded: false,
                    isAllIn: false,
                    eliminated: false,
                    lastAction: null,
                    showCards: true,
                });
            } else {
                const aiPlayer = AI.createAIPlayer(i);
                aiPlayer.chips = startingChips;
                aiPlayer.holeCards = [];
                aiPlayer.currentBet = 0;
                aiPlayer.folded = false;
                aiPlayer.isAllIn = false;
                aiPlayer.eliminated = false;
                aiPlayer.lastAction = null;
                aiPlayer.showCards = false;
                players.push(aiPlayer);
            }
        }

        const smallBlind = type === 'tournament' ? 25 : 50;
        const bigBlind = smallBlind * 2;

        this.state = {
            players: players,
            deck: [],
            communityCards: [],
            pot: 0,
            sidePots: [],
            currentBet: 0,
            minRaise: bigBlind,
            dealerIndex: Math.floor(Math.random() * numPlayers),
            currentPlayerIndex: 0,
            phase: 'idle', // idle, preflop, flop, turn, river, showdown
            smallBlind: smallBlind,
            bigBlind: bigBlind,
            handNumber: 0,
            tournamentLevel: 1,
            // Track stats for current hand
            handStats: this.freshHandStats(),
        };

        this.startNewHand();
    },

    freshHandStats() {
        return {
            vpip: false,
            pfr: false,
            atsOpportunity: false,
            atsAttempt: false,
            threeBetOpportunity: false,
            threeBet: false,
            cbetOpportunity: false,
            cbet: false,
            bets: 0,
            calls: 0,
            showdown: false,
        };
    },

    end() {
        this.isActive = false;
        this.waitingForPlayer = false;
        UI.hideActionBar();
        UI.hideWinDisplay();
    },

    startNewHand() {
        if (!this.isActive) return;

        const s = this.state;
        s.handNumber++;
        s.handStats = this.freshHandStats();

        UI.hideWinDisplay();
        Feedback.resetHand();
        Feedback.hideReview();

        // Remove eliminated players in tournaments
        if (this.gameType === 'tournament') {
            s.players.forEach(p => {
                if (p.chips <= 0) p.eliminated = true;
            });

            const remaining = s.players.filter(p => !p.eliminated);
            if (remaining.length === 1) {
                UI.showWinDisplay(
                    remaining[0].isAI ? `${remaining[0].name} wins the tournament!` : 'You win the tournament!',
                    ''
                );
                if (!remaining[0].isAI) Stats.recordTournament(true);
                else Stats.recordTournament(false);
                this.isActive = false;
                return;
            }

            // Increase blinds every 10 hands
            if (s.handNumber % 10 === 0) {
                s.tournamentLevel++;
                s.smallBlind = 25 * s.tournamentLevel;
                s.bigBlind = s.smallBlind * 2;
                UI.showToast(`Blinds up! ${s.smallBlind}/${s.bigBlind}`);
            }
        }

        // Reset player state for new hand
        s.players.forEach(p => {
            p.holeCards = [];
            p.currentBet = 0;
            p.totalInvested = 0; // Track total chips put into pot across all streets
            p.folded = false;
            p.isAllIn = false;
            p.lastAction = null;
            p.showCards = !p.isAI;
        });

        s.communityCards = [];
        s.pot = 0;
        s.sidePots = [];
        s.currentBet = 0;
        s.minRaise = s.bigBlind;

        // Move dealer
        s.dealerIndex = this.nextActivePlayer(s.dealerIndex);

        // Create and shuffle deck
        s.deck = Poker.shuffleDeck(Poker.createDeck());

        // Post blinds
        const sbIndex = this.nextActivePlayer(s.dealerIndex);
        const bbIndex = this.nextActivePlayer(sbIndex);

        this.postBlind(sbIndex, s.smallBlind);
        this.postBlind(bbIndex, s.bigBlind);
        s.currentBet = s.bigBlind;

        // Deal hole cards
        s.players.forEach(p => {
            if (!p.eliminated) {
                p.holeCards = [s.deck.pop(), s.deck.pop()];
            }
        });

        s.phase = 'preflop';

        // Check steal opportunity
        const humanSeat = 0;
        const activeBefore = this.getActivePlayersBeforeIndex(humanSeat);
        if (activeBefore.length <= 2) {
            s.handStats.atsOpportunity = true;
        }

        // First to act preflop is after BB
        s.currentPlayerIndex = this.nextActivePlayer(bbIndex);

        // Render
        UI.renderTable(s);

        // Decay AI tilt
        s.players.forEach(p => { if (p.isAI) AI.decayTilt(p); });

        // Start action
        setTimeout(() => this.processNextAction(), this.animationSpeed);
    },

    postBlind(playerIndex, amount) {
        const player = this.state.players[playerIndex];
        const blindAmount = Math.min(amount, player.chips);
        player.chips -= blindAmount;
        player.currentBet = blindAmount;
        player.totalInvested += blindAmount;
        this.state.pot += blindAmount;
        if (player.chips === 0) player.isAllIn = true;
    },

    nextActivePlayer(fromIndex) {
        const s = this.state;
        let idx = (fromIndex + 1) % s.players.length;
        let safety = 0;
        while ((s.players[idx].folded || s.players[idx].eliminated || s.players[idx].isAllIn) && safety < s.players.length) {
            idx = (idx + 1) % s.players.length;
            safety++;
        }
        return idx;
    },

    getActivePlayers() {
        return this.state.players.filter(p => !p.folded && !p.eliminated);
    },

    getActivePlayersBeforeIndex(idx) {
        const s = this.state;
        const result = [];
        let i = this.nextActivePlayer(s.dealerIndex);
        while (i !== idx) {
            if (!s.players[i].folded && !s.players[i].eliminated) {
                result.push(s.players[i]);
            }
            i = this.nextActivePlayer(i);
            if (result.length > s.players.length) break;
        }
        return result;
    },

    processNextAction() {
        if (!this.isActive) return;

        const s = this.state;
        const activePlayers = this.getActivePlayers();
        const playersInHand = activePlayers.filter(p => !p.isAllIn);

        // Check if hand is over
        if (activePlayers.length === 1) {
            this.awardPot(activePlayers[0]);
            return;
        }

        // Check if betting is complete
        if (this.isBettingRoundComplete()) {
            this.advancePhase();
            return;
        }

        // If only one player can act (rest are all-in), advance
        if (playersInHand.length <= 1) {
            this.advancePhase();
            return;
        }

        const currentPlayer = s.players[s.currentPlayerIndex];

        if (currentPlayer.folded || currentPlayer.eliminated || currentPlayer.isAllIn) {
            s.currentPlayerIndex = this.nextActivePlayer(s.currentPlayerIndex);
            setTimeout(() => this.processNextAction(), 50);
            return;
        }

        UI.renderTable(s);

        if (currentPlayer.isAI) {
            // AI decision
            setTimeout(() => {
                const decision = AI.makeDecision(currentPlayer, {
                    holeCards: currentPlayer.holeCards,
                    communityCards: s.communityCards,
                    pot: s.pot,
                    currentBet: s.currentBet,
                    playerBet: currentPlayer.currentBet,
                    minRaise: s.minRaise,
                    phase: s.phase,
                    numActivePlayers: activePlayers.length,
                    bigBlind: s.bigBlind,
                    playerChips: currentPlayer.chips,
                });
                this.executeAction(s.currentPlayerIndex, decision.action, decision.amount || 0);
            }, this.animationSpeed + Math.random() * 400);
        } else {
            // Human player
            this.waitingForPlayer = true;
            UI.showActionBar({
                currentBet: s.currentBet,
                humanPlayer: currentPlayer,
                minRaise: Math.max(s.minRaise, s.currentBet + s.bigBlind),
                bigBlind: s.bigBlind,
                pot: s.pot,
            });
        }
    },

    handlePlayerAction(action, amount) {
        if (!this.waitingForPlayer) return;
        this.waitingForPlayer = false;

        const s = this.state;
        const player = s.players[0];
        const toCall = s.currentBet - player.currentBet;

        // Record decision for GTO feedback
        const position = GTO.getPosition(0, s.dealerIndex, s.players.length);
        const facingRaise = s.currentBet > s.bigBlind || (s.phase !== 'preflop' && s.currentBet > 0);
        const analysis = Feedback.recordDecision({
            action,
            amount: action === 'raise' ? amount : 0,
            phase: s.phase,
            holeCards: player.holeCards,
            communityCards: [...s.communityCards],
            pot: s.pot,
            toCall,
            currentBet: s.currentBet,
            playerChips: player.chips,
            position,
            numActivePlayers: this.getActivePlayers().length,
            facingRaise,
            raiseCount: 0,
            bigBlind: s.bigBlind,
        });

        // Show quick feedback toast
        Feedback.showQuickFeedback(analysis);

        // Track stats
        if (s.phase === 'preflop') {
            if (action === 'call' || action === 'raise') {
                s.handStats.vpip = true;
            }
            if (action === 'raise') {
                s.handStats.pfr = true;
                if (s.handStats.atsOpportunity) {
                    s.handStats.atsAttempt = true;
                }
                // Check 3-bet
                if (s.currentBet > s.bigBlind) {
                    s.handStats.threeBetOpportunity = true;
                    s.handStats.threeBet = true;
                }
            }
            if (action === 'call' && s.currentBet > s.bigBlind) {
                s.handStats.threeBetOpportunity = true;
            }
        }

        if (action === 'raise') s.handStats.bets++;
        if (action === 'call') s.handStats.calls++;

        // Track c-bet: betting the flop after being preflop raiser
        if (s.phase === 'flop' && action === 'raise' && s.handStats.cbetOpportunity) {
            s.handStats.cbet = true;
        }

        this.executeAction(0, action, amount);
    },

    executeAction(playerIndex, action, amount) {
        const s = this.state;
        const player = s.players[playerIndex];

        switch (action) {
            case 'fold':
                player.folded = true;
                player.lastAction = 'Fold';
                break;

            case 'check':
                player.lastAction = 'Check';
                break;

            case 'call': {
                const toCall = Math.min(s.currentBet - player.currentBet, player.chips);
                player.chips -= toCall;
                player.currentBet += toCall;
                player.totalInvested += toCall;
                s.pot += toCall;
                player.lastAction = 'Call';
                if (player.chips === 0) {
                    player.isAllIn = true;
                    player.lastAction = 'All-In';
                }
                break;
            }

            case 'raise': {
                // amount = total chips to put in this round (from slider or AI)
                let totalAdd = Math.min(amount, player.chips);

                // If total add equals all chips, it's an all-in
                if (totalAdd >= player.chips) {
                    totalAdd = player.chips;
                }

                player.chips -= totalAdd;
                player.currentBet += totalAdd;
                player.totalInvested += totalAdd;
                s.pot += totalAdd;

                const newBet = player.currentBet;
                if (newBet > s.currentBet) {
                    s.minRaise = newBet - s.currentBet;
                    s.currentBet = newBet;
                }

                if (player.chips === 0) {
                    player.isAllIn = true;
                    player.lastAction = 'All-In';
                } else {
                    player.lastAction = `Raise ${newBet.toLocaleString()}`;
                }

                // Reset action tracking for other players (they need to act again)
                s.players.forEach((p, i) => {
                    if (i !== playerIndex && !p.folded && !p.eliminated && !p.isAllIn) {
                        p._hasActed = false;
                    }
                });
                break;
            }
        }

        player._hasActed = true;
        s.currentPlayerIndex = this.nextActivePlayer(playerIndex);

        UI.renderTable(s);

        setTimeout(() => this.processNextAction(), this.animationSpeed);
    },

    isBettingRoundComplete() {
        const s = this.state;
        const activePlayers = s.players.filter(p => !p.folded && !p.eliminated && !p.isAllIn);

        if (activePlayers.length === 0) return true;

        return activePlayers.every(p => {
            return p._hasActed && p.currentBet === s.currentBet;
        });
    },

    advancePhase() {
        const s = this.state;

        // Reset for new betting round
        s.players.forEach(p => {
            p.currentBet = 0;
            p._hasActed = false;
            p.lastAction = null;
        });
        s.currentBet = 0;
        s.minRaise = s.bigBlind;

        const activePlayers = this.getActivePlayers();
        const allInOrFolded = activePlayers.filter(p => !p.isAllIn).length <= 1;

        switch (s.phase) {
            case 'preflop':
                s.phase = 'flop';
                s.communityCards = [s.deck.pop(), s.deck.pop(), s.deck.pop()];

                // Track c-bet opportunity (if player was pre-flop raiser)
                if (s.handStats.pfr) {
                    s.handStats.cbetOpportunity = true;
                }
                break;
            case 'flop':
                s.phase = 'turn';
                s.communityCards.push(s.deck.pop());
                break;
            case 'turn':
                s.phase = 'river';
                s.communityCards.push(s.deck.pop());
                break;
            case 'river':
                s.phase = 'showdown';
                this.showdown();
                return;
        }

        UI.renderTable(s);

        if (allInOrFolded) {
            // Run out remaining cards automatically
            setTimeout(() => this.advancePhase(), this.animationSpeed);
        } else {
            // Start betting from first active player after dealer
            s.currentPlayerIndex = this.nextActivePlayer(s.dealerIndex);
            setTimeout(() => this.processNextAction(), this.animationSpeed);
        }
    },

    showdown() {
        const s = this.state;
        const activePlayers = this.getActivePlayers();

        s.handStats.showdown = true;

        // Reveal all hands
        activePlayers.forEach(p => { p.showCards = true; });

        // Evaluate hands
        const results = activePlayers.map(p => {
            const allCards = [...p.holeCards, ...s.communityCards];
            const hand = Poker.evaluateHand(allCards);
            return { player: p, hand };
        });

        // Sort by hand strength (best first)
        results.sort((a, b) => Poker.compareHands(b.hand, a.hand));

        // Find winners (could be ties)
        const winners = [results[0]];
        for (let i = 1; i < results.length; i++) {
            if (Poker.compareHands(results[i].hand, results[0].hand) === 0) {
                winners.push(results[i]);
            } else {
                break;
            }
        }

        // Award pot
        const share = Math.floor(s.pot / winners.length);
        winners.forEach(w => {
            w.player.chips += share;
        });

        // Handle remainder
        const remainder = s.pot - (share * winners.length);
        if (remainder > 0) {
            winners[0].player.chips += remainder;
        }

        UI.renderTable(s);

        // Display result
        const winnerNames = winners.map(w => w.player.name).join(' & ');
        const handName = results[0].hand.name;
        const isHumanWinner = winners.some(w => !w.player.isAI);

        const message = isHumanWinner
            ? `You win ${s.pot.toLocaleString()} chips!`
            : `${winnerNames} wins ${s.pot.toLocaleString()} chips`;

        // Record stats
        const humanPlayer = s.players[0];
        Stats.recordHand({
            won: isHumanWinner,
            profit: isHumanWinner ? s.pot - humanPlayer.totalInvested : 0,
            loss: !isHumanWinner ? humanPlayer.totalInvested : 0,
            potSize: s.pot,
            vpip: s.handStats.vpip,
            pfr: s.handStats.pfr,
            atsOpportunity: s.handStats.atsOpportunity,
            atsAttempt: s.handStats.atsAttempt,
            threeBetOpportunity: s.handStats.threeBetOpportunity,
            threeBet: s.handStats.threeBet,
            cbetOpportunity: s.handStats.cbetOpportunity,
            cbet: s.handStats.cbet,
            bets: s.handStats.bets,
            calls: s.handStats.calls,
            showdown: true,
        });

        Stats.updateChips(s.players[0].chips);

        // Apply tilt to losing AI players
        results.forEach(r => {
            if (r.player.isAI && !winners.includes(r)) {
                AI.applyTilt(r.player, r.player.currentBet, s.bigBlind);
            }
        });

        // Set hand info for feedback review
        const position = GTO.getPosition(0, s.dealerIndex, s.players.length);
        Feedback.setHandInfo({
            holeCards: humanPlayer.holeCards,
            communityCards: [...s.communityCards],
            position,
            won: isHumanWinner,
            profit: isHumanWinner ? s.pot - humanPlayer.totalInvested : 0,
            loss: !isHumanWinner ? humanPlayer.totalInvested : 0,
        });

        setTimeout(() => {
            UI.showWinDisplay(message, handName);
        }, this.animationSpeed);
    },

    awardPot(winner) {
        const s = this.state;
        winner.chips += s.pot;

        const isHumanWinner = !winner.isAI;
        const message = isHumanWinner
            ? `You win ${s.pot.toLocaleString()} chips!`
            : `${winner.name} wins ${s.pot.toLocaleString()} chips`;

        // Record stats (no showdown)
        const humanPlayer = s.players[0];
        Stats.recordHand({
            won: isHumanWinner,
            profit: isHumanWinner ? s.pot - humanPlayer.totalInvested : 0,
            loss: !isHumanWinner ? humanPlayer.totalInvested : 0,
            potSize: s.pot,
            vpip: s.handStats.vpip,
            pfr: s.handStats.pfr,
            atsOpportunity: s.handStats.atsOpportunity,
            atsAttempt: s.handStats.atsAttempt,
            threeBetOpportunity: s.handStats.threeBetOpportunity,
            threeBet: s.handStats.threeBet,
            cbetOpportunity: s.handStats.cbetOpportunity,
            cbet: s.handStats.cbet,
            bets: s.handStats.bets,
            calls: s.handStats.calls,
            showdown: false,
        });

        Stats.updateChips(s.players[0].chips);

        // Set hand info for feedback review
        const position = GTO.getPosition(0, s.dealerIndex, s.players.length);
        Feedback.setHandInfo({
            holeCards: humanPlayer.holeCards,
            communityCards: [...s.communityCards],
            position,
            won: isHumanWinner,
            profit: isHumanWinner ? s.pot - humanPlayer.totalInvested : 0,
            loss: !isHumanWinner ? humanPlayer.totalInvested : 0,
        });

        UI.renderTable(s);

        setTimeout(() => {
            UI.showWinDisplay(message, 'Everyone else folded');
        }, this.animationSpeed);
    },

    nextHand() {
        if (!this.isActive) return;

        const s = this.state;

        // Check if human is out of chips in cash game
        if (this.gameType === 'cash' && s.players[0].chips <= 0) {
            s.players[0].chips = parseInt(UI.settings.startingChips) || 10000;
            UI.showToast('Rebuy! Starting fresh.');
        }

        this.startNewHand();
    },
};
