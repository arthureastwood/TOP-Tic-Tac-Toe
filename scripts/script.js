/*
  Tic-Tac-Toe game modules.

  Architecture:
  - Gameboard: stores the board as an array and provides safe setters/getters.
  - Player: factory for player objects.
  - GameController: game state, turn logic, win/tie detection.
  - DisplayController: DOM rendering and event wiring.

  Minimal globals: only the module singletons exist at top-level.
*/

const Gameboard = (() => {
  const board = Array(9).fill(null);

  const getBoard = () => [...board];

  const getCell = (index) => {
    if (index < 0 || index > 8) return null;
    return board[index];
  };

  const setCell = (index, marker) => {
    if (index < 0 || index > 8) return false;
    if (board[index]) return false;
    board[index] = marker;
    return true;
  };

  const reset = () => {
    board.fill(null);
  };

  return {
    getBoard,
    getCell,
    setCell,
    reset,
  };
})();

const Player = (name, marker) => {
  const playerName = name || "Player";
  const playerMarker = marker || "X";

  const getName = () => playerName;
  const getMarker = () => playerMarker;

  return {
    getName,
    getMarker,
  };
};

const GameController = (() => {
  const winPatterns = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];

  let player1;
  let player2;
  let activePlayer;
  let isGameOver = false;
  let winner = null;

  // Callbacks injected by the display layer.
  let onRender = () => {};
  let onStatusUpdate = () => {};

  const _setStatus = (text) => {
    onStatusUpdate(text);
  };

  const _switchPlayer = () => {
    activePlayer = activePlayer === player1 ? player2 : player1;
  };

  const _evaluateGameEnd = () => {
    const board = Gameboard.getBoard();

    // Winner check
    for (const [a, b, c] of winPatterns) {
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        isGameOver = true;
        winner = activePlayer;
        return true;
      }
    }

    // Tie check
    const hasEmpty = board.some((cell) => cell === null);
    if (!hasEmpty) {
      isGameOver = true;
      winner = null;
      return true;
    }

    return false;
  };

  const _reportGameState = () => {
    if (!isGameOver) {
      _setStatus(`${activePlayer.getName()} (${activePlayer.getMarker()})'s turn`);
      return;
    }

    if (winner) {
      _setStatus(`${winner.getName()} wins!`);
      return;
    }

    _setStatus("It's a tie!");
  };

  const start = (player1Name = "Player 1", player2Name = "Player 2") => {
    player1 = Player(player1Name.trim() || "Player 1", "X");
    player2 = Player(player2Name.trim() || "Player 2", "O");
    activePlayer = player1;
    isGameOver = false;
    winner = null;

    Gameboard.reset();
    _setStatus(`Ready! ${activePlayer.getName()} (${activePlayer.getMarker()}) goes first.`);
    onRender();
  };

  const playTurn = (index) => {
    if (isGameOver) return false;
    const placed = Gameboard.setCell(index, activePlayer.getMarker());
    if (!placed) return false;

    if (!_evaluateGameEnd()) {
      _switchPlayer();
    }

    onRender();
    _reportGameState();

    return true;
  };

  const reset = () => {
    start(player1?.getName(), player2?.getName());
  };

  const setRenderCallback = (cb) => {
    if (typeof cb === "function") onRender = cb;
  };

  const setStatusCallback = (cb) => {
    if (typeof cb === "function") onStatusUpdate = cb;
  };

  const getActivePlayer = () => activePlayer;
  const getWinner = () => winner;
  const isOver = () => isGameOver;

  return {
    start,
    playTurn,
    reset,
    getActivePlayer,
    getWinner,
    isOver,
    setRenderCallback,
    setStatusCallback,
  };
})();

const DisplayController = (() => {
  const boardEl = document.getElementById("board");
  const statusEl = document.getElementById("status");
  const startButton = document.getElementById("start-button");
  const resetButton = document.getElementById("reset-button");
  const player1Input = document.getElementById("player1-name");
  const player2Input = document.getElementById("player2-name");
  const cells = Array.from(document.querySelectorAll(".cell"));

  const render = () => {
    const board = Gameboard.getBoard();

    cells.forEach((cell) => {
      const index = Number(cell.dataset.index);
      const value = board[index];

      cell.textContent = value || "";
      cell.classList.toggle("taken", Boolean(value));

      // Include an accessible label for screen readers.
      if (value) {
        cell.setAttribute("aria-label", `Cell ${index + 1}: ${value}`);
      } else {
        cell.setAttribute("aria-label", `Cell ${index + 1}: empty`);
      }
    });
  };

  const updateStatus = (text) => {
    statusEl.textContent = text;
  };

  const _onCellClick = (event) => {
    const index = Number(event.currentTarget.dataset.index);
    GameController.playTurn(index);
  };

  const _bindEvents = () => {
    cells.forEach((cell) => {
      cell.addEventListener("click", _onCellClick);
    });

    startButton.addEventListener("click", () => {
      GameController.start(player1Input.value, player2Input.value);
    });

    resetButton.addEventListener("click", () => {
      GameController.reset();
    });
  };

  const init = () => {
    GameController.setRenderCallback(render);
    GameController.setStatusCallback(updateStatus);

    _bindEvents();
    render();
    updateStatus("Press \"Start\" to begin.");
  };

  return {
    init,
    render,
    updateStatus,
  };
})();

// Initialize when DOM is ready.
document.addEventListener("DOMContentLoaded", () => {
  DisplayController.init();
});
