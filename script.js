// ==========================================
// 1. SETUP & VARIABLES
// ==========================================
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d', { alpha: true }); 

let currentColor = '#00ffff'; 
let drawing = false;
let imageStack = [];
let autoDrawing = false;
let autoAngle = 0;
let isParticleMode = false;
let particles = [];
let currentSlices = 8; 
let isZenMode = false;
let isAnarchyMode = false; 

const AudioContext = window.AudioContext || window.webkitAudioContext;
const audioCtx = new AudioContext();
let lastSoundTime = 0;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function setColor(color) { currentColor = color; }

function triggerShake() {
  canvas.classList.add('shake');
  setTimeout(() => canvas.classList.remove('shake'), 300);
}

function playBlip() {
  const now = Date.now();
  if (now - lastSoundTime < (isAnarchyMode ? 15 : 40)) return; 
  lastSoundTime = now;

  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  
  osc.type = isAnarchyMode ? 'sawtooth' : 'sine'; 
  osc.frequency.value = isAnarchyMode ? (100 + Math.random() * 1000) : (300 + Math.random() * 400); 
  
  gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
  
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  
  osc.start();
  osc.stop(audioCtx.currentTime + 0.1);
}

// ==========================================
// 2. MOUSE & DRAWING EVENTS
// ==========================================
canvas.addEventListener('mousedown', (e) => {
  if (audioCtx.state === 'suspended') audioCtx.resume(); 
  imageStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
  if (imageStack.length > 10) imageStack.shift(); 
  drawing = true;
});

canvas.addEventListener('mousemove', (e) => {
  if (!drawing) return; 
  playBlip(); 

  if (isAnarchyMode) {
    // In anarchy, just explode particles everywhere
    for(let i=0; i<5; i++) {
      createParticles(e.clientX + (Math.random()*100-50), e.clientY + (Math.random()*100-50));
    }
    return;
  }

  if (isParticleMode) {
    createParticles(e.clientX, e.clientY);
    return;
  }

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const angleStep = (Math.PI * 2) / currentSlices;

  for (let i = 0; i < currentSlices; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleStep * i);
    ctx.globalCompositeOperation = 'lighter'; 

    ctx.beginPath();
    ctx.arc(e.clientX - cx, e.clientY - cy, 3, 0, Math.PI * 2);
    ctx.fillStyle = currentColor;
    ctx.fill();
    ctx.restore();
  }
});

canvas.addEventListener('mouseup', () => drawing = false);
canvas.addEventListener('mouseleave', () => drawing = false);

// ==========================================
// 3. BUTTON CONTROLS
// ==========================================
document.getElementById('clear-btn').addEventListener('click', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  imageStack = [];
  particles = [];
  triggerShake();
});

document.getElementById('save-btn').addEventListener('click', () => {
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = canvas.width;
  tempCanvas.height = canvas.height;
  const tempCtx = tempCanvas.getContext('2d');
  
  if (isZenMode) {
    const grad = tempCtx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#0a0a0f');
    grad.addColorStop(0.5, '#1a0b2e');
    grad.addColorStop(1, '#0b2e1a');
    tempCtx.fillStyle = grad;
  } else {
    tempCtx.fillStyle = '#0a0a0f';
  }
  tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
  tempCtx.drawImage(canvas, 0, 0);

  const link = document.createElement('a');
  link.download = 'kaleidoscope.png';
  link.href = tempCanvas.toDataURL();
  link.click();
});

document.getElementById('mode-btn').addEventListener('click', (e) => {
  isParticleMode = !isParticleMode;
  e.target.innerText = isParticleMode ? "Switch to Line Mode" : "Switch to Particle Mode";
  triggerShake();
});

document.getElementById('bg-btn').addEventListener('click', (e) => {
  isZenMode = !isZenMode;
  if (isZenMode) {
    document.body.classList.add('zen-mode'); 
    e.target.style.background = 'rgba(138, 43, 226, 0.5)'; 
    e.target.innerText = "Disable Zen Background";
  } else {
    document.body.classList.remove('zen-mode'); 
    e.target.style.background = 'rgba(255, 255, 255, 0.1)'; 
    e.target.innerText = "Toggle Zen Background";
  }
  triggerShake(); 
});

// THE FUN BUTTON LOGIC
document.getElementById('fun-btn').addEventListener('click', (e) => {
  isAnarchyMode = !isAnarchyMode;
  if (isAnarchyMode) {
    e.target.style.background = 'rgba(255, 0, 0, 0.8)';
    e.target.style.color = 'yellow';
    e.target.innerText = "ANARCHY ON";
    triggerShake();
    // Explosion on click
    for(let i=0; i<100; i++) {
      createParticles(canvas.width/2 + (Math.random()*400-200), canvas.height/2 + (Math.random()*400-200));
    }
  } else {
    e.target.style.background = 'rgba(255, 50, 50, 0.2)';
    e.target.style.color = 'white';
    e.target.innerText = "FUN (Anarchy)";
    // Clear the screen when turning it off so the text goes away
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
  }
});

document.getElementById('slices-slider').addEventListener('input', (e) => {
  currentSlices = parseInt(e.target.value);
  document.getElementById('slice-val').innerText = currentSlices;
  ctx.clearRect(0, 0, canvas.width, canvas.height); 
});

window.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
    if (imageStack.length > 0) ctx.putImageData(imageStack.pop(), 0, 0);
  }
});

