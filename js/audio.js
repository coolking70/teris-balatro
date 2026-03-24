// 音效系统模块
// 提供游戏音效播放功能

// 音频上下文
let audioContext = null;

// 背景音乐振荡器
let bgmOscillator = null;
let bgmGainNode = null;
let bgmInterval = null;

// 音效预设
export const AUDIO_PRESETS = {
  classic: {
    name: '经典',
    description: '复古8位机风格',
    waveType: 'square',
    reverb: false
  },
  modern: {
    name: '现代',
    description: '清晰现代风格',
    waveType: 'sine',
    reverb: true
  },
  minimal: {
    name: '极简',
    description: '简洁提示音',
    waveType: 'triangle',
    reverb: false
  }
};

// 音效配置
export const AUDIO_CONFIG = {
  // 主音量 (0-1)
  masterVolume: 0.7,
  // 是否启用音效
  enabled: true,
  // 当前音效预设
  preset: 'modern',
  // 背景音乐音量
  bgmVolume: 0.3,
  // 是否播放背景音乐
  bgmEnabled: true,
  // 音效类型音量
  volumes: {
    move: 0.5,      // 移动
    rotate: 0.6,    // 旋转
    drop: 0.7,      // 硬降
    lock: 0.6,      // 锁定
    clear: 0.8,     // 消行
    combo: 0.9,     // 连击
    btb: 1.0,       // 背靠背
    tspin: 1.0,     // T-Spin
    perfectClear: 1.0, // 全清
    levelUp: 0.9,   // 升级
    gameOver: 0.8,  // 游戏结束
    pause: 0.5,     // 暂停
    resume: 0.5,    // 恢复
    hold: 0.5,      // 暂留
    skill: 0.8,     // Boss 技能
    damage: 0.7,    // 造成伤害
    reward: 0.8,    // 获得奖励
    error: 0.5      // 错误/无法操作
  }
};

// 背景音乐音符序列（简单的循环旋律）
const BGM_MELODY = [
  { note: 261.63, duration: 0.5 },  // C4
  { note: 329.63, duration: 0.5 },  // E4
  { note: 392.00, duration: 0.5 },  // G4
  { note: 523.25, duration: 0.5 },  // C5
  { note: 392.00, duration: 0.5 },  // G4
  { note: 329.63, duration: 0.5 },  // E4
  { note: 261.63, duration: 0.5 },  // C4
  { note: 0, duration: 0.5 },       // 休止
];

/**
 * 初始化音频上下文
 */
export function initAudio() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // 注册一次性全局交互事件来显式激活 AudioContext (现代浏览器安全策略)
      const resumeAudio = () => {
        if (audioContext && audioContext.state === 'suspended') {
          audioContext.resume();
        }
        document.removeEventListener('click', resumeAudio);
        document.removeEventListener('keydown', resumeAudio);
      };
      document.addEventListener('click', resumeAudio, { once: true });
      document.addEventListener('keydown', resumeAudio, { once: true });
      
    } catch (e) {
      console.warn('Web Audio API not supported');
      AUDIO_CONFIG.enabled = false;
      return false;
    }
  }
  return true;
}

/**
 * 播放音效
 * @param {string} type - 音效类型
 * @param {Object} options - 可选参数
 */
export function playSound(type, options = {}) {
  if (!AUDIO_CONFIG.enabled || !audioContext) {
    return;
  }

  const volume = (AUDIO_CONFIG.volumes[type] || 0.5) * AUDIO_CONFIG.masterVolume;
  
  // 根据音效类型生成不同的声音
  switch (type) {
    case 'move':
      playTone(200, 0.05, volume, 'sine');
      break;
    case 'rotate':
      playTone(300, 0.08, volume, 'sine');
      break;
    case 'drop':
      playNoise(0.1, volume, 'lowpass');
      break;
    case 'lock':
      playTone(150, 0.1, volume, 'square');
      break;
    case 'clear':
      playClearSound(options.lines || 1, volume);
      break;
    case 'combo':
      playComboSound(options.combo || 1, volume);
      break;
    case 'btb':
      playBTBSound(volume);
      break;
    case 'tspin':
      playTSpinSound(volume);
      break;
    case 'perfectClear':
      playPerfectClearSound(volume);
      break;
    case 'levelUp':
      playLevelUpSound(volume);
      break;
    case 'gameOver':
      playGameOverSound(volume);
      break;
    case 'pause':
      playTone(400, 0.2, volume, 'sine');
      break;
    case 'resume':
      playTone(500, 0.2, volume, 'sine');
      break;
    case 'hold':
      playTone(250, 0.1, volume, 'triangle');
      break;
    case 'skill':
      playSkillSound(volume);
      break;
    case 'damage':
      playDamageSound(volume);
      break;
    case 'reward':
      playRewardSound(volume);
      break;
    case 'error':
      playTone(100, 0.1, volume, 'sawtooth');
      break;
    default:
      playTone(440, 0.1, volume, 'sine');
  }
}

