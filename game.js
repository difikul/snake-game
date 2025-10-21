// Konstanty hry
const GRID_SIZE = 20;
const TILE_SIZE = 20;
const GAME_SPEED = 100; // ms

// Směry pohybu
const DIRECTIONS = {
    UP: { x: 0, y: -1 },
    DOWN: { x: 0, y: 1 },
    LEFT: { x: -1, y: 0 },
    RIGHT: { x: 1, y: 0 }
};

// Třída Had
class Snake {
    constructor() {
        this.reset();
    }

    reset() {
        // Začínáme uprostřed
        const startX = Math.floor(GRID_SIZE / 2);
        const startY = Math.floor(GRID_SIZE / 2);

        this.body = [
            { x: startX, y: startY },
            { x: startX - 1, y: startY },
            { x: startX - 2, y: startY }
        ];
        this.direction = DIRECTIONS.RIGHT;
        this.nextDirection = DIRECTIONS.RIGHT;
        this.growing = false;
    }

    move() {
        this.direction = this.nextDirection;

        // Nová pozice hlavy
        const head = this.body[0];
        let newHead = {
            x: head.x + this.direction.x,
            y: head.y + this.direction.y
        };

        // Wraparound - had může procházet přes okraj mapy
        // Pokud had překročí pravý okraj, objeví se zleva
        if (newHead.x >= GRID_SIZE) {
            newHead.x = 0;
        }
        // Pokud had překročí levý okraj, objeví se zprava
        else if (newHead.x < 0) {
            newHead.x = GRID_SIZE - 1;
        }

        // Pokud had překročí dolní okraj, objeví se nahoře
        if (newHead.y >= GRID_SIZE) {
            newHead.y = 0;
        }
        // Pokud had překročí horní okraj, objeví se dole
        else if (newHead.y < 0) {
            newHead.y = GRID_SIZE - 1;
        }

        // Přidáme novou hlavu
        this.body.unshift(newHead);

        // Pokud had neroste, odstraníme ocas
        if (!this.growing) {
            this.body.pop();
        } else {
            this.growing = false;
        }
    }

    grow() {
        this.growing = true;
    }

    changeDirection(newDirection) {
        // Zabráníme otočení o 180 stupňů
        const oppositeDirection = {
            x: -this.direction.x,
            y: -this.direction.y
        };

        if (newDirection.x !== oppositeDirection.x ||
            newDirection.y !== oppositeDirection.y) {
            this.nextDirection = newDirection;
        }
    }

    checkSelfCollision() {
        const head = this.body[0];

        // Kontrola, jestli hlava nenarazila do těla
        for (let i = 1; i < this.body.length; i++) {
            if (head.x === this.body[i].x && head.y === this.body[i].y) {
                return true;
            }
        }
        return false;
    }

    checkWallCollision() {
        const head = this.body[0];
        return head.x < 0 || head.x >= GRID_SIZE ||
               head.y < 0 || head.y >= GRID_SIZE;
    }

    getHead() {
        return this.body[0];
    }
}

// Třída Jídlo
class Food {
    constructor() {
        this.position = { x: 0, y: 0 };
        this.spawn();
    }

    spawn(snakeBody = []) {
        let validPosition = false;

        while (!validPosition) {
            this.position = {
                x: Math.floor(Math.random() * GRID_SIZE),
                y: Math.floor(Math.random() * GRID_SIZE)
            };

            // Ujistíme se, že jídlo není na hadovi
            validPosition = !snakeBody.some(segment =>
                segment.x === this.position.x && segment.y === this.position.y
            );
        }
    }
}

