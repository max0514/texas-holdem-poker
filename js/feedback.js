// ========================================
// Feedback & Hand Review System
// ========================================

const Feedback = {
    // Stores all player decisions for the current hand
    currentHandDecisions: [],
    currentHandInfo: null,

    // Reset for new hand
    resetHand() {
        this.currentHandDecisions = [];
        this.currentHandInfo = null;
    },

    // Record a player decision and analyze it
    recordDecision(decisionData) {
        const analysis = GTO.analyzeDecision(decisionData);
        this.currentHandDecisions.push({
            ...decisionData,
            analysis,
        });
        return analysis;
    },

    // Store hand context info
    setHandInfo(info) {
        this.currentHandInfo = info;
    },

    // Show the review overlay
    showReview() {
        const overlay = document.getElementById('review-overlay');
        overlay.classList.remove('hidden');

        // Calculate overall grade
        const analyses = this.currentHandDecisions.map(d => d.analysis);
        const { grade, score } = GTO.gradeHand(analyses);

        // Grade letter
        const gradeLetter = document.getElementById('review-grade-letter');
        gradeLetter.textContent = grade;
        gradeLetter.className = 'grade-letter grade-' + this.gradeClass(grade);

        // Grade score
        document.getElementById('review-grade-score').textContent = `Score: ${score}/100`;

        // Grade summary
        const summaryText = this.getSummaryText(score, analyses);
        document.getElementById('review-grade-summary').textContent = summaryText;

        // Hand info
        const handInfoEl = document.getElementById('review-hand-info');
        if (this.currentHandInfo) {
            const info = this.currentHandInfo;
            handInfoEl.innerHTML = `
                <div class="hand-info-row">
                    <span>Your Hand:</span>
                    <span class="hand-info-cards">${this.renderMiniCards(info.holeCards)}</span>
                </div>
                <div class="hand-info-row">
                    <span>Position:</span>
                    <span class="hand-info-value">${info.position}</span>
                </div>
                ${info.communityCards && info.communityCards.length > 0 ? `
                <div class="hand-info-row">
                    <span>Board:</span>
                    <span class="hand-info-cards">${this.renderMiniCards(info.communityCards)}</span>
                </div>` : ''}
                <div class="hand-info-row">
                    <span>Result:</span>
                    <span class="hand-info-value ${info.won ? 'text-green' : 'text-red'}">${info.won ? '+' + info.profit : '-' + info.loss} chips</span>
                </div>
            `;
        }

        // Decision breakdown
        const decisionsEl = document.getElementById('review-decisions');
        decisionsEl.innerHTML = '';

        if (analyses.length === 0) {
            decisionsEl.innerHTML = '<div class="review-empty">No decisions to review (hand ended before your turn).</div>';
            return;
        }

        analyses.forEach((analysis, i) => {
            const decision = this.currentHandDecisions[i];
            const ratingColor = GTO.ratingColor(analysis.rating);
            const ratingEmoji = GTO.ratingEmoji(analysis.rating);

            const card = document.createElement('div');
            card.className = 'decision-card';
            card.innerHTML = `
                <div class="decision-header">
                    <div class="decision-phase">${analysis.phase}</div>
                    <div class="decision-rating" style="color: ${ratingColor}">
                        <span class="rating-icon">${ratingEmoji}</span>
                        ${analysis.rating.toUpperCase()}
                    </div>
                </div>
                <div class="decision-body">
                    <div class="decision-action-row">
                        <div class="decision-yours">
                            <span class="decision-label">You:</span>
                            <span class="decision-action">${this.formatAction(decision.action, decision.amount)}</span>
                        </div>
                        <div class="decision-arrow">→</div>
                        <div class="decision-gto">
                            <span class="decision-label">GTO:</span>
                            <span class="decision-action">${analysis.gtoAction}</span>
                        </div>
                    </div>
                    ${analysis.equity ? `
                    <div class="decision-stats">
                        <span>Equity: <strong>${analysis.equity}%</strong></span>
                        ${analysis.potOdds && parseFloat(analysis.potOdds) > 0 ? `<span>Pot Odds: <strong>${analysis.potOdds}%</strong></span>` : ''}
                        ${analysis.handName ? `<span>Hand: <strong>${analysis.handName}</strong></span>` : ''}
                    </div>` : ''}
                    ${analysis.tier ? `
                    <div class="decision-stats">
                        <span>Hand: <strong>${analysis.handString}</strong></span>
                        <span>Tier: <strong>${this.tierLabel(analysis.tier)}</strong></span>
                    </div>` : ''}
                    <div class="decision-explanation">${analysis.explanation}</div>
                </div>
            `;
            decisionsEl.appendChild(card);
        });
    },

    hideReview() {
        document.getElementById('review-overlay').classList.add('hidden');
    },

    formatAction(action, amount) {
        if (action === 'fold') return 'Fold';
        if (action === 'check') return 'Check';
        if (action === 'call') return 'Call';
        if (action === 'raise' && amount) return `Raise ${amount.toLocaleString()}`;
        if (action === 'raise') return 'Raise';
        return action;
    },

    tierLabel(tier) {
        switch (tier) {
            case 1: return 'Premium';
            case 2: return 'Strong';
            case 3: return 'Playable';
            case 4: return 'Marginal';
            case 5: return 'Trash';
            default: return 'Unknown';
        }
    },

    gradeClass(grade) {
        if (grade.startsWith('A')) return 'a';
        if (grade.startsWith('B')) return 'b';
        if (grade.startsWith('C')) return 'c';
        if (grade.startsWith('D')) return 'd';
        return 'f';
    },

    getSummaryText(score, analyses) {
        const blunders = analyses.filter(a => a.rating === 'blunder').length;
        const mistakes = analyses.filter(a => a.rating === 'mistake').length;
        const optimal = analyses.filter(a => a.rating === 'optimal').length;

        if (blunders > 0) return `${blunders} blunder${blunders > 1 ? 's' : ''} detected — review the critical errors.`;
        if (mistakes > 0) return `${mistakes} mistake${mistakes > 1 ? 's' : ''} found — there's room to improve.`;
        if (score >= 90) return 'Excellent play! Near-perfect GTO decisions.';
        if (score >= 75) return 'Solid play with minor inaccuracies.';
        if (score >= 50) return 'Decent but several suboptimal decisions.';
        return 'Many questionable decisions — study the analysis below.';
    },

    renderMiniCards(cards) {
        return cards.map(c => {
            const isRed = Poker.isRed(c);
            const display = Poker.RANK_DISPLAY[c.rank];
            return `<span class="mini-card ${isRed ? 'red' : 'black'}">${display}${c.suit}</span>`;
        }).join(' ');
    },

    // Show quick feedback toast after each decision
    showQuickFeedback(analysis) {
        const color = GTO.ratingColor(analysis.rating);
        const emoji = GTO.ratingEmoji(analysis.rating);
        const msg = `${emoji} ${analysis.rating.toUpperCase()} — ${analysis.gtoAction}`;
        UI.showToast(msg, 2500);
    },
};
