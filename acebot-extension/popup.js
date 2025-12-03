function formatCardImage(card, facedown=false) {
    // For face down cards: front shows back, back shows actual card
    // For face up cards: front shows actual card, back shows back
    if(facedown) {
        return `<div class="card-container"><div class="card"><div class="card-face card-front"><img src="cards/back.png"></div><div class="card-face card-back"><img src="cards/${card}"></div></div></div>`;
    }
    return `<div class="card-container"><div class="card"><div class="card-face card-front"><img src="cards/${card}"></div><div class="card-face card-back"><img src="cards/back.png"></div></div></div>`;
}

function flipCard(cardElement) {
    if (cardElement) {
        const card = cardElement.querySelector('.card');
        if (card) {
            card.classList.add('flipped');
        }
    }
}

let botData = null;

// Store player's choice
let playerChoice = null;

// Track wins and losses
let stats = {
    wins: 0,
    losses: 0
};

// Game state
let gameInProgress = false;

// Function to deal initial cards (player and board face up, opponent face down)
window.dealInitialCards = async function() {
    console.log("dealInitialCards function called!");
    try {
        console.log("Dealing initial cards...");
        
        // Fetch cards from API
        const response = await fetch("http://127.0.0.1:5000/deal_cards", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({})
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const cardData = await response.json();
        console.log("Cards received:", cardData);
        
        // Store card data
        botData = {
            player_cards: cardData.player_cards,
            opponent_cards: cardData.opponent_cards,
            board_cards: cardData.board_cards,
            win_probability: cardData.win_probability
        };

        const playerContainer = document.getElementById("player-cards");
        const opponentContainer = document.getElementById("opponent-cards");
        const boardContainer = document.getElementById("board-cards");
        
        if (!playerContainer || !opponentContainer || !boardContainer) {
            throw new Error("Card containers not found in DOM");
        }
        
        // Player cards - show face up immediately
        playerContainer.innerHTML = botData.player_cards.map(c => formatCardImage(c, false)).join(" ");
        console.log("Player cards displayed");
        
        // Board cards - show face up immediately  
        boardContainer.innerHTML = botData.board_cards.map(c => formatCardImage(c, false)).join(" ");
        console.log("Board cards displayed");
        
        // Opponent cards - show face down (will flip after user picks)
        opponentContainer.innerHTML = botData.opponent_cards.map(c => formatCardImage(c, true)).join(" ");
        console.log("Opponent cards displayed (face down)");
        
        // Reset game state
        gameInProgress = false;
        playerChoice = null;
        
        // Enable buttons
        document.querySelectorAll("#user-choice button").forEach(b => {
            b.classList.remove("selected");
            b.disabled = false;
        });
        
        // Hide next button and show start button
        const nextBtn = document.getElementById("next-btn");
        if (nextBtn) {
            nextBtn.style.display = "none";
        }
        
        const result = document.getElementById("result");
        if (result) {
            result.innerHTML = "";
            result.style.borderColor = "rgba(255,255,255,0.2)";
            result.style.boxShadow = "0 4px 12px rgba(0,0,0,0.3)";
        }
        
        document.getElementById("bot-move").innerText = "---";
        document.getElementById("win-text").innerText = "0%";
        document.getElementById("win-bar").style.width = "0%";
        
        console.log("Initial cards dealt successfully!");
        
        // Hide start button after cards are dealt
        const startBtnEl = document.getElementById("start-btn");
        if (startBtnEl) {
            startBtnEl.style.display = "none";
        }
        
    } catch(err) {
        console.error("Error dealing initial cards:", err);
        // Show error message to user
        const playerContainer = document.getElementById("player-cards");
        const boardContainer = document.getElementById("board-cards");
        if (playerContainer) {
            playerContainer.innerHTML = `<div style="color: #f44336; text-align: center; padding: 10px; font-size: 12px;">⚠️ Error: Could not connect to server.<br>Make sure the API is running:<br>cd acebot-python && python api.py</div>`;
        }
        if (boardContainer) {
            boardContainer.innerHTML = "";
        }
        
        // Still enable buttons so user can try again
        document.querySelectorAll("#user-choice button").forEach(b => {
            b.disabled = false;
        });
        
        // Re-throw error so promise rejection works
        throw err;
    }
}

// Function to reset game state for next round (make it global)
window.resetGameState = function() {
    // Clear everything first
    document.getElementById("player-cards").innerHTML = "";
    document.getElementById("opponent-cards").innerHTML = "";
    document.getElementById("board-cards").innerHTML = "";
    document.getElementById("result").innerHTML = "";
    document.getElementById("bot-move").innerText = "---";
    document.getElementById("win-text").innerText = "0%";
    document.getElementById("win-bar").style.width = "0%";
    
    // Show start button
    const startBtnEl = document.getElementById("start-btn");
    if (startBtnEl) {
        startBtnEl.style.display = "block";
        startBtnEl.disabled = false;
        startBtnEl.textContent = "Start Game";
    }
    
    // Hide next button
    const nextBtn = document.getElementById("next-btn");
    if (nextBtn) {
        nextBtn.style.display = "none";
    }
    
    // Reset game state
    gameInProgress = false;
    playerChoice = null;
    botData = null;
    
    // Enable buttons
    document.querySelectorAll("#user-choice button").forEach(b => {
        b.classList.remove("selected");
        b.disabled = false;
    });
}

// Setup Start Game button
function setupStartButton() {
    const startBtn = document.getElementById("start-btn");
    if (startBtn) {
        // Remove any existing listeners by cloning
        const newBtn = startBtn.cloneNode(true);
        startBtn.parentNode.replaceChild(newBtn, startBtn);
        
        newBtn.addEventListener("click", async function() {
            console.log("Start button clicked!");
            this.disabled = true;
            this.textContent = "Dealing Cards...";
            
            try {
                if (typeof window.dealInitialCards === 'function') {
                    await window.dealInitialCards();
                } else {
                    throw new Error("dealInitialCards function not found");
                }
            } catch (err) {
                console.error("Error:", err);
                this.disabled = false;
                this.textContent = "Start Game";
                alert("Error: " + err.message + "\n\nMake sure the API server is running:\ncd acebot-python && python api.py");
            }
        });
        console.log("Start button listener attached");
    }
}

// User selects an action
document.addEventListener("DOMContentLoaded", () => {
    // Setup start button
    setupStartButton();
    
    // Setup user choice buttons
    document.querySelectorAll("#user-choice button").forEach(btn => {
        btn.addEventListener("click", async () => {
            console.log("Button clicked:", btn.dataset.action);
            
            if (gameInProgress) {
                console.log("Game already in progress, ignoring click");
                return; // Prevent multiple clicks
            }
            
            if (!botData || !botData.player_cards) {
                console.error("No cards dealt yet!");
                alert("Please wait for cards to be dealt first!");
                return;
            }
            
            const userChoice = btn.dataset.action;
            console.log("User chose:", userChoice);
            
            // Remember player's choice
            playerChoice = userChoice;
            gameInProgress = true;

        // Highlight selection and disable buttons
        document.querySelectorAll("#user-choice button").forEach(b => {
            b.classList.remove("selected");
            b.disabled = true;
        });
        btn.classList.add("selected");

        // Get bot's response for this round (cards are already dealt)
        try {
            // Fetch bot's action for the current cards
            const response = await fetch("http://127.0.0.1:5000/get_move", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ 
                    player_action: userChoice,
                    use_existing_cards: true  // Use already dealt cards
                })
            });
            const botResponse = await response.json();
            
            // Update botData with the response (action, result, etc.)
            botData.action = botResponse.action;
            botData.result = botResponse.result;
            botData.win_probability = botResponse.win_probability;

            // Flip opponent cards with animation
            const opponentContainer = document.getElementById("opponent-cards");
            const opponentCards = opponentContainer.querySelectorAll('.card-container');
            
            setTimeout(() => {
                opponentCards.forEach((cardEl, index) => {
                    setTimeout(() => {
                        // Update to show opponent's actual card
                        const backFace = cardEl.querySelector('.card-back img');
                        if (backFace && botData.opponent_cards[index]) {
                            backFace.src = `cards/${botData.opponent_cards[index]}`;
                        }
                        flipCard(cardEl);
                    }, index * 200);
                });

                // Show bot choice after opponent cards flip
                const totalFlipTime = (opponentCards.length * 200) + 300;
                setTimeout(() => {
                    displayBotInfo(userChoice);
                }, totalFlipTime);
            }, 300);

        } catch(err) {
            console.error("Error getting bot move:", err);
            alert("Error: " + err.message);
            gameInProgress = false;
            document.querySelectorAll("#user-choice button").forEach(b => {
                b.disabled = false;
            });
        }
    });
    });
    
    // Setup Next button
    const nextBtn = document.getElementById("next-btn");
    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            if (window.resetGameState) {
                window.resetGameState();
                // Re-setup start button after reset
                setTimeout(setupStartButton, 100);
            }
        });
    }
});