/**
 * 播放单音
 * @param {number} frequency - 频率(Hz)
 * @param {number} duration - 持续时间(秒)
 * @param {number} volume - 音量(0-1)
 * @param {string} type - 波形类型
 */
function playTone(frequency, duration, volume, type = 'sine') {
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

  gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
}

/**
 * 播放噪声
 * @param {number} duration - 持续时间(秒)
 * @param {number} volume - 音量(0-1)
 * @param {string} filterType - 滤波器类型
 */
function playNoise(duration, volume, filterType = 'lowpass') {
  if (!audioContext) return;

  const bufferSize = audioContext.sampleRate * duration;
  const buffer = audioContext.createBuffer(1, bufferSize, audioContext.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const noise = audioContext.createBufferSource();
  noise.buffer = buffer;

  const filter = audioContext.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.value = 1000;

  const gainNode = audioContext.createGain();
  gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);

  noise.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioContext.destination);

  noise.start(audioContext.currentTime);
}

/**
 * 播放消行音效
 * @param {number} lines - 消除行数
 * @param {number} volume - 音量
 */
function playClearSound(lines, volume) {
  const baseFreq = 400 + (lines * 100);
  
  // 播放和弦
  playTone(baseFreq, 0.15, volume, 'sine');
  setTimeout(() => playTone(baseFreq * 1.25, 0.15, volume * 0.8, 'sine'), 50);
  setTimeout(() => playTone(baseFreq * 1.5, 0.2, volume * 0.6, 'sine'), 100);
}

/**
 * 播放连击音效
 * @param {number} combo - 连击数
 * @param {number} volume - 音量
 */
function playComboSound(combo, volume) {
  const baseFreq = 300 + (combo * 50);
  
  playTone(baseFreq, 0.1, volume, 'triangle');
  setTimeout(() => playTone(baseFreq * 1.2, 0.1, volume, 'triangle'), 80);
  setTimeout(() => playTone(baseFreq * 1.5, 0.15, volume, 'triangle'), 160);
}

/**
 * 播放背靠背音效
 * @param {number} volume - 音量
 */
function playBTBSound(volume) {
  playTone(500, 0.1, volume, 'square');
  setTimeout(() => playTone(600, 0.1, volume, 'square'), 100);
  setTimeout(() => playTone(750, 0.2, volume, 'square'), 200);
}

/**
 * 播放 T-Spin 音效
 * @param {number} volume - 音量
 */
function playTSpinSound(volume) {
  // 特殊的旋转音效
  playTone(400, 0.1, volume, 'sine');
  setTimeout(() => playTone(600, 0.1, volume, 'sine'), 100);
  setTimeout(() => playTone(800, 0.15, volume, 'sine'), 200);
  setTimeout(() => playTone(1000, 0.2, volume, 'sine'), 300);
}

/**
 * 播放全清音效
 * @param {number} volume - 音量
 */
function playPerfectClearSound(volume) {
  // 华丽的和弦
  playTone(523.25, 0.3, volume, 'sine'); // C5
  setTimeout(() => playTone(659.25, 0.3, volume, 'sine'), 100); // E5
  setTimeout(() => playTone(783.99, 0.3, volume, 'sine'), 200); // G5
  setTimeout(() => playTone(1046.50, 0.5, volume, 'sine'), 300); // C6
}

/**
 * 播放升级音效
 * @param {number} volume - 音量
 */
function playLevelUpSound(volume) {
  // 上升的旋律
  playTone(440, 0.1, volume, 'triangle');
  setTimeout(() => playTone(554, 0.1, volume, 'triangle'), 100);
  setTimeout(() => playTone(659, 0.1, volume, 'triangle'), 200);
  setTimeout(() => playTone(880, 0.3, volume, 'triangle'), 300);
}

/**
 * 播放游戏结束音效
 * @param {number} volume - 音量
 */
function playGameOverSound(volume) {
  // 下降的旋律
  playTone(440, 0.3, volume, 'sawtooth');
  setTimeout(() => playTone(349, 0.3, volume, 'sawtooth'), 300);
  setTimeout(() => playTone(293, 0.4, volume, 'sawtooth'), 600);
  setTimeout(() => playTone(220, 0.6, volume, 'sawtooth'), 900);
}

/**
 * 播放技能音效
 * @param {number} volume - 音量
 */
function playSkillSound(volume) {
  // 威胁性的音效
  playTone(200, 0.2, volume, 'sawtooth');
  setTimeout(() => playTone(150, 0.3, volume, 'sawtooth'), 200);
}

/**
 * 播放伤害音效
 * @param {number} volume - 音量
 */
