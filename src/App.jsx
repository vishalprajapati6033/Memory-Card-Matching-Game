// App.jsx — The brain of the game
// All game logic lives here. Child components only display data.

import { useState, useEffect, useCallback } from "react";
import Card from "./components/Card";
import WinScreen from "./components/WinScreen";
import "./App.css";

// ─── GAME DATA ───────────────────────────────────────────────────────────────
// All possible emoji symbols. We pick a subset based on difficulty.
const ALL_SYMBOLS = ["🐶","🐱","🐭","🐹","🐰","🦊","🐻","🐼","🐨","🦁","🐯","🦄","🐸","🐙","🦋","🐬","🦀","🌺","⭐","🍕"];

// Difficulty settings: how many PAIRS to show
const DIFFICULTY_CONFIG = {
  easy:   { pairs: 6,  cols: 3 }, // 12 cards, 3 columns
  medium: { pairs: 8,  cols: 4 }, // 16 cards, 4 columns (default)
  hard:   { pairs: 10, cols: 5 }, // 20 cards, 5 columns
};

// ─── HELPER: Create and shuffle cards ────────────────────────────────────────
// This function creates the deck for a given difficulty.
// Each symbol appears TWICE (to form a pair).
// We shuffle using sort() with Math.random() — simple but effective.
function createShuffledCards(difficulty) {
  const { pairs } = DIFFICULTY_CONFIG[difficulty];
  const symbols = ALL_SYMBOLS.slice(0, pairs); // pick first N symbols

  // Create two cards per symbol, each with a unique `id`
  const deck = symbols.flatMap((symbol, index) => [
    { id: index * 2,     symbol, isFlipped: false, isMatched: false },
    { id: index * 2 + 1, symbol, isFlipped: false, isMatched: false },
  ]);

  // Fisher-Yates shuffle: randomize the array order
  // Interview tip: "sort with Math.random() - 0.5" is simpler but less random
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]; // swap
  }

  return deck;
}

// ─── HELPER: Load best scores from LocalStorage ───────────────────────────────
// localStorage stores data as strings, so we JSON.parse() when reading
function loadBestScores() {
  try {
    return JSON.parse(localStorage.getItem("memoryGameBestScores")) || {};
  } catch {
    return {};
  }
}

