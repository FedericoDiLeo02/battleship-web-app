const MAX_ATTEMPTS = 1000;

// Checks whether a ship can be placed at a given position without overlapping
// or being adjacent to other already-placed ships; if so, places it on the grid.

function tryPlace(grid, gridSize, row, col, size, orientation) {
  // Cells with ships
  const cells = [];
  for (let i = 0; i < size; i++) {
    const r = orientation === 'V' ? row + i : row;
    const c = orientation === 'H' ? col + i : col;
    if (r >= gridSize || c >= gridSize) return false;
    cells.push([r, c]);
  }

  // Check overlap and adjacency
  for (const [r, c] of cells) {
    for (let delta_r = -1; delta_r <= 1; delta_r++) {
      for (let delta_c = -1; delta_c <= 1; delta_c++) {
        const neighborRow = r + delta_r;
        const neighborCol = c + delta_c;
        if (neighborRow >= 0 && neighborRow < gridSize && neighborCol >= 0 && neighborCol < gridSize) {
          if (grid[neighborRow][neighborCol] === 1) return false;
        }
      }
    }
  }

  for (const [r, c] of cells) grid[r][c] = 1;
  return true;
}

// Randomly places all ships on the grid.
export function placeShips(gridSize, shipConfig) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(0));
    const ships = [];
    let success = true;

    for (const size of shipConfig) {
      let placed = false;

      for (let tries = 0; tries < MAX_ATTEMPTS; tries++) {
        // Randomly generates orientation, startRow and startCol of the ship
        const orientation = Math.random() < 0.5 ? 'H' : 'V';
        const maxRow = orientation === 'V' ? gridSize - size : gridSize - 1;
        const maxCol = orientation === 'H' ? gridSize - size : gridSize - 1;
        const row = Math.floor(Math.random() * (maxRow + 1));
        const col = Math.floor(Math.random() * (maxCol + 1));

        if (tryPlace(grid, gridSize, row, col, size, orientation)) {
          ships.push({ size, orientation, startRow: row, startCol: col });
          placed = true;
          break;
        }
      }
      // if the ship cannot be placed in 1000 attempts break and start a new iteration of all ships
      if (!placed) { success = false; break; }
    }

    if (success) return ships;
  }

  throw new Error('Failed to place ships after maximum attempts');
}