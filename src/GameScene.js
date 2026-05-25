class GameScene extends Phaser.Scene {
    constructor() {
        super("gameScene");
    }

    init() {
        this.timeLeft = 30;
        this.score = 0;
        this.characters = [];
        this.criteria = {};
        this.gameOver = false;
        this.matchesNeeded = 3;
    }

    preload() {
        // load body assets
        const colors = ['blue', 'green', 'pink', 'purple', 'red', 'yellow'];
        const shapes = ['circle', 'rhombus', 'square'];
        for (let color of colors) {
            for (let shape of shapes) {
                // red and yellow are missing square/rhombus so skip missing ones
                this.load.image(`${color}_body_${shape}`, `assets/${color}_body_${shape}.png`);
            }
        }

        // load face assets
        this.load.image('face_smile_open_eye', 'assets/face_smile_open_eye.png');
        this.load.image('face_smile_open_eye_2', 'assets/face_smile_open_eye_2.png');
        this.load.image('face_smile_open_eye_3', 'assets/face_smile_open_eye_3.png');
        this.load.image('face_smile_closed_eye', 'assets/face_smile_closed_eye.png');
        this.load.image('face_frown_open_eye', 'assets/face_frown_open_eye.png');
        this.load.image('face_frown_open_eye_2', 'assets/face_frown_open_eye_2.png');
        this.load.image('face_frown_closed_eye', 'assets/face_frown_closed_eye.png');
        this.load.image('face_frown_closed_eye_2', 'assets/face_frown_closed_eye_2.png');
        this.load.image('face_grimace_open_eye', 'assets/face_grimace_open_eye.png');
    }

    create() {
        // define valid combinations based on available assets
        this.bodyAssets = {
            blue:   ['circle', 'rhombus', 'square'],
            green:  ['circle', 'rhombus', 'square'],
            pink:   ['circle', 'rhombus', 'square'],
            purple: ['circle', 'rhombus', 'square'],
            red:    ['circle', 'rhombus'],
            yellow: ['circle', 'rhombus', 'square']
        };

        this.colorNames = Object.keys(this.bodyAssets);
        this.expressions = ['smile', 'frown', 'grimace'];
        this.eyeStates = ['open', 'closed'];

        // face key lookup
        this.faceKeys = {
            smile_open:    ['face_smile_open_eye', 'face_smile_open_eye_2', 'face_smile_open_eye_3'],
            smile_closed:  ['face_smile_closed_eye'],
            frown_open:    ['face_frown_open_eye', 'face_frown_open_eye_2'],
            frown_closed:  ['face_frown_closed_eye', 'face_frown_closed_eye_2'],
            grimace_open:  ['face_grimace_open_eye'],
            grimace_closed:['face_grimace_open_eye'] // fallback
        };

        // background
        this.add.rectangle(400, 300, 800, 600, 0x87CEEB);

        // pick random criteria
        this.criteria = {
            color: Phaser.Utils.Array.GetRandom(this.colorNames),
            expression: Phaser.Utils.Array.GetRandom(this.expressions),
            shape: Phaser.Utils.Array.GetRandom(['circle', 'rhombus', 'square'])
        };

        // criteria text
        this.criteriaText = this.add.text(400, 25,
            `Click all ${this.criteria.color} ${this.criteria.shape} ${this.criteria.expression} faces!`,
            { fontSize: '20px', fill: '#000000', fontStyle: 'bold' }
        ).setOrigin(0.5);

        // timer text
        this.timerText = this.add.text(150, 75,
            `Time: ${this.timeLeft}`,
            { fontSize: '20px', fill: '#000000' }
        ).setOrigin(0.5);

        // score text
        this.scoreText = this.add.text(650, 75,
            `Score: ${this.score}`,
            { fontSize: '20px', fill: '#000000' }
        ).setOrigin(0.5);

        // spawn characters
        this.spawnCharacters();

        // countdown timer
        this.timerEvent = this.time.addEvent({
            delay: 500, // was 1000, now ticks every half second
            callback: () => {
                if (this.gameOver) return;
                this.timeLeft -= 0.5;
                this.timerText.setText(`Time: ${Math.ceil(this.timeLeft)}`);
                if (this.timeLeft <= 0) {
                    this.endGame(false);
                }
            },
            callbackScope: this,
            loop: true
        });
    }

    spawnCharacters() {
        const startX = 130;
        const startY = 180;
        const spacingX = 230;
        const spacingY = 190;

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const x = startX + col * spacingX;
                const y = startY + row * spacingY;

                const colorName = Phaser.Utils.Array.GetRandom(this.colorNames);
                const shape = Phaser.Utils.Array.GetRandom(this.bodyAssets[colorName]);
                const expression = Phaser.Utils.Array.GetRandom(this.expressions);
                const eyeState = Phaser.Utils.Array.GetRandom(this.eyeStates);

                const char = this.createCharacter(x, y, colorName, shape, expression, eyeState);
                this.characters.push(char);
            }
        }

        // guarantee at least 3 matches
        const getMatches = () => this.characters.filter(c =>
            c.colorName === this.criteria.color &&
            c.expression === this.criteria.expression &&
            c.shape === this.criteria.shape
        );

        // force matches into random slots until we have 3
        let attempts = 0;
        while (getMatches().length < 3 && attempts < 20) {
            const nonMatches = this.characters.filter(c =>
                c.colorName !== this.criteria.color ||
                c.expression !== this.criteria.expression ||
                c.shape !== this.criteria.shape
            );
            const nonMatch = Phaser.Utils.Array.GetRandom(nonMatches);
            if (nonMatch) {
                nonMatch.colorName = this.criteria.color;
                nonMatch.expression = this.criteria.expression;
                nonMatch.shape = this.criteria.shape;
                // make sure this color has this shape
                if (!this.bodyAssets[this.criteria.color].includes(this.criteria.shape)) {
                    nonMatch.shape = Phaser.Utils.Array.GetRandom(this.bodyAssets[this.criteria.color]);
                    this.criteria.shape = nonMatch.shape;
                    this.criteriaText.setText(
                        `Click all ${this.criteria.color} ${this.criteria.shape} ${this.criteria.expression} faces!`
                    );
                }
                nonMatch.eyeState = Phaser.Utils.Array.GetRandom(this.eyeStates);
                this.updateCharacterSprites(nonMatch);
            }
            attempts++;
        }

        // show match count
        this.matchesNeeded = getMatches().length;
        this.matchText = this.add.text(400, 50,
            `Remaining: ${this.matchesNeeded}`,
            { fontSize: '20px', fill: '#000000', fontStyle: 'bold' }
        ).setOrigin(0.5);
    }

    getFaceKey(expression, eyeState) {
        const key = `${expression}_${eyeState}`;
        const options = this.faceKeys[key];
        return Phaser.Utils.Array.GetRandom(options);
    }

    createCharacter(x, y, colorName, shape, expression, eyeState) {
        const bodyKey = `${colorName}_body_${shape}`;
        const faceKey = this.getFaceKey(expression, eyeState);

        const body = this.add.image(x, y, bodyKey).setDisplaySize(110, 110);
        const face = this.add.image(x, y, faceKey).setDisplaySize(80, 50);

        // interactive hit area
        const hitZone = this.add.zone(x, y, 110, 110).setInteractive({ useHandCursor: true });

        const char = { body, face, hitZone, x, y, colorName, shape, expression, eyeState };

        hitZone.on('pointerdown', () => this.handleClick(char));
        hitZone.on('pointerover', () => {
            body.setAlpha(0.8);
            face.setAlpha(0.8);
        });
        hitZone.on('pointerout', () => {
            body.setAlpha(1);
            face.setAlpha(1);
        });

        return char;
    }

    updateCharacterSprites(char) {
        const bodyKey = `${char.colorName}_body_${char.shape}`;
        const faceKey = this.getFaceKey(char.expression, char.eyeState);
        char.body.setTexture(bodyKey);
        char.face.setTexture(faceKey);
    }

    handleClick(char) {
        if (this.gameOver) return;

        const isMatch = char.colorName === this.criteria.color &&
                        char.expression === this.criteria.expression &&
                        char.shape === this.criteria.shape;

        if (isMatch) {
            this.score += 10;
            this.scoreText.setText(`Score: ${this.score}`);
            this.showParticles(char.x, char.y);
            char.body.destroy();
            char.face.destroy();
            char.hitZone.destroy();
            this.characters = this.characters.filter(c => c !== char);

            // update remaining count
            const remaining = this.characters.filter(c =>
                c.colorName === this.criteria.color &&
                c.expression === this.criteria.expression &&
                c.shape === this.criteria.shape
            );
            this.matchText.setText(`Remaining: ${remaining.length}`);

            this.checkWin();
        } else {
            this.timeLeft = Math.max(0, this.timeLeft - 5);
            this.timerText.setText(`Time: ${this.timeLeft}`);
            this.cameras.main.shake(200, 0.01);
            const wrongText = this.add.text(char.x, char.y - 70, '-5s!',
                { fontSize: '20px', fill: '#ff0000', fontStyle: 'bold' }
            ).setOrigin(0.5);
            this.tweens.add({
                targets: wrongText,
                y: char.y - 110,
                alpha: 0,
                duration: 800,
                onComplete: () => wrongText.destroy()
            });
        }
    }

    showParticles(x, y) {
        const colors = [0xffdd00, 0xff69b4, 0x44aaff, 0xaaffaa];
        const gfx = this.add.graphics();
        const particles = [];
        for (let i = 0; i < 10; i++) {
            particles.push({
                x, y,
                vx: Phaser.Math.Between(-6, 6),
                vy: Phaser.Math.Between(-6, 6),
                color: Phaser.Utils.Array.GetRandom(colors)
            });
        }
        let frame = 0;
        this.time.addEvent({
            delay: 30,
            repeat: 15,
            callback: () => {
                gfx.clear();
                frame++;
                particles.forEach(p => {
                    p.x += p.vx * 2;
                    p.y += p.vy * 2;
                    gfx.fillStyle(p.color, 1 - frame / 15);
                    gfx.fillCircle(p.x, p.y, 7);
                });
                if (frame >= 15) gfx.destroy();
            }
        });
    }

    checkWin() {
        const remaining = this.characters.filter(c =>
            c.colorName === this.criteria.color &&
            c.expression === this.criteria.expression &&
            c.shape === this.criteria.shape
        );
        if (remaining.length === 0) {
            this.endGame(true);
        }
    }

    countdown() {
        if (this.gameOver) return;
        this.timeLeft--;
        this.timerText.setText(`Time: ${this.timeLeft}`);
        if (this.timeLeft <= 0) {
            this.endGame(false);
        }
    }

    endGame(won) {
        this.gameOver = true;
        this.timerEvent.remove();

        this.add.rectangle(400, 300, 800, 600, 0x000000, 0.6);

        if (won) {
            this.add.text(400, 200, 'YOU WIN!', {
                fontSize: '64px', fill: '#ffdd00', fontStyle: 'bold'
            }).setOrigin(0.5);
            this.add.text(400, 290, `Final Score: ${this.score}`, {
                fontSize: '32px', fill: '#ffffff'
            }).setOrigin(0.5);
            this.add.text(400, 340, `Time Remaining: ${this.timeLeft}s`, {
                fontSize: '28px', fill: '#ffffff'
            }).setOrigin(0.5);
        } else {
            this.add.text(400, 250, 'GAME OVER!', {
                fontSize: '64px', fill: '#ff2222', fontStyle: 'bold'
            }).setOrigin(0.5);
            this.add.text(400, 340, `Score: ${this.score}`, {
                fontSize: '32px', fill: '#ffffff'
            }).setOrigin(0.5);
        }

        this.add.text(400, 430, 'Press R to Restart', {
            fontSize: '24px', fill: '#aaffaa'
        }).setOrigin(0.5);

        this.input.keyboard.once('keydown-R', () => {
            this.scene.restart();
        });
    }

    update() {}
}