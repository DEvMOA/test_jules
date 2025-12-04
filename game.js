// Constants
const BLOCK_SIZE = 40;
const WORLD_WIDTH = 200;
const WORLD_HEIGHT = 64;
const GRAVITY = 1500;
const JUMP_FORCE = -600;
const MOVE_SPEED = 200;
const REACH = 5 * BLOCK_SIZE;

const BLOCKS = {
    AIR: 0,
    DIRT: 1,
    GRASS: 2,
    STONE: 3,
    WOOD: 4,
    LEAVES: 5,
    BEDROCK: 6
};

const BLOCK_COLORS = {
    [BLOCKS.DIRT]: '#8B4513',   // SaddleBrown
    [BLOCKS.GRASS]: '#32CD32',  // LimeGreen
    [BLOCKS.STONE]: '#808080',  // Gray
    [BLOCKS.WOOD]: '#8B0000',   // DarkRed (Wood-ish)
    [BLOCKS.LEAVES]: '#006400', // DarkGreen
    [BLOCKS.BEDROCK]: '#333333' // DarkGray
};

const BLOCK_NAMES = {
    [BLOCKS.DIRT]: 'Dirt',
    [BLOCKS.GRASS]: 'Grass',
    [BLOCKS.STONE]: 'Stone',
    [BLOCKS.WOOD]: 'Wood',
    [BLOCKS.LEAVES]: 'Leaves',
    [BLOCKS.BEDROCK]: 'Bedrock'
};

// Classes
class World {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.blocks = new Uint8Array(width * height);
        this.generate();
    }

    get(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return BLOCKS.AIR;
        return this.blocks[y * this.width + x];
    }

    set(x, y, id) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
        this.blocks[y * this.width + x] = id;
    }

    generate() {
        for (let x = 0; x < this.width; x++) {
             // Surface height (Y coordinate). Y increases downwards.
             // Sky is 0. Ground is lower (higher Y).
             const surfaceY = Math.floor(this.height / 3 + Math.sin(x / 8) * 4 + Math.random() * 2);

             for (let y = 0; y < this.height; y++) {
                 if (y >= this.height - 1) {
                     this.set(x, y, BLOCKS.BEDROCK);
                 } else if (y > surfaceY + 5) {
                     this.set(x, y, BLOCKS.STONE);
                 } else if (y > surfaceY) {
                     this.set(x, y, BLOCKS.DIRT);
                 } else if (y === surfaceY) {
                     this.set(x, y, BLOCKS.GRASS);
                 } else {
                     this.set(x, y, BLOCKS.AIR);
                 }
             }

             // Simple Tree Generation
             if (x > 5 && x < this.width - 5 && Math.random() < 0.05) {
                 const treeBaseY = surfaceY - 1;
                 // Trunk
                 for (let i = 0; i < 4; i++) {
                     this.set(x, treeBaseY - i, BLOCKS.WOOD);
                 }
                 // Leaves
                 for (let lx = x - 2; lx <= x + 2; lx++) {
                     for (let ly = treeBaseY - 5; ly <= treeBaseY - 3; ly++) {
                         if (Math.abs(lx - x) === 2 && Math.abs(ly - (treeBaseY - 5)) === 2) continue; // Rounded corners
                         this.set(lx, ly, BLOCKS.LEAVES);
                     }
                 }
             }
        }
    }

    draw(ctx, camX, camY, viewW, viewH) {
        const startX = Math.floor(camX / BLOCK_SIZE);
        const endX = Math.ceil((camX + viewW) / BLOCK_SIZE);
        const startY = Math.floor(camY / BLOCK_SIZE);
        const endY = Math.ceil((camY + viewH) / BLOCK_SIZE);

        for (let x = startX; x <= endX; x++) {
            for (let y = startY; y <= endY; y++) {
                const block = this.get(x, y);
                if (block !== BLOCKS.AIR) {
                    ctx.fillStyle = BLOCK_COLORS[block] || 'magenta';
                    // Add simple border
                    ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
                    // Lighten top and left for 3D effect? Nah, keep flat for now.
                }
            }
        }
    }
}

class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 0.6 * BLOCK_SIZE;
        this.height = 1.8 * BLOCK_SIZE;
        this.vx = 0;
        this.vy = 0;
        this.grounded = false;
        this.selectedBlock = BLOCKS.DIRT;
    }

    update(dt) {
        // Horizontal Movement
        if (keys['KeyA'] || keys['ArrowLeft']) {
            this.vx = -MOVE_SPEED;
        } else if (keys['KeyD'] || keys['ArrowRight']) {
            this.vx = MOVE_SPEED;
        } else {
            this.vx = 0;
        }

        // Jumping
        if ((keys['Space'] || keys['ArrowUp'] || keys['KeyW']) && this.grounded) {
            this.vy = JUMP_FORCE;
            this.grounded = false;
        }

        // Apply Gravity
        this.vy += GRAVITY * dt;

        // Apply velocity
        this.x += this.vx * dt;
        this.checkCollision(true); // Check X collision

        this.y += this.vy * dt;
        this.checkCollision(false); // Check Y collision
    }

    checkCollision(horizontal) {
        // Get surrounding blocks
        const startX = Math.floor(this.x / BLOCK_SIZE);
        const endX = Math.floor((this.x + this.width) / BLOCK_SIZE);
        const startY = Math.floor(this.y / BLOCK_SIZE);
        const endY = Math.floor((this.y + this.height) / BLOCK_SIZE);

        for (let y = startY; y <= endY; y++) {
            for (let x = startX; x <= endX; x++) {
                const block = world.get(x, y);
                if (block !== BLOCKS.AIR) {
                    if (horizontal) {
                        if (this.vx > 0) {
                            this.x = x * BLOCK_SIZE - this.width - 0.01;
                        } else if (this.vx < 0) {
                            this.x = (x + 1) * BLOCK_SIZE + 0.01;
                        }
                        this.vx = 0;
                    } else {
                        if (this.vy > 0) { // Falling
                            this.y = y * BLOCK_SIZE - this.height - 0.01;
                            this.grounded = true;
                            this.vy = 0;
                        } else if (this.vy < 0) { // Jumping up
                            this.y = (y + 1) * BLOCK_SIZE + 0.01;
                            this.vy = 0;
                        }
                    }
                    return;
                }
            }
        }
        if (!horizontal && this.vy > 0) {
             this.grounded = false;
        }
    }

    draw(ctx) {
        ctx.fillStyle = 'blue';
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Draw Eyes (direction)
        ctx.fillStyle = 'white';
        const eyeX = this.vx >= 0 ? this.x + this.width - 10 : this.x + 2;
        ctx.fillRect(eyeX, this.y + 5, 8, 8);
    }
}

