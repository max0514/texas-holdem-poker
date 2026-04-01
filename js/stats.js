// ========================================
// Statistics Tracking System
// ========================================

const Stats = {
    data: null,

    defaultData() {
        return {
            handsPlayed: 0,
            handsWon: 0,
            totalProfit: 0,
            biggestPot: 0,
            vpipHands: 0,     // Voluntarily put $ in pot
            pfrHands: 0,      // Pre-flop raise
            atsAttempts: 0,   // Attempt to steal
            atsOpportunities: 0,
            threeBetHands: 0,
            threeBetOpportunities: 0,
            cbetHands: 0,
            cbetOpportunities: 0,
            totalBets: 0,
            totalCalls: 0,
            showdownsWon: 0,
            showdownsPlayed: 0,
            tournamentsPlayed: 0,
            tournamentsWon: 0,
            totalChips: 10000,
            sessionHistory: [],
        };
    },

    init() {
        const saved = localStorage.getItem('offsuit_stats');
        if (saved) {
            this.data = { ...this.defaultData(), ...JSON.parse(saved) };
        } else {
            this.data = this.defaultData();
        }
    },

    save() {
        localStorage.setItem('offsuit_stats', JSON.stringify(this.data));
    },

    reset() {
        if (confirm('Are you sure you want to reset all statistics?')) {
            this.data = this.defaultData();
            this.save();
            UI.updateStatsDisplay();
            UI.showToast('Statistics reset');
        }
    },

    recordHand(result) {
        this.data.handsPlayed++;

        if (result.won) {
            this.data.handsWon++;
            this.data.totalProfit += result.profit;
            if (result.potSize > this.data.biggestPot) {
                this.data.biggestPot = result.potSize;
            }
        } else {
            this.data.totalProfit -= result.loss || 0;
        }

        if (result.vpip) this.data.vpipHands++;
        if (result.pfr) this.data.pfrHands++;

        if (result.atsOpportunity) {
            this.data.atsOpportunities++;
            if (result.atsAttempt) this.data.atsAttempts++;
        }

        if (result.threeBetOpportunity) {
            this.data.threeBetOpportunities++;
            if (result.threeBet) this.data.threeBetHands++;
        }

        if (result.cbetOpportunity) {
            this.data.cbetOpportunities++;
            if (result.cbet) this.data.cbetHands++;
        }

        this.data.totalBets += result.bets || 0;
        this.data.totalCalls += result.calls || 0;

        if (result.showdown) {
            this.data.showdownsPlayed++;
            if (result.won) this.data.showdownsWon++;
        }

        this.save();
    },

    recordTournament(won) {
        this.data.tournamentsPlayed++;
        if (won) this.data.tournamentsWon++;
        this.save();
    },

    updateChips(amount) {
        this.data.totalChips = amount;
        this.save();
    },

    getStats() {
        const d = this.data;
        return {
            handsPlayed: d.handsPlayed,
            winRate: d.handsPlayed > 0 ? ((d.handsWon / d.handsPlayed) * 100).toFixed(1) + '%' : '0%',
            totalProfit: d.totalProfit,
            biggestPot: d.biggestPot,
            vpip: d.handsPlayed > 0 ? ((d.vpipHands / d.handsPlayed) * 100).toFixed(1) + '%' : '0%',
            pfr: d.handsPlayed > 0 ? ((d.pfrHands / d.handsPlayed) * 100).toFixed(1) + '%' : '0%',
            ats: d.atsOpportunities > 0 ? ((d.atsAttempts / d.atsOpportunities) * 100).toFixed(1) + '%' : '0%',
            threeBet: d.threeBetOpportunities > 0 ? ((d.threeBetHands / d.threeBetOpportunities) * 100).toFixed(1) + '%' : '0%',
            cbet: d.cbetOpportunities > 0 ? ((d.cbetHands / d.cbetOpportunities) * 100).toFixed(1) + '%' : '0%',
            af: d.totalCalls > 0 ? (d.totalBets / d.totalCalls).toFixed(2) : '0',
            sdw: d.showdownsPlayed > 0 ? ((d.showdownsWon / d.showdownsPlayed) * 100).toFixed(1) + '%' : '0%',
            tournamentsWon: d.tournamentsWon,
        };
    }
};
