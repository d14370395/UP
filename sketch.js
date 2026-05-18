
let player;
let platforms = [];
let items = []; 
let rainbows = []; 
let particles = []; 
let score = 0;
let gravity = 0.5;
let jumpForce = -11; 
let dashForce = -16; 
let cameraY = 0;

// --- 夥伴系統變數 ---
let partner = null;      
let cageItem = null;    
let playerHistory = [];  
let cageCooldownScore = 200; 

// --- 天氣與時間 ---
let stars = []; 
let dayDuration = 3600; 

// --- 尖刺 ---
let spikeY = 800; 
let constantSpikeSpeed = 0.8; 

// --- 設備與觸控偵測變數 ---
let isMobileDevice = false;
let touchStartX = 0; 

function setup() {
  createCanvas(windowWidth, windowHeight);
  noSmooth();
  
  // 偵測是否為行動裝置
  isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  
  if (isMobileDevice) {
    gravity = 0.45;
    jumpForce = -10;
    dashForce = -14;
  }

  resetGame();
  
  stars = [];
  for(let i=0; i<40; i++) stars.push({x: random(windowWidth), y: random(windowHeight), size: random(1, 2.5)});
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function resetGame() {
  score = 0; cameraY = 0; particles = [];
  spikeY = height + 200; 
  partner = null; cageItem = null; playerHistory = [];
  cageCooldownScore = 200; 
  
  player = { x: width / 2 - 12, y: height - 100, w: 24, h: 20, vy: 0, dashTimer: 0, jumpCount: 0, coyoteCounter: 0, jumpBuffer: 0, onGround: false };
  platforms = []; items = []; rainbows = [];
  
  platforms.push({ x: 0, y: height - 20, w: width, h: 20, scored: true });
  
  let startPlatCount = ceil(height / 60); 
  for (let i = 1; i < startPlatCount; i++) spawnPlatform(height - 20 - i * 80);
  loop();
}

function spawnPlatform(yPos) {
  let platW = isMobileDevice ? 60 : 70;
  let px = random(20, width - (platW + 20));
  platforms.push({ x: px, y: yPos, w: platW, h: 15, scored: false });
  
  if (score >= cageCooldownScore && partner === null && cageItem === null) {
    cageItem = { x: px + (platW/2 - 20), y: yPos - 40, w: 40, h: 40, pY: yPos };
  } else {
    let r = random(1);
    if (r < 0.1) items.push({ x: px + (platW/2 - 10), y: yPos - 25, w: 20, h: 20, type: 'nip', collected: false });
    else if (r < 0.3) items.push({ x: px + (platW/2 - 7), y: yPos - 20, w: 15, h: 15, type: 'can', collected: false });
  }
}

function createSplash(x, y, col) {
  for (let i = 0; i < 5; i++) {
    particles.push({ x: x, y: y, vx: random(-2.5, 2.5), vy: random(-2, -4), size: random(5, 8), col: col, life: 200 });
  }
}

function draw() {
  drawSmoothSky(); 

  let targetCameraY = player.y - (height * 0.6);
  if (targetCameraY < cameraY) cameraY = lerp(cameraY, targetCameraY, 0.1);

  push();
  translate(0, -cameraY); 
  
  // 物理邏輯
  let currentGravity = player.vy > 0 ? gravity * 1.6 : gravity;
  player.vy += currentGravity;
  player.y += player.vy;
  
  // --- 左右移動控制（電腦/手機完美分流） ---
  let isMovingLeft = keyIsDown(LEFT_ARROW);
  let isMovingRight = keyIsDown(RIGHT_ARROW);
  
  if (isMobileDevice) {
    if (touches.length > 0) {
      let diffX = touches[0].x - touchStartX;
      if (diffX < -15) { player.x -= 5.5; isMovingLeft = true; } 
      else if (diffX > 15) { player.x += 5.5; isMovingRight = true; }
    }
  } else {
    // 電腦鍵盤暢玩
    if (isMovingLeft) player.x -= 5.5;
    if (isMovingRight) player.x += 5.5;
  }
  player.x = constrain(player.x, 0, width - player.w);

  if (player.onGround) player.coyoteCounter = 8; else player.coyoteCounter--;
  if (player.jumpBuffer > 0) player.jumpBuffer--;

  if (player.jumpBuffer > 0 && player.coyoteCounter > 0) {
    player.vy = jumpForce; player.jumpCount = 1; player.jumpBuffer = 0; player.coyoteCounter = 0; player.onGround = false;
    createSplash(player.x + player.w/2, player.y + player.h, color(255, 210, 150, 180)); 
  }

  // 夥伴路徑記錄
  playerHistory.push({x: player.x, y: player.y, vy: player.vy, facing: isMovingLeft});
  if (playerHistory.length > 12) playerHistory.shift();

  // 彩虹尾巴
  if (player.dashTimer > 0) {
    player.dashTimer--;
    rainbows.push({ x: player.x + player.w / 2, y: player.y + player.h / 2, life: 15 });
  }
  for (let i = rainbows.length - 1; i >= 0; i--) {
    let rb = rainbows[i];
    let macColors = ['#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF'];
    fill(macColors[i % 4]);
    noStroke(); rect(rb.x - 10, rb.y, 20, 8, 4);
    rb.life--; if (rb.life <= 0) rainbows.splice(i, 1);
  }

  // 粒子
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life -= 15;
    noStroke(); fill(red(p.col), green(p.col), blue(p.col), p.life);
    ellipse(p.x, p.y, p.size * (1 + abs(p.vx)*0.1), p.size * (1 - abs(p.vy)*0.1));
    if (p.life <= 0) particles.splice(i, 1);
  }

  // 平台與夥伴繪製
  let wasOnGround = player.onGround;
  player.onGround = false; 
  for (let i = platforms.length - 1; i >= 0; i--) {
    let p = platforms[i];
    noStroke(); 
    fill(210, 180, 140); rect(p.x, p.y, p.w, p.h, 4); 
    fill(144, 238, 144); rect(p.x, p.y, p.w, 5, 2);
    if (player.vy > 0 && player.x + player.w > p.x && player.x < p.x + p.w &&
        player.y + player.h >= p.y && player.y + player.h <= p.y + p.h + player.vy) {
      player.y = p.y - player.h; player.vy = 0; player.jumpCount = 0; player.onGround = true; 
      if (!wasOnGround) createSplash(player.x + player.w/2, player.y + player.h, color(255, 190, 140, 150)); 
    }
    if (!p.scored && player.y < p.y) { p.scored = true; score++; }
    if (p.y > cameraY + height + 100) { platforms.splice(i, 1); spawnPlatform(cameraY - 50); }
  }

  // 解救貓咪牢籠
  if (cageItem) {
    drawCage(cageItem.x, cageItem.y);
    if (player.x + player.w > cageItem.x && player.x < cageItem.x + cageItem.w && 
        player.y + player.h > cageItem.y && player.y < cageItem.y + cageItem.h) {
      partner = { active: true }; cageItem = null;
    } else if (cageItem.pY > cameraY + height + 100) cageItem = null;
  }

  // 繪製夥伴跟隨
  if (partner && playerHistory.length > 0) {
    let pos = playerHistory[0]; 
    drawJuicyOriginalCat(pos.x, pos.y, player.w, player.h, pos.facing, color(180, 200, 255, 200), pos.vy); 
  }

  // 道具
  for (let i = items.length - 1; i >= 0; i--) {
    let it = items[i];
    if (!it.collected) {
      noStroke(); 
      if (it.type === 'can') drawCan(it.x, it.y); else drawCatnip(it.x, it.y);
      if (player.x + player.w > it.x && player.x < it.x + it.w && player.y + player.h > it.y && player.y < it.y + it.h) {
        it.collected = true;
        if (it.type === 'can') score += 10;
        else { player.vy = dashForce; player.dashTimer = 40; player.jumpCount = 0; score += 5; }
      }
    }
    if (it.y > cameraY + height + 100) items.splice(i, 1);
  }

  let distSpike = spikeY - player.y; 
  if (distSpike > height + 20) spikeY -= constantSpikeSpeed * 20; 
  else if (distSpike > height - 80) spikeY -= constantSpikeSpeed * 5;  
  else spikeY -= constantSpikeSpeed;      
  drawSpikes(spikeY); 

  drawJuicyOriginalCat(player.x, player.y, player.w, player.h, isMovingLeft, color(255, 165, 0), player.vy); 
  pop();

  drawUI();

  // 替死與死亡檢查
  if (player.y > cameraY + height || (player.y + player.h) > spikeY - 5) {
    if (partner) {
      partner = null; 
      cageCooldownScore = score + 60; 
      player.vy = -18;          
      player.jumpCount = 1;     
      player.onGround = false;  
      createSplash(player.x, player.y, color(150, 180, 255, 180));
    } else {
      showGameOver();
    }
  }
}