// Hlavní třída hry
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.snake = new Snake();
        this.food = new Food();
        this.score = 0;
        this.highScore = this.loadHighScore();
        this.gameLoop = null;
        this.isPaused = false;
        this.isGameOver = false;
        this.isStarted = false;

        this.setupEventListeners();
        this.updateScore();
    }

    setupEventListeners() {
        // Ovládání klávesnicí
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));

        // Tlačítka
        document.getElementById('startBtn').addEventListener('click', () => this.start());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
    }

    handleKeyPress(e) {
        if (!this.isStarted) return;

        // Zabránit scrollování stránky
        if ([32, 37, 38, 39, 40].includes(e.keyCode)) {
            e.preventDefault();
        }

        switch(e.key.toLowerCase()) {
            case 'arrowup':
            case 'w':
                this.snake.changeDirection(DIRECTIONS.UP);
                break;
            case 'arrowdown':
            case 's':
                this.snake.changeDirection(DIRECTIONS.DOWN);
                break;
            case 'arrowleft':
            case 'a':
                this.snake.changeDirection(DIRECTIONS.LEFT);
                break;
            case 'arrowright':
            case 'd':
                this.snake.changeDirection(DIRECTIONS.RIGHT);
                break;
            case ' ':
                this.togglePause();
                break;
        }
    }

    start() {
        document.getElementById('startScreen').classList.add('hidden');
        this.isStarted = true;
        this.run();
    }

    restart() {
        this.snake.reset();
        this.food.spawn(this.snake.body);
        this.score = 0;
        this.isGameOver = false;
        this.isPaused = false;
        this.updateScore();
        document.getElementById('gameOverScreen').classList.add('hidden');
        this.run();
    }

    togglePause() {
        if (this.isGameOver) return;

        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            clearInterval(this.gameLoop);
            this.drawPauseScreen();
        } else {
            this.run();
        }
    }

    run() {
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
        }

        this.gameLoop = setInterval(() => {
            this.update();
            this.draw();
        }, GAME_SPEED);
    }

    update() {
        if (this.isPaused || this.isGameOver) return;

        this.snake.move();

        // Kontrola kolize se sebou
        if (this.snake.checkSelfCollision()) {
            this.gameOver();
            return;
        }

        // Kontrola, jestli had snědl jídlo
        const head = this.snake.getHead();
        if (head.x === this.food.position.x && head.y === this.food.position.y) {
            this.snake.grow();
            this.food.spawn(this.snake.body);
            this.score += 10;
            this.updateScore();
        }
    }

    draw() {
        // Vyčištění plátna
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Kreslení mřížky (volitelné)
        this.drawGrid();

        // Kreslení jídla
        this.drawFood();

        // Kreslení hada
        this.drawSnake();
    }

    drawGrid() {
        this.ctx.strokeStyle = '#1a1a1a';
        this.ctx.lineWidth = 1;

        for (let i = 0; i <= GRID_SIZE; i++) {
            // Svislé čáry
            this.ctx.beginPath();
            this.ctx.moveTo(i * TILE_SIZE, 0);
            this.ctx.lineTo(i * TILE_SIZE, this.canvas.height);
            this.ctx.stroke();

            // Vodorovné čáry
            this.ctx.beginPath();
            this.ctx.moveTo(0, i * TILE_SIZE);
            this.ctx.lineTo(this.canvas.width, i * TILE_SIZE);
            this.ctx.stroke();
        }
    }

    drawSnake() {
        this.snake.body.forEach((segment, index) => {
            // Gradient pro tělo
            const gradient = this.ctx.createLinearGradient(
                segment.x * TILE_SIZE,
                segment.y * TILE_SIZE,
                segment.x * TILE_SIZE + TILE_SIZE,
                segment.y * TILE_SIZE + TILE_SIZE
            );

            if (index === 0) {
                // Hlava - světlejší zelená
                gradient.addColorStop(0, '#4CAF50');
                gradient.addColorStop(1, '#45a049');
            } else {
                // Tělo - tmavší zelená
                gradient.addColorStop(0, '#2E7D32');
                gradient.addColorStop(1, '#1B5E20');
            }

            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(
                segment.x * TILE_SIZE + 1,
                segment.y * TILE_SIZE + 1,
                TILE_SIZE - 2,
                TILE_SIZE - 2
            );

            // Oči na hlavě
            if (index === 0) {
                this.ctx.fillStyle = '#fff';
                const eyeSize = 3;
                const eyeOffset = 6;

                // Oči v závislosti na směru
                if (this.snake.direction === DIRECTIONS.RIGHT) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + eyeOffset, segment.y * TILE_SIZE + 5, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + eyeOffset, segment.y * TILE_SIZE + 12, eyeSize, eyeSize);
                } else if (this.snake.direction === DIRECTIONS.LEFT) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, segment.y * TILE_SIZE + 5, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, segment.y * TILE_SIZE + 12, eyeSize, eyeSize);
                } else if (this.snake.direction === DIRECTIONS.UP) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + 5, segment.y * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + 12, segment.y * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
                } else if (this.snake.direction === DIRECTIONS.DOWN) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + 5, segment.y * TILE_SIZE + eyeOffset, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + 12, segment.y * TILE_SIZE + eyeOffset, eyeSize, eyeSize);
                }
            }
        });
    }

    drawFood() {
        const gradient = this.ctx.createRadialGradient(
            this.food.position.x * TILE_SIZE + TILE_SIZE / 2,
            this.food.position.y * TILE_SIZE + TILE_SIZE / 2,
            2,
            this.food.position.x * TILE_SIZE + TILE_SIZE / 2,
            this.food.position.y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE / 2
        );
        gradient.addColorStop(0, '#ff6b6b');
        gradient.addColorStop(1, '#c92a2a');

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.arc(
            this.food.position.x * TILE_SIZE + TILE_SIZE / 2,
            this.food.position.y * TILE_SIZE + TILE_SIZE / 2,
            TILE_SIZE / 2 - 2,
            0,
            Math.PI * 2
        );
        this.ctx.fill();
    }

    drawPauseScreen() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#fff';
        this.ctx.font = 'bold 30px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PAUZA', this.canvas.width / 2, this.canvas.height / 2);

        this.ctx.font = '16px Arial';
        this.ctx.fillText('Stiskněte mezerník', this.canvas.width / 2, this.canvas.height / 2 + 30);
    }

    updateScore() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('highScore').textContent = this.highScore;
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);

        // Aktualizace high score
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
            this.updateScore();
        }

        // Zobrazení game over obrazovky
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
    }

    loadHighScore() {
        return parseInt(localStorage.getItem('snakeHighScore')) || 0;
    }

    saveHighScore() {
        localStorage.setItem('snakeHighScore', this.highScore.toString());
    }
}

// Spuštění hry po načtení stránky
window.addEventListener('load', () => {
    new Game();
});