// ==========================================
// 4. AUTO-DRAW
// ==========================================
document.getElementById('auto-btn').addEventListener('click', () => {
  autoDrawing = !autoDrawing;
  document.getElementById('auto-btn').style.background = autoDrawing ? 'rgba(0, 255, 255, 0.5)' : 'rgba(255, 255, 255, 0.1)';
  if (autoDrawing) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    drawAuto();
  }
});

function drawAuto() {
  if (!autoDrawing) return;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const angleStep = (Math.PI * 2) / currentSlices;

  autoAngle += isAnarchyMode ? 0.3 : 0.05; 
  const radius = 150 + 50 * Math.sin(autoAngle * 5);
  const x = cx + radius * Math.cos(autoAngle);
  const y = cy + radius * Math.sin(autoAngle);

  for (let i = 0; i < currentSlices; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleStep * i);
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.arc(x - cx, y - cy, 2, 0, Math.PI * 2);
    ctx.fillStyle = isAnarchyMode ? `hsl(${Math.random()*360}, 100%, 50%)` : currentColor;
    ctx.fill();
    ctx.restore();
  }
  if (Math.random() < 0.2) playBlip(); 
  requestAnimationFrame(drawAuto);
}

// ==========================================
// 5. PARTICLES & THE HUSS HUSS TEXT
// ==========================================
function createParticles(x, y) {
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 / 8) * i;
    const speed = isAnarchyMode ? Math.random() * 15 + 5 : Math.random() * 5 + 2; 
    particles.push({
      x: x, y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.0,
      color: isAnarchyMode ? `hsl(${Math.random()*360}, 100%, 50%)` : currentColor
    });
  }
}

function animateParticles() {
  if (particles.length === 0 && !isParticleMode && !isAnarchyMode) {
    requestAnimationFrame(animateParticles);
    return;
  }

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const angleStep = (Math.PI * 2) / currentSlices;

  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx; 
    p.y += p.vy; 
    p.life -= isAnarchyMode ? 0.05 : 0.02; 

    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    for (let j = 0; j < currentSlices; j++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleStep * j);
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      ctx.arc(p.x - cx, p.y - cy, 3 * p.life, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fill();
      ctx.restore();
    }
  }

  // DRAW THE HUSS HUSS TEXT
  if (isAnarchyMode) {
    ctx.save();
    // Violent shaking effect
    const shakeX = (Math.random() - 0.5) * 30;
    const shakeY = (Math.random() - 0.5) * 30;
    ctx.translate(canvas.width / 2 + shakeX, canvas.height / 2 + shakeY);
    
    // Font style
    ctx.font = "bold 120px Impact, sans-serif"; 
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Neon red glow
    ctx.shadowColor = "#ff0000";
    ctx.shadowBlur = 40;
    ctx.fillStyle = "white";
    
    ctx.fillText("HUSS HUSS", 0, 0);
    ctx.restore();
  }

  requestAnimationFrame(animateParticles);
}
animateParticles(); 

// ==========================================
// 6. TUTORIAL (UPDATED)
// ==========================================
const tutorialSteps = [
  { elementId: 'palette', title: 'Color Palette', text: 'Click these glowing circles to change your drawing color!' },
  { elementId: 'fun-btn', title: 'ANARCHY MODE', text: 'Click this for absolute chaos. Rainbow particles, loud sounds, and HUSS HUSS.' },
  { elementId: 'bg-btn', title: 'Zen Background', text: 'Click here to toggle a beautiful, animated space background.' },
  { elementId: 'mode-btn', title: 'Particle Mode', text: 'Toggle this to explode glowing particles instead of drawing lines.' },
  { elementId: 'auto-btn', title: 'Auto-Draw', text: 'Click here to let the math draw a spinning Spirograph for you.' },
  { elementId: 'clear-btn', title: 'Clear & Undo', text: 'Click here to wipe the screen, or press Ctrl+Z on your keyboard to undo a line.' },
  { elementId: 'save-btn', title: 'Save Your Art', text: 'Click here to download a high-quality PNG of your creation!' }
];

let currentTutorialStep = 0;
const overlay = document.getElementById('tutorial-overlay');
const tutTitle = document.getElementById('tutorial-title');
const tutText = document.getElementById('tutorial-text');
const tutNextBtn = document.getElementById('tutorial-next');

function showTutorialStep() {
  if (currentTutorialStep >= tutorialSteps.length) {
    endTutorial();
    return;
  }
  document.querySelectorAll('.spotlight-active').forEach(el => el.classList.remove('spotlight-active'));
  const step = tutorialSteps[currentTutorialStep];
  const targetElement = document.getElementById(step.elementId);
  if (targetElement) targetElement.classList.add('spotlight-active');
  
  tutTitle.innerText = step.title;
  tutText.innerText = step.text;
  overlay.style.display = 'flex';
  
  if (currentTutorialStep === tutorialSteps.length - 1) tutNextBtn.innerText = 'Start Drawing!';
}

function endTutorial() {
  overlay.style.display = 'none';
  document.querySelectorAll('.spotlight-active').forEach(el => el.classList.remove('spotlight-active'));
  localStorage.setItem('tutorialSeen', 'true');
}

tutNextBtn.addEventListener('click', () => {
  currentTutorialStep++;
  showTutorialStep();
});

document.getElementById('help-btn').addEventListener('click', () => {
  currentTutorialStep = 0;
  showTutorialStep();
});

window.addEventListener('load', () => {
  if (!localStorage.getItem('tutorialSeen')) {
    currentTutorialStep = 0;
    showTutorialStep();
  }
});