// --- 手機觸控事件（限定手機設備才生效） ---
function touchStarted() {
  if (!isMobileDevice) return; // 關鍵安全防線：如果是電腦點擊滑鼠，直接跳出不執行！
  
  if (touches.length > 0) {
    touchStartX = touches[0].x;
  }
  
  if (!isLooping()) { resetGame(); return false; }
  
  player.jumpBuffer = 10; 
  if (!player.onGround && player.jumpCount === 1) { 
    player.vy = jumpForce; 
    player.jumpCount = 2; 
    player.jumpBuffer = 0; 
  }
  return false; 
}

// --- 電腦滑鼠點擊事件（專門給電腦點擊死亡畫面重來用） ---
function mousePressed() {
  if (isMobileDevice) return; // 如果是手機，交給 touchStarted 處理
  
  if (!isLooping()) { 
    resetGame(); 
  }
}

function drawJuicyOriginalCat(x, y, w, h, isFacingLeft, bodyCol, vy) {
  push();
  let stretch = map(constrain(abs(vy), 0, 15), 0, 15, 0, 6); 
  let finalW = w + (vy < 0 ? -stretch : stretch * 0.5);
  let finalH = h + (vy < 0 ? stretch : -stretch * 0.6);
  translate(x + w/2, y + h); if (isFacingLeft) scale(-1, 1);
  noStroke(); 
  let pSX = finalW / 12, pSY = finalH / 10;
  fill(bodyCol); rect(-5*pSX, -7*pSY, 10*pSX, 7*pSY); 
  rect(-4*pSX, -9*pSY, 3*pSX, 2*pSY); rect(2*pSX, -9*pSY, 3*pSX, 2*pSY); 
  fill(red(bodyCol)+30, green(bodyCol)+50, blue(bodyCol)+50, 180); rect(-4*pSX, -6*pSY, 8*pSX, 5*pSY); 
  fill(0); rect(-2*pSX, -5*pSY, 1*pSX, 2*pSY); rect(2*pSX, -5*pSY, 1*pSX, 2*pSY); 
  fill(255, 100, 100); rect(0, -4*pSY, 1*pSX, 1*pSY); 
  pop();
}

