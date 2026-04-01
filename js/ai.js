// ========================================
// AI Opponent System
// ========================================

const AI = {
    PERSONALITIES: {
        tight_passive: {
            name: 'Rock',
            vpipRange: 0.15,
            pfrRange: 0.08,
            aggressionFactor: 0.3,
            bluffFreq: 0.05,
            foldToRaise: 0.7,
            avatars: ['🪨', '🐢'],
        },
        tight_aggressive: {
            name: 'Shark',
            vpipRange: 0.22,
            pfrRange: 0.18,
            aggressionFactor: 0.8,
            bluffFreq: 0.15,
            foldToRaise: 0.4,
            avatars: ['🦈', '🐍'],
        },
        loose_passive: {
            name: 'Fish',
            vpipRange: 0.45,
            pfrRange: 0.10,
            aggressionFactor: 0.2,
            bluffFreq: 0.08,
            foldToRaise: 0.5,
            avatars: ['🐟', '🐑'],
        },
        loose_aggressive: {
            name: 'Maniac',
            vpipRange: 0.50,
            pfrRange: 0.35,
            aggressionFactor: 0.9,
            bluffFreq: 0.25,
            foldToRaise: 0.2,
            avatars: ['🔥', '🃏'],
        },
        balanced: {
            name: 'Pro',
            vpipRange: 0.28,
            pfrRange: 0.20,
            aggressionFactor: 0.6,
            bluffFreq: 0.12,
            foldToRaise: 0.35,
            avatars: ['🎯', '🧠'],
        }
    },

    AI_NAMES: [
        'Alex', 'Jordan', 'Sam', 'Casey', 'Morgan',
        'Riley', 'Quinn', 'Avery', 'Blake', 'Drew',
        'Kai', 'Reese', 'Sage', 'Phoenix', 'Dakota'
    ],

    createAIPlayer(seatIndex) {
        const types = Object.keys(this.PERSONALITIES);
        const type = types[Math.floor(Math.random() * types.length)];
        const personality = this.PERSONALITIES[type];
        const name = this.AI_NAMES[Math.floor(Math.random() * this.AI_NAMES.length)];
        const avatar = personality.avatars[Math.floor(Math.random() * personality.avatars.length)];

        // Add some randomness to personality traits
        const variance = () => 0.85 + Math.random() * 0.3;

        return {
            id: `ai_${seatIndex}`,
            name: name,
            avatar: avatar,
            isAI: true,
            seatIndex: seatIndex,
            personality: type,
            traits: {
                vpipRange: personality.vpipRange * variance(),
                pfrRange: personality.pfrRange * variance(),
                aggressionFactor: Math.min(1, personality.aggressionFactor * variance()),
                bluffFreq: personality.bluffFreq * variance(),
                foldToRaise: personality.foldToRaise * variance(),
            },
            tiltFactor: 0, // Increases after bad beats
        };
    },

    makeDecision(player, gameState) {
        const { traits, tiltFactor } = player;
        const { holeCards, communityCards, pot, currentBet, playerBet, minRaise,
                phase, numActivePlayers, bigBlind } = gameState;

        // Calculate hand strength
        let handStrength;
        if (communityCards.length === 0) {
            handStrength = Poker.getPreFlopStrength(holeCards[0], holeCards[1]);
        } else {
            handStrength = Poker.estimateHandStrength(holeCards, communityCards, 150);
        }

        // Adjust for tilt
        const adjustedStrength = handStrength + (tiltFactor * 0.1);

        const toCall = currentBet - playerBet;
        const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;

        // Decision logic
        if (toCall === 0) {
            return this.decideFreeAction(player, adjustedStrength, gameState);
        } else {
            return this.decideFacingBet(player, adjustedStrength, gameState, potOdds);
        }
    },

    decideFreeAction(player, strength, gameState) {
        const { traits } = player;
        const { bigBlind, pot, minRaise, playerChips } = gameState;

        // Check or bet?
        const betThreshold = 0.4 - (traits.aggressionFactor * 0.2);

        if (strength > betThreshold) {
            // Consider betting
            if (Math.random() < traits.aggressionFactor) {
                const betSize = this.calculateBetSize(strength, pot, bigBlind, minRaise, playerChips, traits);
                return { action: 'raise', amount: betSize };
            }
        }

        // Sometimes bluff
        if (Math.random() < traits.bluffFreq) {
            const bluffSize = Math.min(
                Math.floor(pot * (0.5 + Math.random() * 0.5)),
                playerChips
            );
            if (bluffSize >= minRaise) {
                return { action: 'raise', amount: bluffSize };
            }
        }

        return { action: 'check' };
    },

    decideFacingBet(player, strength, gameState, potOdds) {
        const { traits } = player;
        const { currentBet, playerBet, pot, bigBlind, minRaise, playerChips, numActivePlayers } = gameState;

        const toCall = currentBet - playerBet;
        const callRatio = toCall / (playerChips + toCall);

        // Strong hand - raise
        if (strength > 0.75) {
            if (Math.random() < traits.aggressionFactor * 0.8) {
                const raiseSize = this.calculateBetSize(strength, pot, bigBlind, minRaise, playerChips, traits);
                return { action: 'raise', amount: raiseSize };
            }
            return { action: 'call' };
        }

        // Decent hand - call or raise
        if (strength > potOdds + 0.05) {
            // Sometimes raise with decent hands (semi-bluff)
            if (strength > 0.55 && Math.random() < traits.aggressionFactor * 0.4) {
                const raiseSize = this.calculateBetSize(strength, pot, bigBlind, minRaise, playerChips, traits);
                return { action: 'raise', amount: raiseSize };
            }
            return { action: 'call' };
        }

        // Marginal hand
        if (strength > potOdds - 0.1) {
            // Loose players call more
            if (Math.random() < (1 - traits.foldToRaise)) {
                return { action: 'call' };
            }
        }

        // Bluff raise sometimes
        if (Math.random() < traits.bluffFreq * 0.5 && playerChips > minRaise) {
            const raiseSize = Math.min(
                Math.floor(pot * (0.6 + Math.random() * 0.8)),
                playerChips
            );
            if (raiseSize >= minRaise) {
                return { action: 'raise', amount: raiseSize };
            }
        }

        // Fold
        return { action: 'fold' };
    },

    calculateBetSize(strength, pot, bigBlind, minRaise, chips, traits) {
        let size;

        if (strength > 0.9) {
            // Very strong - vary between value bet and overbet
            if (Math.random() < 0.3) {
                size = Math.floor(pot * (1.0 + Math.random()));
            } else {
                size = Math.floor(pot * (0.6 + Math.random() * 0.4));
            }
        } else if (strength > 0.7) {
            size = Math.floor(pot * (0.5 + Math.random() * 0.3));
        } else if (strength > 0.5) {
            size = Math.floor(pot * (0.33 + Math.random() * 0.2));
        } else {
            // Bluff sizing
            size = Math.floor(pot * (0.4 + Math.random() * 0.3));
        }

        // Aggressive players bet bigger
        size = Math.floor(size * (0.8 + traits.aggressionFactor * 0.5));

        // Ensure minimum raise
        size = Math.max(size, minRaise);

        // Cap at chips
        size = Math.min(size, chips);

        // Round to neat numbers
        if (size > bigBlind * 10) {
            size = Math.round(size / (bigBlind)) * bigBlind;
        }

        return size;
    },

    // Update tilt after losing a pot
    applyTilt(player, lostAmount, bigBlind) {
        const tiltIncrease = Math.min(0.3, lostAmount / (bigBlind * 50));
        player.tiltFactor = Math.min(1, player.tiltFactor + tiltIncrease);
    },

    // Tilt decays over time
    decayTilt(player) {
        player.tiltFactor = Math.max(0, player.tiltFactor - 0.05);
    }
};
