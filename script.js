document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const setupScreen = document.getElementById('setup-screen');
    const raceScreen = document.getElementById('race-screen');
    const resultScreen = document.getElementById('result-screen');

    const startBtn = document.getElementById('start-btn');
    const retryBtn = document.getElementById('retry-btn');

    const inputs = [
        document.getElementById('player1'),
        document.getElementById('player2'),
        document.getElementById('player3')
    ];

    const runners = [
        { el: document.getElementById('runner1'), nameEl: document.querySelector('#runner1 .runner-name'), avatarEl: document.querySelector('#runner1 .runner-avatar') },
        { el: document.getElementById('runner2'), nameEl: document.querySelector('#runner2 .runner-name'), avatarEl: document.querySelector('#runner2 .runner-avatar') },
        { el: document.getElementById('runner3'), nameEl: document.querySelector('#runner3 .runner-name'), avatarEl: document.querySelector('#runner3 .runner-avatar') }
    ];

    const winnerEls = {
        1: document.getElementById('winner-1st'),
        2: document.getElementById('winner-2nd'),
        3: document.getElementById('winner-3rd')
    };

    const statusEl = document.querySelector('.race-status');
    const updatesEl = document.getElementById('race-updates');

    // Game Config
    const FINISH_LINE_PCT = 85;

    let animationFrameId;
    let players = [];
    let isRacing = false;
    let raceTimer = 0;

    // --- Event Listeners ---
    startBtn.addEventListener('click', startRace);
    retryBtn.addEventListener('click', resetGame);

    // --- Functions ---

    function startRace() {
        const names = inputs.map(input => input.value.trim());
        if (names.some(name => name === '')) {
            alert('全員の名前を入力してください！');
            return;
        }

        players = names.map((name, index) => ({
            id: index,
            name: name,
            position: 0,
            baseSpeed: 0.3,
            currentSpeed: 0.3,
            state: 'RUNNING', // RUNNING, FALLEN, BOOST, SLEEP
            stateTimer: 0,
            finished: false,
            rank: null
        }));

        // UI Reset
        players.forEach((p, i) => {
            runners[i].nameEl.textContent = p.name;
            runners[i].el.style.left = '0%';
            runners[i].el.className = 'runner'; // Reset classes
            runners[i].avatarEl.style.transform = '';
        });
        updatesEl.textContent = "";

        switchScreen(setupScreen, raceScreen);
        statusEl.textContent = "Ready...";

        setTimeout(() => updateStatus("3"), 1000);
        setTimeout(() => updateStatus("2"), 2000);
        setTimeout(() => updateStatus("1"), 3000);
        setTimeout(() => {
            updateStatus("GO!!!");
            beginRaceLoop();
        }, 4000);
    }

    function updateStatus(text) {
        statusEl.textContent = text;
        statusEl.style.transform = "scale(1.2)";
        setTimeout(() => statusEl.style.transform = "scale(1)", 200);
    }

    function showPopup(runnerIndex, text, type) {
        const popup = document.createElement('div');
        popup.className = `event-popup event-${type}`;
        popup.textContent = text;
        runners[runnerIndex].el.appendChild(popup);

        // Auto remove handled by CSS animation + timeout specific cleanup if repeated
        setTimeout(() => popup.remove(), 600);
    }

    function beginRaceLoop() {
        isRacing = true;
        let finishedCount = 0;
        raceTimer = 0;

        runners.forEach(r => r.el.classList.add('running'));

        function raceLoop() {
            if (!isRacing) return;
            raceTimer++;

            let allFinished = true;

            players.forEach((p, i) => {
                if (p.finished) return;
                allFinished = false;

                // Handle States
                if (p.state !== 'RUNNING') {
                    p.stateTimer--;
                    if (p.stateTimer <= 0) {
                        // Recover
                        p.state = 'RUNNING';
                        p.currentSpeed = p.baseSpeed;
                        runners[i].el.classList.remove('fallen', 'boost', 'sleeping');
                        runners[i].el.classList.add('running');
                    }
                }

                // Random Events (only if running normal)
                if (p.state === 'RUNNING' && Math.random() < 0.02) { // 2% chance per frame
                    const rand = Math.random();
                    if (rand < 0.4) {
                        // Boost
                        p.state = 'BOOST';
                        p.stateTimer = 60; // 1 sec (assuming 60fps)
                        p.currentSpeed = 0.8;
                        runners[i].el.classList.add('boost');
                        showPopup(i, "BOOST!", "boost");
                        updatesEl.textContent = `${p.name} が急加速！`;
                    } else if (rand < 0.7) {
                        // Fall
                        p.state = 'FALLEN';
                        p.stateTimer = 40;
                        p.currentSpeed = 0;
                        runners[i].el.classList.remove('running');
                        runners[i].el.classList.add('fallen');
                        showPopup(i, "転んだ！", "fall");
                        updatesEl.textContent = `${p.name} が転んでしまった！`;
                    } else {
                        // Sleep/Tire
                        p.state = 'SLEEP';
                        p.stateTimer = 50;
                        p.currentSpeed = 0.05; // Crawl
                        runners[i].el.classList.add('sleeping');
                        showPopup(i, "疲れた...", "sleep");
                        updatesEl.textContent = `${p.name} は疲れている...`;
                    }
                }

                // Move
                p.position += p.currentSpeed;

                // Random micro speed variance
                if (p.state === 'RUNNING') {
                    p.position += (Math.random() - 0.5) * 0.1;
                }

                // Render
                runners[i].el.style.left = `${Math.min(p.position, FINISH_LINE_PCT)}%`;

                // Finish Check
                if (p.position >= FINISH_LINE_PCT) {
                    p.finished = true;
                    finishedCount++;
                    p.rank = finishedCount;
                    runners[i].el.classList.remove('running', 'boost', 'fallen', 'sleeping');
                    showPopup(i, "GOAL!!", "boost");
                }
            });

            if (allFinished) {
                isRacing = false;
                cancelAnimationFrame(animationFrameId);
                setTimeout(showResults, 1000);
            } else {
                animationFrameId = requestAnimationFrame(raceLoop);
            }
        }

        raceLoop();
    }

    function showResults() {
        const sortedPlayers = [...players].sort((a, b) => a.rank - b.rank);

        winnerEls[1].textContent = sortedPlayers[0].name;
        winnerEls[2].textContent = sortedPlayers[1].name;
        winnerEls[3].textContent = sortedPlayers[2].name;

        updateStatus("FINISH!");
        setTimeout(() => {
            switchScreen(raceScreen, resultScreen);
            triggerConfetti();
        }, 1500);
    }

    function resetGame() {
        switchScreen(resultScreen, setupScreen);
    }

    function switchScreen(from, to) {
        from.classList.remove('active');
        from.classList.add('hidden');
        setTimeout(() => {
            to.classList.remove('hidden');
            to.classList.add('active');
        }, 500);
    }

    function triggerConfetti() {
        const colors = ['#e94560', '#ffd700', '#0f3460', '#ffffff'];
        for (let i = 0; i < 100; i++) {
            createConfettiPiece(colors);
        }
    }

    function createConfettiPiece(colors) {
        const confetti = document.createElement('div');
        confetti.style.position = 'absolute';
        confetti.style.width = '10px';
        confetti.style.height = '10px';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.top = '-10px';
        confetti.style.zIndex = '100';

        document.body.appendChild(confetti);

        const animationDuration = Math.random() * 2 + 1;

        confetti.animate([
            { transform: `translate3d(0,0,0) rotateX(0) rotateY(0)` },
            { transform: `translate3d(${Math.random() * 200 - 100}px, 100vh, 0) rotateX(${Math.random() * 360}deg) rotateY(${Math.random() * 360}deg)` }
        ], {
            duration: animationDuration * 1000,
            easing: 'linear',
            fill: 'forwards'
        });

        setTimeout(() => confetti.remove(), animationDuration * 1000);
    }
});