function drawCage(x, y) {
  push(); noStroke();
  drawJuicyOriginalCat(x + 8, y + 15, 24, 20, false, color(180, 200, 255, 180), 0);
  fill(120, 150); rect(x, y, 40, 5); rect(x, y + 35, 40, 5);
  for (let i = 0; i < 40; i += 10) rect(x + i, y, 3, 40);
  pop();
}

function drawUI() {
  push(); rectMode(CENTER); fill(255, 255, 255, 200); stroke(255, 182, 193); strokeWeight(3);
  rect(width/2, 35, 140, 45, 25); noStroke(); fill(255, 105, 180);
  textFont('Courier New'); textStyle(BOLD); textSize(22); textAlign(CENTER, CENTER);
  text("Score: " + score, width/2, 35); pop();
  
  if (isMobileDevice && score === 0) {
    fill(255, 255, 255, 150);
    textSize(14);
    textAlign(CENTER, CENTER);
    text("按住螢幕左右滑動移動 / 輕觸螢幕跳躍", width/2, height - 50);
  }
}

function drawSpikes(y) {
  push(); noStroke();
  let sW = 25; 
  for (let x = 0; x < width; x += sW) {
    fill(180, 180, 200); triangle(x, y, x + sW, y, x + sW / 2, y - 40);
    fill(200, 200, 220); triangle(x + 5, y, x + sW - 5, y, x + sW / 2, y - 30);
  }
  fill(160, 160, 180); rect(0, y, width, height + 500); 
  pop();
}

