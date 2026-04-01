// ========================================
// GTO Reference Data & Analysis Engine
// ========================================

const GTO = {
    // ========================================
    // Preflop Opening Ranges by Position (6-max)
    // Based on standard GTO charts (percentage of hands to open-raise)
    // Hands represented as: "AA", "AKs", "AKo", etc.
    // s = suited, o = offsuit, no suffix = pair
    // ========================================

    POSITIONS: {
        0: 'BTN',  // seat relative to dealer
        1: 'SB',
        2: 'BB',
        3: 'UTG',
        4: 'MP',
        5: 'CO',
    },

    getPosition(seatIndex, dealerIndex, numPlayers) {
        const offset = (seatIndex - dealerIndex + numPlayers) % numPlayers;
        if (numPlayers === 6) {
            return ['BTN', 'SB', 'BB', 'UTG', 'MP', 'CO'][offset];
        } else if (numPlayers === 4) {
            return ['BTN', 'SB', 'BB', 'UTG'][offset];
        } else {
            return offset === 0 ? 'BTN' : 'BB';
        }
    },

    // Preflop open-raise range by position (simplified GTO ranges)
    // Each hand gets a tier: 1 = premium, 2 = strong, 3 = playable, 4 = marginal, 5 = trash
    OPEN_RAISE_RANGES: {
        UTG: {
            // ~15% of hands
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', 'AQs', 'AQo', 'AJs', 'KQs'],
            tier3: ['88', '77', 'ATs', 'AJo', 'KJs', 'QJs', 'KQo'],
            tier4: ['66', 'A9s', 'ATo', 'KTs', 'QTs', 'JTs'],
        },
        MP: {
            // ~18% of hands
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', 'AQs', 'AQo', 'AJs', 'KQs'],
            tier3: ['88', '77', 'ATs', 'AJo', 'KJs', 'QJs', 'JTs', 'KQo'],
            tier4: ['66', '55', 'A9s', 'A8s', 'ATo', 'KTs', 'QTs', 'K9s', 'T9s'],
        },
        CO: {
            // ~27% of hands
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', '88', 'AQs', 'AQo', 'AJs', 'KQs', 'AKo'],
            tier3: ['77', '66', '55', 'ATs', 'A9s', 'AJo', 'ATo', 'KJs', 'KTs', 'QJs', 'QTs', 'JTs', 'KQo'],
            tier4: ['44', '33', '22', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s', 'K9s', 'K8s', 'Q9s', 'J9s', 'T9s', '98s', 'KJo', 'QJo'],
        },
        BTN: {
            // ~40% of hands
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', '88', '77', 'AQs', 'AQo', 'AJs', 'ATs', 'KQs', 'KJs'],
            tier3: ['66', '55', '44', '33', '22', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'AJo', 'ATo', 'KTs', 'K9s', 'QJs', 'QTs', 'Q9s', 'JTs', 'J9s', 'T9s', '98s', 'KQo', 'KJo'],
            tier4: ['A4s', 'A3s', 'A2s', 'K8s', 'K7s', 'K6s', 'K5s', 'Q8s', 'J8s', 'T8s', '97s', '87s', '86s', '76s', '75s', '65s', '54s', 'A9o', 'A8o', 'KTo', 'QJo', 'QTo', 'JTo'],
        },
        SB: {
            // ~36% of hands (3-bet or fold vs open, limp/raise vs no open)
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', '88', 'AQs', 'AQo', 'AJs', 'KQs'],
            tier3: ['77', '66', '55', '44', 'ATs', 'A9s', 'A8s', 'A5s', 'AJo', 'ATo', 'KJs', 'KTs', 'QJs', 'QTs', 'JTs', 'KQo'],
            tier4: ['33', '22', 'A7s', 'A6s', 'A4s', 'A3s', 'A2s', 'K9s', 'Q9s', 'J9s', 'T9s', '98s', '87s', '76s', 'KJo', 'KTo', 'QJo'],
        },
        BB: {
            // BB defends wide (vs open raise, call with ~40% + 3-bet ~10%)
            tier1: ['AA', 'KK', 'QQ', 'JJ', 'AKs', 'AKo'],
            tier2: ['TT', '99', '88', 'AQs', 'AQo', 'AJs', 'KQs'],
            tier3: ['77', '66', '55', '44', '33', '22', 'ATs', 'A9s', 'A8s', 'A7s', 'A6s', 'A5s', 'A4s', 'A3s', 'A2s', 'AJo', 'ATo', 'A9o', 'KJs', 'KTs', 'K9s', 'K8s', 'QJs', 'QTs', 'Q9s', 'JTs', 'J9s', 'T9s', '98s', '87s', '76s', 'KQo', 'KJo', 'KTo'],
            tier4: ['K7s', 'K6s', 'K5s', 'Q8s', 'Q7s', 'J8s', 'T8s', '97s', '86s', '75s', '65s', '54s', 'A8o', 'A7o', 'A6o', 'A5o', 'A4o', 'QJo', 'QTo', 'JTo', 'J9o', 'T9o'],
        },
    },

    // Convert two hole cards to a hand string like "AKs", "TT", "Q9o"
    cardsToHandString(card1, card2) {
        const r1 = card1.rank;
        const r2 = card2.rank;
        const v1 = Poker.RANK_VALUES[r1];
        const v2 = Poker.RANK_VALUES[r2];
        const suited = card1.suit === card2.suit;

        let high, low;
        if (v1 >= v2) { high = r1; low = r2; }
        else { high = r2; low = r1; }

        // Map T for 10
        const displayRank = (r) => r === 'T' ? 'T' : r;

        if (high === low) {
            return `${displayRank(high)}${displayRank(low)}`;
        }
        return `${displayRank(high)}${displayRank(low)}${suited ? 's' : 'o'}`;
    },

    // Get the tier of a hand for a given position
    getHandTier(handString, position) {
        const range = this.OPEN_RAISE_RANGES[position];
        if (!range) return 5;

        if (range.tier1.includes(handString)) return 1;
        if (range.tier2.includes(handString)) return 2;
        if (range.tier3.includes(handString)) return 3;
        if (range.tier4.includes(handString)) return 4;
        return 5;
    },

    // ========================================
    // Decision Analysis
    // ========================================

    analyzeDecision(decision) {
        const {
            action,          // 'fold', 'check', 'call', 'raise'
            amount,          // raise amount
            phase,           // 'preflop', 'flop', 'turn', 'river'
            holeCards,       // player's hole cards
            communityCards,  // board cards
            pot,             // current pot before action
            toCall,          // amount needed to call
            currentBet,      // current bet to match
            playerChips,     // player's remaining chips
            position,        // 'UTG', 'MP', 'CO', 'BTN', 'SB', 'BB'
            numActivePlayers,// players still in hand
            facingRaise,     // whether facing a raise
            raiseCount,      // number of raises before player
            bigBlind,        // big blind amount
        } = decision;

        if (phase === 'preflop') {
            return this.analyzePreflopDecision(decision);
        } else {
            return this.analyzePostflopDecision(decision);
        }
    },

    analyzePreflopDecision(decision) {
        const { action, holeCards, position, toCall, pot, facingRaise,
                raiseCount, bigBlind, amount, playerChips } = decision;

        const handString = this.cardsToHandString(holeCards[0], holeCards[1]);
        const tier = this.getHandTier(handString, position);
        const handStrength = Poker.getPreFlopStrength(holeCards[0], holeCards[1]);

        const result = {
            phase: 'Pre-Flop',
            handString,
            position,
            action,
            tier,
            rating: '',      // 'optimal', 'good', 'suboptimal', 'mistake', 'blunder'
            explanation: '',
            gtoAction: '',
            evImpact: '',
        };

        // Scenario 1: No raise facing (open opportunity or BB check)
        if (!facingRaise || toCall === 0) {
            if (position === 'BB' && toCall === 0) {
                // BB option
                if (action === 'fold') {
                    // Folding a free play in the BB is always a blunder
                    result.rating = 'blunder';
                    result.gtoAction = 'Check (free play!)';
                    result.explanation = `Never fold in the BB when you can check for free! You're giving up a free flop with ${handString}. This is always -EV.`;
                } else if (action === 'check') {
                    result.rating = 'optimal';
                    result.gtoAction = 'Check (free play)';
                    result.explanation = `Checking in the BB with ${handString} is fine — you see a free flop.`;
                    if (tier <= 2) {
                        result.rating = 'suboptimal';
                        result.gtoAction = 'Raise for value';
                        result.explanation = `${handString} is strong enough to raise for value from the BB. You're missing value by just checking.`;
                    }
                } else if (action === 'raise') {
                    if (tier <= 3) {
                        result.rating = 'optimal';
                        result.gtoAction = 'Raise';
                        result.explanation = `Raising ${handString} from the BB is correct — building the pot with a strong hand.`;
                    } else if (tier === 4) {
                        result.rating = 'good';
                        result.gtoAction = 'Check or Raise';
                        result.explanation = `${handString} is borderline for a raise in the BB. Both checking and raising have merit.`;
                    } else {
                        result.rating = 'suboptimal';
                        result.gtoAction = 'Check';
                        result.explanation = `${handString} is too weak to raise in the BB. GTO prefers checking and seeing a free flop.`;
                    }
                }
            } else {
                // Open raise opportunity
                if (action === 'raise') {
                    if (tier <= 3) {
                        result.rating = 'optimal';
                        result.gtoAction = 'Open Raise';
                        result.explanation = `${handString} is in the standard ${position} opening range. Good raise.`;
                    } else if (tier === 4) {
                        result.rating = 'good';
                        result.gtoAction = 'Raise or Fold';
                        result.explanation = `${handString} is borderline for ${position}. Opening it is slightly loose but acceptable.`;
                    } else {
                        result.rating = 'suboptimal';
                        result.gtoAction = 'Fold';
                        result.explanation = `${handString} is outside the GTO opening range from ${position}. This is a losing open long-term.`;
                    }

                    // Check sizing
                    const raiseSize = amount;
                    const optimalSize = bigBlind * 2.5;
                    if (raiseSize > 0) {
                        if (raiseSize >= bigBlind * 2 && raiseSize <= bigBlind * 3.5) {
                            result.explanation += ` Sizing (${raiseSize}) is standard (2-3.5x BB).`;
                        } else if (raiseSize > bigBlind * 3.5 && raiseSize <= bigBlind * 5) {
                            result.explanation += ` Sizing (${raiseSize}) is slightly large. Standard is 2.5x BB.`;
                        } else if (raiseSize > bigBlind * 5) {
                            result.explanation += ` Sizing (${raiseSize}) is too large — you lose value when called and fold out worse hands.`;
                        }
                    }
                } else if (action === 'call') {
                    // Limping is generally bad in GTO
                    result.rating = 'suboptimal';
                    result.gtoAction = tier <= 4 ? 'Raise' : 'Fold';
                    result.explanation = `Limping (open-calling) is suboptimal in GTO. With ${handString}, you should ${tier <= 4 ? 'raise to build the pot and take initiative' : 'fold — this hand is too weak to play from ' + position}.`;
                } else if (action === 'fold') {
                    if (tier <= 3) {
                        result.rating = 'mistake';
                        result.gtoAction = 'Raise';
                        result.explanation = `Folding ${handString} from ${position} is a clear mistake. This hand is well within the opening range.`;
                    } else if (tier === 4) {
                        result.rating = 'good';
                        result.gtoAction = 'Fold or Raise';
                        result.explanation = `Folding ${handString} from ${position} is acceptable — it's borderline for this position.`;
                    } else {
                        result.rating = 'optimal';
                        result.gtoAction = 'Fold';
                        result.explanation = `Correct fold. ${handString} is outside the profitable opening range from ${position}.`;
                    }
                }
            }
        }
        // Scenario 2: Facing a raise
        else {
            const potOdds = toCall / (pot + toCall);
            const requiredEquity = (potOdds * 100).toFixed(0);

            if (action === 'fold') {
                if (tier <= 2) {
                    result.rating = 'blunder';
                    result.gtoAction = '3-Bet or Call';
                    result.explanation = `Folding ${handString} to a raise is a major error! This is a premium hand that should 3-bet or at minimum call. You need ${requiredEquity}% equity to call and this hand far exceeds that.`;
                } else if (tier === 3) {
                    result.rating = 'suboptimal';
                    result.gtoAction = 'Call';
                    result.explanation = `${handString} has enough equity (>${requiredEquity}% needed) to at least call this raise from ${position}.`;
                } else if (tier === 4) {
                    result.rating = 'good';
                    result.gtoAction = 'Fold or Call';
                    result.explanation = `Folding ${handString} to a raise from ${position} is reasonable. It's borderline — pot odds require ${requiredEquity}% equity.`;
                } else {
                    result.rating = 'optimal';
                    result.gtoAction = 'Fold';
                    result.explanation = `Correct fold. ${handString} doesn't have enough equity to call profitably against a raising range.`;
                }
            } else if (action === 'call') {
                if (tier <= 1) {
                    result.rating = 'suboptimal';
                    result.gtoAction = '3-Bet';
                    result.explanation = `With ${handString}, you should 3-bet for value rather than flat-call. Flat-calling lets too many players see the flop cheaply and gives up initiative.`;
                } else if (tier <= 3) {
                    result.rating = 'optimal';
                    result.gtoAction = 'Call';
                    result.explanation = `Good call. ${handString} has sufficient equity (>${requiredEquity}% needed) and plays well post-flop from ${position}.`;
                } else if (tier === 4) {
                    result.rating = 'good';
                    result.gtoAction = 'Call or Fold';
                    result.explanation = `Calling with ${handString} is borderline. Pot odds require ${requiredEquity}% equity — this hand is close to the threshold.`;
                } else {
                    result.rating = 'mistake';
                    result.gtoAction = 'Fold';
                    result.explanation = `Calling with ${handString} is a mistake. This hand lacks the equity (${requiredEquity}% needed) and playability to profit long-term.`;
                }
            } else if (action === 'raise') {
                // 3-betting
                if (tier <= 1) {
                    result.rating = 'optimal';
                    result.gtoAction = '3-Bet';
                    result.explanation = `Excellent 3-bet. ${handString} is a premium hand that should always re-raise for value.`;
                } else if (tier === 2) {
                    result.rating = 'optimal';
                    result.gtoAction = '3-Bet or Call';
                    result.explanation = `Good 3-bet with ${handString}. This hand plays well as a value 3-bet from ${position}.`;
                } else if (tier === 3) {
                    result.rating = 'good';
                    result.gtoAction = 'Call (sometimes 3-Bet)';
                    result.explanation = `3-betting ${handString} works as a bluff/semi-bluff at the right frequency. GTO mixes calls and 3-bets here.`;
                } else if (tier === 4 && (handStrength > 0.35)) {
                    result.rating = 'good';
                    result.gtoAction = 'Fold (sometimes 3-Bet bluff)';
                    result.explanation = `${handString} can work as an occasional 3-bet bluff (especially with blockers), but don't overdo it.`;
                } else {
                    result.rating = 'mistake';
                    result.gtoAction = 'Fold';
                    result.explanation = `3-betting ${handString} is too loose. This hand lacks equity and blockers to profitably bluff here.`;
                }
            }
        }

        return result;
    },

    analyzePostflopDecision(decision) {
        const { action, holeCards, communityCards, pot, toCall,
                phase, position, amount, playerChips, bigBlind } = decision;

        const allCards = [...holeCards, ...communityCards];
        const handEval = Poker.evaluateHand(allCards);
        const equity = Poker.estimateHandStrength(holeCards, communityCards, 300);
        const potOdds = toCall > 0 ? toCall / (pot + toCall) : 0;

        const phaseName = phase.charAt(0).toUpperCase() + phase.slice(1);

        const result = {
            phase: phaseName,
            handString: `${Poker.cardToString(holeCards[0])} ${Poker.cardToString(holeCards[1])}`,
            handName: handEval.name,
            position,
            action,
            equity: (equity * 100).toFixed(1),
            potOdds: (potOdds * 100).toFixed(1),
            rating: '',
            explanation: '',
            gtoAction: '',
            evImpact: '',
        };

        // Categorize hand strength
        let handCategory;
        if (equity >= 0.75) handCategory = 'monster';
        else if (equity >= 0.60) handCategory = 'strong';
        else if (equity >= 0.45) handCategory = 'decent';
        else if (equity >= 0.30) handCategory = 'marginal';
        else if (equity >= 0.15) handCategory = 'weak';
        else handCategory = 'trash';

        // Check for draws
        const hasFlushDraw = this.checkFlushDraw(holeCards, communityCards);
        const hasStraightDraw = this.checkStraightDraw(holeCards, communityCards);
        const hasDraws = hasFlushDraw || hasStraightDraw;
        const drawText = hasFlushDraw && hasStraightDraw ? ' (flush draw + straight draw)' :
                         hasFlushDraw ? ' (flush draw)' :
                         hasStraightDraw ? ' (straight draw)' : '';

        if (toCall === 0) {
            // Check or bet decision
            if (action === 'check') {
                if (handCategory === 'monster' || handCategory === 'strong') {
                    // Could be a slow-play, but generally should bet for value
                    result.rating = 'suboptimal';
                    result.gtoAction = 'Bet for value';
                    result.explanation = `With ${handEval.name} (${result.equity}% equity), you should bet for value. Checking risks giving free cards and missing value.`;
                } else if (handCategory === 'decent') {
                    result.rating = 'good';
                    result.gtoAction = 'Check or Bet';
                    result.explanation = `Checking with ${handEval.name} (${result.equity}% equity) is fine — this hand works as a check-call or check-raise candidate.`;
                } else if (hasDraws) {
                    result.rating = 'good';
                    result.gtoAction = 'Check or Semi-Bluff';
                    result.explanation = `Checking with ${handEval.name}${drawText} is acceptable. You could also semi-bluff to build the pot and apply pressure.`;
                } else {
                    result.rating = 'optimal';
                    result.gtoAction = 'Check';
                    result.explanation = `Good check. With ${handEval.name} (${result.equity}% equity), there's no value in betting — you'd only get called by better hands.`;
                }
            } else if (action === 'raise') {
                // Betting into the pot
                const betSize = amount;
                const potRatio = betSize / pot;

                if (handCategory === 'monster' || handCategory === 'strong') {
                    result.rating = 'optimal';
                    result.gtoAction = 'Bet for value';
                    result.explanation = `Great value bet with ${handEval.name} (${result.equity}% equity). You're extracting value from weaker hands.`;

                    // Sizing analysis
                    if (potRatio >= 0.25 && potRatio <= 0.85) {
                        result.explanation += ` Sizing (${(potRatio * 100).toFixed(0)}% pot) is solid.`;
                    } else if (potRatio > 0.85) {
                        result.explanation += ` Sizing (${(potRatio * 100).toFixed(0)}% pot) is large — you may fold out hands you want calling.`;
                    } else {
                        result.explanation += ` Sizing (${(potRatio * 100).toFixed(0)}% pot) is small — consider betting larger to build the pot.`;
                    }
                } else if (handCategory === 'decent') {
                    result.rating = 'good';
                    result.gtoAction = 'Bet or Check';
                    result.explanation = `Betting with ${handEval.name} (${result.equity}% equity) is reasonable as a thin value bet or protection bet.`;
                } else if (hasDraws) {
                    result.rating = 'optimal';
                    result.gtoAction = 'Semi-Bluff';
                    result.explanation = `Good semi-bluff with ${handEval.name}${drawText}. You have equity if called and can win the pot immediately.`;
                } else if (handCategory === 'marginal' || handCategory === 'weak') {
                    if (potRatio >= 0.5) {
                        result.rating = 'good';
                        result.gtoAction = 'Bluff (sometimes)';
                        result.explanation = `Bluffing with ${handEval.name} (${result.equity}% equity) can work at the right frequency. GTO does include bluffs here, but don't over-bluff.`;
                    } else {
                        result.rating = 'suboptimal';
                        result.gtoAction = 'Check';
                        result.explanation = `Betting small as a bluff with ${handEval.name} (${result.equity}% equity) gives opponents a good price to call. Either bluff bigger or check.`;
                    }
                } else {
                    result.rating = 'suboptimal';
                    result.gtoAction = 'Check';
                    result.explanation = `Bluffing with ${handEval.name} (${result.equity}% equity) is risky — you have almost no equity if called.`;
                }
            }
        } else {
            // Facing a bet: fold, call, or raise
            const requiredEquity = potOdds;

            if (action === 'fold') {
                if (equity > potOdds + 0.15) {
                    result.rating = 'blunder';
                    result.gtoAction = 'Call or Raise';
                    result.explanation = `Major mistake! You have ${result.equity}% equity but only need ${result.potOdds}% to call. ${handEval.name}${drawText} is far too strong to fold here.`;
                } else if (equity > potOdds + 0.05) {
                    result.rating = 'mistake';
                    result.gtoAction = 'Call';
                    result.explanation = `With ${handEval.name} (${result.equity}% equity vs ${result.potOdds}% needed), you have a profitable call${drawText}. Folding leaves money on the table.`;
                } else if (equity > potOdds - 0.05) {
                    result.rating = 'good';
                    result.gtoAction = 'Fold or Call';
                    result.explanation = `Borderline spot. ${result.equity}% equity vs ${result.potOdds}% pot odds — folding is acceptable, though calling has some merit${drawText}.`;
                } else {
                    result.rating = 'optimal';
                    result.gtoAction = 'Fold';
                    result.explanation = `Correct fold. ${handEval.name} has only ${result.equity}% equity against the likely betting range, needing ${result.potOdds}%.`;
                }
            } else if (action === 'call') {
                if (equity > potOdds + 0.20 && handCategory !== 'trash') {
                    result.rating = 'suboptimal';
                    result.gtoAction = 'Raise';
                    result.explanation = `With ${handEval.name} (${result.equity}% equity), you should raise for value or protection. Just calling under-plays your hand.`;
                } else if (equity > potOdds + 0.05) {
                    result.rating = 'optimal';
                    result.gtoAction = 'Call';
                    result.explanation = `Good call. ${result.equity}% equity exceeds the ${result.potOdds}% pot odds. ${handEval.name}${drawText} is profitable to continue with.`;
                } else if (equity > potOdds - 0.05) {
                    result.rating = 'good';
                    result.gtoAction = 'Call or Fold';
                    result.explanation = `Marginally profitable call. ${result.equity}% equity is close to the ${result.potOdds}% needed${drawText}. Implied odds may justify it.`;
                } else {
                    result.rating = 'mistake';
                    result.gtoAction = 'Fold';
                    result.explanation = `Calling is -EV. ${handEval.name} has only ${result.equity}% equity but needs ${result.potOdds}%. You're losing chips long-term with this call.`;
                }
            } else if (action === 'raise') {
                if (handCategory === 'monster' || handCategory === 'strong') {
                    result.rating = 'optimal';
                    result.gtoAction = 'Raise for value';
                    result.explanation = `Excellent raise! ${handEval.name} (${result.equity}% equity) is strong enough to raise for value and build the pot.`;
                } else if (hasDraws && equity > 0.30) {
                    result.rating = 'optimal';
                    result.gtoAction = 'Semi-Bluff Raise';
                    result.explanation = `Good semi-bluff raise with ${handEval.name}${drawText} (${result.equity}% equity). You can win now or improve on later streets.`;
                } else if (handCategory === 'decent') {
                    result.rating = 'good';
                    result.gtoAction = 'Call (sometimes Raise)';
                    result.explanation = `Raising with ${handEval.name} (${result.equity}% equity) is aggressive. GTO sometimes raises here for protection, but calling is safer.`;
                } else if (equity < potOdds) {
                    result.rating = 'mistake';
                    result.gtoAction = 'Fold';
                    result.explanation = `Raising as a bluff with ${handEval.name} (${result.equity}% equity) is very risky. You don't have enough equity if called.`;
                } else {
                    result.rating = 'suboptimal';
                    result.gtoAction = 'Call';
                    result.explanation = `Raising with ${handEval.name} (${result.equity}% equity) turns your hand into a bluff. Consider just calling to realize your equity.`;
                }
            }
        }

        return result;
    },

    // ========================================
    // Draw Detection
    // ========================================

    checkFlushDraw(holeCards, communityCards) {
        const allCards = [...holeCards, ...communityCards];
        const suitCounts = {};
        allCards.forEach(c => { suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1; });

        // Check if player's cards contribute to the draw
        for (const suit of Object.keys(suitCounts)) {
            if (suitCounts[suit] === 4) {
                const playerSuited = holeCards.some(c => c.suit === suit);
                if (playerSuited) return true;
            }
        }
        return false;
    },

    checkStraightDraw(holeCards, communityCards) {
        const allCards = [...holeCards, ...communityCards];
        const uniqueValues = [...new Set(allCards.map(c => c.value))].sort((a, b) => a - b);

        // Add ace as 1 for wheel draws
        if (uniqueValues.includes(14)) {
            uniqueValues.unshift(1);
        }

        // Check for 4 cards within a 5-card window (open-ended or gutshot)
        for (let i = 0; i <= uniqueValues.length - 4; i++) {
            const window = uniqueValues.slice(i, i + 5);
            if (window.length >= 4) {
                const span = window[window.length - 1] - window[0];
                if (span <= 4) {
                    // Check if player's cards contribute
                    const playerValues = holeCards.map(c => c.value);
                    const windowValues = new Set(window);
                    if (playerValues.some(v => windowValues.has(v) || windowValues.has(v === 14 ? 1 : -1))) {
                        return true;
                    }
                }
            }
        }
        return false;
    },

    // ========================================
    // Overall Hand Grade
    // ========================================

    gradeHand(decisions) {
        if (decisions.length === 0) return { grade: 'N/A', score: 0 };

        const ratingScores = {
            'optimal': 100,
            'good': 75,
            'suboptimal': 40,
            'mistake': 15,
            'blunder': 0,
        };

        let totalScore = 0;
        let count = 0;

        decisions.forEach(d => {
            if (d.rating && ratingScores[d.rating] !== undefined) {
                totalScore += ratingScores[d.rating];
                count++;
            }
        });

        if (count === 0) return { grade: 'N/A', score: 0 };

        const avgScore = totalScore / count;

        let grade;
        if (avgScore >= 90) grade = 'A+';
        else if (avgScore >= 80) grade = 'A';
        else if (avgScore >= 70) grade = 'B+';
        else if (avgScore >= 60) grade = 'B';
        else if (avgScore >= 50) grade = 'C+';
        else if (avgScore >= 40) grade = 'C';
        else if (avgScore >= 25) grade = 'D';
        else grade = 'F';

        return { grade, score: Math.round(avgScore) };
    },

    // Get color for rating
    ratingColor(rating) {
        switch (rating) {
            case 'optimal': return '#34d399';
            case 'good': return '#60a5fa';
            case 'suboptimal': return '#fbbf24';
            case 'mistake': return '#f97316';
            case 'blunder': return '#ef4444';
            default: return '#8892a8';
        }
    },

    ratingEmoji(rating) {
        switch (rating) {
            case 'optimal': return '✓';
            case 'good': return '~';
            case 'suboptimal': return '?';
            case 'mistake': return '✗';
            case 'blunder': return '✗✗';
            default: return '';
        }
    },
};
