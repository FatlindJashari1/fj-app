const API = 'http://localhost:3000';
const params = new URLSearchParams(window.location.search);
const projectId = params.get('projectId');

const canvas = document.getElementById('drawingCanvas');
const ctx = canvas.getContext('2d');
const saveBtn = document.getElementById('saveDrawingBtn');
const undoBtn = document.getElementById('undoBtn');
const clearBtn = document.getElementById('clearBtn');
const backBtn = document.getElementById('backBtn');
const colorPicker = document.getElementById('colorPicker');
const sizePicker = document.getElementById('sizePicker');
const projectMeta = document.getElementById('projectMeta');
const drawingTitle = document.getElementById('drawingTitle');
const toolButtons = document.querySelectorAll('.tool-btn');

if (!projectId) {
  alert('Mungon projectId.');
  window.location.href = 'index.html';
}

let currentTool = 'pen';
let drawing = false;
let startX = 0;
let startY = 0;
const history = [];

function setupCanvas() {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  pushHistory();
}

function drawGrid() {
  ctx.save();
  ctx.strokeStyle = '#eef2f6';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 25) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 25) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function pushHistory() {
  history.push(canvas.toDataURL('image/png'));
  if (history.length > 60) history.shift();
}

function restoreFromDataURL(dataUrl) {
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  };
  img.src = dataUrl;
}

function getPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function setTool(tool) {
  currentTool = tool;
  toolButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
}

function drawArrow(x1, y1, x2, y2, color, lineWidth) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLength = 12;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - headLength * Math.cos(angle - Math.PI / 6), y2 - headLength * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - headLength * Math.cos(angle + Math.PI / 6), y2 - headLength * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSymbol(type, x, y) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#1f2d3d';
  ctx.fillStyle = '#ffffff';

  if (type === 'radiator') {
    ctx.fillRect(x - 35, y - 12, 70, 24);
    ctx.strokeRect(x - 35, y - 12, 70, 24);
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x - 28 + i * 10, y - 10);
      ctx.lineTo(x - 28 + i * 10, y + 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#1f2d3d';
    ctx.font = '12px Segoe UI';
    ctx.fillText('RAD', x - 14, y + 30);
  }

  if (type === 'boiler') {
    ctx.fillRect(x - 22, y - 28, 44, 56);
    ctx.strokeRect(x - 22, y - 28, 44, 56);
    ctx.beginPath();
    ctx.arc(x, y + 10, 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1f2d3d';
    ctx.font = '12px Segoe UI';
    ctx.fillText('BOILER', x - 24, y + 42);
  }

  if (type === 'sanitari') {
    ctx.beginPath();
    ctx.moveTo(x, y - 22);
    ctx.quadraticCurveTo(x + 22, y, x, y + 22);
    ctx.quadraticCurveTo(x - 22, y, x, y - 22);
    ctx.stroke();
    ctx.fillStyle = '#1f2d3d';
    ctx.font = '12px Segoe UI';
    ctx.fillText('SAN', x - 13, y + 36);
  }

  if (type === 'klima') {
    ctx.fillRect(x - 34, y - 14, 68, 28);
    ctx.strokeRect(x - 34, y - 14, 68, 28);
    ctx.beginPath();
    ctx.moveTo(x - 26, y + 6);
    ctx.lineTo(x + 26, y + 6);
    ctx.stroke();
    ctx.fillStyle = '#1f2d3d';
    ctx.font = '12px Segoe UI';
    ctx.fillText('KLIMA', x - 20, y + 34);
  }

  ctx.restore();
}

canvas.addEventListener('mousedown', (e) => {
  const p = getPoint(e);
  startX = p.x;
  startY = p.y;

  if (['radiator', 'boiler', 'sanitari', 'klima'].includes(currentTool)) {
    drawSymbol(currentTool, p.x, p.y);
    pushHistory();
    return;
  }

  if (currentTool === 'text') {
    const value = prompt('Shkruaj tekstin:');
    if (value) {
      ctx.save();
      ctx.fillStyle = colorPicker.value;
      ctx.font = `${Math.max(12, Number(sizePicker.value) * 4)}px Segoe UI`;
      ctx.fillText(value, p.x, p.y);
      ctx.restore();
      pushHistory();
    }
    return;
  }

  drawing = true;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
});

canvas.addEventListener('mousemove', (e) => {
  if (!drawing) return;

  const p = getPoint(e);

  if (currentTool === 'pen' || currentTool === 'erase' || currentTool === 'supply' || currentTool === 'return') {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (currentTool === 'erase') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Number(sizePicker.value) * 3;
    } else if (currentTool === 'supply') {
      ctx.strokeStyle = '#d8222a';
      ctx.lineWidth = Math.max(3, Number(sizePicker.value));
    } else if (currentTool === 'return') {
      ctx.strokeStyle = '#1f63cc';
      ctx.lineWidth = Math.max(3, Number(sizePicker.value));
    } else {
      ctx.strokeStyle = colorPicker.value;
      ctx.lineWidth = Number(sizePicker.value);
    }

    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (!drawing) return;
  drawing = false;

  if (currentTool === 'arrow') {
    const p = getPoint(e);
    drawArrow(startX, startY, p.x, p.y, colorPicker.value, Number(sizePicker.value));
  }

  pushHistory();
});

canvas.addEventListener('mouseleave', () => {
  if (!drawing) return;
  drawing = false;
  pushHistory();
});

toolButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

undoBtn.addEventListener('click', () => {
  if (history.length <= 1) return;
  history.pop();
  restoreFromDataURL(history[history.length - 1]);
});

clearBtn.addEventListener('click', () => {
  const ok = confirm('A je i sigurt qe do ta pastrosh vizatimin?');
  if (!ok) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawGrid();
  pushHistory();
});

saveBtn.addEventListener('click', async () => {
  const drawingData = canvas.toDataURL('image/png');

  const res = await fetch(`${API}/projects/${projectId}/drawing`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ drawingData }),
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'Gabim gjate ruajtjes se vizatimit.');
    return;
  }

  alert('Vizatimi u ruajt me sukses.');
});

backBtn.addEventListener('click', () => {
  window.location.href = 'index.html';
});

async function loadProject() {
  const res = await fetch(`${API}/projects/${projectId}`);
  const project = await res.json();

  if (!res.ok) {
    alert(project.error || 'Projekti nuk u gjet.');
    window.location.href = 'index.html';
    return;
  }

  drawingTitle.textContent = `Vizatimi: ${project.name}`;
  projectMeta.innerHTML = `<strong>Pronari/Projekti:</strong> ${project.name} | <strong>Siperfaqja:</strong> ${project.area}m² | <strong>Dhoma:</strong> ${project.rooms}`;

  if (project.drawing_data) {
    restoreFromDataURL(project.drawing_data);
    history.length = 0;
    history.push(project.drawing_data);
  }
}

setupCanvas();
loadProject();
