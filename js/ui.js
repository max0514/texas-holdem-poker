// ========================================
// UI Rendering System
// ========================================

const UI = {
    currentScreen: 'lobby',
    settings: null,

    init() {
        this.loadSettings();
        Stats.init();
        this.updateLobbyChips();
        this.applyTableColor();
    },

    loadSettings() {
        const saved = localStorage.getItem('offsuit_settings');
        this.settings = saved ? JSON.parse(saved) : {
            speed: 'normal',
            players: '6',
            startingChips: '10000',
            cardBack: 'blue',
            tableColor: 'green',
            sound: true,
            playerName: 'Player',
            avatar: '😎',
        };

        // Apply settings to form elements
        document.querySelectorAll('[id^="setting-"]').forEach(el => {
            const key = el.id.replace('setting-', '').replace(/-([a-z])/g, (_, c) => c.toUpperCase());
            if (el.type === 'checkbox') el.checked = this.settings[key] !== false;
            else if (el.tagName === 'SELECT' || el.tagName === 'INPUT') el.value = this.settings[key] || el.value;
        });

        // Highlight selected avatar
        document.querySelectorAll('.avatar-option').forEach(btn => {
            btn.classList.toggle('selected', btn.textContent === this.settings.avatar);
        });
    },

    // Screen Navigation
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(screenId).classList.add('active');
        this.currentScreen = screenId.replace('-screen', '');
    },

    backToLobby() {
        if (this.currentScreen === 'game' && Game.isActive) {
            if (!confirm('Leave the current game?')) return;
            Game.end();
        }
        this.showScreen('lobby-screen');
        this.updateLobbyChips();
    },

    startCashGame() {
        this.showScreen('game-screen');
        document.getElementById('game-type-label').textContent = 'Cash Game';
        Game.start('cash');
    },

    startTournament() {
        this.showScreen('game-screen');
        document.getElementById('game-type-label').textContent = 'Tournament';
        Game.start('tournament');
    },

    showStats() {
        this.showScreen('stats-screen');
        this.updateStatsDisplay();
    },

    showSettings() {
        this.showScreen('settings-screen');
    },

    updateStatsDisplay() {
        const stats = Stats.getStats();
        document.getElementById('stat-hands').textContent = stats.handsPlayed;
        document.getElementById('stat-winrate').textContent = stats.winRate;
        document.getElementById('stat-profit').textContent = stats.totalProfit >= 0 ? `+${stats.totalProfit.toLocaleString()}` : stats.totalProfit.toLocaleString();
        document.getElementById('stat-biggest').textContent = stats.biggestPot.toLocaleString();
        document.getElementById('stat-vpip').textContent = stats.vpip;
        document.getElementById('stat-pfr').textContent = stats.pfr;
        document.getElementById('stat-ats').textContent = stats.ats;
        document.getElementById('stat-3bet').textContent = stats.threeBet;
        document.getElementById('stat-cbet').textContent = stats.cbet;
        document.getElementById('stat-af').textContent = stats.af;
        document.getElementById('stat-sdw').textContent = stats.sdw;
        document.getElementById('stat-tourneys').textContent = stats.tournamentsWon;
    },

    updateLobbyChips() {
        const chips = Stats.data ? Stats.data.totalChips : 10000;
        document.getElementById('lobby-chips').textContent = chips.toLocaleString();
    },

    // Table rendering
    renderTable(gameState) {
        const { players, communityCards, pot, dealerIndex, phase } = gameState;

        // Update pot
        document.getElementById('pot-display').textContent = `Pot: ${pot.toLocaleString()}`;

        // Update blinds label
        document.getElementById('blinds-label').textContent = `Blinds: ${gameState.smallBlind}/${gameState.bigBlind}`;

        // Render players
        players.forEach((player, i) => {
            this.renderPlayerSeat(player, i, dealerIndex, gameState);
        });

        // Render community cards
        this.renderCommunityCards(communityCards);
    },

    renderPlayerSeat(player, seatIndex, dealerIndex, gameState) {
        const seatEl = document.getElementById(`seat-${seatIndex}`);
        if (!seatEl) return;

        if (!player || player.eliminated) {
            seatEl.classList.add('empty');
            seatEl.classList.remove('active', 'folded', 'current-turn');
            seatEl.querySelector('.player-name').textContent = '';
            seatEl.querySelector('.player-chips').textContent = '';
            seatEl.querySelector('.player-avatar').textContent = '';
            seatEl.querySelector('.player-cards').innerHTML = '';
            seatEl.querySelector('.player-bet').textContent = '';
            seatEl.querySelector('.dealer-chip').classList.add('hidden');
            seatEl.querySelector('.player-action-label').classList.add('hidden');
            return;
        }

        seatEl.classList.remove('empty');
        seatEl.classList.toggle('folded', player.folded);
        seatEl.classList.toggle('current-turn', gameState.currentPlayerIndex === seatIndex && !player.folded);
        seatEl.classList.toggle('all-in', player.isAllIn);

        seatEl.querySelector('.player-avatar').textContent = player.avatar;
        seatEl.querySelector('.player-name').textContent = player.name;
        seatEl.querySelector('.player-chips').textContent = player.chips.toLocaleString();

        // Dealer chip
        const dealerChip = seatEl.querySelector('.dealer-chip');
        dealerChip.classList.toggle('hidden', dealerIndex !== seatIndex);

        // Cards
        const cardsEl = seatEl.querySelector('.player-cards');
        if (player.holeCards && player.holeCards.length === 2) {
            if (!player.isAI || player.showCards) {
                cardsEl.innerHTML = player.holeCards.map(c => this.renderCard(c)).join('');
            } else {
                cardsEl.innerHTML = this.renderCardBack() + this.renderCardBack();
            }
        } else {
            cardsEl.innerHTML = '';
        }

        // Current bet
        const betEl = seatEl.querySelector('.player-bet');
        if (player.currentBet > 0) {
            betEl.textContent = player.currentBet.toLocaleString();
            betEl.classList.add('visible');
        } else {
            betEl.textContent = '';
            betEl.classList.remove('visible');
        }

        // Action label
        const actionLabel = seatEl.querySelector('.player-action-label');
        if (player.lastAction && !player.folded) {
            actionLabel.textContent = player.lastAction;
            actionLabel.classList.remove('hidden');
            actionLabel.className = `player-action-label action-${player.lastAction.toLowerCase().replace(/\s+/g, '-')}`;
        } else if (player.folded) {
            actionLabel.textContent = 'Fold';
            actionLabel.classList.remove('hidden');
            actionLabel.className = 'player-action-label action-fold';
        } else {
            actionLabel.classList.add('hidden');
        }
    },

    renderCard(card, faceDown = false) {
        if (faceDown) return this.renderCardBack();
        const isRed = Poker.isRed(card);
        const display = Poker.RANK_DISPLAY[card.rank];
        return `<div class="card ${isRed ? 'red' : 'black'}">
            <span class="card-rank">${display}</span>
            <span class="card-suit">${card.suit}</span>
        </div>`;
    },

    renderCardBack() {
        const color = this.settings.cardBack || 'blue';
        return `<div class="card card-back ${color}">
            <span class="card-back-design">♠♥♦♣</span>
        </div>`;
    },

    renderCommunityCards(cards) {
        const container = document.getElementById('community-cards');
        const existing = container.children.length;

        // Only update if the number of cards changed
        // This prevents re-triggering flip animations on every render
        const currentCount = container.querySelectorAll('.community-card').length;
        if (currentCount === cards.length && existing === 5) return;

        container.innerHTML = '';

        for (let i = 0; i < 5; i++) {
            if (i < cards.length) {
                const card = cards[i];
                const cardEl = document.createElement('div');
                cardEl.innerHTML = this.renderCard(card);
                const cardDiv = cardEl.firstElementChild;
                cardDiv.classList.add('community-card');
                // Only animate newly dealt cards
                if (i >= currentCount) {
                    cardDiv.style.animationDelay = `${(i - currentCount) * 0.1}s`;
                } else {
                    cardDiv.style.animation = 'none';
                }
                container.appendChild(cardDiv);
            } else {
                const placeholder = document.createElement('div');
                placeholder.className = 'card card-placeholder';
                container.appendChild(placeholder);
            }
        }
    },

    // Action bar
    showActionBar(gameState) {
        const bar = document.getElementById('action-bar');
        bar.classList.remove('hidden');

        const toCall = gameState.currentBet - gameState.humanPlayer.currentBet;
        const canCheck = toCall === 0;
        const canRaise = gameState.humanPlayer.chips > toCall;

        document.getElementById('btn-check').classList.toggle('hidden', !canCheck);
        document.getElementById('btn-call').classList.toggle('hidden', canCheck);
        document.getElementById('btn-raise').classList.toggle('hidden', !canRaise);

        if (!canCheck) {
            const callAmount = Math.min(toCall, gameState.humanPlayer.chips);
            document.getElementById('call-amount').textContent = callAmount.toLocaleString();
            if (callAmount >= gameState.humanPlayer.chips) {
                document.getElementById('btn-call').querySelector('strong').textContent = 'All-In';
            } else {
                document.getElementById('btn-call').querySelector('strong').textContent = 'Call';
            }
        }

        // Setup raise slider
        const slider = document.getElementById('raise-slider');
        const minRaise = gameState.minRaise || gameState.bigBlind;
        const maxRaise = gameState.humanPlayer.chips;
        slider.min = minRaise;
        slider.max = maxRaise;
        slider.value = Math.min(minRaise * 2, maxRaise);
        this.updateRaiseDisplay();

        slider.oninput = () => this.updateRaiseDisplay();
    },

    hideActionBar() {
        document.getElementById('action-bar').classList.add('hidden');
    },

    updateRaiseDisplay() {
        const value = parseInt(document.getElementById('raise-slider').value);
        // Show the total bet (current bet + additional amount)
        const playerBet = Game.state ? Game.state.players[0].currentBet : 0;
        const totalBet = value + playerBet;
        document.getElementById('raise-value').textContent = totalBet.toLocaleString();
        document.getElementById('raise-btn-amount').textContent = totalBet.toLocaleString();
    },

    setRaise(type) {
        const slider = document.getElementById('raise-slider');
        const min = parseInt(slider.min);
        const max = parseInt(slider.max);
        const pot = Game.state ? Game.state.pot : 0;

        switch (type) {
            case 'min': slider.value = min; break;
            case 'half': slider.value = Math.max(min, Math.min(Math.floor(pot / 2), max)); break;
            case 'pot': slider.value = Math.max(min, Math.min(pot, max)); break;
            case 'allin': slider.value = max; break;
        }
        this.updateRaiseDisplay();
    },

    playerAction(action) {
        if (!Game.waitingForPlayer) return;

        let amount = 0;
        if (action === 'raise') {
            amount = parseInt(document.getElementById('raise-slider').value);
        }

        this.hideActionBar();
        Game.handlePlayerAction(action, amount);
    },

    // Win display
    showWinDisplay(message, handName) {
        const display = document.getElementById('win-display');
        document.getElementById('win-message').textContent = message;
        document.getElementById('win-hand').textContent = handName || '';
        display.classList.remove('hidden');
    },

    hideWinDisplay() {
        document.getElementById('win-display').classList.add('hidden');
    },

    // Toast
    showToast(message, duration = 2000) {
        const toast = document.getElementById('toast');
        toast.textContent = message;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), duration);
    },

    // Toggle in-game stats
    toggleGameStats() {
        this.showToast('Stats: ' + Stats.getStats().winRate + ' win rate | ' + Stats.data.handsPlayed + ' hands');
    },

    // Table color
    applyTableColor() {
        const color = this.settings?.tableColor || 'green';
        document.documentElement.setAttribute('data-table-color', color);
    },
};

// Settings handler
const Settings = {
    update(key, value) {
        UI.settings[key] = value;
        localStorage.setItem('offsuit_settings', JSON.stringify(UI.settings));

        if (key === 'tableColor') {
            UI.applyTableColor();
        }
    },

    setAvatar(emoji) {
        UI.settings.avatar = emoji;
        localStorage.setItem('offsuit_settings', JSON.stringify(UI.settings));
        document.querySelectorAll('.avatar-option').forEach(btn => {
            btn.classList.toggle('selected', btn.textContent === emoji);
        });
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    UI.init();
});
