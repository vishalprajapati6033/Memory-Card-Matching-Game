// Shown when all pairs are matched. Displays stats and best scores.

function WinScreen({ moves, time, difficulty, bestScores, onRestart }) {
  // Format seconds as MM:SS for display
  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // Get best score for current difficulty
  const best = bestScores[difficulty];

  // Check if this game is a new record
  const isNewRecord = best && best.moves === moves && best.time === time;

  return (
    <div className="win-overlay">
      <div className="win-card">
        {/* Trophy animation */}
        <div className="win-trophy">🏆</div>
        <h1 className="win-title">You Won!</h1>
        <p className="win-sub">Congratulations! All pairs matched!</p>

        {/* Stats for this game */}
        <div className="win-stats">
          <div className="stat-box">
            <span className="stat-label">Moves</span>
            <span className="stat-value">{moves}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Time</span>
            <span className="stat-value">{formatTime(time)}</span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Difficulty</span>
            <span className="stat-value" style={{ textTransform: "capitalize" }}>{difficulty}</span>
          </div>
        </div>

        {/* Best score section */}
        {best && (
          <div className="best-score-box">
            {isNewRecord ? (
              <p className="new-record">🎉 New Best Score!</p>
            ) : (
              <p className="prev-best">
                Best: {best.moves} moves in {formatTime(best.time)}
              </p>
            )}
          </div>
        )}

        <button className="btn-restart" onClick={onRestart}>
          🔄 Play Again
        </button>
      </div>
    </div>
  );
}

export default WinScreen;