// Game State
const world = new World(WORLD_WIDTH, WORLD_HEIGHT);
// Find spawn point
let spawnY = 0;
for(let y=0; y<WORLD_HEIGHT; y++) {
    if (world.get(50, y) !== BLOCKS.AIR) {
        spawnY = (y - 3) * BLOCK_SIZE;
        break;
    }
}

const player = new Player(50 * BLOCK_SIZE, spawnY);
const camera = { x: 0, y: 0 };
let lastTime = 0;

// Initialize Canvas
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);
resize();

// UI
const hotbar = document.getElementById('hotbar');
const INVENTORY = [BLOCKS.DIRT, BLOCKS.GRASS, BLOCKS.STONE, BLOCKS.WOOD, BLOCKS.LEAVES];

function initUI() {
    hotbar.innerHTML = '';
    INVENTORY.forEach((blockId, index) => {
        const slot = document.createElement('div');
        slot.className = 'slot';
        if (player.selectedBlock === blockId) slot.classList.add('active');

        // Simple Color Preview
        slot.style.backgroundColor = BLOCK_COLORS[blockId];
        slot.innerText = index + 1;

        slot.addEventListener('click', () => {
            player.selectedBlock = blockId;
            updateUI();
        });

        hotbar.appendChild(slot);
    });
}

function updateUI() {
    const slots = hotbar.children;
    for (let i = 0; i < slots.length; i++) {
        slots[i].classList.remove('active');
        if (INVENTORY[i] === player.selectedBlock) {
            slots[i].classList.add('active');
        }
    }
}
initUI();

// Input
const keys = {};
window.addEventListener('keydown', e => {
    keys[e.code] = true;

    if (e.key >= '1' && e.key <= '5') {
        const idx = parseInt(e.key) - 1;
        if (INVENTORY[idx]) {
            player.selectedBlock = INVENTORY[idx];
            updateUI();
        }
    }
});
window.addEventListener('keyup', e => keys[e.code] = false);

const mouse = { x: 0, y: 0 };
window.addEventListener('mousemove', e => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
});

window.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Convert to world coordinates
    const wx = mx + camera.x;
    const wy = my + camera.y;

    const bx = Math.floor(wx / BLOCK_SIZE);
    const by = Math.floor(wy / BLOCK_SIZE);

    // Distance Check
    const dist = Math.hypot((player.x + player.width/2) - (wx), (player.y + player.height/2) - (wy));
    if (dist > REACH) return;

    if (e.button === 0) { // Left Click: Break
        if (world.get(bx, by) !== BLOCKS.BEDROCK) {
            world.set(bx, by, BLOCKS.AIR);
        }
    } else if (e.button === 2) { // Right Click: Place
        // Check collision with player
        if (bx >= Math.floor(player.x / BLOCK_SIZE) && bx <= Math.floor((player.x + player.width) / BLOCK_SIZE) &&
            by >= Math.floor(player.y / BLOCK_SIZE) && by <= Math.floor((player.y + player.height) / BLOCK_SIZE)) {
            return; // Don't place inside player
        }

        if (world.get(bx, by) === BLOCKS.AIR) {
             world.set(bx, by, player.selectedBlock);
        }
    }
});

// Prevent context menu
window.addEventListener('contextmenu', e => e.preventDefault());


// Main Loop
function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / 1000, 0.1); // Cap dt
    lastTime = timestamp;

    update(dt);
    draw();

    requestAnimationFrame(gameLoop);
}

function update(dt) {
    player.update(dt);

    // Update Camera to follow player
    camera.x = player.x + player.width / 2 - canvas.width / 2;
    camera.y = player.y + player.height / 2 - canvas.height / 2;

    // Clamp Camera logic if needed
}

function draw() {
    ctx.fillStyle = "#87CEEB";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(-Math.floor(camera.x), -Math.floor(camera.y));

    world.draw(ctx, camera.x, camera.y, canvas.width, canvas.height);
    player.draw(ctx);

    // Draw Selection Highlight
    const wx = mouse.x + camera.x;
    const wy = mouse.y + camera.y;
    const bx = Math.floor(wx / BLOCK_SIZE);
    const by = Math.floor(wy / BLOCK_SIZE);

    const dist = Math.hypot((player.x + player.width/2) - (wx), (player.y + player.height/2) - (wy));

    if (dist <= REACH) {
        ctx.strokeStyle = "rgba(0, 0, 0, 0.5)";
        ctx.lineWidth = 2;
        ctx.strokeRect(bx * BLOCK_SIZE, by * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
    }

    ctx.restore();
}

requestAnimationFrame(gameLoop);