function drawCan(x, y) { noStroke(); fill(180); rect(x, y + 5, 16, 12, 2); fill('#FFB6C1'); rect(x, y + 8, 16, 5); }
function drawCatnip(x, y) { noStroke(); fill(180, 255, 180); ellipse(x + 10, y + 10, 18, 18); fill(255, 255, 255, 180); ellipse(x + 7, y + 7, 6, 6); }

function showGameOver() {
  fill(255, 255, 255, 180); rect(0, 0, width, height);
  push(); rectMode(CENTER); fill(255); stroke(255, 182, 193); strokeWeight(5); rect(width/2, height/2, 320, 180, 30); 
  noStroke(); textAlign(CENTER, CENTER); textFont('Courier New'); textStyle(BOLD);
  fill(255, 105, 180); textSize(32); text("Oh No!", width/2, height/2 - 35);
  fill(120); textSize(18); text("Final Score: " + score, width/2, height/2 + 10);
  
  let retryText = isMobileDevice ? "~ Tap Screen to Try Again ~" : "~ Press Up to Try Again ~";
  fill(255, 182, 193); textSize(14); text(retryText, width/2, height/2 + 55); pop();
  noLoop();
}

function drawSmoothSky() {
  let t = (frameCount % dayDuration) / dayDuration;
  let dayCol = color(135, 206, 235), sunsetCol = color(255, 160, 120), nightCol = color(30, 35, 80), dawnCol = color(180, 160, 220);
  let bgCol;
  if (t < 0.4) bgCol = dayCol; else if (t < 0.5) bgCol = lerpColor(dayCol, sunsetCol, map(t, 0.4, 0.5, 0, 1));
  else if (t < 0.6) bgCol = lerpColor(sunsetCol, nightCol, map(t, 0.5, 0.6, 0, 1)); else if (t < 0.85) bgCol = nightCol;
  else if (t < 0.95) bgCol = lerpColor(nightCol, dawnCol, map(t, 0.85, 0.95, 0, 1)); else bgCol = lerpColor(dawnCol, dayCol, map(t, 0.95, 1.0, 0, 1));
  background(bgCol);
  noStroke();
  if (t < 0.6) { let sunT = map(t, 0, 0.6, 0, 1); let sunY = height * 0.85 - sin(sunT * PI) * 200; fill(255, 255, 180, 200); ellipse(map(sunT, 0, 1, -100, width + 100), sunY, 45, 45); }
  if (t > 0.5) { let moonT = map(t, 0.5, 1.0, 0, 1); let moonY = height * 0.85 - sin(moonT * PI) * 200; let moonX = map(moonT, 0, 1, -100, width + 100); fill(255, 255, 240, 220); ellipse(moonX, moonY, 35, 35); fill(bgCol); ellipse(moonX + 8, moonY - 5, 32, 32); }
  if (t > 0.55 && t < 0.95) { let starAlpha = map(min(abs(t - 0.75), 0.2), 0, 0.2, 255, 0); for (let s of stars) { fill(255, 255, 255, starAlpha * (0.6 + 0.4 * sin(frameCount * 0.03 + s.x))); rect(s.x, s.y, s.size, s.size); } }
  
  fill(255, 255, 255, 100); for (let i = 0; i < 4; i++) { let cloudSpeed = 0.1 + i * 0.05; let cloudX = (frameCount * cloudSpeed + i * 150) % (width + 120) - 60; rect(cloudX, 30 + i * 60, 60, 24, 12); rect(cloudX + 15, 20 + i * 60, 35, 24, 12); }
}

function keyPressed() {
  if (!isLooping()) { if (keyCode === UP_ARROW) resetGame(); return; }
  if (keyCode === UP_ARROW) { player.jumpBuffer = 10; if (!player.onGround && player.jumpCount === 1) { player.vy = jumpForce; player.jumpCount = 2; player.jumpBuffer = 0; } }
}