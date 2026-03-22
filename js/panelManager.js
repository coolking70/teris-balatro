// 浮动面板管理器
// 实现面板的拖拽、缩放、自动吸附功能

const PANEL_STORAGE_KEY = 'teris_balatro_panel_positions';

// 默认面板位置配置
const DEFAULT_POSITIONS = {
  'game-board': { left: '50%', top: '50%', width: 'auto', height: 'auto', transform: 'translate(-50%, -50%)' },
  'hold': { left: 20, top: 20, width: 180, height: 'auto' },
  'next': { left: 20, top: 200, width: 180, height: 'auto' },
  'stats': { left: 20, top: 380, width: 180, height: 'auto' },
  'level': { left: 220, top: 20, width: 180, height: 'auto' },
  'joker': { left: 420, top: 20, width: 200, height: 280 },
  'items': { right: 20, top: 20, width: 200, height: 280 },
  'controls': { right: 220, top: 20, width: 200, height: 'auto' },
  'game-controls': { right: 220, top: 320, width: 180, height: 'auto' }
};

// 吸附网格配置
const SNAP_GRID = {
  x: 20,  // 水平吸附间隔
  y: 20,  // 垂直吸附间隔
  threshold: 15  // 吸附阈值（像素）
};

let isInitialized = false;
let isCompactLayout = false;

export function initPanelManager() {
  const panels = document.querySelectorAll('.floating-panel');

  applyLayoutMode();
  loadPanelPositions();

  if (isInitialized) {
    return;
  }

  panels.forEach(panel => {
    initPanelDrag(panel);
    initPanelResize(panel);
    initPanelReset(panel);
  });

  initResetButton();
  window.addEventListener('resize', handleWindowResize);
  isInitialized = true;
}

function shouldUseCompactLayout() {
  return true;
}

function applyLayoutMode() {
  isCompactLayout = shouldUseCompactLayout();

  const gameContainer = document.getElementById('gameContainer');
  const floatingPanels = document.getElementById('floatingPanels');

  if (gameContainer) {
    gameContainer.classList.toggle('compact-layout', isCompactLayout);
  }

  if (floatingPanels) {
    floatingPanels.classList.toggle('compact-layout', isCompactLayout);
  }
}

// 初始化面板拖拽
function initPanelDrag(panel) {
  const header = panel.querySelector('.panel-header');
  let isDragging = false;
  let startX, startY, startLeft, startTop;
  
  header.addEventListener('mousedown', (e) => {
    if (isCompactLayout) return;
    // 忽略点击按钮
    if (e.target.closest('.panel-btn')) return;
    
    isDragging = true;
    panel.classList.add('dragging');
    
    startX = e.clientX;
    startY = e.clientY;
    
    const rect = panel.getBoundingClientRect();
    startLeft = rect.left;
    startTop = rect.top;
    
    e.preventDefault();
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;
    
    let newLeft = startLeft + deltaX;
    let newTop = startTop + deltaY;
    
    // 应用吸附
    const snapped = applySnap(newLeft, newTop, panel);
    newLeft = snapped.x;
    newTop = snapped.y;
    
    // 边界检查
    const maxX = window.innerWidth - panel.offsetWidth;
    const maxY = window.innerHeight - panel.offsetHeight;
    
    newLeft = Math.max(0, Math.min(newLeft, maxX));
    newTop = Math.max(0, Math.min(newTop, maxY));
    
    panel.style.left = newLeft + 'px';
    panel.style.top = newTop + 'px';
    panel.style.right = 'auto';
    
    e.preventDefault();
  });
  
  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      panel.classList.remove('dragging');
      savePanelPositions();
    }
  });
}

// 初始化面板缩放
function initPanelResize(panel) {
  const handle = panel.querySelector('.panel-resize-handle');
  let isResizing = false;
  let startX, startY, startWidth, startHeight;
  
  handle.addEventListener('mousedown', (e) => {
    if (isCompactLayout) return;
    isResizing = true;
    panel.classList.add('resizing');
    
    startX = e.clientX;
    startY = e.clientY;
    
    const rect = panel.getBoundingClientRect();
    startWidth = rect.width;
    startHeight = rect.height;
    
    e.preventDefault();
    e.stopPropagation();
  });
  
  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    
    const deltaX = e.clientX - startX;
    const deltaY = e.clientY - startY;
    
    let newWidth = startWidth + deltaX;
    let newHeight = startHeight + deltaY;
    
    // 最小尺寸限制
    newWidth = Math.max(160, Math.min(newWidth, 400));
    newHeight = Math.max(80, Math.min(newHeight, 600));
    
    panel.style.width = newWidth + 'px';
    panel.style.height = newHeight + 'px';
    
    e.preventDefault();
  });
  
  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      panel.classList.remove('resizing');
      savePanelPositions();
    }
  });
}

