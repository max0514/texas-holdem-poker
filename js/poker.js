// ========================================
// Core Poker Engine
// ========================================

const Poker = {
    SUITS: ['♠', '♥', '♦', '♣'],
    SUIT_NAMES: { '♠': 'spades', '♥': 'hearts', '♦': 'diamonds', '♣': 'clubs' },
    RANKS: ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'],
    RANK_VALUES: { '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14 },
    RANK_DISPLAY: { '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9', 'T': '10', 'J': 'J', 'Q': 'Q', 'K': 'K', 'A': 'A' },

    HAND_RANKS: {
        ROYAL_FLUSH: 9,
        STRAIGHT_FLUSH: 8,
        FOUR_OF_A_KIND: 7,
        FULL_HOUSE: 6,
        FLUSH: 5,
        STRAIGHT: 4,
        THREE_OF_A_KIND: 3,
        TWO_PAIR: 2,
        ONE_PAIR: 1,
        HIGH_CARD: 0
    },

    HAND_NAMES: {
        9: 'Royal Flush',
        8: 'Straight Flush',
        7: 'Four of a Kind',
        6: 'Full House',
        5: 'Flush',
        4: 'Straight',
        3: 'Three of a Kind',
        2: 'Two Pair',
        1: 'Pair',
        0: 'High Card'
    },

    createDeck() {
        const deck = [];
        for (const suit of this.SUITS) {
            for (const rank of this.RANKS) {
                deck.push({ rank, suit, value: this.RANK_VALUES[rank] });
            }
        }
        return deck;
    },

    shuffleDeck(deck) {
        const shuffled = [...deck];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    },

    cardToString(card) {
        return `${this.RANK_DISPLAY[card.rank]}${card.suit}`;
    },

    isRed(card) {
        return card.suit === '♥' || card.suit === '♦';
    },

    // Evaluate the best 5-card hand from 7 cards
    evaluateHand(cards) {
        if (cards.length < 5) return { rank: -1, name: 'Incomplete', values: [] };

        const combos = this.getCombinations(cards, 5);
        let bestHand = null;

        for (const combo of combos) {
            const hand = this.evaluate5Cards(combo);
            if (!bestHand || this.compareHands(hand, bestHand) > 0) {
                bestHand = hand;
                bestHand.cards = combo;
            }
        }

        return bestHand;
    },

    evaluate5Cards(cards) {
        const sorted = [...cards].sort((a, b) => b.value - a.value);
        const values = sorted.map(c => c.value);
        const suits = sorted.map(c => c.suit);

        const isFlush = suits.every(s => s === suits[0]);
        const isStraight = this.checkStraight(values);
        const counts = this.getCounts(values);
        const countValues = Object.entries(counts).sort((a, b) => {
            if (b[1] !== a[1]) return b[1] - a[1];
            return parseInt(b[0]) - parseInt(a[0]);
        });

        // Check for ace-low straight
        const isAceLowStraight = values[0] === 14 && values[1] === 5 && values[2] === 4 && values[3] === 3 && values[4] === 2;

        if (isFlush && isStraight && values[0] === 14 && values[1] === 13) {
            return { rank: 9, name: 'Royal Flush', values: values };
        }
        if (isFlush && (isStraight || isAceLowStraight)) {
            const straightValues = isAceLowStraight ? [5, 4, 3, 2, 1] : values;
            return { rank: 8, name: 'Straight Flush', values: straightValues };
        }
        if (countValues[0][1] === 4) {
            return { rank: 7, name: 'Four of a Kind', values: this.orderByCount(countValues) };
        }
        if (countValues[0][1] === 3 && countValues[1][1] === 2) {
            return { rank: 6, name: 'Full House', values: this.orderByCount(countValues) };
        }
        if (isFlush) {
            return { rank: 5, name: 'Flush', values: values };
        }
        if (isStraight || isAceLowStraight) {
            const straightValues = isAceLowStraight ? [5, 4, 3, 2, 1] : values;
            return { rank: 4, name: 'Straight', values: straightValues };
        }
        if (countValues[0][1] === 3) {
            return { rank: 3, name: 'Three of a Kind', values: this.orderByCount(countValues) };
        }
        if (countValues[0][1] === 2 && countValues[1][1] === 2) {
            return { rank: 2, name: 'Two Pair', values: this.orderByCount(countValues) };
        }
        if (countValues[0][1] === 2) {
            return { rank: 1, name: 'Pair', values: this.orderByCount(countValues) };
        }
        return { rank: 0, name: 'High Card', values: values };
    },

    checkStraight(values) {
        for (let i = 0; i < values.length - 1; i++) {
            if (values[i] - values[i + 1] !== 1) return false;
        }
        return true;
    },

    getCounts(values) {
        const counts = {};
        values.forEach(v => { counts[v] = (counts[v] || 0) + 1; });
        return counts;
    },

    orderByCount(countValues) {
        const result = [];
        for (const [val, count] of countValues) {
            for (let i = 0; i < count; i++) {
                result.push(parseInt(val));
            }
        }
        return result;
    },

    getCombinations(arr, k) {
        if (k === 0) return [[]];
        if (arr.length === 0) return [];
        const [first, ...rest] = arr;
        const withFirst = this.getCombinations(rest, k - 1).map(c => [first, ...c]);
        const withoutFirst = this.getCombinations(rest, k);
        return [...withFirst, ...withoutFirst];
    },

    compareHands(a, b) {
        if (a.rank !== b.rank) return a.rank - b.rank;
        for (let i = 0; i < Math.min(a.values.length, b.values.length); i++) {
            if (a.values[i] !== b.values[i]) return a.values[i] - b.values[i];
        }
        return 0;
    },

    // Pre-flop hand strength (Chen formula simplified)
    getPreFlopStrength(card1, card2) {
        const high = Math.max(card1.value, card2.value);
        const low = Math.min(card1.value, card2.value);
        const suited = card1.suit === card2.suit;
        const pair = card1.value === card2.value;
        const gap = high - low;

        let score = 0;

        // High card value
        if (high === 14) score = 10;
        else if (high === 13) score = 8;
        else if (high === 12) score = 7;
        else if (high === 11) score = 6;
        else score = high / 2;

        // Pair bonus
        if (pair) {
            score = Math.max(score * 2, 5);
        }

        // Suited bonus
        if (suited) score += 2;

        // Gap penalty
        if (!pair) {
            if (gap === 1) score += 1;
            else if (gap === 2) score -= 1;
            else if (gap === 3) score -= 2;
            else if (gap === 4) score -= 4;
            else score -= 5;
        }

        // Normalize to 0-1
        return Math.max(0, Math.min(1, score / 20));
    },

    // Estimate hand strength post-flop using Monte Carlo
    estimateHandStrength(holeCards, communityCards, numSimulations = 200) {
        const knownCards = [...holeCards, ...communityCards];
        const remainingDeck = this.createDeck().filter(
            dc => !knownCards.some(kc => kc.rank === dc.rank && kc.suit === dc.suit)
        );

        let wins = 0;
        let ties = 0;

        for (let i = 0; i < numSimulations; i++) {
            const shuffled = this.shuffleDeck(remainingDeck);
            let idx = 0;

            // Fill remaining community cards
            const fullBoard = [...communityCards];
            while (fullBoard.length < 5) {
                fullBoard.push(shuffled[idx++]);
            }

            // Opponent's random hand
            const oppHand = [shuffled[idx++], shuffled[idx++]];

            const myHand = this.evaluateHand([...holeCards, ...fullBoard]);
            const oppBestHand = this.evaluateHand([...oppHand, ...fullBoard]);

            const cmp = this.compareHands(myHand, oppBestHand);
            if (cmp > 0) wins++;
            else if (cmp === 0) ties++;
        }

        return (wins + ties / 2) / numSimulations;
    }
};
