document.addEventListener('DOMContentLoaded', () => {
  const gridEl = document.getElementById('grid');
  const solveBtn = document.getElementById('solveBtn');
  const clearBtn = document.getElementById('clearBtn');
  const statusEl = document.getElementById('status');

  // Build the 9×9 grid of inputs
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const input = document.createElement('input');
      input.type = 'text';
      input.inputMode = 'numeric';
      input.maxLength = 1;
      input.className = `cell r${r} c${c}`;
      input.dataset.row = r;
      input.dataset.col = c;

      // Restrict to digits 1-9
      input.addEventListener('input', (e) => {
        const v = e.target.value.replace(/[^0-9]/g, '');
        if (v.length > 0) {
          const d = v[v.length - 1];
          if (d === '0') {
            e.target.value = '';
          } else {
            e.target.value = d;
          }
        } else {
          e.target.value = '';
        }
        maybeHighlight(e.target);
        clearHighlights();
        setStatus('');
      });

      // Arrow key navigation
      input.addEventListener('keydown', (e) => {
        const key = e.key;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
        e.preventDefault();
        const r = Number(input.dataset.row);
        const c = Number(input.dataset.col);
        let nr = r, nc = c;
        if (key === 'ArrowLeft') nc = c - 1;
        else if (key === 'ArrowRight') nc = c + 1;
        else if (key === 'ArrowUp') nr = r - 1;
        else if (key === 'ArrowDown') nr = r + 1;
        if (nr >= 0 && nr < 9 && nc >= 0 && nc < 9) {
          const next = document.querySelector(`.cell.r${nr}.c${nc}`);
          if (next) { next.focus(); next.select?.(); }
        }
      });

      // Highlight same numbers on hover/focus/click
      input.addEventListener('mouseenter', () => maybeHighlight(input));
      input.addEventListener('mouseleave', clearSameHighlight);
      input.addEventListener('focus', () => maybeHighlight(input));
      input.addEventListener('blur', clearSameHighlight);
      input.addEventListener('click', () => maybeHighlight(input));

      gridEl.appendChild(input);
    }
  }

  solveBtn.addEventListener('click', () => {
    clearHighlights();
    setStatus('Solving…');

    const board = getBoard();
    // Track prefilled cells before solving
    const prefilled = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] !== 0) prefilled.push([r, c]);
      }
    }
    const invalids = findInvalidCells(board);
    if (invalids.length > 0) {
      highlightCells(invalids);
      setStatus('Conflicts found in your inputs. Fix highlighted cells.', 'error');
      return;
    }

    const working = board.map(row => row.slice()); // deep copy
    const ok = solve(working);
    if (!ok) {
      setStatus('No solution exists for the given puzzle.', 'error');
      return;
    }
    setBoard(working);
    markGiven(prefilled);
    setStatus('Solved!', 'success');
  });

  clearBtn.addEventListener('click', () => {
    for (const cell of getCells()) cell.value = '';
    clearHighlights();
    setStatus('');
  });

  function getCells() {
    return Array.from(document.querySelectorAll('.cell'));
  }

  function getBoard() {
    const board = Array.from({ length: 9 }, () => Array(9).fill(0));
    for (const cell of getCells()) {
      const r = Number(cell.dataset.row);
      const c = Number(cell.dataset.col);
      const v = cell.value.trim();
      board[r][c] = v ? Number(v) : 0;
    }
    return board;
  }

  function setBoard(board) {
    for (const cell of getCells()) {
      const r = Number(cell.dataset.row);
      const c = Number(cell.dataset.col);
      const v = board[r][c];
      cell.value = v ? String(v) : '';
      // no color classes; highlight will activate on hover/click
    }
  }

  function setStatus(msg, type) {
    statusEl.textContent = msg;
    statusEl.classList.remove('error', 'success');
    if (type) statusEl.classList.add(type);
  }

  function clearHighlights() {
    for (const cell of getCells()) cell.classList.remove('error');
  }

  function highlightCells(cells) {
    for (const [r, c] of cells) {
      const cell = document.querySelector(`.cell.r${r}.c${c}`);
      if (cell) cell.classList.add('error');
    }
  }

  // Returns list of [r,c] cells that currently conflict
  function findInvalidCells(board) {
    const bad = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const val = board[r][c];
        if (val === 0) continue;
        if (!isValidPlacement(board, r, c, val)) {
          bad.push([r, c]);
        }
      }
    }
    return bad;
  }

  function isValidPlacement(board, row, col, num) {
    // Check row
    for (let c = 0; c < 9; c++) {
      if (c !== col && board[row][c] === num) return false;
    }
    // Check column
    for (let r = 0; r < 9; r++) {
      if (r !== row && board[r][col] === num) return false;
    }
    // Check 3×3 box
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if ((r !== row || c !== col) && board[r][c] === num) return false;
      }
    }
    return true;
  }

  function findEmpty(board) {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (board[r][c] === 0) return [r, c];
      }
    }
    return null;
  }

  function solve(board) {
    const spot = findEmpty(board);
    if (!spot) return true; // solved
    const [r, c] = spot;
    for (let n = 1; n <= 9; n++) {
      if (isSafe(board, r, c, n)) {
        board[r][c] = n;
        if (solve(board)) return true;
        board[r][c] = 0;
      }
    }
    return false;
  }

  function isSafe(board, row, col, num) {
    // Row
    for (let c = 0; c < 9; c++) if (board[row][c] === num) return false;
    // Column
    for (let r = 0; r < 9; r++) if (board[r][col] === num) return false;
    // Box
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        if (board[r][c] === num) return false;
      }
    }
    return true;
  }

  function applySameHighlight(value) {
    for (const cell of getCells()) {
      const v = cell.value.trim();
      if (v && v === value) {
        cell.classList.add('same');
      } else {
        cell.classList.remove('same');
      }
    }
  }

  function clearSameHighlight() {
    for (const cell of getCells()) cell.classList.remove('same');
  }

  function maybeHighlight(cell) {
    const v = cell.value.trim();
    if (v) applySameHighlight(v); else clearSameHighlight();
  }

  // Ensure highlight cleared on Clear
  clearBtn.addEventListener('click', () => {
    for (const cell of getCells()) cell.value = '';
    clearHighlights();
    clearSameHighlight();
    clearGiven();
    setStatus('');
  });

  function markGiven(cells) {
    clearGiven();
    for (const [r, c] of cells) {
      const cell = document.querySelector(`.cell.r${r}.c${c}`);
      if (cell) cell.classList.add('given');
    }
  }

  function clearGiven() {
    for (const cell of getCells()) cell.classList.remove('given');
  }
  
  // Register service worker for PWA (installability and offline support)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(err => {
      console.error('SW registration failed', err);
    });
  }
});