// 初始化面板重置按钮
function initPanelReset(panel) {
  const resetBtn = panel.querySelector('.panel-reset');
  if (!resetBtn) return;
  
  resetBtn.addEventListener('click', () => {
    const panelId = panel.dataset.panelId;
    resetPanelPosition(panel, panelId);
  });
}

// 应用吸附
function applySnap(x, y, panel) {
  const result = { x, y };
  
  // 吸附到网格
  const snapX = Math.round(x / SNAP_GRID.x) * SNAP_GRID.x;
  const snapY = Math.round(y / SNAP_GRID.y) * SNAP_GRID.y;
  
  if (Math.abs(snapX - x) < SNAP_GRID.threshold) {
    result.x = snapX;
  }
  if (Math.abs(snapY - y) < SNAP_GRID.threshold) {
    result.y = snapY;
  }
  
  // 吸附到屏幕边缘
  if (x < SNAP_GRID.threshold) result.x = 10;
  if (y < SNAP_GRID.threshold) result.y = 10;
  
  const maxX = window.innerWidth - panel.offsetWidth;
  const maxY = window.innerHeight - panel.offsetHeight;
  
  if (maxX - x < SNAP_GRID.threshold) result.x = maxX - 10;
  if (maxY - y < SNAP_GRID.threshold) result.y = maxY - 10;
  
  // 吸附到其他面板
  const panels = document.querySelectorAll('.floating-panel');
  panels.forEach(otherPanel => {
    if (otherPanel === panel) return;
    
    const otherRect = otherPanel.getBoundingClientRect();
    
    // 吸附到左边缘
    if (Math.abs(x - otherRect.right) < SNAP_GRID.threshold) {
      result.x = otherRect.right + 10;
    }
    // 吸附到右边缘
    if (Math.abs(x + panel.offsetWidth - otherRect.left) < SNAP_GRID.threshold) {
      result.x = otherRect.left - panel.offsetWidth - 10;
    }
    // 吸附到上边缘
    if (Math.abs(y - otherRect.bottom) < SNAP_GRID.threshold) {
      result.y = otherRect.bottom + 10;
    }
    // 吸附到下边缘
    if (Math.abs(y + panel.offsetHeight - otherRect.top) < SNAP_GRID.threshold) {
      result.y = otherRect.top - panel.offsetHeight - 10;
    }
  });
  
  return result;
}

// 保存面板位置
function savePanelPositions() {
  if (isCompactLayout) return;
  const positions = {};
  const panels = document.querySelectorAll('.floating-panel');
  
  panels.forEach(panel => {
    const panelId = panel.dataset.panelId;
    if (!panelId) return;
    
    const rect = panel.getBoundingClientRect();
    positions[panelId] = {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height
    };
  });
  
  localStorage.setItem(PANEL_STORAGE_KEY, JSON.stringify(positions));
}

// 加载面板位置
function loadPanelPositions() {
  if (isCompactLayout) {
    applyDefaultPositions();
    return;
  }

  const saved = localStorage.getItem(PANEL_STORAGE_KEY);
  if (!saved) {
    // 使用默认位置
    applyDefaultPositions();
    return;
  }
  
  try {
    const positions = JSON.parse(saved);
    
    Object.keys(positions).forEach(panelId => {
      const panel = document.querySelector(`[data-panel-id="${panelId}"]`);
      if (!panel) return;
      
      const pos = positions[panelId];
      
      // 检查位置是否有效（在屏幕内）
      const maxX = window.innerWidth - 160;
      const maxY = window.innerHeight - 80;
      
      if (pos.left <= maxX && pos.top <= maxY) {
        panel.style.left = pos.left + 'px';
        panel.style.top = pos.top + 'px';
        panel.style.right = 'auto';
        
        if (pos.width) panel.style.width = pos.width + 'px';
        if (pos.height) panel.style.height = pos.height + 'px';
      } else {
        // 位置无效，使用默认
        resetPanelPosition(panel, panelId);
      }
    });
  } catch (e) {
    console.error('加载面板位置失败:', e);
    applyDefaultPositions();
  }
}

