// Card.jsx
// This component represents a single card in the game.
// It receives props from the parent (GameBoard) and handles its own flip display.

function Card({ card, onCardClick }) {
  // card.isFlipped = true when user clicked it
  // card.isMatched = true when it found its pair
  // card.symbol = the emoji shown when revealed

  const handleClick = () => {
    // Don't allow clicking already matched or already flipped cards
    if (card.isMatched || card.isFlipped) return;
    onCardClick(card); // tell the parent a card was clicked
  };

  return (
    // The outer div is the "scene" — it sets the 3D perspective space
    <div className="card-scene" onClick={handleClick}>
      {/* The inner div actually rotates. We add 'flipped' class when revealed */}
      <div className={`card-inner ${card.isFlipped || card.isMatched ? "flipped" : ""}`}>
        {/* BACK of card — what you see before clicking */}
        <div className="card-face card-back">
          <span>❓</span>
        </div>
        {/* FRONT of card — what you see after clicking */}
        <div className={`card-face card-front ${card.isMatched ? "matched" : ""}`}>
          <span>{card.symbol}</span>
        </div>
      </div>
    </div>
  );
}

export default Card;