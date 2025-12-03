import random
import numpy as np
from treys import Card, Evaluator, Deck

class AceBotCFR:
    def __init__(self, simulations=500):
        self.actions = ["Fold", "Call", "Raise"]
        self.strategy = np.array([1/3, 1/3, 1/3])
        self.regret_sum = np.zeros(len(self.actions))
        self.simulations = simulations
        self.evaluator = Evaluator()

    def deal_hand(self):
        # Create and shuffle deck
        deck = Deck()
        self.player_cards = [deck.draw(1)[0], deck.draw(1)[0]]
        self.opponent_cards = [deck.draw(1)[0], deck.draw(1)[0]]
        self.board_cards = [deck.draw(1)[0] for _ in range(3)]  # flop

    def evaluate_winner(self):
        # Return 1 if player wins, -1 if loses, 0 tie
        player_score = self.evaluator.evaluate(self.player_cards, self.board_cards)
        opponent_score = self.evaluator.evaluate(self.opponent_cards, self.board_cards)
        if player_score < opponent_score:
            return 1
        elif player_score > opponent_score:
            return -1
        else:
            return 0

    def calculate_win_prob(self):
        # Monte Carlo simulation of win probability
        wins = 0
        ties = 0
        deck = Deck()
        used = self.player_cards + self.opponent_cards + self.board_cards
        for card in used:
            deck.cards.remove(card)

        for _ in range(self.simulations):
            remaining_board = random.sample(deck.cards, 2)  # turn + river
            final_board = self.board_cards + remaining_board

            player_score = self.evaluator.evaluate(self.player_cards, final_board)
            opponent_score = self.evaluator.evaluate(self.opponent_cards, final_board)

            if player_score < opponent_score:
                wins += 1
            elif player_score == opponent_score:
                ties += 1

        total = self.simulations
        return round((wins + ties*0.5) / total * 100, 1)

    def get_action(self):
        self.deal_hand()

        # Choose action based on strategy (can be improved with CFR logic)
        action_index = np.random.choice(len(self.actions), p=self.strategy)

        outcome = self.evaluate_winner()
        self.regret_sum[action_index] += outcome
        # Update strategy based on regret matching
        self.strategy = np.maximum(self.regret_sum, 0)
        if self.strategy.sum() > 0:
            self.strategy /= self.strategy.sum()
        else:
            self.strategy = np.array([1/3, 1/3, 1/3])

        win_prob = self.calculate_win_prob()

        # Return info for API / extension
        return {
            "action": self.actions[action_index],
            "player_cards": [Card.int_to_pretty_str(c) for c in self.player_cards],
            "opponent_cards": [Card.int_to_pretty_str(c) for c in self.opponent_cards],
            "board_cards": [Card.int_to_pretty_str(c) for c in self.board_cards],
            "win_probability": win_prob
        }

# Example usage
if __name__ == "__main__":
    bot = AceBotCFR()
    move_info = bot.get_action()
    print(move_info)