// 应用默认位置
function applyDefaultPositions() {
  Object.keys(DEFAULT_POSITIONS).forEach(panelId => {
    const panel = document.querySelector(`[data-panel-id="${panelId}"]`);
    if (!panel) return;
    
    resetPanelPosition(panel, panelId);
  });
}

// 重置单个面板位置
function resetPanelPosition(panel, panelId) {
  const defaultPos = DEFAULT_POSITIONS[panelId];
  if (!defaultPos) return;
  
  // 清除所有定位样式
  panel.style.left = '';
  panel.style.right = '';
  panel.style.top = '';
  panel.style.width = '';
  panel.style.height = '';
  panel.style.transform = '';
  
  // 应用默认位置
  if (defaultPos.left !== undefined) {
    panel.style.left = typeof defaultPos.left === 'number' ? defaultPos.left + 'px' : defaultPos.left;
  }
  if (defaultPos.right !== undefined) {
    panel.style.right = typeof defaultPos.right === 'number' ? defaultPos.right + 'px' : defaultPos.right;
  }
  if (defaultPos.top !== undefined) {
    panel.style.top = typeof defaultPos.top === 'number' ? defaultPos.top + 'px' : defaultPos.top;
  }
  if (defaultPos.width !== undefined && defaultPos.width !== 'auto') {
    panel.style.width = typeof defaultPos.width === 'number' ? defaultPos.width + 'px' : defaultPos.width;
  }
  if (defaultPos.height !== undefined && defaultPos.height !== 'auto') {
    panel.style.height = typeof defaultPos.height === 'number' ? defaultPos.height + 'px' : defaultPos.height;
  }
  if (defaultPos.transform !== undefined) {
    panel.style.transform = defaultPos.transform;
  }
}

// 初始化重置按钮
function initResetButton() {
  const resetBtn = document.getElementById('resetLayoutBtn');
  if (!resetBtn) return;
  
  resetBtn.addEventListener('click', () => {
    localStorage.removeItem(PANEL_STORAGE_KEY);
    applyDefaultPositions();
  });
}

// 处理窗口大小改变
function handleWindowResize() {
  const previousCompactLayout = isCompactLayout;
  applyLayoutMode();

  if (isCompactLayout) {
    if (!previousCompactLayout) {
      applyDefaultPositions();
    }
    return;
  }

  if (previousCompactLayout !== isCompactLayout) {
    loadPanelPositions();
  }

  const panels = document.querySelectorAll('.floating-panel');
  
  panels.forEach(panel => {
    const rect = panel.getBoundingClientRect();
    
    // 确保面板在屏幕内
    const maxX = window.innerWidth - rect.width;
    const maxY = window.innerHeight - rect.height;
    
    if (rect.left > maxX) {
      panel.style.left = Math.max(10, maxX - 10) + 'px';
    }
    if (rect.top > maxY) {
      panel.style.top = Math.max(10, maxY - 10) + 'px';
    }
  });
  
  // 延迟保存，避免频繁写入
  clearTimeout(window.resizeSaveTimeout);
  window.resizeSaveTimeout = setTimeout(savePanelPositions, 500);
}

// 导出功能
export function resetAllPanels() {
  localStorage.removeItem(PANEL_STORAGE_KEY);
  applyDefaultPositions();
}

export function getPanelPosition(panelId) {
  const panel = document.querySelector(`[data-panel-id="${panelId}"]`);
  if (!panel) return null;
  
  const rect = panel.getBoundingClientRect();
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height
  };
}

export function setPanelPosition(panelId, position) {
  const panel = document.querySelector(`[data-panel-id="${panelId}"]`);
  if (!panel) return;
  
  if (position.left !== undefined) panel.style.left = position.left + 'px';
  if (position.top !== undefined) panel.style.top = position.top + 'px';
  if (position.width !== undefined) panel.style.width = position.width + 'px';
  if (position.height !== undefined) panel.style.height = position.height + 'px';
  
  panel.style.right = 'auto';
  savePanelPositions();
}