// ─── MAIN APP COMPONENT ───────────────────────────────────────────────────────
function App() {
  // --- STATE VARIABLES ---
  // Think of state as "variables that cause the UI to re-render when changed"

  const [difficulty, setDifficulty]   = useState("medium");     // current difficulty
  const [cards, setCards]             = useState(() => createShuffledCards("medium")); // the deck
  const [flippedCards, setFlippedCards] = useState([]);          // cards currently face-up (max 2)
  const [moves, setMoves]             = useState(0);             // move counter
  const [timer, setTimer]             = useState(0);             // seconds elapsed
  const [isRunning, setIsRunning]     = useState(false);         // is timer ticking?
  const [isLocked, setIsLocked]       = useState(false);         // prevent clicking during flip-back
  const [hasWon, setHasWon]           = useState(false);         // win condition
  const [bestScores, setBestScores]   = useState(loadBestScores); // from localStorage

  // --- TIMER: useEffect runs side effects ─────────────────────────────────────
  // This runs whenever `isRunning` or `timer` changes.
  // It sets up an interval that ticks every 1000ms (1 second).
  useEffect(() => {
    if (!isRunning) return; // don't start if not running

    const interval = setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);

    // Cleanup: clear the interval when the effect re-runs or component unmounts
    // This prevents memory leaks — very important to mention in interviews!
    return () => clearInterval(interval);
  }, [isRunning]); // dependency array: only re-run when `isRunning` changes

  // --- CHECK WIN CONDITION: useEffect ─────────────────────────────────────────
  // Runs every time `cards` changes. Checks if all cards are matched.
  useEffect(() => {
    if (cards.length === 0) return;

    const allMatched = cards.every((card) => card.isMatched);
    if (allMatched) {
      setIsRunning(false); // stop the timer
      setHasWon(true);     // show win screen

      // Save best score to localStorage
      // We save if: no previous record, OR this attempt used fewer moves, OR same moves but faster
      const current = bestScores[difficulty];
      if (!current || moves < current.moves || (moves === current.moves && timer < current.time)) {
        const updated = { ...bestScores, [difficulty]: { moves, time: timer } };
        setBestScores(updated);
        localStorage.setItem("memoryGameBestScores", JSON.stringify(updated));
      }
    }
  }, [cards, bestScores, difficulty, moves, timer]);

  // --- HANDLE CARD CLICK ───────────────────────────────────────────────────────
  // useCallback memoizes this function — it won't be recreated unless dependencies change.
  // Good practice when passing functions to child components.
  const handleCardClick = useCallback((clickedCard) => {
    // Start timer on first card click
    if (flippedCards.length === 0 && moves === 0) {
      setIsRunning(true);
    }

    // Don't allow more than 2 flipped cards at once (isLocked handles this)
    if (isLocked || flippedCards.length === 2) return;

    // Flip this card face-up
    setCards((prev) =>
      prev.map((c) => c.id === clickedCard.id ? { ...c, isFlipped: true } : c)
    );

    const newFlipped = [...flippedCards, clickedCard];
    setFlippedCards(newFlipped);

    // If this is the 2nd card flipped — check for a match
    if (newFlipped.length === 2) {
      setMoves((prev) => prev + 1); // increment move counter
      setIsLocked(true);            // prevent more clicks during evaluation

      const [first, second] = newFlipped;

      if (first.symbol === second.symbol) {
        // ✅ MATCH: mark both cards as matched
        setCards((prev) =>
          prev.map((c) =>
            c.symbol === first.symbol ? { ...c, isMatched: true, isFlipped: true } : c
          )
        );
        setFlippedCards([]);  // reset flipped cards
        setIsLocked(false);   // unlock clicks
      } else {
        // ❌ NO MATCH: wait 1 second, then flip both cards back
        setTimeout(() => {
          setCards((prev) =>
            prev.map((c) =>
              c.id === first.id || c.id === second.id
                ? { ...c, isFlipped: false }
                : c
            )
          );
          setFlippedCards([]);  // reset
          setIsLocked(false);   // unlock
        }, 1000); // 1000ms = 1 second delay
      }
    }
  }, [flippedCards, isLocked, moves]);

  // --- RESTART GAME ────────────────────────────────────────────────────────────
  const restartGame = useCallback((newDifficulty = difficulty) => {
    setDifficulty(newDifficulty);
    setCards(createShuffledCards(newDifficulty));
    setFlippedCards([]);
    setMoves(0);
    setTimer(0);
    setIsRunning(false);
    setIsLocked(false);
    setHasWon(false);
  }, [difficulty]);

  // --- FORMAT TIMER ────────────────────────────────────────────────────────────
  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  const { cols } = DIFFICULTY_CONFIG[difficulty];

  // --- RENDER ──────────────────────────────────────────────────────────────────
  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1 className="logo">🃏 Memory Match</h1>

        {/* Difficulty Selector */}
        <div className="difficulty-bar">
          {["easy", "medium", "hard"].map((d) => (
            <button
              key={d}
              className={`btn-diff ${difficulty === d ? "active" : ""}`}
              onClick={() => restartGame(d)}
            >
              {d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </header>

      {/* Stats Bar */}
      <div className="stats-bar">
        <div className="stat">
          <span className="stat-icon">👣</span>
          <span className="stat-label">Moves</span>
          <span className="stat-num">{moves}</span>
        </div>
        <div className="stat">
          <span className="stat-icon">⏱️</span>
          <span className="stat-label">Time</span>
          <span className="stat-num">{formatTime(timer)}</span>
        </div>
        <div className="stat">
          <span className="stat-icon">🎯</span>
          <span className="stat-label">Pairs</span>
          <span className="stat-num">
            {cards.filter((c) => c.isMatched).length / 2} / {DIFFICULTY_CONFIG[difficulty].pairs}
          </span>
        </div>
        <button className="btn-restart-small" onClick={() => restartGame()}>
          🔄 Restart
        </button>
      </div>

      {/* Best Score Banner */}
      {bestScores[difficulty] && (
        <div className="best-banner">
          🏅 Best ({difficulty}): {bestScores[difficulty].moves} moves · {formatTime(bestScores[difficulty].time)}
        </div>
      )}

      {/* Game Grid */}
      {/* CSS Grid columns change based on difficulty */}
      <main
        className="grid"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}
      >
        {cards.map((card) => (
          <Card key={card.id} card={card} onCardClick={handleCardClick} />
        ))}
      </main>

      {/* Win Screen Overlay */}
      {hasWon && (
        <WinScreen
          moves={moves}
          time={timer}
          difficulty={difficulty}
          bestScores={bestScores}
          onRestart={() => restartGame()}
        />
      )}
    </div>
  );
}

export default App;