function updateStats() {
    document.getElementById("wins-count").textContent = stats.wins;
    document.getElementById("losses-count").textContent = stats.losses;
}

function displayBotInfo(userChoice) {
    const moveSpan = document.getElementById("bot-move");
    moveSpan.innerText = botData.action;
    moveSpan.style.color = botData.action === "Raise" ? "#00ff00" : botData.action === "Call" ? "#ffff00" : "#ff4c4c";

    const winBar = document.getElementById("win-bar");
    const winText = document.getElementById("win-text");
    winBar.style.width = botData.win_probability + "%";
    if(botData.win_probability < 30) winBar.style.background = "#ff4c4c";
    else if(botData.win_probability < 70) winBar.style.background = "#ffcd00";
    else winBar.style.background = "#00ff4c";
    winText.innerText = botData.win_probability + "%";

    // Update stats based on result
    if (botData.result === "win") {
        stats.wins++;
    } else if (botData.result === "loss") {
        stats.losses++;
    }
    updateStats();

    // Display result based on comparison
    const result = document.getElementById("result");
    if (!result) {
        console.error("Result element not found");
        return;
    }
    
    // Create visually appealing result display
    const playerChoiceDisplay = `<span style="color: #4fc3f7;">You chose: <strong>${userChoice}</strong></span>`;
    const botChoiceDisplay = `<span style="color: #ff9800;">Bot chose: <strong>${botData.action}</strong></span>`;
    
    // Determine and display result with better styling
    let resultHTML = `<div style="margin-bottom: 8px;">${playerChoiceDisplay} | ${botChoiceDisplay}</div>`;
    
    if (botData.result === "win") {
        resultHTML += `<div style="font-size: 24px; margin: 5px 0;">🎉</div><strong style="color: #4caf50; font-size: 20px;">You Won!</strong>`;
        result.style.borderColor = "#4caf50";
        result.style.boxShadow = "0 0 20px rgba(76, 175, 80, 0.5)";
    } else {
        resultHTML += `<div style="font-size: 24px; margin: 5px 0;">😞</div><strong style="color: #f44336; font-size: 20px;">You Lost</strong>`;
        result.style.borderColor = "#f44336";
        result.style.boxShadow = "0 0 20px rgba(244, 67, 54, 0.5)";
    }
    
    result.innerHTML = resultHTML;
    
    // Show Next button
    const nextBtn = document.getElementById("next-btn");
    if (nextBtn) {
        nextBtn.style.display = "block";
    }
    
    // Hide start button
    const startBtnEl = document.getElementById("start-btn");
    if (startBtnEl) {
        startBtnEl.style.display = "none";
    }
}
