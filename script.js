// ==============================================
// Imports
// ==============================================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ==============================================
// Constants & Configuration
// ==============================================

const CONFIG = {
    // 原子サイズ (相対値)
    OXYGEN_RADIUS: 0.4,
    HYDROGEN_RADIUS: 0.2,

    // 結合長 (Angstrom単位を10倍にスケール)
    OH_BOND_LENGTH: 0.96 * 2,  // O-H共有結合
    HH_BOND_LENGTH: 2.76 * 2,  // O···O水素結合

    // 角度
    HOH_ANGLE: 104.5 * Math.PI / 180,  // H-O-H角度
    TETRAHEDRAL_ANGLE: 109.5 * Math.PI / 180,  // 正四面体角度

    // 色
    OXYGEN_COLOR: 0xff3333,
    HYDROGEN_COLOR: 0xffffff,
    BOND_COLOR: 0xcccccc,
    H_BOND_COLOR: 0x4488ff,

    // アニメーション
    PHASE_DURATION: 3000,  // ms
    ROTATION_SPEED: 0.001
};

// ==============================================
// Phase Explanations
// ==============================================

const PHASE_EXPLANATIONS = {
    1: {
        title: 'フェーズ1: 単一水分子',
        content: `水分子（H₂O）は、1個の酸素原子（O）と2個の水素原子（H）からなります。

■ 形状
・折れ線型（V字型）
・H-O-H角度: 約104.5度

■ 極性
・酸素側がわずかにマイナス（δ-）
・水素側がわずかにプラス（δ+）
・この極性が、水素結合を可能にします。`
    },
    2: {
        title: 'フェーズ2: 水素結合の形成',
        content: `水素結合は、水分子同士を結びつける弱い結合です。

■ メカニズム
・ある水分子の水素原子（H）が、
・別の水分子の酸素原子（O）に引き寄せられる
・O-H···O のパターン

■ 結合の強さ
・共有結合より弱い
・しかし大量にあると強力
・氷の構造を安定化させます`
    },
    3: {
        title: 'フェーズ3: 正四面体配置',
        content: `氷の中では、各水分子は4つの水素結合を形成します。

■ 配置
・中心の水分子の周りに4つの水分子
・正四面体の頂点に配置
・O-O-O角度: 109.5度

■ 理由
・水素結合の方向性
・電子対の反発を最小化
・最も安定な配置です`
    },
    4: {
        title: 'フェーズ4: 六角形構造の出現',
        content: `正四面体が連結すると、六角形のパターンが現れます。

■ c軸方向から見ると
・分子が六角形の輪を形成
・内角120度の正六角形
・これが雪の結晶の六角対称の起源

■ 3次元では
・六角形の層が積み重なる
・ABABAB型の配列（氷Ih）`
    },
    5: {
        title: 'フェーズ5: 氷Ih結晶格子',
        content: `氷Ihは最も一般的な氷の結晶構造です。

■ 特徴
・六方晶系
・低密度（水に浮く理由）
・空隙が多い構造

■ 雪の結晶との関係
・この分子レベルの六角構造が
・マクロレベルの雪の結晶の六角形につながる
・すべての雪の結晶が六角形なのはこのためです`
    }
};

// ==============================================
// Water Molecule Class
// ==============================================

class WaterMolecule {
    constructor(position = new THREE.Vector3(0, 0, 0), rotation = new THREE.Euler(0, 0, 0)) {
        this.group = new THREE.Group();
        this.group.position.copy(position);
        this.group.rotation.copy(rotation);

        this.createAtoms();
        this.createBonds();
        this.createLabels();

        // 原子の参照を保持
        this.atoms = {
            oxygen: this.oxygen,
            hydrogen1: this.hydrogen1,
            hydrogen2: this.hydrogen2
        };
    }

