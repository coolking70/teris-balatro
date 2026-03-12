const INPUT_KEYS = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp',
  'a', 'A', 'd', 'D', 's', 'S', 'w', 'W', 'z', 'Z', 'c', 'C',
  'p', 'P', ' ',
  '1', '2', '3', '4', '5'
]);

export function attachInputHandlers({
  getState,
  onMoveLeft,
  onMoveRight,
  onSoftDrop,
  onRotate,
  onRotateReverse,
  onHardDrop,
  onHold,
  onTogglePause,
  onUseItem
}) {
  function handleKeyDown(e) {
    const state = getState();
    if (!state.currentPiece) return;

    if (INPUT_KEYS.has(e.key)) {
      e.preventDefault();
    }

    if (state.isGameOver) return;

    if (state.isPaused && e.key !== 'p' && e.key !== 'P') {
      return;
    }

    switch (e.key) {
      case 'ArrowLeft':
      case 'a':
      case 'A':
        onMoveLeft();
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        onMoveRight();
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        onSoftDrop();
        break;
      case 'ArrowUp':
      case 'w':
      case 'W':
        onRotate();
        break;
      case 'z':
      case 'Z':
        onRotateReverse();
        break;
      case ' ':
        onHardDrop();
        break;
      case 'c':
      case 'C':
        onHold();
        break;
      case 'p':
      case 'P':
        onTogglePause();
        break;
      case '1':
      case '2':
      case '3':
      case '4':
      case '5':
        if (onUseItem) {
          const itemIndex = parseInt(e.key) - 1;
          onUseItem(itemIndex);
        }
        break;
      default:
        break;
    }
  }

  document.addEventListener('keydown', handleKeyDown);

  return () => {
    document.removeEventListener('keydown', handleKeyDown);
  };
}
