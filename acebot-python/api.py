from flask import Flask, jsonify, request
from flask_cors import CORS
import random

app = Flask(__name__)
# Allow CORS from Chrome extensions
CORS(app, resources={
    r"/*": {
        "origins": "*",
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    }
})

SUITS = ["h", "d", "c", "s"]
RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "T", "J", "Q", "K", "A"]

# Store game state
game_state = {
    "player_cards": None,
    "opponent_cards": None,
    "board_cards": None
}


def random_card():
    return random.choice(RANKS) + random.choice(SUITS) + ".png"


def get_action_value(action):
    """Get numeric value for action comparison (higher is better)"""
    action_values = {"Fold": 1, "Call": 2, "Raise": 3}
    return action_values.get(action, 0)


def determine_winner(player_action, bot_action):
    """Determine win/loss based on actions
    Win: Same action OR player picks better action
    Loss: Bot picks better action
    Action hierarchy: Raise (3) > Call (2) > Fold (1)
    """
    player_value = get_action_value(player_action)
    bot_value = get_action_value(bot_action)

    if player_value == bot_value:
        return "win"  # Same action = win
    elif player_value > bot_value:
        return "win"  # Player picked better action = win
    else:
        return "loss"  # Bot picked better action = loss


@app.route('/deal_cards', methods=['POST'])
def deal_cards():
    """Deal initial cards (player and board visible, opponent hidden)"""
    # Deal new cards
    player_cards = [random_card(), random_card()]
    opponent_cards = [random_card(), random_card()]
    board_cards = [random_card(), random_card(), random_card()]

    # Store game state
    game_state["player_cards"] = player_cards
    game_state["opponent_cards"] = opponent_cards
    game_state["board_cards"] = board_cards

    win_probability = round(random.uniform(10, 90), 1)

    return jsonify({
        "player_cards": player_cards,
        "opponent_cards": opponent_cards,
        "board_cards": board_cards,
        "win_probability": win_probability
    })


@app.route('/get_move', methods=['POST'])
def get_move():
    data = request.get_json()
    player_action = data.get('player_action', 'Call')  # Get player's choice
    use_existing = data.get('use_existing_cards', False)

    # Use existing cards if available, otherwise deal new ones
    if use_existing and game_state["player_cards"]:
        player_cards = game_state["player_cards"]
        opponent_cards = game_state["opponent_cards"]
        board_cards = game_state["board_cards"]
        win_probability = round(random.uniform(
            10, 90), 1)  # Recalculate for display
    else:
        # Deal new cards
        player_cards = [random_card(), random_card()]
        opponent_cards = [random_card(), random_card()]
        board_cards = [random_card(), random_card(), random_card()]

        # Store game state
        game_state["player_cards"] = player_cards
        game_state["opponent_cards"] = opponent_cards
        game_state["board_cards"] = board_cards
        win_probability = round(random.uniform(10, 90), 1)

    bot_action = random.choice(["Fold", "Call", "Raise"])

    # Determine win/loss based on actions
    result = determine_winner(player_action, bot_action)

    return jsonify({
        "player_cards": player_cards,
        "opponent_cards": opponent_cards,
        "board_cards": board_cards,
        "win_probability": win_probability,
        "action": bot_action,
        "player_action": player_action,
        "result": result  # "win" or "loss"
    })


if __name__ == "__main__":
    app.run(debug=True)