function playDamageSound(volume) {
  // 冲击音效
  playNoise(0.2, volume, 'lowpass');
  setTimeout(() => playTone(100, 0.3, volume, 'square'), 50);
}

/**
 * 播放奖励音效
 * @param {number} volume - 音量
 */
function playRewardSound(volume) {
  // 愉快的音效
  playTone(523.25, 0.1, volume, 'sine');
  setTimeout(() => playTone(659.25, 0.1, volume, 'sine'), 100);
  setTimeout(() => playTone(783.99, 0.2, volume, 'sine'), 200);
}

/**
 * 设置主音量
 * @param {number} volume - 音量(0-1)
 */
export function setMasterVolume(volume) {
  AUDIO_CONFIG.masterVolume = Math.max(0, Math.min(1, volume));
}

/**
 * 设置特定音效音量
 * @param {string} type - 音效类型
 * @param {number} volume - 音量(0-1)
 */
export function setSoundVolume(type, volume) {
  if (AUDIO_CONFIG.volumes[type] !== undefined) {
    AUDIO_CONFIG.volumes[type] = Math.max(0, Math.min(1, volume));
  }
}

/**
 * 启用/禁用音效
 * @param {boolean} enabled - 是否启用
 */
export function setSoundEnabled(enabled) {
  AUDIO_CONFIG.enabled = enabled;
  if (enabled && !audioContext) {
    initAudio();
  }
}

/**
 * 切换音效开关
 */
export function toggleSound() {
  setSoundEnabled(!AUDIO_CONFIG.enabled);
  return AUDIO_CONFIG.enabled;
}

/**
 * 获取当前音效配置
 */
export function getAudioConfig() {
  return { ...AUDIO_CONFIG };
}

/**
 * 设置音效预设
 * @param {string} presetName - 预设名称 ('classic', 'modern', 'minimal')
 */
export function setAudioPreset(presetName) {
  if (AUDIO_PRESETS[presetName]) {
    AUDIO_CONFIG.preset = presetName;
    return true;
  }
  return false;
}

/**
 * 获取当前音效预设
 */
export function getCurrentPreset() {
  return AUDIO_PRESETS[AUDIO_CONFIG.preset] || AUDIO_PRESETS.modern;
}

/**
 * 获取所有音效预设
 */
export function getAllPresets() {
  return AUDIO_PRESETS;
}

/**
 * 播放背景音乐
 * 使用简单的循环旋律
 */
export function playBGM() {
  if (!AUDIO_CONFIG.bgmEnabled || !audioContext) {
    return;
  }

  // 停止现有的背景音乐
  stopBGM();

  let noteIndex = 0;
  
  const playNextNote = () => {
    if (!AUDIO_CONFIG.bgmEnabled || !audioContext || audioContext.state === 'suspended') {
      // 等待用户交互恢复 audioContext
      bgmInterval = setTimeout(playNextNote, 1000);
      return;
    }

    const note = BGM_MELODY[noteIndex];
    
    if (note.note > 0) {
      // 创建音符
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(note.note, audioContext.currentTime);
      
      const volume = AUDIO_CONFIG.bgmVolume * AUDIO_CONFIG.masterVolume * 0.3;
      gainNode.gain.setValueAtTime(volume, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + note.duration);
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + note.duration);
    }
    
    noteIndex = (noteIndex + 1) % BGM_MELODY.length;
    
    // 安排下一个音符
    bgmInterval = setTimeout(playNextNote, note.duration * 1000);
  };
  
  playNextNote();
}

/**
 * 停止背景音乐
 */
export function stopBGM() {
  if (bgmInterval) {
    clearTimeout(bgmInterval);
    bgmInterval = null;
  }
}

/**
 * 设置背景音乐音量
 * @param {number} volume - 音量(0-1)
 */
export function setBGMVolume(volume) {
  AUDIO_CONFIG.bgmVolume = Math.max(0, Math.min(1, volume));
}

/**
 * 启用/禁用背景音乐
 * @param {boolean} enabled - 是否启用
 */
export function setBGMEnabled(enabled) {
  AUDIO_CONFIG.bgmEnabled = enabled;
  if (enabled) {
    playBGM();
  } else {
    stopBGM();
  }
}

/**
 * 切换背景音乐开关
 */
export function toggleBGM() {
  setBGMEnabled(!AUDIO_CONFIG.bgmEnabled);
  return AUDIO_CONFIG.bgmEnabled;
}

export default {
  initAudio,
  playSound,
  setMasterVolume,
  setSoundVolume,
  setSoundEnabled,
  toggleSound,
  getAudioConfig,
  AUDIO_CONFIG,
  AUDIO_PRESETS,
  setAudioPreset,
  getCurrentPreset,
  getAllPresets,
  playBGM,
  stopBGM,
  setBGMVolume,
  setBGMEnabled,
  toggleBGM
};