    createAtoms() {
        // 酸素原子
        const oGeometry = new THREE.SphereGeometry(CONFIG.OXYGEN_RADIUS, 32, 32);
        const oMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.OXYGEN_COLOR,
            shininess: 100,
            specular: 0x444444
        });
        this.oxygen = new THREE.Mesh(oGeometry, oMaterial);
        this.oxygen.position.set(0, 0, 0);
        this.oxygen.userData.type = 'oxygen';
        this.group.add(this.oxygen);

        // 水素原子1
        const hGeometry = new THREE.SphereGeometry(CONFIG.HYDROGEN_RADIUS, 32, 32);
        const hMaterial = new THREE.MeshPhongMaterial({
            color: CONFIG.HYDROGEN_COLOR,
            shininess: 100,
            specular: 0x444444
        });

        this.hydrogen1 = new THREE.Mesh(hGeometry, hMaterial.clone());
        const angle1 = CONFIG.HOH_ANGLE / 2;
        const bondLen = CONFIG.OH_BOND_LENGTH;
        this.hydrogen1.position.set(
            bondLen * Math.sin(angle1),
            bondLen * Math.cos(angle1),
            0
        );
        this.hydrogen1.userData.type = 'hydrogen';
        this.group.add(this.hydrogen1);

        // 水素原子2
        this.hydrogen2 = new THREE.Mesh(hGeometry, hMaterial.clone());
        this.hydrogen2.position.set(
            -bondLen * Math.sin(angle1),
            bondLen * Math.cos(angle1),
            0
        );
        this.hydrogen2.userData.type = 'hydrogen';
        this.group.add(this.hydrogen2);
    }

    createBonds() {
        this.bonds = [];

        // O-H結合1
        const bond1 = this.createBond(
            this.oxygen.position,
            this.hydrogen1.position,
            CONFIG.BOND_COLOR,
            false
        );
        this.group.add(bond1);
        this.bonds.push(bond1);

        // O-H結合2
        const bond2 = this.createBond(
            this.oxygen.position,
            this.hydrogen2.position,
            CONFIG.BOND_COLOR,
            false
        );
        this.group.add(bond2);
        this.bonds.push(bond2);
    }

    createBond(pos1, pos2, color, dashed) {
        const points = [pos1.clone(), pos2.clone()];
        const geometry = new THREE.BufferGeometry().setFromPoints(points);

        const material = dashed
            ? new THREE.LineDashedMaterial({
                  color: color,
                  linewidth: 2,
                  dashSize: 0.2,
                  gapSize: 0.1
              })
            : new THREE.LineBasicMaterial({
                  color: color,
                  linewidth: 2
              });

        const line = new THREE.Line(geometry, material);
        if (dashed) {
            line.computeLineDistances();
        }

        return line;
    }

    createLabels() {
        // ラベルは後で追加可能
        this.labels = [];
    }

    getWorldPosition(atomType) {
        const worldPos = new THREE.Vector3();

        switch (atomType) {
            case 'oxygen':
                this.oxygen.getWorldPosition(worldPos);
                break;
            case 'hydrogen1':
                this.hydrogen1.getWorldPosition(worldPos);
                break;
            case 'hydrogen2':
                this.hydrogen2.getWorldPosition(worldPos);
                break;
        }

        return worldPos;
    }
}

// ==============================================
// Hydrogen Bond
// ==============================================

function createHydrogenBond(pos1, pos2) {
    const points = [pos1, pos2];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineDashedMaterial({
        color: CONFIG.H_BOND_COLOR,
        linewidth: 2,
        dashSize: 0.3,
        gapSize: 0.15
    });

    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();

    return line;
}

// ==============================================
// Ice Formation Simulator
// ==============================================

class IceFormationSimulator {
    constructor(container) {
        this.container = container;
        this.currentPhase = 1;
        this.isPlaying = false;
        this.animationSpeed = 1.0;
        this.autoRotate = false;

        // Options
        this.showHBonds = true;
        this.showLabels = true;
        this.showAngles = false;
        this.showHexagon = true;
        this.showGrid = false;

        // Collections
        this.molecules = [];
        this.hBonds = [];
        this.hexagonLines = [];

        this.initThreeJS();
        this.initPhase1();
        this.animate();
    }

    initThreeJS() {
        // Scene
        this.scene = new THREE.Scene();
        this.scene.background = null;

        // Camera
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.set(8, 8, 8);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.container.appendChild(this.renderer.domElement);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight1.position.set(5, 5, 5);
        this.scene.add(directionalLight1);

        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.4);
        directionalLight2.position.set(-5, -5, -5);
        this.scene.add(directionalLight2);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 3;
        this.controls.maxDistance = 50;

        // Grid (optional)
        this.grid = new THREE.GridHelper(20, 20, 0x444444, 0x222222);
        this.grid.visible = this.showGrid;
        this.scene.add(this.grid);

        // Handle resize
        window.addEventListener('resize', () => this.onWindowResize());

