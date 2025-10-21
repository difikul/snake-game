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
    constructor(startX, startY, startDirection, color) {
        this.startX = startX;
        this.startY = startY;
        this.startDirection = startDirection;
        this.color = color;
        this.headColor = color.head;
        this.bodyColor = color.body;
        this.reset();
    }

    reset() {
        // Začínáme na zadané pozici
        const startX = this.startX || Math.floor(GRID_SIZE / 2);
        const startY = this.startY || Math.floor(GRID_SIZE / 2);
        const direction = this.startDirection || DIRECTIONS.RIGHT;

        // Vytvoříme tělo podle směru
        this.body = [];
        for (let i = 0; i < 3; i++) {
            this.body.push({
                x: startX - (direction.x * i),
                y: startY - (direction.y * i)
            });
        }

        this.direction = direction;
        this.nextDirection = direction;
        this.growing = false;
        this.alive = true;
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

        // Barvy pro hady
        this.player1Color = {
            head: { start: '#4CAF50', end: '#45a049' },
            body: { start: '#2E7D32', end: '#1B5E20' }
        };
        this.player2Color = {
            head: { start: '#2196F3', end: '#1976D2' },
            body: { start: '#1565C0', end: '#0D47A1' }
        };

        this.isMultiplayer = false;
        this.snake = null;
        this.snake2 = null;
        this.food = new Food();
        this.score = 0;
        this.score2 = 0;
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

        // Tlačítka výběru módu
        document.getElementById('singlePlayerBtn').addEventListener('click', () => this.startSinglePlayer());
        document.getElementById('multiPlayerBtn').addEventListener('click', () => this.startMultiPlayer());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        document.getElementById('menuBtn').addEventListener('click', () => this.backToMenu());
    }

    handleKeyPress(e) {
        if (!this.isStarted) return;

        // Zabránit scrollování stránky
        if ([32, 37, 38, 39, 40].includes(e.keyCode)) {
            e.preventDefault();
        }

        const key = e.key.toLowerCase();

        // Pauza
        if (key === ' ') {
            this.togglePause();
            return;
        }

        if (this.isMultiplayer) {
            // Hráč 1: WASD
            if (key === 'w' && this.snake && this.snake.alive) {
                this.snake.changeDirection(DIRECTIONS.UP);
            } else if (key === 's' && this.snake && this.snake.alive) {
                this.snake.changeDirection(DIRECTIONS.DOWN);
            } else if (key === 'a' && this.snake && this.snake.alive) {
                this.snake.changeDirection(DIRECTIONS.LEFT);
            } else if (key === 'd' && this.snake && this.snake.alive) {
                this.snake.changeDirection(DIRECTIONS.RIGHT);
            }

            // Hráč 2: Šipky
            if (key === 'arrowup' && this.snake2 && this.snake2.alive) {
                this.snake2.changeDirection(DIRECTIONS.UP);
            } else if (key === 'arrowdown' && this.snake2 && this.snake2.alive) {
                this.snake2.changeDirection(DIRECTIONS.DOWN);
            } else if (key === 'arrowleft' && this.snake2 && this.snake2.alive) {
                this.snake2.changeDirection(DIRECTIONS.LEFT);
            } else if (key === 'arrowright' && this.snake2 && this.snake2.alive) {
                this.snake2.changeDirection(DIRECTIONS.RIGHT);
            }
        } else {
            // Single player: šipky nebo WASD
            switch(key) {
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
            }
        }
    }

    startSinglePlayer() {
        this.isMultiplayer = false;
        this.snake = new Snake(
            Math.floor(GRID_SIZE / 2),
            Math.floor(GRID_SIZE / 2),
            DIRECTIONS.RIGHT,
            this.player1Color
        );
        this.snake2 = null;
        this.score = 0;
        this.score2 = 0;

        // UI změny
        document.getElementById('singlePlayerInfo').classList.remove('hidden');
        document.getElementById('multiPlayerInfo').classList.add('hidden');
        document.getElementById('singlePlayerControls').classList.remove('hidden');
        document.getElementById('multiPlayerControls').classList.add('hidden');

        this.start();
    }

    startMultiPlayer() {
        this.isMultiplayer = true;

        // Hráč 1 začíná vlevo
        this.snake = new Snake(
            5,
            Math.floor(GRID_SIZE / 2),
            DIRECTIONS.RIGHT,
            this.player1Color
        );

        // Hráč 2 začíná vpravo
        this.snake2 = new Snake(
            GRID_SIZE - 6,
            Math.floor(GRID_SIZE / 2),
            DIRECTIONS.LEFT,
            this.player2Color
        );

        this.score = 0;
        this.score2 = 0;

        // UI změny
        document.getElementById('singlePlayerInfo').classList.add('hidden');
        document.getElementById('multiPlayerInfo').classList.remove('hidden');
        document.getElementById('singlePlayerControls').classList.add('hidden');
        document.getElementById('multiPlayerControls').classList.remove('hidden');

        this.start();
    }

    start() {
        document.getElementById('startScreen').classList.add('hidden');
        this.isStarted = true;
        this.food.spawn(this.getAllSnakeBodies());
        this.run();
    }

    restart() {
        if (this.isMultiplayer) {
            this.startMultiPlayer();
        } else {
            this.startSinglePlayer();
        }
        this.isGameOver = false;
        this.isPaused = false;
        document.getElementById('gameOverScreen').classList.add('hidden');
    }

    backToMenu() {
        this.isStarted = false;
        this.isGameOver = false;
        this.isPaused = false;
        document.getElementById('gameOverScreen').classList.add('hidden');
        document.getElementById('startScreen').classList.remove('hidden');
        if (this.gameLoop) {
            clearInterval(this.gameLoop);
        }
    }

    getAllSnakeBodies() {
        let bodies = [];
        if (this.snake) bodies = bodies.concat(this.snake.body);
        if (this.snake2) bodies = bodies.concat(this.snake2.body);
        return bodies;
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

        // Pohyb hadů
        if (this.snake && this.snake.alive) {
            this.snake.move();
        }
        if (this.snake2 && this.snake2.alive) {
            this.snake2.move();
        }

        // Kontrola kolizí
        if (this.isMultiplayer) {
            this.checkMultiplayerCollisions();
        } else {
            this.checkSinglePlayerCollisions();
        }

        // Kontrola jídla
        this.checkFoodCollision();

        // Kontrola konce hry
        if (this.isMultiplayer) {
            // V multiplayer končí hra, když oba hráči jsou mrtví
            if ((!this.snake || !this.snake.alive) && (!this.snake2 || !this.snake2.alive)) {
                this.gameOver();
            }
        }
    }

    checkSinglePlayerCollisions() {
        if (!this.snake || !this.snake.alive) return;

        // Kontrola kolize se sebou
        if (this.snake.checkSelfCollision()) {
            this.snake.alive = false;
            this.gameOver();
        }
    }

    checkMultiplayerCollisions() {
        // Kontrola kolize hráče 1
        if (this.snake && this.snake.alive) {
            // Kolize se sebou
            if (this.snake.checkSelfCollision()) {
                this.snake.alive = false;
            }

            // Kolize s hráčem 2
            if (this.snake2 && this.checkCollisionWithSnake(this.snake, this.snake2)) {
                this.snake.alive = false;
            }
        }

        // Kontrola kolize hráče 2
        if (this.snake2 && this.snake2.alive) {
            // Kolize se sebou
            if (this.snake2.checkSelfCollision()) {
                this.snake2.alive = false;
            }

            // Kolize s hráčem 1
            if (this.snake && this.checkCollisionWithSnake(this.snake2, this.snake)) {
                this.snake2.alive = false;
            }
        }
    }

    checkCollisionWithSnake(snake1, snake2) {
        const head = snake1.getHead();
        // Kontrola kolize hlavy snake1 s tělem snake2
        for (let i = 0; i < snake2.body.length; i++) {
            if (head.x === snake2.body[i].x && head.y === snake2.body[i].y) {
                return true;
            }
        }
        return false;
    }

    checkFoodCollision() {
        // Kontrola pro hráče 1
        if (this.snake && this.snake.alive) {
            const head = this.snake.getHead();
            if (head.x === this.food.position.x && head.y === this.food.position.y) {
                this.snake.grow();
                this.score += 10;
                this.food.spawn(this.getAllSnakeBodies());
                this.updateScore();
            }
        }

        // Kontrola pro hráče 2
        if (this.snake2 && this.snake2.alive) {
            const head = this.snake2.getHead();
            if (head.x === this.food.position.x && head.y === this.food.position.y) {
                this.snake2.grow();
                this.score2 += 10;
                this.food.spawn(this.getAllSnakeBodies());
                this.updateScore();
            }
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

        // Kreslení hadů
        if (this.snake) {
            this.drawSnake(this.snake);
        }
        if (this.snake2) {
            this.drawSnake(this.snake2);
        }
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

    drawSnake(snake) {
        if (!snake) return;

        // Pokud je had mrtvý, nakreslíme ho šedě
        const isAlive = snake.alive;

        snake.body.forEach((segment, index) => {
            // Gradient pro tělo
            const gradient = this.ctx.createLinearGradient(
                segment.x * TILE_SIZE,
                segment.y * TILE_SIZE,
                segment.x * TILE_SIZE + TILE_SIZE,
                segment.y * TILE_SIZE + TILE_SIZE
            );

            if (!isAlive) {
                // Mrtvý had - šedý
                gradient.addColorStop(0, '#666');
                gradient.addColorStop(1, '#444');
            } else if (index === 0) {
                // Hlava - použijeme barvy z konstruktoru
                gradient.addColorStop(0, snake.headColor.start);
                gradient.addColorStop(1, snake.headColor.end);
            } else {
                // Tělo - použijeme barvy z konstruktoru
                gradient.addColorStop(0, snake.bodyColor.start);
                gradient.addColorStop(1, snake.bodyColor.end);
            }

            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(
                segment.x * TILE_SIZE + 1,
                segment.y * TILE_SIZE + 1,
                TILE_SIZE - 2,
                TILE_SIZE - 2
            );

            // Oči na hlavě (pouze pokud je živý)
            if (index === 0 && isAlive) {
                this.ctx.fillStyle = '#fff';
                const eyeSize = 3;
                const eyeOffset = 6;

                // Oči v závislosti na směru
                if (snake.direction === DIRECTIONS.RIGHT) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + eyeOffset, segment.y * TILE_SIZE + 5, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + eyeOffset, segment.y * TILE_SIZE + 12, eyeSize, eyeSize);
                } else if (snake.direction === DIRECTIONS.LEFT) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, segment.y * TILE_SIZE + 5, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, segment.y * TILE_SIZE + 12, eyeSize, eyeSize);
                } else if (snake.direction === DIRECTIONS.UP) {
                    this.ctx.fillRect(segment.x * TILE_SIZE + 5, segment.y * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
                    this.ctx.fillRect(segment.x * TILE_SIZE + 12, segment.y * TILE_SIZE + TILE_SIZE - eyeOffset - eyeSize, eyeSize, eyeSize);
                } else if (snake.direction === DIRECTIONS.DOWN) {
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
        if (this.isMultiplayer) {
            document.getElementById('player1Score').textContent = this.score;
            document.getElementById('player2Score').textContent = this.score2;
        } else {
            document.getElementById('score').textContent = this.score;
            document.getElementById('highScore').textContent = this.highScore;
        }
    }

    gameOver() {
        this.isGameOver = true;
        clearInterval(this.gameLoop);

        const gameOverMessage = document.getElementById('gameOverMessage');
        const winnerMessage = document.getElementById('winnerMessage');

        if (this.isMultiplayer) {
            // Určení vítěze
            gameOverMessage.classList.add('hidden');
            winnerMessage.classList.remove('hidden');

            if (this.score > this.score2) {
                winnerMessage.textContent = '🟢 Hráč 1 vyhrává! Skóre: ' + this.score + ' vs ' + this.score2;
            } else if (this.score2 > this.score) {
                winnerMessage.textContent = '🔵 Hráč 2 vyhrává! Skóre: ' + this.score2 + ' vs ' + this.score;
            } else {
                winnerMessage.textContent = '🤝 Remíza! Skóre: ' + this.score;
            }
        } else {
            // Single player
            gameOverMessage.classList.remove('hidden');
            winnerMessage.classList.add('hidden');
            document.getElementById('finalScore').textContent = this.score;

            // Aktualizace high score
            if (this.score > this.highScore) {
                this.highScore = this.score;
                this.saveHighScore();
                this.updateScore();
            }
        }

        // Zobrazení game over obrazovky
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