        // FPS counter
        this.fps = 60;
        this.lastTime = performance.now();
        this.frames = 0;
    }

    clearScene() {
        // Remove all molecules
        for (const mol of this.molecules) {
            this.scene.remove(mol.group);
        }
        this.molecules = [];

        // Remove all hydrogen bonds
        for (const bond of this.hBonds) {
            this.scene.remove(bond);
        }
        this.hBonds = [];

        // Remove hexagon lines
        for (const line of this.hexagonLines) {
            this.scene.remove(line);
        }
        this.hexagonLines = [];
    }

    // Phase 1: Single molecule
    initPhase1() {
        this.clearScene();

        const mol = new WaterMolecule();
        this.scene.add(mol.group);
        this.molecules.push(mol);

        // Reset camera
        this.camera.position.set(8, 8, 8);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    // Phase 2: Hydrogen bond formation
    initPhase2() {
        this.clearScene();

        // First molecule
        const mol1 = new WaterMolecule(new THREE.Vector3(-2, 0, 0));
        this.scene.add(mol1.group);
        this.molecules.push(mol1);

        // Second molecule (rotated to form H-bond)
        const mol2 = new WaterMolecule(
            new THREE.Vector3(2, 0, 0),
            new THREE.Euler(0, 0, Math.PI)
        );
        this.scene.add(mol2.group);
        this.molecules.push(mol2);

        // Hydrogen bond
        if (this.showHBonds) {
            const hBond = createHydrogenBond(
                mol1.getWorldPosition('hydrogen1'),
                mol2.getWorldPosition('oxygen')
            );
            this.scene.add(hBond);
            this.hBonds.push(hBond);
        }

        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    // Phase 3: Tetrahedral arrangement
    initPhase3() {
        this.clearScene();

        // Central molecule
        const central = new WaterMolecule();
        this.scene.add(central.group);
        this.molecules.push(central);

        // Four surrounding molecules in tetrahedral arrangement
        const distance = 3;
        const tetrahedralPositions = [
            new THREE.Vector3(1, 1, 1).normalize().multiplyScalar(distance),
            new THREE.Vector3(-1, 1, -1).normalize().multiplyScalar(distance),
            new THREE.Vector3(-1, -1, 1).normalize().multiplyScalar(distance),
            new THREE.Vector3(1, -1, -1).normalize().multiplyScalar(distance)
        ];

        for (const pos of tetrahedralPositions) {
            // Calculate rotation to point toward center
            const dir = new THREE.Vector3().subVectors(new THREE.Vector3(0, 0, 0), pos).normalize();
            const up = new THREE.Vector3(0, 1, 0);
            const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
            const euler = new THREE.Euler().setFromQuaternion(quaternion);

            const mol = new WaterMolecule(pos, euler);
            this.scene.add(mol.group);
            this.molecules.push(mol);

            // H-bond to central molecule
            if (this.showHBonds) {
                const hBond = createHydrogenBond(
                    mol.getWorldPosition('hydrogen1'),
                    central.getWorldPosition('oxygen')
                );
                this.scene.add(hBond);
                this.hBonds.push(hBond);
            }
        }

        this.camera.position.set(10, 10, 10);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    // Phase 4: Hexagonal layer
    initPhase4() {
        this.clearScene();

        const radius = 3;
        const hexPositions = [];

        // Create hexagon in XZ plane
        for (let i = 0; i < 6; i++) {
            const angle = (i * Math.PI * 2) / 6;
            const x = radius * Math.cos(angle);
            const z = radius * Math.sin(angle);
            hexPositions.push(new THREE.Vector3(x, 0, z));
        }

        // Add central molecule
        const central = new WaterMolecule();
        this.scene.add(central.group);
        this.molecules.push(central);

        // Add hexagon molecules
        for (let i = 0; i < 6; i++) {
            const mol = new WaterMolecule(hexPositions[i]);
            this.scene.add(mol.group);
            this.molecules.push(mol);

            // H-bonds
            if (this.showHBonds) {
                // To central
                const hBond1 = createHydrogenBond(
                    mol.getWorldPosition('oxygen'),
                    central.getWorldPosition('oxygen')
                );
                this.scene.add(hBond1);
                this.hBonds.push(hBond1);

                // To next in ring
                const nextIdx = (i + 1) % 6;
                const nextPos = hexPositions[nextIdx];
                const hBond2 = createHydrogenBond(
                    hexPositions[i],
                    nextPos
                );
                this.scene.add(hBond2);
                this.hBonds.push(hBond2);
            }
        }

        // Hexagon outline
        if (this.showHexagon) {
            const hexPoints = [...hexPositions, hexPositions[0]];
            const geometry = new THREE.BufferGeometry().setFromPoints(hexPoints);
            const material = new THREE.LineBasicMaterial({
                color: 0x00ff00,
                linewidth: 3
            });
            const hexLine = new THREE.Line(geometry, material);
            this.scene.add(hexLine);
            this.hexagonLines.push(hexLine);
        }

        // Camera from top
        this.camera.position.set(0, 12, 0);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    // Phase 5: 3D crystal lattice
    initPhase5() {
        this.clearScene();

        const radius = 2.5;
        const layerHeight = 3;

        // Create 3 layers
        for (let layer = 0; layer < 3; layer++) {
            const y = (layer - 1) * layerHeight;
            const angleOffset = layer % 2 === 0 ? 0 : Math.PI / 6;

            // Central molecule
            if (layer === 1) {
                const central = new WaterMolecule(new THREE.Vector3(0, y, 0));
                this.scene.add(central.group);
                this.molecules.push(central);
            }

            // Hexagon
            for (let i = 0; i < 6; i++) {
                const angle = (i * Math.PI * 2) / 6 + angleOffset;
                const x = radius * Math.cos(angle);
                const z = radius * Math.sin(angle);

                const mol = new WaterMolecule(new THREE.Vector3(x, y, z));
                this.scene.add(mol.group);
                this.molecules.push(mol);
            }

            // Hexagon outline
            if (this.showHexagon) {
                const hexPoints = [];
                for (let i = 0; i <= 6; i++) {
                    const angle = (i * Math.PI * 2) / 6 + angleOffset;
                    const x = radius * Math.cos(angle);
                    const z = radius * Math.sin(angle);
                    hexPoints.push(new THREE.Vector3(x, y, z));
                }
                const geometry = new THREE.BufferGeometry().setFromPoints(hexPoints);
                const material = new THREE.LineBasicMaterial({
                    color: 0x00ff00,
                    linewidth: 2,
                    transparent: true,
                    opacity: 0.6
                });
                const hexLine = new THREE.Line(geometry, material);
                this.scene.add(hexLine);
                this.hexagonLines.push(hexLine);
            }
        }

        // Add some H-bonds between layers
        if (this.showHBonds && this.molecules.length > 6) {
            for (let i = 0; i < Math.min(6, this.molecules.length - 7); i++) {
                const hBond = createHydrogenBond(
                    this.molecules[i].getWorldPosition('oxygen'),
                    this.molecules[i + 7].getWorldPosition('oxygen')
                );
                this.scene.add(hBond);
                this.hBonds.push(hBond);
            }
        }

        this.camera.position.set(12, 12, 12);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    setPhase(phase) {
        this.currentPhase = phase;

        switch (phase) {
            case 1:
                this.initPhase1();
                break;
            case 2:
                this.initPhase2();
                break;
            case 3:
                this.initPhase3();
                break;
            case 4:
                this.initPhase4();
                break;
            case 5:
                this.initPhase5();
                break;
        }
    }

    nextPhase() {
        if (this.currentPhase < 5) {
            this.setPhase(this.currentPhase + 1);
        }
    }

    prevPhase() {
        if (this.currentPhase > 1) {
            this.setPhase(this.currentPhase - 1);
        }
    }

    reset() {
        this.setPhase(1);
    }

    toggleHBonds(show) {
        this.showHBonds = show;
        this.setPhase(this.currentPhase);
    }

    toggleHexagon(show) {
        this.showHexagon = show;
        for (const line of this.hexagonLines) {
            line.visible = show;
        }
    }

    toggleGrid(show) {
        this.showGrid = show;
        this.grid.visible = show;
    }

    toggleAutoRotate(enable) {
        this.autoRotate = enable;
        this.controls.autoRotate = enable;
    }

    setViewPreset(view) {
        const distance = 12;

        switch (view) {
            case 'front':
                this.camera.position.set(0, 0, distance);
                break;
            case 'top':
                this.camera.position.set(0, distance, 0);
                break;
            case 'side':
                this.camera.position.set(distance, 0, 0);
                break;
            case 'iso':
                this.camera.position.set(distance, distance, distance);
                break;
        }

        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        // Update controls
        this.controls.update();

        // Auto-rotate molecules in phase 1
        if (this.currentPhase === 1 && this.molecules.length > 0) {
            this.molecules[0].group.rotation.y += CONFIG.ROTATION_SPEED;
        }

        // Render
        this.renderer.render(this.scene, this.camera);

        // FPS counter
        this.frames++;
        const currentTime = performance.now();
        if (currentTime >= this.lastTime + 1000) {
            this.fps = Math.round((this.frames * 1000) / (currentTime - this.lastTime));
            this.frames = 0;
            this.lastTime = currentTime;
        }
    }

    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();

        this.renderer.setSize(width, height);
    }

    getFPS() {
        return this.fps;
    }
}

// ==============================================
// UI Controller
// ==============================================

class UIController {
    constructor(simulator) {
        this.simulator = simulator;

        this.initElements();
        this.attachEventListeners();
        this.updateUI();

        // Hide loading
        document.getElementById('loading').classList.add('hidden');
    }

    initElements() {
        // Phase buttons
        this.phaseButtons = document.querySelectorAll('.phase-btn');

        // Playback controls
        this.playPauseBtn = document.getElementById('playPauseBtn');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.speedSelect = document.getElementById('speedSelect');

        // Options
        this.showHBondsCheckbox = document.getElementById('showHBonds');
        this.showLabelsCheckbox = document.getElementById('showLabels');
        this.showAnglesCheckbox = document.getElementById('showAngles');
        this.showHexagonCheckbox = document.getElementById('showHexagon');
        this.showGridCheckbox = document.getElementById('showGrid');
        this.autoRotateCheckbox = document.getElementById('autoRotate');

        // View buttons
        this.viewButtons = document.querySelectorAll('.view-btn');

        // Explanation
        this.explanationTitle = document.getElementById('explanationTitle');
        this.explanationContent = document.getElementById('explanationContent');

        // FPS counter
        this.fpsCounter = document.getElementById('fpsCounter');

        // Live region
        this.liveRegion = document.getElementById('liveRegion');
    }

    attachEventListeners() {
        // Phase buttons
        this.phaseButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const phase = parseInt(btn.dataset.phase);
                this.setPhase(phase);
            });
        });

        // Playback
        this.prevBtn.addEventListener('click', () => this.prevPhase());
        this.nextBtn.addEventListener('click', () => this.nextPhase());
        this.resetBtn.addEventListener('click', () => this.reset());

        // Options
        this.showHBondsCheckbox.addEventListener('change', (e) => {
            this.simulator.toggleHBonds(e.target.checked);
        });

        this.showHexagonCheckbox.addEventListener('change', (e) => {
            this.simulator.toggleHexagon(e.target.checked);
        });

        this.showGridCheckbox.addEventListener('change', (e) => {
            this.simulator.toggleGrid(e.target.checked);
        });

        this.autoRotateCheckbox.addEventListener('change', (e) => {
            this.simulator.toggleAutoRotate(e.target.checked);
        });

        // View presets
        this.viewButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const view = btn.dataset.view;
                this.simulator.setViewPreset(view);
                this.announceToScreenReader(`視点を${btn.textContent.trim()}に変更しました`);
            });
        });

        // FPS update
        setInterval(() => {
            this.fpsCounter.textContent = `FPS: ${this.simulator.getFPS()}`;
        }, 1000);
    }

    setPhase(phase) {
        this.simulator.setPhase(phase);
        this.updateUI();
        this.announceToScreenReader(`フェーズ${phase}に移動しました`);
    }

    nextPhase() {
        if (this.simulator.currentPhase < 5) {
            this.setPhase(this.simulator.currentPhase + 1);
        }
    }

    prevPhase() {
        if (this.simulator.currentPhase > 1) {
            this.setPhase(this.simulator.currentPhase - 1);
        }
    }

    reset() {
        this.simulator.reset();
        this.updateUI();
        this.announceToScreenReader('最初のフェーズに戻りました');
    }

    updateUI() {
        const phase = this.simulator.currentPhase;

        // Update phase buttons
        this.phaseButtons.forEach(btn => {
            const btnPhase = parseInt(btn.dataset.phase);
            if (btnPhase === phase) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });

        // Update explanation
        const explanation = PHASE_EXPLANATIONS[phase];
        if (explanation) {
            this.explanationTitle.textContent = explanation.title;
            this.explanationContent.innerHTML = explanation.content.replace(/\n/g, '<br>');
        }
    }

    announceToScreenReader(message) {
        if (this.liveRegion) {
            this.liveRegion.textContent = message;
            setTimeout(() => {
                this.liveRegion.textContent = '';
            }, 1000);
        }
    }
}

// ==============================================
// Initialize Application
// ==============================================

document.addEventListener('DOMContentLoaded', () => {
    const viewport = document.getElementById('viewport');

    // Create simulator
    const simulator = new IceFormationSimulator(viewport);

    // Create UI controller
    const ui = new UIController(simulator);

    console.log('H2O Ice Formation Simulator initialized successfully!');
});
