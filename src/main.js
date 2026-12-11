import './style.css'
import * as THREE from 'three'

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

import {
  FilesetResolver,
  HandLandmarker,
  DrawingUtils
} from '@mediapipe/tasks-vision'

// =====================================
// 1. ELEMENTS
// =====================================

const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar">
    <div class="brand">
      <div class="brand-icon">AR</div>
      <div class="brand-copy">
        <h1>HAND STUDIO</h1>
        <p>REAL-TIME AUGMENTED REALITY</p>
      </div>
    </div>

    <div class="topbar-center">
      <span class="workspace-breadcrumb">WORKSPACE</span>
      <span class="breadcrumb-divider">/</span>
      <strong>AR SCENE 01</strong>
      <span class="project-save-state"><i></i> LOCAL SESSION</span>
    </div>

    <div class="topbar-right">
      <div class="system-status">
        <span class="status-dot"></span>
        <span>SYSTEM READY</span>
      </div>
      <div class="topbar-version">STUDIO <b>6.1</b></div>
    </div>
  </header>

  <main class="workspace">
    <div class="workspace-shell">

      <aside class="left-toolbar" aria-label="Workspace tools">
        <div class="toolbar-group">
          <span class="toolbar-caption">TOOLS</span>
          <button type="button" class="tool-item active" data-tool="select" title="Select mode — all supported gestures" aria-label="Select mode" aria-pressed="true">
            <span class="tool-glyph">↖</span><small>SELECT</small>
          </button>
          <button type="button" class="tool-item" data-tool="move" title="Move mode — index finger or precision pinch" aria-label="Move mode" aria-pressed="false">
            <span class="tool-glyph">✥</span><small>MOVE</small>
          </button>
        </div>

        <div class="toolbar-divider"></div>

        <div class="toolbar-group toolbar-bottom">
          <span class="toolbar-caption">INPUT</span>
          <button type="button" class="tool-item tracking-tool active" id="toggle-landmarks" title="Show or hide hand landmark overlay (tracking remains active)" aria-label="Toggle hand landmark overlay" aria-pressed="true">
            <span class="tool-glyph">⌁</span><small>OVERLAY</small>
          </button>
          <button type="button" class="tool-item" id="toggle-grid" title="Show or hide viewport grid" aria-label="Toggle viewport grid" aria-pressed="true">
            <span class="tool-glyph">▦</span><small>GRID</small>
          </button>
          <button type="button" class="tool-item" id="undo-transform" title="Undo last manual transform (Ctrl/Cmd+Z)" aria-label="Undo transform">
            <span class="tool-glyph">↶</span><small>UNDO</small>
          </button>
          <button type="button" class="tool-item" id="redo-transform" title="Redo transform (Ctrl/Cmd+Shift+Z)" aria-label="Redo transform">
            <span class="tool-glyph">↷</span><small>REDO</small>
          </button>
          <div class="toolbar-footnote">AR<br/>TOOLS</div>
        </div>
      </aside>

      <section class="camera-section">
        <div class="viewport-toolbar">
          <div class="viewport-title">
            <span class="viewport-icon">▧</span>
            <div>
              <p class="eyebrow">SCENE VIEW</p>
              <h2>Hand Tracking Studio</h2>
            </div>
          </div>

          <div class="viewport-toolbar-right">
            <span class="viewport-mode">PERSPECTIVE</span>
            <button type="button" class="viewport-icon-button" id="mirror-camera" title="Toggle camera mirroring" aria-pressed="true">⇋</button>
            <button type="button" class="viewport-icon-button" id="fullscreen-viewport" title="Toggle viewport fullscreen">⛶</button>
            <span class="live-label"><i></i> LIVE VIEW</span>
          </div>
        </div>

        <div class="camera-container">
          <button type="button" id="exit-fullscreen" class="fullscreen-exit-button" aria-label="Keluar dari fullscreen" title="Keluar dari fullscreen">× <span>EXIT FULLSCREEN</span></button>
          <div class="viewport-idle" aria-hidden="true">
            <div class="idle-reticle">
              <span></span><span></span><span></span><span></span>
              <div class="idle-crosshair">+</div>
            </div>
            <p class="idle-title">VIEWPORT STANDBY</p>
            <p class="idle-subtitle">INITIALIZE CAMERA TO START AR SESSION</p>
            <div class="idle-orbit orbit-one"></div>
            <div class="idle-orbit orbit-two"></div>
          </div>

          <video id="camera" autoplay muted playsinline></video>
          <canvas id="three-canvas"></canvas>
          <canvas id="hand-canvas"></canvas>

          <div class="camera-overlay">
            <span class="cam-chip">CAM 01 <i></i></span>
            <span id="camera-status">CAMERA OFFLINE</span>
          </div>

          <div class="viewport-center-label">AR / REALTIME COMPOSITOR</div>

          <div class="tracking-label" id="tracking-status">
            TRACKING: INACTIVE
          </div>

          <div class="viewport-corner-meta">
            <span>1080P TARGET</span>
            <span>3D SPACE</span>
          </div>
        </div>

        <div class="viewport-actionbar">
          <div class="camera-actions">
            <button id="start-camera" class="primary-button">
              <span class="button-icon">▶</span> Start Camera
            </button>
            <button id="stop-camera" class="secondary-button" disabled>
              <span class="button-icon">■</span> Stop Camera
            </button>
          </div>
          <div class="viewport-hint">
            <span class="hint-key">TIP</span>
            <span>Hand A: open/reveal = show · stationary pinch hold = hide · Hand B: fist → open = next object · moving pinch = move</span>
          </div>
        </div>

        <section class="asset-browser">
          <div class="asset-browser-heading">
            <div>
              <p class="eyebrow">ASSET LIBRARY</p>
              <h3>Scene Objects <span>04</span></h3>
            </div>
            <div class="asset-browser-tools">
              <span class="asset-browser-note">4 LOCAL ASSETS</span>
            </div>
          </div>

          <div class="object-grid">
            <button class="object-card active" data-object="flower">
              <span class="asset-preview flower-preview"><span>🌸</span></span>
              <span class="asset-card-copy"><strong>Flower</strong><small>BOTANICAL / 3D</small></span>
              <span class="asset-selected-mark">✓</span>
            </button>

            <button class="object-card" data-object="butterfly">
              <span class="asset-preview butterfly-preview"><span>🦋</span></span>
              <span class="asset-card-copy"><strong>Butterfly</strong><small>CREATURE / 3D</small></span>
              <span class="asset-selected-mark">✓</span>
            </button>

            <button class="object-card" data-object="dragon">
              <span class="asset-preview dragon-preview"><span>🐉</span></span>
              <span class="asset-card-copy"><strong>Dragon</strong><small>CREATURE / 3D</small></span>
              <span class="asset-selected-mark">✓</span>
            </button>

            <button class="object-card" data-object="tree">
              <span class="asset-preview tree-preview"><span>🌳</span></span>
              <span class="asset-card-copy"><strong>Tree</strong><small>BOTANICAL / 3D</small></span>
              <span class="asset-selected-mark">✓</span>
            </button>
          </div>
        </section>
      </section>

      <aside class="control-panel">
        <div class="inspector-header">
          <div>
            <p class="eyebrow">PROPERTIES</p>
            <h2>Inspector</h2>
          </div>
        </div>

        <section class="inspector-section object-properties">
          <div class="inspector-section-heading">
            <span class="section-index">01</span>
            <h3>Active Object</h3>
            <span class="section-chevron">⌄</span>
          </div>

          <div class="selected-object-card">
            <div class="selected-object-icon">◇</div>
            <div class="selected-object-copy">
              <small>SELECTED ASSET</small>
              <strong id="selected-object">Flower</strong>
            </div>
            <span class="object-online"><i></i> READY</span>
          </div>
        </section>

        <section class="inspector-section transform-section">
          <div class="inspector-section-heading">
            <span class="section-index">02</span>
            <h3>Transform Control</h3>
            <span class="section-chevron">⌄</span>
          </div>

          <div class="property-row">
            <span>Rotation Axis</span>
            <div class="axis-controls">
              <button class="axis-button" data-axis="x">X</button>
              <button class="axis-button" data-axis="y">Y</button>
              <button class="axis-button active" data-axis="z">Z</button>
            </div>
          </div>

          <div class="manual-transform" aria-label="Manual object transform controls">
            <div class="manual-transform-heading">
              <span>POSITION</span>
              <span>WORLD UNITS</span>
            </div>
            <div class="transform-input-row">
              <label class="axis-field axis-x"><span>X</span><input type="number" step="0.05" data-transform="position" data-axis="x" value="0"></label>
              <label class="axis-field axis-y"><span>Y</span><input type="number" step="0.05" data-transform="position" data-axis="y" value="0"></label>
              <label class="axis-field axis-z"><span>Z</span><input type="number" step="0.05" data-transform="position" data-axis="z" value="0"></label>
            </div>
            <div class="manual-transform-heading">
              <span>ROTATION</span>
              <span>DEGREES</span>
            </div>
            <div class="transform-input-row">
              <label class="axis-field axis-x"><span>X</span><input type="number" step="5" data-transform="rotation" data-axis="x" value="0"></label>
              <label class="axis-field axis-y"><span>Y</span><input type="number" step="5" data-transform="rotation" data-axis="y" value="0"></label>
              <label class="axis-field axis-z"><span>Z</span><input type="number" step="5" data-transform="rotation" data-axis="z" value="0"></label>
            </div>
            <div class="manual-transform-heading">
              <span>UNIFORM SCALE</span>
              <strong id="manual-scale-value">1.20×</strong>
            </div>
            <input id="manual-scale" class="manual-scale" type="range" min="0.35" max="3.5" step="0.01" value="1.2">
            <div class="transform-actions">
              <button type="button" id="reset-transform" class="mini-action">↺ Reset Transform</button>
              <button type="button" id="toggle-object-visibility" class="mini-action" aria-pressed="false">○ Hidden</button>
            </div>
          </div>
        </section>

        <section class="inspector-section tracking-section">
          <div class="inspector-section-heading">
            <span class="section-index">03</span>
            <h3>Tracking System</h3>
            <span class="section-chevron">⌄</span>
          </div>

          <div class="property-row">
            <span>Hand Detection</span>
            <strong id="hand-status" class="property-value">Inactive</strong>
          </div>
          <div class="property-row">
            <span>Hands Detected</span>
            <strong id="hand-count" class="property-value numeric-value">0</strong>
          </div>
          <div class="property-row">
            <span>Rendering Engine</span>
            <strong class="property-value">Three.js</strong>
          </div>
          <div class="tracking-meter"><span></span></div>
          <div class="tracking-meter-label"><span>TRACKING ENGINE</span><span>WAITING FOR INPUT</span></div>
        </section>

        <section class="inspector-section animation-panel">
          <div class="inspector-section-heading">
            <span class="section-index">04</span>
            <h3>Animation</h3>
            <span class="section-chevron">⌄</span>
          </div>

          <div class="property-row animation-select-row">
            <label for="animation-selector">Action Clip</label>
            <select id="animation-selector" disabled>
              <option value="">No animation available</option>
            </select>
          </div>

          <div class="animation-actions">
            <button id="animation-toggle" disabled>
              Pause
            </button>
          </div>

          <div class="property-row speed-heading">
            <label for="animation-speed">Playback Speed</label>
            <strong id="animation-speed-value">1.0x</strong>
          </div>

          <input
            id="animation-speed"
            type="range"
            min="0.25"
            max="2"
            step="0.05"
            value="1"
            disabled
          />

          <p id="animation-status">ANIMATION: UNAVAILABLE</p>
        </section>

        <section class="inspector-section scene-management-section">
          <div class="inspector-section-heading">
            <span class="section-index">05</span>
            <h3>Scene Management</h3>
            <span class="section-chevron">⌄</span>
          </div>
          <div class="scene-manager-grid">
            <button type="button" id="save-scene" class="mini-action scene-action">Save</button>
            <button type="button" id="load-scene" class="mini-action scene-action">Load</button>
            <button type="button" id="export-scene" class="mini-action scene-action">Export JSON</button>
            <button type="button" id="import-scene" class="mini-action scene-action">Import JSON</button>
            <button type="button" id="new-scene" class="mini-action scene-action scene-action-wide">New Scene</button>
          </div>
          <div class="scene-manager-options">
            <label><input id="transform-snap" type="checkbox" checked> Transform snapping</label>
            <label><input id="show-transform-gizmo" type="checkbox" checked> Show axis gizmo</label>
            <select id="gizmo-space" aria-label="Gizmo coordinate space">
              <option value="local">Local axes</option>
              <option value="world">World axes</option>
            </select>
          </div>
          <input id="scene-file-input" type="file" accept="application/json,.json" hidden>
          <p id="scene-manager-status" class="scene-manager-status" role="status">SCENE: UNSAVED</p>
        </section>

        <div class="inspector-tip">
          <span class="tip-icon">✦</span>
          <p>Place your hand in front of the camera to begin the interactive AR experience.</p>
        </div>
      </aside>
    </div>
  </main>

  <footer class="statusbar">
    <div class="statusbar-left">
      <span class="statusbar-indicator"></span>
      <span>AR HAND STUDIO</span>
      <i></i>
      <span>SESSION READY</span>
    </div>
    <div class="statusbar-right">
      <span>MEDIAPIPE</span>
      <i></i>
      <span>THREE.JS</span>
      <i></i>
      <span>BUILD 6.1</span>
    </div>
  </footer>
`

// =====================================
// 2. SELECT ELEMENTS
// =====================================

const video = document.querySelector('#camera')
const canvas = document.querySelector('#hand-canvas')
const ctx = canvas.getContext('2d')
// =====================================
// THREE.JS INITIALIZATION
// =====================================

const threeCanvas = document.querySelector('#three-canvas')

const scene = new THREE.Scene()

const camera3D = new THREE.OrthographicCamera(
  -1, 1, 1, -1, 0.1, 100
)

camera3D.position.set(0, 0.72, 10)
camera3D.lookAt(0, 0, 0)

const renderer = new THREE.WebGLRenderer({
  canvas: threeCanvas,
  alpha: true,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
  depth: true
})

const RENDER_PIXEL_RATIO = Math.min(window.devicePixelRatio || 1, 1.35)
renderer.setPixelRatio(RENDER_PIXEL_RATIO)
renderer.info.autoReset = true

renderer.setClearColor(0x000000, 0)
renderer.outputColorSpace = THREE.SRGBColorSpace

// =====================================
// THREE.JS RENDER LOOP
// =====================================

let particleTransition = null
let particleTime = 0
let transitionClock = 0
const RENDER_BASE_PIXEL_RATIO = RENDER_PIXEL_RATIO
let adaptivePixelRatio = RENDER_BASE_PIXEL_RATIO
let rendererLogicalWidth = 0
let rendererLogicalHeight = 0
let rendererFrameCount = 0
let rendererFrameTimeTotal = 0
let previousRenderTimestamp = 0
let previousAutoRotationTimestamp = 0
let smoothedRenderFps = 0
let boundingBoxOpacity = 0
let boundingBoxOpacityTarget = 0
const HAND_OBJECT_OFFSET_X = -0.30
const HAND_OBJECT_OFFSET_Y = 0.08
const AUTO_ROTATION_SPEED_Y = THREE.MathUtils.degToRad(45) // Continuous 45 degrees per second

let cameraStream = null
let handLandmarker = null
let drawingUtils = null
let animationId = null
let lastVideoTime = -1
let selectedObject = 'flower'

function setModelPresentationOpacity(opacity) {
  presentationOpacity = THREE.MathUtils.clamp(opacity, 0, 1)
  // Keep the grounding shadow in sync with the model's intro/outro fade.
  if (typeof contactShadow !== 'undefined' && contactShadow.material) {
    contactShadow.material.opacity = 0.72 * presentationOpacity
  }
  const activeGroup = getObjectGroup(selectedObject)
  if (!activeGroup) return
  activeGroup.traverse(node => {
    if (!node.isMesh || !node.material) return
    const materials = Array.isArray(node.material) ? node.material : [node.material]
    for (const material of materials) {
      const base = material.userData?.handStudioFadeBase
      if (!base) continue
      material.opacity = base.opacity * presentationOpacity
      const shouldBeTransparent = presentationOpacity < 0.999 || base.transparent
      if (material.transparent !== shouldBeTransparent) {
        material.transparent = shouldBeTransparent
        material.needsUpdate = true
      }
      material.depthWrite = presentationOpacity < 0.999 ? false : base.depthWrite
    }
  })
}

function beginObjectPresentation(mode, now = performance.now()) {
  const isShowing = mode === 'show'
  const isInterrupting = Boolean(presentationAnimation)
  const startScale = isShowing && !isInterrupting
    ? 0.68
    : Math.max(0.001, modelPresentationRoot.scale.x || 1)
  const startOpacity = isShowing && !isInterrupting ? 0 : presentationOpacity

  if (isShowing && !isInterrupting) {
    modelPresentationRoot.scale.setScalar(startScale)
    modelPresentationRoot.rotation.z = -0.055
    presentationRotationZ = -0.055
    setModelPresentationOpacity(startOpacity)
  }

  // Set the animation state before updating bounds: the hide branch must let
  // the bounding-box controller know that its fade-out has begun.
  presentationAnimation = {
    mode: isShowing ? 'show' : 'hide',
    startedAt: now,
    duration: isShowing ? 560 : 460,
    startScale,
    startOpacity
  }

  arObject.visible = Boolean(cameraStream)
  if (isShowing) {
    modelPresentationRoot.visible = true
    boundingBoxOpacityTarget = 1
  } else {
    // Keep the AR root alive during the outro; it is hidden only after the
    // fade/scale animation has completed.
    boundingBoxOpacityTarget = 0
  }
  updateBoundingBox()
}

function updateObjectPresentation(now) {
  if (!presentationAnimation) return
  const animation = presentationAnimation
  const progress = THREE.MathUtils.clamp((now - animation.startedAt) / animation.duration, 0, 1)

  if (animation.mode === 'show') {
    // A restrained overshoot gives the object a deliberate, smooth "opening".
    const t = progress - 1
    const easeOutBack = 1 + 2.2 * t * t * t + 1.2 * t * t
    const eased = THREE.MathUtils.clamp(easeOutBack, 0, 1.045)
    modelPresentationRoot.scale.setScalar(THREE.MathUtils.lerp(animation.startScale, 1, eased))
    presentationRotationZ = (1 - eased) * -0.075
    modelPresentationRoot.rotation.z = presentationRotationZ
    const fade = THREE.MathUtils.smoothstep(progress, 0, 0.72)
    setModelPresentationOpacity(THREE.MathUtils.lerp(animation.startOpacity, 1, fade))
  } else {
    const eased = progress * progress * (3 - 2 * progress)
    modelPresentationRoot.scale.setScalar(THREE.MathUtils.lerp(animation.startScale, 0.76, eased))
    modelPresentationRoot.rotation.z = THREE.MathUtils.lerp(presentationRotationZ, 0.06, eased)
    const fade = THREE.MathUtils.smoothstep(progress, 0.08, 1)
    setModelPresentationOpacity(THREE.MathUtils.lerp(animation.startOpacity, 0, fade))
  }

  if (progress >= 1) {
    presentationAnimation = null
    modelPresentationRoot.rotation.z = 0
    presentationRotationZ = 0
    if (animation.mode === 'show') {
      modelPresentationRoot.scale.setScalar(1)
      setModelPresentationOpacity(1)
      arObject.visible = Boolean(cameraStream) && objectWasExplicitlyShown && !objectManuallyHidden
      boundingBoxOpacityTarget = arObject.visible ? 1 : 0
      updateBoundingBox()
    } else {
      modelPresentationRoot.scale.setScalar(1)
      setModelPresentationOpacity(1)
      arObject.visible = false
      updateBoundingBox()
    }
  }
}

function renderStudioFrame(time) {
  // Do not keep a GPU render workload alive while the camera is stopped.
  if (!cameraStream && !particleTransition && boundingBoxOpacity <= 0.001) return
  const rawFrameMs = previousRenderTimestamp > 0 ? Math.max(0, time - previousRenderTimestamp) : 0
  const frameDelta = Math.min(rawFrameMs * 0.001, 0.05)
  const now = time * 0.001
  particleTime = now
  if (rawFrameMs > 0 && rawFrameMs < 1000) {
    const instantFps = 1000 / Math.max(rawFrameMs, 1)
    smoothedRenderFps = smoothedRenderFps > 0
      ? THREE.MathUtils.lerp(smoothedRenderFps, instantFps, 0.08)
      : instantFps
  }
  gestureDebugState.fps = smoothedRenderFps
  if (rawFrameMs > 0) {
    rendererFrameTimeTotal += Math.min(rawFrameMs, 200)
    rendererFrameCount++
  }
  previousRenderTimestamp = time

  // Fade the persistent bounding box smoothly instead of popping it on/off.
  if (typeof boundingBoxMaterial !== 'undefined') {
    boundingBoxOpacity = THREE.MathUtils.damp(
      boundingBoxOpacity,
      boundingBoxOpacityTarget,
      8,
      frameDelta
    )
    boundingBoxMaterial.opacity = 0.82 * boundingBoxOpacity
    boundingBoxHandles?.forEach(handle => {
      // Keep the eight corner nodes visible while the frame is fading in/out.
      // The previous unconditional `visible = false` hid every handle on every frame.
      handle.mesh.visible = handle.kind === 'corner' && boundingBoxOpacity > 0.008
      if (handle.mesh.material) handle.mesh.material.opacity = boundingBoxOpacity
    })
    if (boundingBoxOpacity < 0.008 && boundingBoxOpacityTarget === 0) {
      boundingBoxLines.visible = false
      boundingBoxHandles?.forEach(handle => { handle.mesh.visible = false })
    }
  }

  // Continuous Y-axis display rotation. Models, transition particles,
// bounding-box wireframe and all 26 handles share this pivot.
const autoRotationDelta = previousAutoRotationTimestamp > 0
  ? Math.min(Math.max((time - previousAutoRotationTimestamp) * 0.001, 0), 0.05)
  : 0

previousAutoRotationTimestamp = time

objectRotationRoot.rotation.y = THREE.MathUtils.euclideanModulo(
  objectRotationRoot.rotation.y + AUTO_ROTATION_SPEED_Y * autoRotationDelta,
  Math.PI * 2
)

  updateParticleTransition(now)
  updateObjectPresentation(time)
  updateTransformGizmo()

  // Lightweight adaptive resolution governor. It adjusts only occasionally,
  // avoiding expensive renderer reconfiguration on every frame.
  if (rendererFrameCount >= 90 && rendererLogicalWidth > 0) {
    const averageFrameMs = rendererFrameTimeTotal / rendererFrameCount
    applyAdaptiveParticleQuality(averageFrameMs)
    let nextRatio = adaptivePixelRatio
    if (averageFrameMs > 24 && adaptivePixelRatio > 0.85) {
      nextRatio = Math.max(0.85, adaptivePixelRatio - 0.15)
    } else if (averageFrameMs < 16 && adaptivePixelRatio < RENDER_BASE_PIXEL_RATIO) {
      nextRatio = Math.min(RENDER_BASE_PIXEL_RATIO, adaptivePixelRatio + 0.05)
    }
    if (Math.abs(nextRatio - adaptivePixelRatio) > 0.001) {
      adaptivePixelRatio = nextRatio
      renderer.setPixelRatio(adaptivePixelRatio)
      renderer.setSize(rendererLogicalWidth, rendererLogicalHeight, false)
      if (typeof transitionMaterial !== 'undefined') {
        transitionMaterial.uniforms.uPixelRatio.value = adaptivePixelRatio
      }
    }
    rendererFrameCount = 0
    rendererFrameTimeTotal = 0
  }
  gestureDebugState.particleCount = transitionActiveCount
  gestureDebugState.particleQuality = PARTICLE_QUALITY_LEVELS[adaptiveParticleTier].label
  renderer.render(scene, camera3D)
}


// Lighting
const ambientLight = new THREE.AmbientLight(
  0xffffff,
  2
)

scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(
  0xffffff,
  3
)

directionalLight.position.set(2, 3, 5)
scene.add(directionalLight)

// Object group
const arObject = new THREE.Group()

scene.add(arObject)

arObject.visible = false


// Shared local pivot: initialize it immediately after arObject so particle
// transitions created earlier in the module can safely attach to it.
const objectRotationRoot = new THREE.Group()
arObject.add(objectRotationRoot)

// Model-only presentation layer. Bounding-box controls and transition particles
// remain on the parent pivot, so the intro/outro animation never distorts them.
const modelPresentationRoot = new THREE.Group()
modelPresentationRoot.name = 'ModelPresentationRoot'
objectRotationRoot.add(modelPresentationRoot)
let presentationAnimation = null
let presentationOpacity = 1
let presentationRotationZ = 0

// Lightweight contact shadow: a visual grounding cue, not physical occlusion.
const shadowCanvas = document.createElement('canvas')
shadowCanvas.width = 256
shadowCanvas.height = 256
const shadowContext = shadowCanvas.getContext('2d')
const shadowGradient = shadowContext.createRadialGradient(128, 128, 8, 128, 128, 122)
shadowGradient.addColorStop(0, 'rgba(0,0,0,0.34)')
shadowGradient.addColorStop(0.42, 'rgba(0,0,0,0.16)')
shadowGradient.addColorStop(1, 'rgba(0,0,0,0)')
shadowContext.fillStyle = shadowGradient
shadowContext.fillRect(0, 0, 256, 256)
const contactShadowTexture = new THREE.CanvasTexture(shadowCanvas)
const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.18, 0.78),
  new THREE.MeshBasicMaterial({
    map: contactShadowTexture,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false
  })
)
contactShadow.rotation.x = -Math.PI / 2
contactShadow.position.set(0, 0.003, 0)
contactShadow.renderOrder = 1
arObject.add(contactShadow)

// Local and world coordinate helpers for transform orientation feedback.
const localTransformGizmo = new THREE.AxesHelper(0.62)
localTransformGizmo.position.set(0, 0.04, 0)
localTransformGizmo.renderOrder = 15
arObject.add(localTransformGizmo)
const worldTransformGizmo = new THREE.AxesHelper(0.62)
worldTransformGizmo.renderOrder = 15
scene.add(worldTransformGizmo)
worldTransformGizmo.visible = false

// =====================================
// ADVANCED PARTICLE TRANSITION ENGINE
// =====================================
// High-visibility mesh-to-mesh transition. Samples real transformed mesh
// vertices, uses a broad vortex/scatter phase, then assembles into the target.
// The particle layer remains independent from the model visibility state.
const DEVICE_CORES = navigator.hardwareConcurrency || 4
const TRANSITION_PARTICLE_CAPACITY = DEVICE_CORES <= 4 ? 15000 : 22000
// Active count can be reduced at runtime without reallocating GPU buffers.
let transitionActiveCount = TRANSITION_PARTICLE_CAPACITY
let adaptiveParticleTier = 0 // 0=High, 1=Balanced, 2=Performance, 3=Economy
let particleQualityRecoverySamples = 0
const PARTICLE_QUALITY_LEVELS = [
  { label: 'HIGH', ratio: 1 },
  { label: 'BALANCED', ratio: 0.82 },
  { label: 'PERFORMANCE', ratio: 0.62 },
  { label: 'ECONOMY', ratio: 0.42 }
]
const TRANSITION_DURATION = 2.55
const transitionGeometry = new THREE.BufferGeometry()
const transitionPositions = new Float32Array(TRANSITION_PARTICLE_CAPACITY * 3)
const transitionFrom = new Float32Array(TRANSITION_PARTICLE_CAPACITY * 3)
const transitionTo = new Float32Array(TRANSITION_PARTICLE_CAPACITY * 3)
const transitionScatter = new Float32Array(TRANSITION_PARTICLE_CAPACITY * 3)
const transitionColors = new Float32Array(TRANSITION_PARTICLE_CAPACITY * 3)
const transitionPhases = new Float32Array(TRANSITION_PARTICLE_CAPACITY)
const transitionSizes = new Float32Array(TRANSITION_PARTICLE_CAPACITY)

transitionGeometry.setAttribute('position', new THREE.BufferAttribute(transitionPositions, 3))
transitionGeometry.setAttribute('color', new THREE.BufferAttribute(transitionColors, 3))
transitionGeometry.setAttribute('aSize', new THREE.BufferAttribute(transitionSizes, 1))
transitionGeometry.setAttribute('aAngle', new THREE.BufferAttribute(transitionPhases, 1))
transitionGeometry.setDrawRange(0, transitionActiveCount)

const transitionMaterial = new THREE.ShaderMaterial({
  uniforms: {
    uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.35) },
    uOpacity: { value: 1 },
    uTime: { value: 0 }
  },
  vertexShader: `
    attribute float aSize;
    attribute float aAngle;
    attribute vec3 color;
    varying vec3 vColor;
    varying float vAngle;
    uniform float uPixelRatio;
    uniform float uTime;
    void main() {
      vColor = color;
      vAngle = aAngle + uTime * 0.32;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      // Small, slightly elongated points create bright moving spark streaks.
      gl_PointSize = clamp(aSize * uPixelRatio, 1.2, 4.6);
    }
  `,
  fragmentShader: `
    varying vec3 vColor;
    varying float vAngle;
    uniform float uOpacity;
    void main() {
      vec2 p = gl_PointCoord - vec2(0.5);
      float cs = cos(vAngle);
      float sn = sin(vAngle);
      vec2 rotated = mat2(cs, -sn, sn, cs) * p;
      float d = length(vec2(rotated.x * 0.68, rotated.y * 1.48));
      if (d > 0.5) discard;
      float softDisc = 1.0 - smoothstep(0.12, 0.5, d);
      float halo = exp(-d * 8.5);
      float core = 1.0 - smoothstep(0.018, 0.22, d);
      float alpha = (softDisc * 0.34 + halo * 0.30 + core * 0.42) * uOpacity;
      vec3 refinedColor = vColor * (1.12 + halo * 0.35 + core * 0.72);
      gl_FragColor = vec4(refinedColor, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false
})

const transitionPoints = new THREE.Points(transitionGeometry, transitionMaterial)
transitionPoints.visible = false
transitionPoints.frustumCulled = false
transitionPoints.renderOrder = 30
objectRotationRoot.add(transitionPoints)

const transitionColorA = new THREE.Color('#76e7ff')
const transitionColorB = new THREE.Color('#ffffff')
const transitionColorTemp = new THREE.Color()
const transitionColorWhite = new THREE.Color('#ffffff')
const transitionPalette = {
  flower: '#ff369d',
  butterfly: '#08dfff',
  dragon: '#ff4b2b',
  tree: '#37e78b'
}

function applyAdaptiveParticleQuality(averageFrameMs) {
  if (!Number.isFinite(averageFrameMs) || averageFrameMs <= 0) return
  const measuredFps = 1000 / averageFrameMs
  let desiredTier = 0
  if (measuredFps < 28) desiredTier = 3
  else if (measuredFps < 36) desiredTier = 2
  else if (measuredFps < 48) desiredTier = 1

  // Degrade immediately when the frame rate falls; recover one tier at a time
  // after two consecutive healthy measurement windows to avoid oscillation.
  if (desiredTier > adaptiveParticleTier) {
    adaptiveParticleTier = desiredTier
    particleQualityRecoverySamples = 0
  } else if (desiredTier < adaptiveParticleTier) {
    particleQualityRecoverySamples++
    if (particleQualityRecoverySamples >= 2) {
      adaptiveParticleTier = Math.max(desiredTier, adaptiveParticleTier - 1)
      particleQualityRecoverySamples = 0
    }
  } else {
    particleQualityRecoverySamples = 0
  }

  if (particleTransition || isObjectTransitioning) return
  const quality = PARTICLE_QUALITY_LEVELS[adaptiveParticleTier]
  const nextCount = Math.max(5500, Math.floor(TRANSITION_PARTICLE_CAPACITY * quality.ratio))
  if (nextCount !== transitionActiveCount) {
    transitionActiveCount = nextCount
    transitionGeometry.setDrawRange(0, transitionActiveCount)
  }
  gestureDebugState.particleQuality = quality.label
  gestureDebugState.particleCount = transitionActiveCount
}

function collectModelSurfaceSamples(group, sampleCount) {
  // Sample the actual triangle surfaces instead of raw vertices. This avoids
  // sparse, uneven particle clouds on models whose topology has large faces.
  scene.updateMatrixWorld(true)
  objectRotationRoot.updateWorldMatrix(true, true)
  group.updateWorldMatrix(true, true)

  const inverseRoot = new THREE.Matrix4().copy(objectRotationRoot.matrixWorld).invert()
  const meshRecords = []
  let totalTriangleCount = 0

  group.traverse(node => {
    if (!node.isMesh || !node.geometry?.attributes?.position) return
    const geometry = node.geometry
    const position = geometry.attributes.position
    const index = geometry.index
    const elementCount = index ? index.count : position.count
    const drawStart = Math.max(0, Math.floor(geometry.drawRange?.start ?? 0))
    const requestedCount = geometry.drawRange?.count ?? Infinity
    const availableCount = Math.max(0, Math.min(
      elementCount - drawStart,
      Number.isFinite(requestedCount) ? requestedCount : elementCount - drawStart
    ))
    const triangleCount = Math.floor(availableCount / 3)
    if (!triangleCount) return

    meshRecords.push({ node, geometry, position, index, drawStart, triangleCount })
    totalTriangleCount += triangleCount
  })

  // A single global cap prevents many small meshes from multiplying the work.
  const globalTriangleStride = Math.max(1, Math.ceil(totalTriangleCount / 100000))
  let totalTriangleCapacity = 0
  for (const record of meshRecords) {
    record.triangleStride = globalTriangleStride
    record.sampledTriangleCapacity = Math.ceil(record.triangleCount / globalTriangleStride)
    totalTriangleCapacity += record.sampledTriangleCapacity
  }

  if (!totalTriangleCapacity) return null

  const triangleVertices = new Float32Array(totalTriangleCapacity * 9)
  const cumulativeAreas = new Float64Array(totalTriangleCapacity)
  const a = new THREE.Vector3()
  const b = new THREE.Vector3()
  const c = new THREE.Vector3()
  const edgeAB = new THREE.Vector3()
  const edgeAC = new THREE.Vector3()
  const cross = new THREE.Vector3()
  let triangleWrite = 0
  let totalArea = 0

  for (const record of meshRecords) {
    const { node, position, index, drawStart, triangleCount, triangleStride } = record
    node.updateWorldMatrix(true, false)

    const readVertex = (elementIndex, target) => {
      const vertexIndex = index ? index.getX(elementIndex) : elementIndex
      if (typeof node.getVertexPosition === 'function') {
        node.getVertexPosition(vertexIndex, target)
      } else {
        target.fromBufferAttribute(position, vertexIndex)
      }
      target.applyMatrix4(node.matrixWorld).applyMatrix4(inverseRoot)
      return target
    }

    for (let triangle = 0; triangle < triangleCount; triangle += triangleStride) {
      const element = drawStart + triangle * 3
      readVertex(element, a)
      readVertex(element + 1, b)
      readVertex(element + 2, c)

      edgeAB.subVectors(b, a)
      edgeAC.subVectors(c, a)
      cross.crossVectors(edgeAB, edgeAC)
      const area = cross.length() * 0.5
      if (!Number.isFinite(area) || area < 1e-10) continue

      const offset = triangleWrite * 9
      triangleVertices[offset] = a.x
      triangleVertices[offset + 1] = a.y
      triangleVertices[offset + 2] = a.z
      triangleVertices[offset + 3] = b.x
      triangleVertices[offset + 4] = b.y
      triangleVertices[offset + 5] = b.z
      triangleVertices[offset + 6] = c.x
      triangleVertices[offset + 7] = c.y
      triangleVertices[offset + 8] = c.z
      totalArea += area
      cumulativeAreas[triangleWrite] = totalArea
      triangleWrite++
    }
  }

  if (!triangleWrite || totalArea <= 0) return null

  const samples = new Float32Array(sampleCount * 3)
  for (let i = 0; i < sampleCount; i++) {
    const targetArea = Math.random() * totalArea
    let low = 0
    let high = triangleWrite - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (cumulativeAreas[middle] < targetArea) low = middle + 1
      else high = middle
    }

    const offset = low * 9
    const sqrtR = Math.sqrt(Math.random())
    const r2 = Math.random()
    const wa = 1 - sqrtR
    const wb = sqrtR * (1 - r2)
    const wc = sqrtR * r2
    const out = i * 3
    samples[out] = triangleVertices[offset] * wa + triangleVertices[offset + 3] * wb + triangleVertices[offset + 6] * wc
    samples[out + 1] = triangleVertices[offset + 1] * wa + triangleVertices[offset + 4] * wb + triangleVertices[offset + 7] * wc
    samples[out + 2] = triangleVertices[offset + 2] * wa + triangleVertices[offset + 5] * wb + triangleVertices[offset + 8] * wc
  }

  return samples
}

function fillTransitionSamples(source, destination) {
  if (!source || !destination || source.length < 3 || destination.length < 3) return false
  const sampleCount = Math.min(transitionActiveCount, Math.floor(source.length / 3), Math.floor(destination.length / 3))
  if (!sampleCount) return false

  let minX = Infinity, minY = Infinity, minZ = Infinity
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
  for (let i = 0; i < sampleCount * 3; i += 3) {
    minX = Math.min(minX, source[i], destination[i])
    minY = Math.min(minY, source[i + 1], destination[i + 1])
    minZ = Math.min(minZ, source[i + 2], destination[i + 2])
    maxX = Math.max(maxX, source[i], destination[i])
    maxY = Math.max(maxY, source[i + 1], destination[i + 1])
    maxZ = Math.max(maxZ, source[i + 2], destination[i + 2])
  }
  const extent = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 0.65)
  const spread = THREE.MathUtils.clamp(extent * 1.08, 0.68, 1.9)

  for (let i = 0; i < sampleCount; i++) {
    const o = i * 3
    transitionFrom[o] = source[o]
    transitionFrom[o + 1] = source[o + 1]
    transitionFrom[o + 2] = source[o + 2]
    transitionTo[o] = destination[o]
    transitionTo[o + 1] = destination[o + 1]
    transitionTo[o + 2] = destination[o + 2]

    const angle = Math.random() * Math.PI * 2
    const radial = spread * (0.48 + Math.random() * 1.22)
    const vertical = (Math.random() - 0.5) * spread * 2.5
    transitionPhases[i] = Math.random() * Math.PI * 2
    transitionSizes[i] = 1.55 + Math.random() * 1.85

    // Uniform, genuinely three-dimensional scatter with independent radial
    // distance per particle (no visible rings or flat bands).
    const directionZ = Math.random() * 2 - 1
    const directionAngle = Math.random() * Math.PI * 2
    const directionRadius = Math.sqrt(1 - directionZ * directionZ)
    const scatterRadius = spread * Math.cbrt(0.08 + Math.random() * 1.08)
    const centerX = (source[o] + destination[o]) * 0.5
    const centerY = (source[o + 1] + destination[o + 1]) * 0.5
    const centerZ = (source[o + 2] + destination[o + 2]) * 0.5
    transitionScatter[o] = centerX + directionRadius * Math.cos(directionAngle) * scatterRadius
    transitionScatter[o + 1] = centerY + directionZ * scatterRadius
    transitionScatter[o + 2] = centerZ + directionRadius * Math.sin(directionAngle) * scatterRadius

    // Blend the outgoing and incoming model palettes; only a small fraction
    // of the particles receive a restrained neutral highlight.
    const colorMix = Math.random()
    transitionColorTemp.copy(transitionColorA).lerp(transitionColorB, colorMix)
    // Slight hue variation prevents the cloud from reading as one flat color.
    const colorHSL = { h: 0, s: 0, l: 0 }
    transitionColorTemp.getHSL(colorHSL)
    transitionColorTemp.setHSL(
      (colorHSL.h + (Math.random() - 0.5) * 0.055 + 1) % 1,
      THREE.MathUtils.clamp(colorHSL.s * (0.92 + Math.random() * 0.20), 0.58, 1),
      THREE.MathUtils.clamp(colorHSL.l * (1.04 + Math.random() * 0.18), 0.34, 0.78)
    )
    if (Math.random() < 0.14) transitionColorTemp.lerp(transitionColorWhite, 0.42 + Math.random() * 0.22)
    transitionColorTemp.multiplyScalar(1.18)
    transitionColors[o] = transitionColorTemp.r
    transitionColors[o + 1] = transitionColorTemp.g
    transitionColors[o + 2] = transitionColorTemp.b
    transitionPositions[o] = transitionFrom[o]
    transitionPositions[o + 1] = transitionFrom[o + 1]
    transitionPositions[o + 2] = transitionFrom[o + 2]
  }

  transitionGeometry.attributes.position.needsUpdate = true
  transitionGeometry.attributes.color.needsUpdate = true
  transitionGeometry.attributes.aSize.needsUpdate = true
  transitionGeometry.attributes.aAngle.needsUpdate = true
  transitionGeometry.setDrawRange(0, sampleCount)
  transitionGeometry.computeBoundingSphere()
  return true
}

function restoreTransitionVisuals(nextObject) {
  // Clear transition state first so visibility and bounds can be rebuilt from
  // the newly selected model. Keep the cleanup idempotent for queued switches.
  particleTransition = null
  transitionPoints.visible = false
  transitionMaterial.uniforms.uOpacity.value = 1
  selectedObject = availableObjects.includes(nextObject) ? nextObject : 'flower'

  try {
    isObjectTransitioning = false
    updateObjectVisibility()
    // Rebuild the persistent cube around the newly active model.
    updateBoundingBox()
    updateTransformGizmo()
    if (trackingStatus) trackingStatus.textContent = `OBJECT: ${selectedObject.toUpperCase()}`
  } catch (error) {
    console.error('Transition visual recovery failed:', error)
    // Leave the state machine unlocked even if a visual refresh encounters an error.
    isObjectTransitioning = false
    boundingBoxLines.visible = false
    boundingBoxHandles.forEach(handle => { handle.mesh.visible = false })
  }
}

function updateParticleTransition(now) {
  if (!particleTransition) return
  const elapsed = Math.max(0, now - particleTransition.startedAt)
  const progress = THREE.MathUtils.clamp(elapsed / TRANSITION_DURATION, 0, 1)
  const disperseEnd = 0.34
  const assembleStart = 0.66
  transitionMaterial.uniforms.uTime.value = now
  gestureDebugState.transition = `${Math.round(progress * 100)}% · ${selectedObject.toUpperCase()} → ${particleTransition.nextObject.toUpperCase()}`

  for (let i = 0; i < transitionActiveCount; i++) {
    const o = i * 3
    const phase = transitionPhases[i]
    let x, y, z
    if (progress < disperseEnd) {
      const t = progress / disperseEnd
      // Accelerate gently at first, then release with a soft ease-out.
      const eased = 1 - Math.pow(1 - t, 2.25)
      x = THREE.MathUtils.lerp(transitionFrom[o], transitionScatter[o], eased)
      y = THREE.MathUtils.lerp(transitionFrom[o + 1], transitionScatter[o + 1], eased)
      z = THREE.MathUtils.lerp(transitionFrom[o + 2], transitionScatter[o + 2], eased)
    } else if (progress < assembleStart) {
      const t = (progress - disperseEnd) / (assembleStart - disperseEnd)
      const orbit = (0.045 + Math.sin(t * Math.PI) * 0.19) * (1 - t * 0.28)
      const angle = phase + t * Math.PI * 7.0
      const inwardPulse = Math.sin(t * Math.PI * 2 + phase) * 0.018
      x = transitionScatter[o] + Math.cos(angle) * orbit + inwardPulse
      y = transitionScatter[o + 1] + Math.sin(angle * 1.4) * orbit * 0.62
      z = transitionScatter[o + 2] + Math.sin(angle) * orbit
    } else {
      const t = (progress - assembleStart) / (1 - assembleStart)
      const eased = t * t * (3 - 2 * t)
      const angle = phase + (1 - t) * Math.PI * 3
      const orbit = (1 - t) * 0.12
      x = THREE.MathUtils.lerp(transitionScatter[o], transitionTo[o], eased) + Math.cos(angle) * orbit
      y = THREE.MathUtils.lerp(transitionScatter[o + 1], transitionTo[o + 1], eased) + Math.sin(angle * 1.4) * orbit * 0.5
      z = THREE.MathUtils.lerp(transitionScatter[o + 2], transitionTo[o + 2], eased) + Math.sin(angle) * orbit
    }
    transitionPositions[o] = x
    transitionPositions[o + 1] = y
    transitionPositions[o + 2] = z
  }
  transitionGeometry.attributes.position.needsUpdate = true
  const fadeIn = THREE.MathUtils.smoothstep(progress, 0, 0.07)
  const fadeOut = 1 - THREE.MathUtils.smoothstep(progress, 0.92, 1)
  transitionMaterial.uniforms.uOpacity.value = Math.max(0, fadeIn * fadeOut)

  if (progress >= 1) {
    const nextObject = particleTransition.nextObject
    restoreTransitionVisuals(nextObject)
    gestureDebugState.transition = 'Assembled'
    gestureDebugState.lastEvent = `Object ready: ${nextObject.toUpperCase()}`
    if (objectWasExplicitlyShown && !objectManuallyHidden && arObject.visible) {
      modelPresentationRoot.scale.setScalar(0.68)
      modelPresentationRoot.rotation.z = -0.055
      presentationRotationZ = -0.055
      setModelPresentationOpacity(0)
      beginObjectPresentation('show', now * 1000)
    }
    if (queuedObjectSwitch && queuedObjectSwitch !== selectedObject) {
      const queued = queuedObjectSwitch
      queuedObjectSwitch = null
      requestObjectSwitch(queued)
    } else {
      queuedObjectSwitch = null
    }
  }
}

let queuedObjectSwitch = null
let isObjectTransitioning = false

function getObjectGroup(name) {
  return ({ flower: flowerGroup, butterfly: butterflyGroup, dragon: dragonGroup, tree: treeGroup })[name]
}

function requestObjectSwitch(nextObject) {
  if (!availableObjects.includes(nextObject) || (nextObject === selectedObject && !isObjectTransitioning)) return
  markSceneDirty()
  if (isObjectTransitioning) {
    queuedObjectSwitch = nextObject
    return
  }

  const fromGroup = getObjectGroup(selectedObject)
  const toGroup = getObjectGroup(nextObject)
  const loaded = { flower: flowerLoaded, butterfly: butterflyLoaded, dragon: dragonLoaded, tree: treeLoaded }

  // Safe immediate switch if the camera/model is not ready; always refresh bounds.
  if (!arObject.visible || !fromGroup?.visible || !loaded[nextObject] || !toGroup?.children.length) {
    selectedObject = nextObject
    presentationAnimation = null
    modelPresentationRoot.scale.setScalar(1)
    modelPresentationRoot.rotation.z = 0
    presentationRotationZ = 0
    setModelPresentationOpacity(1)
    updateObjectVisibility()
    updateBoundingBox()
    return
  }

  const source = collectModelSurfaceSamples(fromGroup, transitionActiveCount)
  const destination = collectModelSurfaceSamples(toGroup, transitionActiveCount)
  transitionColorA.set(transitionPalette[selectedObject] || '#d9e8f2')
  transitionColorB.set(transitionPalette[nextObject] || '#d9e8f2')
  if (!fillTransitionSamples(source, destination)) {
    selectedObject = nextObject
    presentationAnimation = null
    modelPresentationRoot.scale.setScalar(1)
    modelPresentationRoot.rotation.z = 0
    presentationRotationZ = 0
    setModelPresentationOpacity(1)
    updateObjectVisibility()
    updateBoundingBox()
    return
  }

  presentationAnimation = null
  modelPresentationRoot.scale.setScalar(1)
  modelPresentationRoot.rotation.z = 0
  presentationRotationZ = 0
  setModelPresentationOpacity(1)
  fromGroup.visible = false
  toGroup.visible = false
  // Keep the same bounding box visible throughout particle reconstruction.
  boundingBoxOpacityTarget = 1
  boundingBoxLines.visible = true
  transitionPoints.visible = true
  transitionMaterial.uniforms.uOpacity.value = 1
  transitionMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 1.35)
  particleTransition = { nextObject, startedAt: particleTime }
  isObjectTransitioning = true
  gestureDebugState.transition = `0% · ${selectedObject.toUpperCase()} → ${nextObject.toUpperCase()}`
  gestureDebugState.lastEvent = `Transition started: ${selectedObject} → ${nextObject}`
  trackingStatus.textContent = 'PARTICLE RECONSTRUCTION'
}

// =====================================
// GLB MODEL LOADER & OBJECT GROUPS
// =====================================

const gltfLoader = new GLTFLoader()

// =====================================
// GLOBAL MODEL SIZE
// =====================================

const MODEL_TARGET_SIZE = 0.9

// Object groups
const flowerGroup = new THREE.Group()
const butterflyGroup = new THREE.Group()
const dragonGroup = new THREE.Group()
const treeGroup = new THREE.Group()

modelPresentationRoot.add(
  flowerGroup,
  butterflyGroup,
  dragonGroup,
  treeGroup
)

// Initial visibility
flowerGroup.visible = false
butterflyGroup.visible = false
dragonGroup.visible = false
treeGroup.visible = false

// Loading states
let flowerLoaded = false
let butterflyLoaded = false
let dragonLoaded = false
let treeLoaded = false

// =====================================
// ADVANCED 3D BOUNDING BOX SYSTEM
// =====================================

// Wireframe and handles share the exact same rotation parent as the models.
const boundingBoxGroup = new THREE.Group()
objectRotationRoot.add(boundingBoxGroup)
const boundingBoxGeometry = new THREE.BufferGeometry()

const boundingBoxMaterial = new THREE.LineBasicMaterial({
  color: 0xeaf4ff,
  transparent: true,
  opacity: 0,
  depthTest: false,
  toneMapped: false
})

const boundingBoxLines = new THREE.LineSegments(
  boundingBoxGeometry,
  boundingBoxMaterial
)

boundingBoxLines.visible = false
boundingBoxLines.renderOrder = 10

boundingBoxGroup.add(boundingBoxLines)

// Control points: 8 corners + 12 edges + 6 faces
const boundingBoxHandles = []

// =====================================
// BOUNDING BOX HANDLE SELECTION
// =====================================

let selectedBoundingHandle = null
let boundingHandlePinching = false

const HANDLE_PICK_RADIUS = 0.15

const handlePickPosition = new THREE.Vector3()

// =====================================
// BOUNDING BOX RESIZE STATE
// =====================================

let handleResizeStartDistance = 0
let handleResizeStartScale = 1

const handleResizeCenter = new THREE.Vector3()
const handleResizeStartObjectPosition = new THREE.Vector3()

const MIN_OBJECT_SCALE = 0.35
const MAX_OBJECT_SCALE = 3.5

function createBoundingHandle(kind) {

  const settings = {
    corner: { size: 0.017, color: 0xf5f8ff },
    edge: { size: 0.016, color: 0x65eaff },
    face: { size: 0.014, color: 0xb78aff }
  }

  const config = settings[kind]

  const geometry = new THREE.SphereGeometry(
    config.size,
    12,
    12
  )

  const material = new THREE.MeshBasicMaterial({
    color: config.color,
    transparent: true,
    opacity: 0,
    depthTest: false,
    toneMapped: false
  })

  const handle = new THREE.Mesh(geometry, material)

  handle.visible = false
  handle.renderOrder = 11

  boundingBoxGroup.add(handle)

  boundingBoxHandles.push({
  mesh: handle,
  kind,
  originalColor: config.color,
  originalScale: 1
})
}

// 8 corner handles
for (let i = 0; i < 8; i++) {
  createBoundingHandle('corner')
}

// 12 edge handles
for (let i = 0; i < 12; i++) {
  createBoundingHandle('edge')
}

// 6 face handles
for (let i = 0; i < 6; i++) {
  createBoundingHandle('face')
}

// =====================================
// ANIMATION MANAGER
// =====================================

const objectAnimationManagers = new Map()

let butterflyMixer = null
let dragonMixer = null

let butterflyPaused = false
let wasVictoryGesture = false

function registerObjectAnimations(
  objectName,
  model,
  clips,
  defaultAnimation
) {
  if (!clips || clips.length === 0) {
    console.log(`${objectName}: No embedded animations.`)
    return null
  }

  const mixer = new THREE.AnimationMixer(model)

  const actions = new Map()

  clips.forEach(clip => {
    actions.set(
      clip.name,
      mixer.clipAction(clip)
    )
  })

 const manager = {
  mixer,
  actions,
  activeAction: null,
  paused: false,
  speed: 1
}

  objectAnimationManagers.set(objectName, manager)

  const requestedName = String(defaultAnimation || '').trim().toLowerCase()
  const initialClip = requestedName === 'fly'
    ? clips.find(clip => /(^|[^a-z])(fly|flying|flight)([^a-z]|$)/i.test(clip.name))
      || clips.find(clip => /fly|flying|flight/i.test(clip.name))
      || clips.find(clip => !/idle/i.test(clip.name))
      || clips[0]
    : clips.find(clip => clip.name.toLowerCase() === requestedName)
      || clips.find(clip => new RegExp(requestedName, 'i').test(clip.name))
      || clips[0]

  if (requestedName === 'fly' && !/fly|flying|flight/i.test(initialClip.name)) {
    console.warn(`${objectName}: No Fly animation clip found in this GLB. Using ${initialClip.name}.`)
  }

  const initialAction = actions.get(initialClip.name)

  initialAction.reset()
  initialAction.play()

  manager.activeAction = initialAction

  console.log(
    `${objectName} animations:`,
    clips.map(clip => clip.name)
  )

  console.log(
    `${objectName} default animation:`,
    initialClip.name
  )

  return manager
}

// =====================================
// CHANGE OBJECT ANIMATION
// =====================================

function playObjectAnimation(objectName, animationName) {
  const manager = objectAnimationManagers.get(objectName)

  if (!manager) {
    console.warn(`${objectName}: Animation manager unavailable.`)
    return
  }

  const nextAction = manager.actions.get(animationName)

  if (!nextAction) {
    console.warn(
      `${objectName}: Animation "${animationName}" not found.`
    )
    return
  }

  if (manager.activeAction === nextAction) return

  if (manager.activeAction) {
    manager.activeAction.fadeOut(0.2)
  }

  nextAction.reset()
  nextAction.fadeIn(0.2)
  nextAction.play()

  manager.activeAction = nextAction

  console.log(`${objectName}: Playing ${animationName}`)
}

// =====================================
// UPDATE ANIMATION CONTROL PANEL
// =====================================

function updateAnimationControls() {
  const manager =
    objectAnimationManagers.get(selectedObject)

  animationSelector.innerHTML = ''

  if (!manager || manager.actions.size === 0) {
    animationSelector.disabled = true
    animationToggle.disabled = true
    animationSpeed.disabled = true

    animationSelector.innerHTML =
      '<option value="">No animation available</option>'

    animationStatus.textContent =
      'ANIMATION: UNAVAILABLE'

    animationSpeedValue.textContent = '1.0x'

    return
  }

  // Populate animation selector
  manager.actions.forEach((action, name) => {
    const option = document.createElement('option')

    option.value = name
    option.textContent = name

    animationSelector.appendChild(option)
  })

  animationSelector.disabled = false
  animationToggle.disabled = false
  animationSpeed.disabled = false

  if (manager.activeAction) {
    animationSelector.value =
      manager.activeAction.getClip().name
  }

  animationSpeed.value = manager.speed

  animationSpeedValue.textContent =
    `${manager.speed.toFixed(2)}x`

  animationToggle.textContent =
    manager.paused ? 'Resume' : 'Pause'

  animationStatus.textContent =
    manager.paused
      ? 'ANIMATION: PAUSED'
      : 'ANIMATION: PLAYING'
}


// =====================================
// LOAD GLB MODEL
// =====================================

function loadObjectModel({
  objectName,
  path,
  group,
  targetSize,
  defaultAnimation,
  onLoaded
}) {
  console.log(`Loading ${objectName}...`)

  gltfLoader.load(
    path,

    (gltf) => {
      const model = gltf.scene

      // Calculate original model bounds
      const box = new THREE.Box3().setFromObject(model)

      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())

      const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
      )

      if (maxDimension > 0) {
        const scale = targetSize / maxDimension

        model.scale.setScalar(scale)

        // Center model horizontally
        model.position.x = -center.x * scale
        model.position.z = -center.z * scale

        // Anchor model bottom
        model.position.y = -box.min.y * scale
      }

      // Give every mesh an isolated material instance so its opacity can be
      // animated without changing another mesh/model that shares the GLB material.
      model.traverse(node => {
        if (!node.isMesh || !node.material) return
        const cloneFadeMaterial = material => {
          const copy = material.clone()
          copy.userData.handStudioFadeBase = {
            opacity: Number.isFinite(material.opacity) ? material.opacity : 1,
            transparent: Boolean(material.transparent),
            depthWrite: material.depthWrite !== false
          }
          return copy
        }
        node.material = Array.isArray(node.material)
          ? node.material.map(cloneFadeMaterial)
          : cloneFadeMaterial(node.material)
      })

      group.add(model)

      // Register embedded animations
      const manager = registerObjectAnimations(
        objectName,
        model,
        gltf.animations,
        defaultAnimation
      )

      if (objectName === 'butterfly' && manager) {
        butterflyMixer = manager.mixer
      }

      if (objectName === 'dragon' && manager) {
        dragonMixer = manager.mixer
      }

      onLoaded()

      if (pendingSceneState?.selectedObject === objectName && pendingSceneState.animation) {
        restoreSceneAnimation(objectName, pendingSceneState.animation)
      }
      updateObjectVisibility()
      updateTransformGizmo()

      console.log(`${objectName} GLB loaded successfully!`)
      console.log(`${objectName} animation clips:`, gltf.animations.length)
    },

    undefined,

    (error) => {
      console.error(`Failed to load ${objectName}:`, error)
    }
  )
}

// =====================================
// LOAD ALL FOUR OBJECTS
// =====================================

// FLOWER
loadObjectModel({
  objectName: 'flower',
  path: `${import.meta.env.BASE_URL}models/pink-rose-bouquet.glb`,
  group: flowerGroup,
  targetSize: MODEL_TARGET_SIZE,
  defaultAnimation: 'Idle',
  onLoaded: () => {
    flowerLoaded = true
  }
})

// BUTTERFLY
loadObjectModel({
  objectName: 'butterfly',
  path: `${import.meta.env.BASE_URL}models/luna-moth.glb`,
  group: butterflyGroup,
  targetSize: MODEL_TARGET_SIZE,
  defaultAnimation: 'Fly',
  onLoaded: () => {
    butterflyLoaded = true
  }
})

// DRAGON
loadObjectModel({
  objectName: 'dragon',
  path: `${import.meta.env.BASE_URL}models/fire-dragon.glb`,
  group: dragonGroup,
  targetSize: MODEL_TARGET_SIZE,
  defaultAnimation: 'Fly',
  onLoaded: () => {
    dragonLoaded = true
  }
})

// TREE
loadObjectModel({
  objectName: 'tree',
  path: `${import.meta.env.BASE_URL}models/pink-cherry-blossom-branch.glb`,
  group: treeGroup,
  targetSize: MODEL_TARGET_SIZE,
  defaultAnimation: 'Idle',
  onLoaded: () => {
    treeLoaded = true
  }
})
// Smooth tracking position
const targetPosition = new THREE.Vector3()
const trackingPosition = new THREE.Vector3()

const SMOOTHING_FACTOR = 0.25

// =====================================
// OBJECT BOUNDARY PROTECTION
// =====================================

const objectBounds = new THREE.Box3()
const objectSize = new THREE.Vector3()
const objectCenter = new THREE.Vector3()

// =====================================
// DEFAULT OBJECT TRANSFORM
// =====================================

const DEFAULT_OBJECT_SCALE = 1.2

const animationClock = new THREE.Clock()



// =====================================
// ROTATION AXIS CONTROL
// =====================================

let selectedRotationAxis = 'z'

// =====================================
// ONE-HAND ROTATION GESTURE
// =====================================

// ROTATION SETTINGS
const ROTATION_SENSITIVITY = 4.0
const ROTATION_DEAD_ZONE = 0.0018
const ROTATION_SMOOTHING = 0.30
const rotationAxisVector = new THREE.Vector3()
const rotationDeltaQuaternion = new THREE.Quaternion()

let rotationVelocity = 0



// =====================================
// PINCH INTERACTION STATE
// =====================================

let pinchActive = false

const pinchOffset = new THREE.Vector3()

const PINCH_START_DISTANCE = 0.045
const PINCH_RELEASE_DISTANCE = 0.075

// Precision Grab Detection
const pinchBounds = new THREE.Box3()
const pinchSphere = new THREE.Sphere()
const pinchFingerPosition = new THREE.Vector3()



const startButton = document.querySelector('#start-camera')
const stopButton = document.querySelector('#stop-camera')


const cameraStatus = document.querySelector('#camera-status')
const trackingStatus = document.querySelector('#tracking-status')
const handStatus = document.querySelector('#hand-status')
const handCount = document.querySelector('#hand-count')

// Optional live diagnostics. Created in JS so this enhancement does not require
// editing the project's separate style.css file.
const gestureDebugState = {
  handA: 'Not assigned',
  handB: 'Not detected',
  switchPhase: 'Waiting for Hand B',
  transition: 'Idle',
  fps: 0,
  particleQuality: 'HIGH',
  particleCount: 0,
  lastEvent: 'Waiting for camera'
}

// =====================================
// ANIMATION CONTROL ELEMENTS
// =====================================

const animationSelector =
  document.querySelector('#animation-selector')

const animationToggle =
  document.querySelector('#animation-toggle')

const animationSpeed =
  document.querySelector('#animation-speed')

const animationSpeedValue =
  document.querySelector('#animation-speed-value')

const animationStatus =
  document.querySelector('#animation-status')

// =====================================
// WORKSPACE INTERACTION STATE
// =====================================

let activeTool = 'select'
let landmarksVisible = true
let viewportGridVisible = true
let cameraMirrored = true
let objectManuallyHidden = true
let objectWasExplicitlyShown = false
const transformUndoStack = []
const transformRedoStack = []
const MAX_TRANSFORM_HISTORY = 40

const toolButtons = [...document.querySelectorAll('[data-tool]')]
const transformInputs = [...document.querySelectorAll('[data-transform]')]
const manualScale = document.querySelector('#manual-scale')
const manualScaleValue = document.querySelector('#manual-scale-value')
const resetTransformButton = document.querySelector('#reset-transform')
const visibilityButton = document.querySelector('#toggle-object-visibility')
const sceneStorageKey = 'ar-hand-studio.scene.v1'
const sceneManagerStatus = document.querySelector('#scene-manager-status')
const sceneFileInput = document.querySelector('#scene-file-input')
const transformSnapInput = document.querySelector('#transform-snap')
const gizmoVisibilityInput = document.querySelector('#show-transform-gizmo')
const gizmoSpaceInput = document.querySelector('#gizmo-space')
let pendingSceneState = null
let transformSnapEnabled = true
let gizmoSpace = 'local'

function setSceneStatus(message, isError = false) {
  if (!sceneManagerStatus) return
  sceneManagerStatus.textContent = message
  sceneManagerStatus.classList.toggle('is-error', isError)
}

function markSceneDirty() {
  if (sceneManagerStatus && sceneManagerStatus.textContent !== 'SCENE: UNSAVED') {
    setSceneStatus('SCENE: UNSAVED')
  }
}

function captureSceneState() {
  const manager = objectAnimationManagers.get(selectedObject)
  return {
    schema: 'ar-hand-studio-scene',
    version: 2,
    savedAt: new Date().toISOString(),
    selectedObject,
    transform: captureTransform(),
    objectVisible: !objectManuallyHidden,
    selectedRotationAxis,
    activeTool,
    cameraMirrored,
    landmarksVisible,
    viewportGridVisible,
    transformSnapEnabled,
    gizmoVisible: gizmoVisibilityInput?.checked ?? true,
    gizmoSpace,
    animation: manager ? {
      clip: manager.activeAction?.getClip?.().name || null,
      speed: manager.speed ?? 1,
      paused: Boolean(manager.paused)
    } : null
  }
}

function validateSceneState(state) {
  if (!state || state.schema !== 'ar-hand-studio-scene' || ![1, 2].includes(state.version)) {
    throw new Error('Format scene tidak dikenal atau versinya tidak didukung.')
  }
  if (!availableObjects.includes(state.selectedObject)) throw new Error('Nama objek dalam scene tidak valid.')
  const t = state.transform
  if (!t || !Array.isArray(t.position) || t.position.length !== 3 || !Array.isArray(t.rotation) || t.rotation.length !== 3) {
    throw new Error('Data transform scene tidak lengkap.')
  }
  const numbers = [...t.position, ...t.rotation, t.scale]
  if (!numbers.every(Number.isFinite) || t.scale < MIN_OBJECT_SCALE || t.scale > MAX_OBJECT_SCALE || t.position.some(value => Math.abs(value) > 5) || t.rotation.some(value => Math.abs(value) > Math.PI * 200)) {
    throw new Error('Nilai transform scene berada di luar rentang yang diizinkan.')
  }
  return state
}

function applySceneState(rawState) {
  const state = validateSceneState(rawState)
  pendingSceneState = state
  selectedObject = state.selectedObject
  arObject.position.fromArray(state.transform.position)
  arObject.rotation.set(...state.transform.rotation)
  arObject.scale.setScalar(state.transform.scale)
  targetPosition.copy(arObject.position)
  trackingPosition.copy(arObject.position)
  objectManuallyHidden = state.objectVisible === false
  objectWasExplicitlyShown = !objectManuallyHidden
  selectedRotationAxis = ['x', 'y', 'z'].includes(state.selectedRotationAxis) ? state.selectedRotationAxis : 'z'
  document.querySelectorAll('.axis-button').forEach(button => button.classList.toggle('active', button.dataset.axis === selectedRotationAxis))
  setActiveTool(['select', 'move'].includes(state.activeTool) ? state.activeTool : 'select')
  cameraMirrored = state.cameraMirrored !== false
  landmarksVisible = state.landmarksVisible !== false
  viewportGridVisible = state.viewportGridVisible !== false
  transformSnapEnabled = state.transformSnapEnabled !== false
  gizmoSpace = state.gizmoSpace === 'world' ? 'world' : 'local'
  if (transformSnapInput) transformSnapInput.checked = transformSnapEnabled
  if (gizmoSpaceInput) gizmoSpaceInput.value = gizmoSpace
  if (gizmoVisibilityInput) gizmoVisibilityInput.checked = state.gizmoVisible !== false
  if (state.gizmoVisible === false) {
    localTransformGizmo.visible = false
    worldTransformGizmo.visible = false
  } else {
    updateTransformGizmo()
  }
  if (state.animation) restoreSceneAnimation(state.selectedObject, state.animation)
  canvas.style.opacity = landmarksVisible ? '1' : '0'
  document.querySelector('.camera-container').classList.toggle('grid-hidden', !viewportGridVisible)
  document.querySelector('.camera-container').classList.toggle('camera-unmirrored', !cameraMirrored)
  document.querySelector('#toggle-landmarks').classList.toggle('active', landmarksVisible)
  document.querySelector('#toggle-grid').classList.toggle('active', viewportGridVisible)
  document.querySelector('#mirror-camera').classList.toggle('active', cameraMirrored)
  document.querySelector('#mirror-camera').setAttribute('aria-pressed', String(cameraMirrored))
  if (visibilityButton) {
    visibilityButton.textContent = objectManuallyHidden ? '○ Hidden' : '◉ Visible'
    visibilityButton.setAttribute('aria-pressed', String(!objectManuallyHidden))
  }
  updateObjectVisibility()
  presentationAnimation = null
  modelPresentationRoot.scale.setScalar(1)
  modelPresentationRoot.rotation.z = 0
  presentationRotationZ = 0
  setModelPresentationOpacity(1)
  arObject.visible = objectWasExplicitlyShown && !objectManuallyHidden && Boolean(cameraStream)
  syncTransformInspector()
  updateBoundingBox()
  transformUndoStack.length = 0
  transformRedoStack.length = 0
  updateHistoryButtons()
  setSceneStatus('SCENE: LOADED')
}

function restoreSceneAnimation(objectName, animationState) {
  const manager = objectAnimationManagers.get(objectName)
  if (!manager || !animationState) return
  if (animationState.clip && manager.actions.has(animationState.clip)) {
    playObjectAnimation(objectName, animationState.clip)
  }
  manager.speed = THREE.MathUtils.clamp(Number(animationState.speed) || 1, 0.25, 2)
  manager.mixer.timeScale = manager.speed
  manager.paused = Boolean(animationState.paused)
  if (manager.activeAction) {
    if (manager.paused) manager.activeAction.paused = true
    else manager.activeAction.paused = false
  }
  if (objectName === selectedObject) updateAnimationControls()
}

function saveSceneToBrowser() {
  try {
    localStorage.setItem(sceneStorageKey, JSON.stringify(captureSceneState()))
    setSceneStatus('SCENE: SAVED LOCALLY')
  } catch (error) {
    console.error('Could not save scene:', error)
    setSceneStatus('SAVE FAILED — STORAGE UNAVAILABLE', true)
  }
}

function loadSceneFromBrowser() {
  try {
    const raw = localStorage.getItem(sceneStorageKey)
    if (!raw) { setSceneStatus('NO LOCAL SCENE FOUND', true); return }
    applySceneState(JSON.parse(raw))
  } catch (error) {
    console.error('Could not load scene:', error)
    setSceneStatus(`LOAD FAILED: ${error.message}`, true)
  }
}

function exportSceneFile() {
  try {
    const blob = new Blob([JSON.stringify(captureSceneState(), null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `ar-hand-studio-scene-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setSceneStatus('SCENE: JSON EXPORTED')
  } catch (error) {
    console.error('Could not export scene:', error)
    setSceneStatus('EXPORT FAILED', true)
  }
}

function updateTransformGizmo() {
  const enabled = Boolean(gizmoVisibilityInput?.checked)
  localTransformGizmo.visible = enabled && gizmoSpace === 'local' && arObject.visible && !isObjectTransitioning
  worldTransformGizmo.visible = enabled && gizmoSpace === 'world' && arObject.visible && !isObjectTransitioning
  worldTransformGizmo.position.copy(arObject.position)
  worldTransformGizmo.quaternion.identity()
}

function captureTransform() {
  return {
    position: arObject.position.toArray(),
    rotation: arObject.rotation.toArray().slice(0, 3),
    scale: arObject.scale.x
  }
}

function applyTransformSnapshot(snapshot) {
  if (!snapshot) return
  arObject.position.fromArray(snapshot.position)
  arObject.rotation.set(...snapshot.rotation)
  arObject.scale.setScalar(snapshot.scale)
  targetPosition.copy(arObject.position)
  trackingPosition.copy(arObject.position)
  syncTransformInspector()
  updateBoundingBox()
}

function pushTransformHistory() {
  transformUndoStack.push(captureTransform())
  if (transformUndoStack.length > MAX_TRANSFORM_HISTORY) transformUndoStack.shift()
  transformRedoStack.length = 0
  updateHistoryButtons()
}

function updateHistoryButtons() {
  const undo = document.querySelector('#undo-transform')
  const redo = document.querySelector('#redo-transform')
  if (undo) undo.disabled = transformUndoStack.length === 0
  if (redo) redo.disabled = transformRedoStack.length === 0
}

function undoTransform() {
  if (!transformUndoStack.length) return
  transformRedoStack.push(captureTransform())
  applyTransformSnapshot(transformUndoStack.pop())
  updateHistoryButtons()
}

function redoTransform() {
  if (!transformRedoStack.length) return
  transformUndoStack.push(captureTransform())
  applyTransformSnapshot(transformRedoStack.pop())
  updateHistoryButtons()
}

function syncTransformInspector() {
  transformInputs.forEach(input => {
    const kind = input.dataset.transform
    const axis = input.dataset.axis
    const value = kind === 'position'
      ? arObject.position[axis]
      : THREE.MathUtils.radToDeg(arObject.rotation[axis])
    input.value = Number(value).toFixed(2)
  })
  if (manualScale) manualScale.value = arObject.scale.x
  if (manualScaleValue) manualScaleValue.textContent = `${arObject.scale.x.toFixed(2)}×`
}

function setActiveTool(tool) {
  activeTool = tool
  toolButtons.forEach(button => {
    const active = button.dataset.tool === tool
    button.classList.toggle('active', active)
    button.setAttribute('aria-pressed', String(active))
  })
  trackingStatus.textContent = `TOOL: ${tool.toUpperCase()}`
  pinchActive = false
  pinchOffset.set(0, 0, 0)
  boundingHandlePinching = false
  handleResizeStartDistance = 0
  selectBoundingHandle(null)
}

toolButtons.forEach(button => {
  button.addEventListener('click', () => setActiveTool(button.dataset.tool))
})

document.querySelector('#toggle-landmarks').addEventListener('click', event => {
  landmarksVisible = !landmarksVisible
  event.currentTarget.classList.toggle('active', landmarksVisible)
  event.currentTarget.setAttribute('aria-pressed', String(landmarksVisible))
  canvas.style.opacity = landmarksVisible ? '1' : '0'
  markSceneDirty()
})

document.querySelector('#toggle-grid').addEventListener('click', event => {
  viewportGridVisible = !viewportGridVisible
  document.querySelector('.camera-container').classList.toggle('grid-hidden', !viewportGridVisible)
  event.currentTarget.classList.toggle('active', viewportGridVisible)
  event.currentTarget.setAttribute('aria-pressed', String(viewportGridVisible))
  markSceneDirty()
})

document.querySelector('#mirror-camera').addEventListener('click', event => {
  cameraMirrored = !cameraMirrored
  document.querySelector('.camera-container').classList.toggle('camera-unmirrored', !cameraMirrored)
  event.currentTarget.setAttribute('aria-pressed', String(cameraMirrored))
  event.currentTarget.classList.toggle('active', cameraMirrored)
  markSceneDirty()
})

document.querySelector('#fullscreen-viewport').addEventListener('click', async () => {
  const viewport = document.querySelector('.camera-container')
  try {
    if (!document.fullscreenElement) await viewport.requestFullscreen()
    else await document.exitFullscreen()
  } catch (error) {
    console.error('Fullscreen is not available:', error)
    trackingStatus.textContent = 'FULLSCREEN NOT AVAILABLE'
  }
})

// Dedicated exit control, visible only while the camera viewport is fullscreen.
document.querySelector('#exit-fullscreen').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch (error) {
    console.error('Could not exit fullscreen:', error)
  }
})


transformInputs.forEach(input => {
  input.addEventListener('change', () => {
    pushTransformHistory()
    const kind = input.dataset.transform
    const axis = input.dataset.axis
    let value = Number(input.value) || 0
    if (transformSnapEnabled) {
      const step = kind === 'position' ? 0.05 : 5
      value = Math.round(value / step) * step
    }
    if (kind === 'position') {
      arObject.position[axis] = value
    } else {
      arObject.rotation[axis] = THREE.MathUtils.degToRad(value)
    }
    targetPosition.copy(arObject.position)
    trackingPosition.copy(arObject.position)
    syncTransformInspector()
    updateBoundingBox()
    markSceneDirty()
  })
})

let scaleHistoryCaptured = false
manualScale.addEventListener('pointerdown', () => {
  pushTransformHistory()
  scaleHistoryCaptured = true
})
manualScale.addEventListener('input', () => {
  if (!scaleHistoryCaptured) {
    pushTransformHistory()
    scaleHistoryCaptured = true
  }
  let nextScale = THREE.MathUtils.clamp(Number(manualScale.value), MIN_OBJECT_SCALE, MAX_OBJECT_SCALE)
  if (transformSnapEnabled) nextScale = THREE.MathUtils.clamp(Math.round(nextScale / 0.05) * 0.05, MIN_OBJECT_SCALE, MAX_OBJECT_SCALE)
  arObject.scale.setScalar(nextScale)
  syncTransformInspector()
  updateBoundingBox()
  markSceneDirty()
})
manualScale.addEventListener('change', () => {
  scaleHistoryCaptured = false
})
manualScale.addEventListener('blur', () => {
  scaleHistoryCaptured = false
})

resetTransformButton.addEventListener('click', () => {
  pushTransformHistory()
  resetObjectTransform()
  syncTransformInspector()
})

visibilityButton.addEventListener('click', event => {
  objectManuallyHidden = !objectManuallyHidden
  objectWasExplicitlyShown = !objectManuallyHidden
  beginObjectPresentation(objectManuallyHidden ? 'hide' : 'show')
  gestureDebugState.lastEvent = objectManuallyHidden ? 'Object hidden from inspector' : 'Object shown from inspector'
  event.currentTarget.textContent = objectManuallyHidden ? '○ Hidden' : '◉ Visible'
  event.currentTarget.setAttribute('aria-pressed', String(!objectManuallyHidden))
  markSceneDirty()
})

document.querySelector('#undo-transform').addEventListener('click', undoTransform)
document.querySelector('#redo-transform').addEventListener('click', redoTransform)
updateHistoryButtons()

document.querySelector('#save-scene').addEventListener('click', saveSceneToBrowser)
document.querySelector('#load-scene').addEventListener('click', loadSceneFromBrowser)
document.querySelector('#export-scene').addEventListener('click', exportSceneFile)
document.querySelector('#import-scene').addEventListener('click', () => sceneFileInput.click())
sceneFileInput.addEventListener('change', async event => {
  const file = event.currentTarget.files?.[0]
  if (!file) return
  try {
    if (file.size > 2 * 1024 * 1024) throw new Error('File scene terlalu besar (maksimum 2 MB).')
    const state = JSON.parse(await file.text())
    applySceneState(state)
  } catch (error) {
    console.error('Scene import failed:', error)
    setSceneStatus(`IMPORT FAILED: ${error.message}`, true)
  } finally {
    event.currentTarget.value = ''
  }
})
document.querySelector('#new-scene').addEventListener('click', () => {
  if (!window.confirm('Buat scene baru? Perubahan yang belum disimpan akan hilang.')) return
  particleTransition = null
  isObjectTransitioning = false
  queuedObjectSwitch = null
  transitionPoints.visible = false
  selectedObject = 'flower'
  objectManuallyHidden = true
  objectWasExplicitlyShown = false
  arObject.visible = false
  if (visibilityButton) { visibilityButton.textContent = '○ Hidden'; visibilityButton.setAttribute('aria-pressed', 'false') }
  resetTwoHandSwitcher(false)
  anchorHandedness = null
  anchorHandTrackX = null
  presentationAnimation = null
  presentationOpacity = 1
  modelPresentationRoot.scale.setScalar(1)
  modelPresentationRoot.rotation.z = 0
  setModelPresentationOpacity(1)
  anchorPinch.startedAt = 0
  anchorPinch.moved = false
  objectAnimationManagers.forEach(manager => {
    manager.actions.forEach(action => action.stop())
    manager.paused = false
    manager.speed = 1
    manager.mixer.timeScale = 1
    const defaultAction = manager.actions.values().next().value
    manager.activeAction = defaultAction || null
    if (defaultAction) defaultAction.reset().play()
  })
  selectedRotationAxis = 'z'
  document.querySelectorAll('.axis-button').forEach(button => button.classList.toggle('active', button.dataset.axis === 'z'))
  arObject.position.set(0, 0, 0)
  arObject.rotation.set(0, 0, 0)
  arObject.scale.setScalar(DEFAULT_OBJECT_SCALE)
  targetPosition.set(0, 0, 0)
  trackingPosition.set(0, 0, 0)
  setActiveTool('select')
  transformSnapEnabled = true
  if (transformSnapInput) transformSnapInput.checked = true
  gizmoSpace = 'local'
  if (gizmoSpaceInput) gizmoSpaceInput.value = 'local'
  if (gizmoVisibilityInput) gizmoVisibilityInput.checked = true
  updateObjectVisibility()
  syncTransformInspector()
  transformUndoStack.length = 0
  transformRedoStack.length = 0
  updateHistoryButtons()
  setSceneStatus('SCENE: NEW / UNSAVED')
})
transformSnapInput.addEventListener('change', () => {
  transformSnapEnabled = transformSnapInput.checked
  markSceneDirty()
})
gizmoVisibilityInput.addEventListener('change', () => {
  updateTransformGizmo()
  markSceneDirty()
})
gizmoSpaceInput.addEventListener('change', () => {
  gizmoSpace = gizmoSpaceInput.value
  updateTransformGizmo()
  markSceneDirty()
})

document.addEventListener('keydown', event => {
  const tag = event.target?.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target?.isContentEditable) return
  const mod = event.ctrlKey || event.metaKey
  if (mod && event.key.toLowerCase() === 's') {
    event.preventDefault()
    if (event.shiftKey) exportSceneFile()
    else saveSceneToBrowser()
    return
  }
  if (mod && event.key.toLowerCase() === 'z') {
    event.preventDefault()
    if (event.shiftKey) redoTransform()
    else undoTransform()
  } else if (mod && event.key.toLowerCase() === 'y') {
    event.preventDefault()
    redoTransform()
  } else if (event.key === '1') setActiveTool('select')
  else if (event.key === '2') setActiveTool('move')
  else if (event.key === '3') setActiveTool('rotate')
  else if (event.key === '4') setActiveTool('scale')
  else if (event.key.toLowerCase() === 'r') {
    pushTransformHistory()
    resetObjectTransform()
    syncTransformInspector()
  }
})

// Inspector section headers collapse their own content.
document.querySelectorAll('.inspector-section-heading').forEach(heading => {
  heading.setAttribute('role', 'button')
  heading.setAttribute('tabindex', '0')
  heading.setAttribute('aria-expanded', 'true')
  const toggle = () => {
    const section = heading.closest('.inspector-section')
    const collapsed = section.classList.toggle('section-collapsed')
    heading.setAttribute('aria-expanded', String(!collapsed))
    const chevron = heading.querySelector('.section-chevron')
    if (chevron) chevron.textContent = collapsed ? '›' : '⌄'
  }
  heading.addEventListener('click', toggle)
  heading.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle()
    }
  })
})

// =====================================
// ANIMATION CONTROL EVENTS
// =====================================

// Change animation
animationSelector.addEventListener('change', () => {
  playObjectAnimation(
    selectedObject,
    animationSelector.value
  )

  updateAnimationControls()
})

// Play / Pause
animationToggle.addEventListener('click', () => {
  const manager =
    objectAnimationManagers.get(selectedObject)

  if (!manager) return

  manager.paused = !manager.paused

  manager.mixer.timeScale =
    manager.paused ? 0 : manager.speed

  updateAnimationControls()
})

// Animation speed
animationSpeed.addEventListener('input', () => {
  const manager =
    objectAnimationManagers.get(selectedObject)

  if (!manager) return

  manager.speed = Number(animationSpeed.value)

  manager.mixer.timeScale =
    manager.paused ? 0 : manager.speed

  updateAnimationControls()
})


// =====================================
// UPDATE OBJECT VISIBILITY
// =====================================

function updateObjectVisibility() {
  // Do not reveal the outgoing mesh while a transition is running.
  if (!isObjectTransitioning) {
    flowerGroup.visible = selectedObject === 'flower' && flowerLoaded
    butterflyGroup.visible = selectedObject === 'butterfly' && butterflyLoaded
    dragonGroup.visible = selectedObject === 'dragon' && dragonLoaded
    treeGroup.visible = selectedObject === 'tree' && treeLoaded
  }

  document.querySelector('#selected-object').textContent =
    selectedObject.charAt(0).toUpperCase() +
    selectedObject.slice(1)

  document.querySelectorAll('.object-card').forEach(card => {
    card.classList.toggle(
      'active',
      card.dataset.object === selectedObject
    )
  })
  updateAnimationControls()
  syncTransformInspector()

  updateBoundingBox()
  updateTransformGizmo()
}

// =====================================
// UPDATE ADVANCED BOUNDING BOX
// =====================================

function updateBoundingBox() {
  const activeGroup = {
    flower: flowerGroup,
    butterfly: butterflyGroup,
    dragon: dragonGroup,
    tree: treeGroup
  }[selectedObject]

  const hideBounds = () => {
    boundingBoxOpacityTarget = 0
  }

  // During reconstruction the outgoing model is intentionally hidden. Keep
  // the existing cube and its corner nodes in place until the new model lands.
  if (isObjectTransitioning && boundingBoxGeometry.attributes.position?.count) {
    boundingBoxOpacityTarget = 1
    boundingBoxLines.visible = true
    boundingBoxHandles.forEach(handle => {
      handle.mesh.visible = handle.kind === 'corner'
    })
    return
  }

  if (
    !arObject.visible ||
    (objectManuallyHidden && presentationAnimation?.mode === 'hide') ||
    !activeGroup || !activeGroup.visible || activeGroup.children.length === 0
  ) {
    hideBounds()
    return
  }

  scene.updateMatrixWorld(true)
  objectRotationRoot.updateWorldMatrix(true, true)

  // Calculate model bounds in the pivot's local space so the cube does not
  // change shape or drift as the automatic X rotation runs.
  const localBounds = new THREE.Box3()
  const inversePivot = new THREE.Matrix4().copy(objectRotationRoot.matrixWorld).invert()
  const meshToPivot = new THREE.Matrix4()
  const geometryCorner = new THREE.Vector3()
  const geometryBounds = new THREE.Box3()
  const boxCorners = [
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(),
    new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()
  ]

  activeGroup.updateWorldMatrix(true, true)
  activeGroup.traverse(node => {
    if (!node.isMesh || !node.geometry?.attributes?.position) return
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox()
    if (!node.geometry.boundingBox || node.geometry.boundingBox.isEmpty()) return

    geometryBounds.copy(node.geometry.boundingBox)
    meshToPivot.multiplyMatrices(inversePivot, node.matrixWorld)
    const bmin = geometryBounds.min
    const bmax = geometryBounds.max
    const corners = [
      [bmin.x,bmin.y,bmin.z],[bmax.x,bmin.y,bmin.z],
      [bmin.x,bmax.y,bmin.z],[bmax.x,bmax.y,bmin.z],
      [bmin.x,bmin.y,bmax.z],[bmax.x,bmin.y,bmax.z],
      [bmin.x,bmax.y,bmax.z],[bmax.x,bmax.y,bmax.z]
    ]
    for (let i = 0; i < 8; i++) {
      geometryCorner.set(corners[i][0], corners[i][1], corners[i][2]).applyMatrix4(meshToPivot)
      localBounds.expandByPoint(geometryCorner)
    }
  })

  if (localBounds.isEmpty()) {
    hideBounds()
    return
  }

  const center = localBounds.getCenter(new THREE.Vector3())
  const size = localBounds.getSize(new THREE.Vector3())
  const largestDimension = Math.max(size.x, size.y, size.z, 0.08)
  // All GLB assets are normalized to MODEL_TARGET_SIZE; use one stable cube
  // dimension so the frame does not jump when the selected asset changes.
  const cubeSide = Math.max(MODEL_TARGET_SIZE * 1.28, largestDimension * 1.12)
  const half = cubeSide * 0.5
  const min = new THREE.Vector3(center.x - half, center.y - half, center.z - half)
  const max = new THREE.Vector3(center.x + half, center.y + half, center.z + half)

  const corners = [
    [min.x,min.y,min.z], [max.x,min.y,min.z],
    [min.x,max.y,min.z], [max.x,max.y,min.z],
    [min.x,min.y,max.z], [max.x,min.y,max.z],
    [min.x,max.y,max.z], [max.x,max.y,max.z]
  ].map(p => new THREE.Vector3(p[0], p[1], p[2]))

  const edgePairs = [
    [0,1],[0,2],[1,3],[2,3],
    [4,5],[4,6],[5,7],[6,7],
    [0,4],[1,5],[2,6],[3,7]
  ]

  const linePoints = []
  edgePairs.forEach(([a,b]) => linePoints.push(corners[a], corners[b]))
  boundingBoxGeometry.setFromPoints(linePoints)
  boundingBoxOpacityTarget = 1
  boundingBoxLines.visible = true

  const edgeCenters = edgePairs.map(([a,b]) =>
    corners[a].clone().add(corners[b]).multiplyScalar(0.5)
  )
  const faceCenters = [
    new THREE.Vector3(min.x, center.y, center.z),
    new THREE.Vector3(max.x, center.y, center.z),
    new THREE.Vector3(center.x, min.y, center.z),
    new THREE.Vector3(center.x, max.y, center.z),
    new THREE.Vector3(center.x, center.y, min.z),
    new THREE.Vector3(center.x, center.y, max.z)
  ]

  const allPoints = [...corners, ...edgeCenters, ...faceCenters]
  boundingBoxHandles.forEach((handle, index) => {
    handle.mesh.position.copy(allPoints[index])
    // Only the eight corner nodes are visible, matching the reference frame.
    handle.mesh.visible = handle.kind === 'corner'
  })
}

// =====================================
// FIND NEAREST BOUNDING BOX HANDLE
// =====================================

function findNearestBoundingHandle(position, excludedHandle = null) {
  let nearestHandle = null
  let nearestDistance = Infinity
  const projectedHandle = new THREE.Vector3()
  const aspect = (video.videoWidth || 1) / (video.videoHeight || 1)

  boundingBoxHandles.forEach(handle => {
    // Only visible corner handles are valid resize targets.
    if (!handle.mesh.visible || handle.kind !== 'corner' || handle === excludedHandle) return

    // Compare in the same camera-projected plane as the MediaPipe pinch point.
    // Comparing raw world X/Y fails when the object or its parent is rotated.
    handle.mesh.getWorldPosition(projectedHandle)
    projectedHandle.project(camera3D)
    const projectedX = projectedHandle.x * aspect
    const projectedY = projectedHandle.y
    const distance = Math.hypot(projectedX - position.x, projectedY - position.y)

    if (distance < nearestDistance) {
      nearestDistance = distance
      nearestHandle = handle
    }
  })

  return nearestDistance <= HANDLE_PICK_RADIUS ? nearestHandle : null
}

// =====================================
// HANDLE VISUAL SELECTION
// =====================================

function selectBoundingHandle(handle) {

  // Restore previously selected handle
  if (selectedBoundingHandle) {

    const previous = selectedBoundingHandle

    previous.mesh.material.color.set(
      previous.originalColor
    )

    previous.mesh.scale.setScalar(
      previous.originalScale
    )
  }

  selectedBoundingHandle = handle

  if (!handle) return

  // Highlight selected handle
  handle.mesh.material.color.set(0xffd166)

  handle.mesh.scale.setScalar(1.7)

  trackingStatus.textContent =
    `HANDLE SELECTED: ${handle.kind.toUpperCase()}`

  console.log(
    'Bounding handle selected:',
    handle.kind
  )
}

// =====================================
// BEGIN BOUNDING BOX RESIZE
// =====================================

function beginBoundingHandleResize(handle, pinchPosition) {

  if (!handle) return

  const activeGroup = {
    flower: flowerGroup,
    butterfly: butterflyGroup,
    dragon: dragonGroup,
    tree: treeGroup
  }[selectedObject]

  if (!activeGroup) return

  const bounds = new THREE.Box3().setFromObject(activeGroup)

  if (bounds.isEmpty()) return

  // Keep the object's center fixed during resizing
  bounds.getCenter(handleResizeCenter)

  // Record initial pinch distance from object center
  handleResizeStartDistance = Math.max(
    Math.hypot(
      pinchPosition.x - handleResizeCenter.x,
      pinchPosition.y - handleResizeCenter.y
    ),
    0.06
  )

  handleResizeStartScale = arObject.scale.x

  handleResizeStartObjectPosition.copy(
    arObject.position
  )

  console.log(
    'HANDLE RESIZE START:',
    handle.kind
  )
}

// =====================================
// UPDATE BOUNDING BOX RESIZE
// =====================================

function updateBoundingHandleResize(pinchPosition) {

  if (
    !boundingHandlePinching ||
    !selectedBoundingHandle
  ) return

  const currentDistance = Math.hypot(
    pinchPosition.x - handleResizeCenter.x,
    pinchPosition.y - handleResizeCenter.y
  )

  const scaleRatio =
    currentDistance / handleResizeStartDistance

  const targetScale = THREE.MathUtils.clamp(
    handleResizeStartScale * scaleRatio,
    MIN_OBJECT_SCALE,
    MAX_OBJECT_SCALE
  )

  // Uniform scaling
  arObject.scale.setScalar(targetScale)

  // Preserve the object's center
  arObject.position.set(
    handleResizeCenter.x +
      (handleResizeStartObjectPosition.x - handleResizeCenter.x) *
      (targetScale / handleResizeStartScale),

    handleResizeCenter.y +
      (handleResizeStartObjectPosition.y - handleResizeCenter.y) *
      (targetScale / handleResizeStartScale),

    handleResizeCenter.z +
      (handleResizeStartObjectPosition.z - handleResizeCenter.z) *
      (targetScale / handleResizeStartScale)
  )

  // Prevent tracking smoothing from pulling the object back
  targetPosition.copy(arObject.position)
  trackingPosition.copy(arObject.position)

  trackingStatus.textContent =
    `RESIZING OBJECT: ${targetScale.toFixed(2)}x`
}

// =====================================
// GESTURE CONTROL
// =====================================

let currentGesture = 'none'
let candidateGesture = 'none'
let gestureFrameCount = 0
let previousGesture = 'none'

const GESTURE_STABILITY = 3
// Gesture cycle follows the reference clip: Flower -> Dragon -> Butterfly -> Tree -> Flower.
const availableObjects = [
  'flower',
  'dragon',
  'butterfly',
  'tree'
]

const TWO_HAND_FIST_FRAMES = 2
const TWO_HAND_OPEN_FRAMES = 2
const TWO_HAND_SWITCH_COOLDOWN_MS = 900
const TWO_HAND_SEQUENCE_TIMEOUT_MS = 2600
const TWO_HAND_TRACKING_GRACE_MS = 420
const PINCH_HIDE_HOLD_MS = 650
let anchorHandedness = null
let anchorHandTrackX = null
const twoHandSwitcher = {
  phase: 'need-fist',
  fistFrames: 0,
  openFrames: 0,
  trackX: null,
  trackHandedness: null,
  armedAt: 0,
  cooldownUntil: 0,
  lastSeenAt: 0
}
let anchorHideStartedAt = 0
let anchorHideTriggered = false
const anchorPinch = {
  startedAt: 0,
  startX: 0,
  startY: 0,
  moved: false
}

function switchObjectForward() {
  if (!objectWasExplicitlyShown || objectManuallyHidden || !arObject.visible) {
    trackingStatus.textContent = 'SHOW OBJECT FIRST — HAND A'
    return false
  }
  if (isObjectTransitioning || presentationAnimation) {
    trackingStatus.textContent = 'OBJECT ANIMATION IN PROGRESS'
    return false
  }
  const sequenceBaseObject = queuedObjectSwitch || particleTransition?.nextObject || selectedObject
  const currentIndex = Math.max(0, availableObjects.indexOf(sequenceBaseObject))
  const nextObject = availableObjects[(currentIndex + 1) % availableObjects.length]
  requestObjectSwitch(nextObject)
  console.log('Forward-only object switch:', selectedObject, '->', nextObject)
  return true
}

function resetTwoHandSwitcher(keepCooldown = true) {
  twoHandSwitcher.phase = 'need-fist'
  twoHandSwitcher.fistFrames = 0
  twoHandSwitcher.openFrames = 0
  twoHandSwitcher.trackX = null
  twoHandSwitcher.trackHandedness = null
  twoHandSwitcher.armedAt = 0
  twoHandSwitcher.lastSeenAt = 0
  if (!keepCooldown) twoHandSwitcher.cooldownUntil = 0
}

function updateTwoHandSwitcher(switchInfo, now) {
  if (!switchInfo) {
    // A short landmark dropout should not destroy an already-armed fist→open
    // sequence. Only reset after the grace window expires.
    const lastSeen = twoHandSwitcher.lastSeenAt || twoHandSwitcher.armedAt
    if (lastSeen && now - lastSeen <= TWO_HAND_TRACKING_GRACE_MS) return
    if (twoHandSwitcher.phase === 'await-open' && twoHandSwitcher.armedAt &&
        now - twoHandSwitcher.armedAt <= TWO_HAND_SEQUENCE_TIMEOUT_MS) return
    resetTwoHandSwitcher()
    return
  }
  twoHandSwitcher.lastSeenAt = now
  if (now < twoHandSwitcher.cooldownUntil || isObjectTransitioning) return
  if (twoHandSwitcher.phase === 'await-open' && twoHandSwitcher.armedAt &&
      now - twoHandSwitcher.armedAt > TWO_HAND_SEQUENCE_TIMEOUT_MS) {
    resetTwoHandSwitcher()
    gestureDebugState.lastEvent = 'Hand B sequence timed out; make a new fist'
    return
  }

  // Prefer MediaPipe's stable handedness label; retain X tracking as a fallback.
  if (twoHandSwitcher.phase === 'await-open') {
    if (twoHandSwitcher.trackHandedness && switchInfo.handedness &&
        switchInfo.handedness !== twoHandSwitcher.trackHandedness) {
      // A one-frame handedness label wobble is tolerated only when the same
      // hand remains spatially close to its last tracked position.
      if (!Number.isFinite(twoHandSwitcher.trackX) ||
          Math.abs(switchInfo.centerX - twoHandSwitcher.trackX) > 0.18) {
        return
      }
      twoHandSwitcher.trackHandedness = switchInfo.handedness
    }
    if (Number.isFinite(twoHandSwitcher.trackX)) {
      twoHandSwitcher.trackX = THREE.MathUtils.lerp(twoHandSwitcher.trackX, switchInfo.centerX, 0.36)
    }

    if (switchInfo.isOpenPalm || switchInfo.gesture === 'open_palm') {
      twoHandSwitcher.openFrames++
      if (twoHandSwitcher.openFrames >= TWO_HAND_OPEN_FRAMES && !presentationAnimation) {
        const changed = switchObjectForward()
        resetTwoHandSwitcher()
        twoHandSwitcher.cooldownUntil = now + TWO_HAND_SWITCH_COOLDOWN_MS
        if (changed) {
          trackingStatus.textContent = 'NEXT OBJECT — PARTICLE ASSEMBLY'
          gestureDebugState.lastEvent = 'Hand B fist → open: next object'
        }
      }
    } else if (switchInfo.isFist || switchInfo.gesture === 'fist') {
      // Still closed: keep the armed state; this avoids jitter disarming it.
      twoHandSwitcher.openFrames = 0
    } else {
      twoHandSwitcher.openFrames = 0
      if (now - twoHandSwitcher.armedAt > TWO_HAND_SEQUENCE_TIMEOUT_MS) {
        resetTwoHandSwitcher()
      }
    }
    return
  }

  if (switchInfo.isFist || switchInfo.gesture === 'fist') {
    twoHandSwitcher.fistFrames++
    twoHandSwitcher.trackX = switchInfo.centerX
    twoHandSwitcher.trackHandedness = switchInfo.handedness || null
    if (twoHandSwitcher.fistFrames >= TWO_HAND_FIST_FRAMES) {
      twoHandSwitcher.phase = 'await-open'
      twoHandSwitcher.openFrames = 0
      twoHandSwitcher.armedAt = now
      trackingStatus.textContent = 'HAND B READY — OPEN YOUR PALM'
      gestureDebugState.lastEvent = 'Hand B fist accepted; waiting for open palm'
    }
  } else {
    twoHandSwitcher.fistFrames = 0
    twoHandSwitcher.trackX = null
    twoHandSwitcher.trackHandedness = null
  }
}

// =====================================
// RESET OBJECT TRANSFORM
// =====================================

function resetObjectTransform() {

  // Reset position
  targetPosition.set(0, 0, 0)
  trackingPosition.set(0, 0, 0)
  arObject.position.set(0, 0, 0)

  // Reset scale
  arObject.scale.setScalar(DEFAULT_OBJECT_SCALE)

  // Reset rotation
  arObject.rotation.set(0, 0, 0)
  objectManuallyHidden = false
  objectWasExplicitlyShown = true
  beginObjectPresentation('show')
  if (visibilityButton) {
    visibilityButton.textContent = '◉ Visible'
    visibilityButton.setAttribute('aria-pressed', 'true')
  }

  // Reset interaction states
  pinchActive = false
  pinchOffset.set(0, 0, 0)

 

  // Reset tracking status
  trackingStatus.textContent = 'OBJECT RESET'
  syncTransformInspector()
  updateBoundingBox()
  markSceneDirty()

  console.log('OBJECT TRANSFORM RESET')
}



// =====================================
// 3. INITIALIZE MEDIAPIPE
// =====================================

async function initializeHandTracking() {
  cameraStatus.textContent = 'LOADING AI MODEL...'

  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.3.0/wasm'
  )

  const modelOptions = {
    modelAssetPath:
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',

    runningMode: 'VIDEO',
    numHands: 2,

    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.45,
    minTrackingConfidence: 0.45
  }

  // Try GPU first
  try {
    handLandmarker = await HandLandmarker.createFromOptions(
      vision,
      {
        baseOptions: {
          modelAssetPath: modelOptions.modelAssetPath,
          delegate: 'GPU'
        },
        runningMode: modelOptions.runningMode,
        numHands: modelOptions.numHands,
        minHandDetectionConfidence: modelOptions.minHandDetectionConfidence,
        minHandPresenceConfidence: modelOptions.minHandPresenceConfidence,
        minTrackingConfidence: modelOptions.minTrackingConfidence
      }
    )

    console.log('MediaPipe initialized using GPU')

  } catch (gpuError) {
    console.warn('GPU initialization failed. Trying CPU.', gpuError)

    // Fallback to CPU
    handLandmarker = await HandLandmarker.createFromOptions(
      vision,
      {
        baseOptions: {
          modelAssetPath: modelOptions.modelAssetPath,
          delegate: 'CPU'
        },
        runningMode: modelOptions.runningMode,
        numHands: modelOptions.numHands,
        minHandDetectionConfidence: modelOptions.minHandDetectionConfidence,
        minHandPresenceConfidence: modelOptions.minHandPresenceConfidence,
        minTrackingConfidence: modelOptions.minTrackingConfidence
      }
    )

    console.log('MediaPipe initialized using CPU')
  }

  drawingUtils = new DrawingUtils(ctx)

  console.log('MediaPipe Hand Landmarker initialized!')
}

// =====================================
// GESTURE RECOGNITION
// =====================================

function getHandPoseMetrics(hand) {
  const distance3D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0))
  const jointAngle = (a, b, c) => {
    const bax = a.x - b.x
    const bay = a.y - b.y
    const baz = (a.z || 0) - (b.z || 0)
    const bcx = c.x - b.x
    const bcy = c.y - b.y
    const bcz = (c.z || 0) - (b.z || 0)
    const denominator = Math.hypot(bax, bay, baz) * Math.hypot(bcx, bcy, bcz)
    if (denominator < 1e-7) return 0
    const cosine = THREE.MathUtils.clamp((bax * bcx + bay * bcy + baz * bcz) / denominator, -1, 1)
    return THREE.MathUtils.radToDeg(Math.acos(cosine))
  }

  const wrist = hand[0]
  const palmWidth = Math.max(distance3D(hand[5], hand[17]), 0.045)
  const fingerTips = [8, 12, 16, 20]
  const fingerPips = [6, 10, 14, 18]
  const fingerMcps = [5, 9, 13, 17]

  // Use the PIP joint angle plus wrist distance. The previous implementation
  // relied mainly on radial distance ratios, which can misclassify curled
  // fingers when the palm is tilted toward/away from the camera.
  const fingerAngles = fingerTips.map((tip, i) =>
    jointAngle(hand[fingerMcps[i]], hand[fingerPips[i]], hand[tip])
  )
  const extended = fingerTips.map((tip, i) => {
    const tipFromWrist = distance3D(hand[tip], wrist)
    const pipFromWrist = distance3D(hand[fingerPips[i]], wrist)
    return fingerAngles[i] >= 148 && tipFromWrist > pipFromWrist * 1.025
  })

  const thumbTip = hand[4]
  const thumbMcp = hand[2]
  const thumbIndexMcpGap = distance3D(thumbTip, hand[5])
  const thumbIndexTipGap = distance3D(thumbTip, hand[8])
  const isPinching = thumbIndexTipGap < Math.max(0.045, palmWidth * 0.36)
  const thumbBaseLength = distance3D(hand[3], thumbMcp)
  const thumbExtended =
    thumbIndexMcpGap > Math.max(0.065, palmWidth * 0.44) &&
    distance3D(thumbTip, thumbMcp) > thumbBaseLength * 1.12

  return {
    extended,
    extendedCount: extended.filter(Boolean).length,
    fingerAngles,
    palmWidth,
    thumbExtended,
    thumbIndexTipGap,
    isPinching
  }
}

function detectGesture(hand, metrics = getHandPoseMetrics(hand)) {
  const { extended, extendedCount, palmWidth, thumbExtended, thumbIndexTipGap } = metrics

  if (metrics.isPinching) return 'pinch'

  // Hand A reveal: index and thumb clearly separated; remaining fingers folded.
  if (
    extended[0] && extendedCount <= 2 &&
    thumbExtended && thumbIndexTipGap > Math.max(0.085, palmWidth * 0.58) &&
    !extended[1] && !extended[2] && !extended[3]
  ) {
    return 'anchor_show'
  }

  // An open palm needs at least three straight fingers and a spread thumb.
  // This avoids treating a two-finger sign as Hand B's next-object command.
  if (extendedCount >= 3 && (thumbExtended || extendedCount === 4)) return 'open_palm'

  if (extendedCount <= 1 && !extended[0]) return 'fist'
  if (extended[0] && extended[1] && !extended[2] && !extended[3]) return 'victory'
  if (extended[0] && !extended[1] && !extended[2] && !extended[3]) return 'index'

  return 'other'
}


// =====================================
// 4. DRAW HAND LANDMARKS
// =====================================

function drawHandLandmarks(results) {
  const hands = results.landmarks || []
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  handCount.textContent = hands.length

  if (hands.length > 0) {
    handStatus.textContent = 'Detected'
    trackingStatus.textContent = 'HAND DETECTED'
    trackingStatus.classList.add('tracking-active')
  } else {
    handStatus.textContent = 'Not detected'
    trackingStatus.textContent = 'SEARCHING HAND...'
    trackingStatus.classList.remove('tracking-active')
  }

  if (hands.length > 0) {
    const handednessEntries = results.handednesses || results.handedness || []
    const handInfos = hands.map((landmarks, index) => {
      const metrics = getHandPoseMetrics(landmarks)
      const handednessEntry = handednessEntries[index]?.[0] || handednessEntries[index] || null
      return {
        landmarks,
        index,
        metrics,
        gesture: detectGesture(landmarks, metrics),
        isFist: metrics.extendedCount <= 1 && !metrics.extended[0],
        isOpenPalm: metrics.extendedCount >= 3 && (metrics.thumbExtended || metrics.extendedCount === 4),
        handedness: handednessEntry?.categoryName || handednessEntry?.displayName || null,
        // Wrist-to-middle-MCP midpoint is steadier than a fingertip for fallback tracking.
        centerX: (landmarks[0].x + landmarks[9].x) * 0.5
      }
    })

    let anchorInfo = null
    let switchInfo = null
    const revealInfo = handInfos.find(item => item.gesture === 'anchor_show')

    // Lock Hand A when its explicit reveal pose is first recognised. MediaPipe
    // handedness is stable across frame ordering; X tracking covers API variants
    // that do not return handedness metadata.
    if (revealInfo) {
      anchorInfo = revealInfo
      if (revealInfo.handedness) anchorHandedness = revealInfo.handedness
      anchorHandTrackX = revealInfo.centerX
    } else if (anchorHandedness) {
      anchorInfo = handInfos.find(item => item.handedness === anchorHandedness) || null
    }

    // If handedness is momentarily missing or flips for a frame, retain the
    // closest previously assigned Hand A rather than swapping roles abruptly.
    let anchorMissingOnThisFrame = false
    if (!anchorInfo && Number.isFinite(anchorHandTrackX)) {
      const nearestAnchor = handInfos.reduce((best, item) =>
        Math.abs(item.centerX - anchorHandTrackX) < Math.abs(best.centerX - anchorHandTrackX)
          ? item
          : best
      , handInfos[0])
      const anchorDistance = Math.abs(nearestAnchor.centerX - anchorHandTrackX)
      const handednessConflict = Boolean(anchorHandedness && nearestAnchor.handedness && nearestAnchor.handedness !== anchorHandedness)
      if (handInfos.length === 1 && (handednessConflict || anchorDistance >= 0.34)) {
        // Hand A is temporarily out of frame. Treat the remaining physical hand
        // as Hand B only; never let it accidentally move, hide or reveal the AR model.
        anchorMissingOnThisFrame = true
        switchInfo = nearestAnchor
      } else if (anchorDistance < 0.34) {
        anchorInfo = nearestAnchor
      }
    }

    if (!anchorInfo && !anchorMissingOnThisFrame) {
      // Before Hand A is assigned, preserve the reference layout: the left-most
      // camera-space hand is the anchor and the other detected hand is Hand B.
      anchorInfo = handInfos.reduce((leftMost, item) => item.centerX < leftMost.centerX ? item : leftMost, handInfos[0])
    }

    if (revealInfo && anchorInfo === revealInfo) anchorHandTrackX = revealInfo.centerX
    else if (anchorInfo) anchorHandTrackX = THREE.MathUtils.lerp(anchorHandTrackX ?? anchorInfo.centerX, anchorInfo.centerX, 0.30)

    if (handInfos.length >= 2) {
      switchInfo = handInfos.find(item => item !== anchorInfo) || null
      // During an armed sequence, reject role swaps: Hand B must remain the
      // same physical hand, even if MediaPipe reorders its output array.
      if (twoHandSwitcher.phase === 'await-open') {
        const trackedSwitch = twoHandSwitcher.trackHandedness
          ? handInfos.find(item => item.handedness === twoHandSwitcher.trackHandedness)
          : null
        if (trackedSwitch && trackedSwitch !== anchorInfo) {
          switchInfo = trackedSwitch
        } else if (Number.isFinite(twoHandSwitcher.trackX)) {
          const nearestTracked = handInfos.reduce((best, item) =>
            Math.abs(item.centerX - twoHandSwitcher.trackX) < Math.abs(best.centerX - twoHandSwitcher.trackX)
              ? item
              : best
          , handInfos[0])
          if (nearestTracked !== anchorInfo) switchInfo = nearestTracked
        }
      }
    }

    if (anchorMissingOnThisFrame) {
      updateTwoHandSwitcher(switchInfo, performance.now())
      gestureDebugState.handA = 'Temporarily out of frame'
      gestureDebugState.handB = `${switchInfo.gesture.replaceAll('_', ' ')} · Hand B only`
      gestureDebugState.switchPhase = twoHandSwitcher.phase === 'await-open'
        ? 'Hand A lost · waiting for Hand B open palm'
        : 'Hand A lost · Hand B standby'
      trackingStatus.textContent = 'HAND A TEMPORARILY LOST — HAND B STILL TRACKED'
      for (const landmarks of hands) {
        if (!landmarksVisible) continue
        drawingUtils.drawConnectors(landmarks, HandLandmarker.HAND_CONNECTIONS, { color: '#A78BFA', lineWidth: 4 })
        drawingUtils.drawLandmarks(landmarks, { color: '#FFFFFF', fillColor: '#8B5CF6', lineWidth: 2, radius: 4 })
      }
      return
    }

    const hand = anchorInfo.landmarks
    const detectedGesture = anchorInfo.gesture
    gestureDebugState.handA = `${detectedGesture.replaceAll('_', ' ')}${anchorInfo.handedness ? ` · ${anchorInfo.handedness}` : ''}`
    gestureDebugState.handB = switchInfo
      ? `${switchInfo.gesture.replaceAll('_', ' ')}${switchInfo.handedness ? ` · ${switchInfo.handedness}` : ''}`
      : 'Not detected'
    gestureDebugState.switchPhase = twoHandSwitcher.phase === 'await-open'
      ? `Fist accepted · ${Math.max(0, Math.ceil((TWO_HAND_SEQUENCE_TIMEOUT_MS - (performance.now() - twoHandSwitcher.armedAt)) / 1000))}s left`
      : 'Waiting for fist'
    const frameNow = performance.now()
    updateTwoHandSwitcher(switchInfo, frameNow)
    gestureDebugState.switchPhase = twoHandSwitcher.phase === 'await-open' ? 'Fist accepted · waiting for open palm' : 'Waiting for fist'

    const frameAspect = video.videoWidth / video.videoHeight
    // Stabilize Hand A separately from Hand B's sequence recognizer.
    if (detectedGesture === candidateGesture) {
      gestureFrameCount++
    } else {
      candidateGesture = detectedGesture
      gestureFrameCount = 1
    }
    if (gestureFrameCount >= GESTURE_STABILITY) currentGesture = candidateGesture

    // Hand A must deliberately spread its thumb and index to reveal the model.
    // Merely detecting a hand, an open palm, or an index finger never reveals it.
    if (currentGesture === 'anchor_show' && previousGesture !== 'anchor_show' &&
        (objectManuallyHidden || !objectWasExplicitlyShown)) {
      objectWasExplicitlyShown = true
      objectManuallyHidden = false
      beginObjectPresentation('show')
      if (visibilityButton) {
        visibilityButton.textContent = '◉ Visible'
        visibilityButton.setAttribute('aria-pressed', 'true')
      }
      gestureDebugState.lastEvent = 'Hand A reveal gesture accepted'
      trackingStatus.textContent = 'OBJECT OPENING — HAND A'
      updateBoundingBox()
    }

    // Hand B alone controls object sequencing.

    // Keep the existing victory pause/resume gesture on Hand A.
    if (currentGesture === 'victory' && previousGesture !== 'victory') {
      const animationManager = objectAnimationManagers.get(selectedObject)
      if (animationManager) {
        animationManager.paused = !animationManager.paused
        animationManager.mixer.timeScale = animationManager.paused ? 0 : animationManager.speed
        if (selectedObject === 'butterfly') butterflyPaused = animationManager.paused
        updateAnimationControls()
      }
    }
    previousGesture = currentGesture

    const indexTip = hand[8]
    const thumbTip = hand[4]
    const aspect = video.videoWidth / video.videoHeight
    const x = (indexTip.x - 0.5) * 2 * aspect
    const y = (0.5 - indexTip.y) * 2
    const thumbX = (thumbTip.x - 0.5) * 2 * aspect
    const thumbY = (0.5 - thumbTip.y) * 2
    const pinchDistance = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y)

    // Pinch is exclusively a transform gesture: move in Select/Move, resize
    // only on Scale handles. Hide uses a separate Hand-A fist-hold gesture.
    pinchFingerPosition.set((x + thumbX) * 0.5, (y + thumbY) * 0.5, 0)
    if (pinchDistance < PINCH_START_DISTANCE) {
      if (!anchorPinch.startedAt) {
        anchorPinch.startedAt = performance.now()
        anchorPinch.startX = pinchFingerPosition.x
        anchorPinch.startY = pinchFingerPosition.y
        anchorPinch.moved = false
      }
      const pinchTravel = Math.hypot(
        pinchFingerPosition.x - anchorPinch.startX,
        pinchFingerPosition.y - anchorPinch.startY
      )
      if (pinchTravel > 0.055) anchorPinch.moved = true
    } else if (pinchDistance > PINCH_RELEASE_DISTANCE) {
      anchorPinch.startedAt = 0
      anchorPinch.moved = false
      anchorHideTriggered = false
    }

    // Evaluate hide only after updating pinch state from the current frame.
    // A stationary pinch hides after the hold interval; movement cancels it.
    if (objectWasExplicitlyShown && !objectManuallyHidden &&
        anchorPinch.startedAt && !anchorPinch.moved &&
        frameNow - anchorPinch.startedAt >= PINCH_HIDE_HOLD_MS &&
        !anchorHideTriggered) {
      anchorHideTriggered = true
      objectManuallyHidden = true
      objectWasExplicitlyShown = false
      beginObjectPresentation('hide')
      pinchActive = false
      boundingHandlePinching = false
      handleResizeStartDistance = 0
      selectBoundingHandle(null)
      if (visibilityButton) {
        visibilityButton.textContent = '○ Hidden'
        visibilityButton.setAttribute('aria-pressed', 'false')
      }
      gestureDebugState.lastEvent = 'Hand A stationary pinch: hide object'
      trackingStatus.textContent = 'OBJECT CLOSING — PINCH HOLD'
    }

    // Keep the transform workflow on Hand A; no visibility action is coupled
    // to the pinch edge any more.
    handlePickPosition.copy(pinchFingerPosition)
    pinchBounds.setFromObject(arObject)
    pinchBounds.getBoundingSphere(pinchSphere)
    const grabDistance = Math.hypot(
      pinchFingerPosition.x - pinchSphere.center.x,
      pinchFingerPosition.y - pinchSphere.center.y
    )
    const grabRadius = Math.max(pinchSphere.radius * 0.7, 0.18)

    if (boundingHandlePinching) {
      boundingHandlePinching = false
      handleResizeStartDistance = 0
      selectBoundingHandle(null)
    }

    if (!pinchActive) {
      if (pinchDistance < PINCH_START_DISTANCE && !anchorPinch.moved &&
          (activeTool === 'select' || activeTool === 'move') &&
          grabDistance < grabRadius && objectWasExplicitlyShown && !objectManuallyHidden) {
        pinchActive = true
        pinchOffset.copy(arObject.position).sub(pinchFingerPosition)
      }
    } else if (pinchDistance > PINCH_RELEASE_DISTANCE) {
      pinchActive = false
    } else {
      const pinchTravel = Math.hypot(
        pinchFingerPosition.x - anchorPinch.startX,
        pinchFingerPosition.y - anchorPinch.startY
      )
      if (pinchTravel > 0.075) anchorPinch.moved = true
      if (anchorPinch.moved) {
        targetPosition.set(
          pinchFingerPosition.x + pinchOffset.x,
          pinchFingerPosition.y + pinchOffset.y,
          0
        )
        trackingStatus.textContent = 'PRECISION GRAB: ACTIVE'
      }
    }

    // Show gesture also anchors the model just in front of Hand A's palm.
    // Open palm/index can continue placement only after an explicit reveal.
    if (objectWasExplicitlyShown && !objectManuallyHidden && arObject.visible && !pinchActive && !boundingHandlePinching) {
      if (currentGesture === 'anchor_show' || currentGesture === 'open_palm') {
        const palmCenterX = ((hand[0].x + hand[9].x) * 0.5 - 0.5) * 2 * aspect
        const palmCenterY = (0.5 - (hand[0].y + hand[9].y) * 0.5) * 2
        targetPosition.set(
          palmCenterX + HAND_OBJECT_OFFSET_X,
          palmCenterY + HAND_OBJECT_OFFSET_Y,
          0
        )
      } else if (
        (activeTool === 'select' || activeTool === 'move') &&
        currentGesture === 'index'
      ) {
        targetPosition.set(x + HAND_OBJECT_OFFSET_X, y + HAND_OBJECT_OFFSET_Y, 0)
      }
    }

    if (currentGesture === 'anchor_show') {
      trackingStatus.textContent = 'HAND A: SHOW / ANCHOR'
    } else if (currentGesture === 'open_palm') {
      trackingStatus.textContent = 'HAND A: PALM ANCHOR'
    } else if (currentGesture === 'fist') {
      trackingStatus.textContent = objectWasExplicitlyShown && !objectManuallyHidden ? 'HAND A: PINCH TO HIDE' : 'HAND A: FIST DETECTED'
    } else if (objectManuallyHidden) {
      trackingStatus.textContent = 'OBJECT HIDDEN — SPREAD THUMB + INDEX TO SHOW'
    }
  } else {
    // Keep a running transition alive if tracking drops momentarily. Otherwise,
    // preserve visibility only when a deliberate show gesture already occurred.
    arObject.visible = Boolean(particleTransition) || (
      objectWasExplicitlyShown && !objectManuallyHidden && Boolean(cameraStream)
    )
    pinchActive = false
    boundingHandlePinching = false
    handleResizeStartDistance = 0
    selectBoundingHandle(null)
    anchorPinch.startedAt = 0
    anchorPinch.moved = false
    currentGesture = 'none'
    candidateGesture = 'none'
    gestureFrameCount = 0
    previousGesture = 'none'
    anchorHideStartedAt = 0
    anchorHideTriggered = false
    updateTwoHandSwitcher(null, performance.now())
    gestureDebugState.handA = 'Not detected'
    gestureDebugState.handB = 'Not detected'
    gestureDebugState.switchPhase = twoHandSwitcher.phase === 'await-open' ? 'Recovering tracking' : 'Waiting for fist'
  }

  // Draw landmarks for every detected hand, not just the anchor hand.
  for (const landmarks of hands) {
    if (!landmarksVisible) continue
    drawingUtils.drawConnectors(
      landmarks,
      HandLandmarker.HAND_CONNECTIONS,
      { color: '#A78BFA', lineWidth: 4 }
    )
    drawingUtils.drawLandmarks(
      landmarks,
      { color: '#FFFFFF', fillColor: '#8B5CF6', lineWidth: 2, radius: 4 }
    )
  }
}

// =====================================
// 5. REAL-TIME DETECTION LOOP
// =====================================

function detectHands() {
  if (
    !handLandmarker ||
    video.readyState < 2 ||
    video.videoWidth === 0
  ) {
    animationId = requestAnimationFrame(detectHands)
    return
  }

  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime

    if (
  canvas.width !== video.videoWidth ||
  canvas.height !== video.videoHeight
) {
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
}

    const results = handLandmarker.detectForVideo(
      video,
      performance.now()
    )

    
    drawHandLandmarks(results)

    // =====================================
// UPDATE OBJECT ANIMATIONS
// =====================================

const delta = Math.min(Math.max(animationClock.getDelta(), 0), 0.05)

// Update only the active model mixer. Hidden GLB models do not need per-frame
// animation work; the active model resumes immediately after selection.
if (!isObjectTransitioning) {
  const activeManager = objectAnimationManagers.get(selectedObject)
  if (activeManager) activeManager.mixer.update(delta)
}

    // =====================================
// OBJECT BOUNDARY PROTECTION
// =====================================

if (arObject.visible) {

  trackingPosition.lerp(
    targetPosition,
    SMOOTHING_FACTOR
  )

  arObject.position.copy(trackingPosition)
}

// Update bounding box and live transform readouts after object transformation
updateBoundingBox()
syncTransformInspector()
   


}

  animationId = requestAnimationFrame(detectHands)
}

// =====================================
// 6. START CAMERA
// =====================================

startButton.addEventListener('click', async () => {
  startButton.disabled = true
  threeCanvas.style.visibility = 'visible'
  objectWasExplicitlyShown = false
  objectManuallyHidden = true
  arObject.visible = false
  if (visibilityButton) { visibilityButton.textContent = '○ Hidden'; visibilityButton.setAttribute('aria-pressed', 'false') }
  resetTwoHandSwitcher(false)
  anchorHandedness = null
  anchorHandTrackX = null
  anchorHideStartedAt = 0
  anchorHideTriggered = false
  gestureDebugState.handA = 'Not assigned'
  gestureDebugState.handB = 'Not detected'
  gestureDebugState.switchPhase = 'Waiting for fist'
  gestureDebugState.transition = 'Idle'
  gestureDebugState.lastEvent = 'Camera started'
  previousRenderTimestamp = 0
  previousAutoRotationTimestamp = 0
  rendererFrameCount = 0
  rendererFrameTimeTotal = 0
  smoothedRenderFps = 0
  presentationAnimation = null
  presentationOpacity = 1
  modelPresentationRoot.scale.setScalar(1)
  modelPresentationRoot.rotation.z = 0
  setModelPresentationOpacity(1)
  anchorPinch.startedAt = 0
  anchorPinch.moved = false

  try {
    cameraStatus.textContent = 'REQUESTING CAMERA...'

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    })

    updateObjectVisibility()

    video.srcObject = cameraStream

    await video.play()
    rendererLogicalWidth = video.videoWidth
    rendererLogicalHeight = video.videoHeight
    renderer.setSize(rendererLogicalWidth, rendererLogicalHeight, false)
    const aspect = video.videoWidth / video.videoHeight

camera3D.left = -aspect
camera3D.right = aspect
camera3D.top = 1
camera3D.bottom = -1

camera3D.updateProjectionMatrix()

   


    await initializeHandTracking()

    cameraStatus.textContent = 'CAMERA ONLINE'
    trackingStatus.textContent = 'SEARCHING HAND...'
    document.querySelector('.viewport-idle').style.display = 'none'

    stopButton.disabled = false

    lastVideoTime = -1

    detectHands()

  } catch (error) {
    console.error('AR initialization error:', error)

    cameraStatus.textContent = 'INITIALIZATION ERROR'

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop())
      cameraStream = null
    }

    video.srcObject = null

    if (handLandmarker) {
      handLandmarker.close()
      handLandmarker = null
    }

    startButton.disabled = false

    alert(
      'Gagal mengaktifkan Hand Tracking. Periksa koneksi internet dan Console browser.'
    )
  }
})

// =====================================
// 7. STOP CAMERA
// =====================================

pinchActive = false


pinchOffset.set(0, 0, 0)
boundingHandlePinching = false
selectBoundingHandle(null)

stopButton.addEventListener('click', () => {

  // Stop detection loop
  previousAutoRotationTimestamp = 0
  if (animationId !== null) {
    cancelAnimationFrame(animationId)
    animationId = null
  }

  // Stop camera tracks
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop())
    cameraStream = null
  }

  // Close MediaPipe
  if (handLandmarker) {
    handLandmarker.close()
    handLandmarker = null
  }


  // Reset video
  video.pause()
  video.srcObject = null

  // Clear tracking canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // Reset 3D object
arObject.visible = false
trackingStatus.classList.remove('transition-active')
transitionPoints.visible = false
particleTransition = null
isObjectTransitioning = false
queuedObjectSwitch = null

// Smoothly close the bounding box; the render loop completes the fade.
boundingBoxOpacityTarget = 0

flowerGroup.visible = false
butterflyGroup.visible = false
dragonGroup.visible = false
treeGroup.visible = false

// Reset gesture state; a fresh camera session requires an explicit Hand-A reveal.
currentGesture = 'none'
candidateGesture = 'none'
gestureFrameCount = 0
previousGesture = 'none'
objectWasExplicitlyShown = false
objectManuallyHidden = true
if (visibilityButton) { visibilityButton.textContent = '○ Hidden'; visibilityButton.setAttribute('aria-pressed', 'false') }
anchorPinch.startedAt = 0
anchorPinch.moved = false
resetTwoHandSwitcher(false)
anchorHandedness = null
anchorHandTrackX = null
presentationAnimation = null
presentationOpacity = 1
modelPresentationRoot.scale.setScalar(1)
modelPresentationRoot.rotation.z = 0
setModelPresentationOpacity(1)



butterflyPaused = false
arObject.scale.setScalar(1)

if (butterflyMixer){
  butterflyMixer.timeScale = 1
}

targetPosition.set(0, 0, 0)
trackingPosition.set(0, 0, 0)

// Clear Three.js canvas
renderer.clear(true, true, true)

// Hide Three.js canvas
threeCanvas.style.visibility = 'hidden'
  
 
  // Reset interface
  

  cameraStatus.textContent = 'CAMERA OFFLINE'
  document.querySelector('.viewport-idle').style.display = 'flex'
  trackingStatus.textContent = 'TRACKING: INACTIVE'
  trackingStatus.classList.remove('tracking-active')

  handStatus.textContent = 'Inactive'
  handCount.textContent = '0'

  startButton.disabled = false
  stopButton.disabled = true

  console.log('Camera and hand tracking stopped.')
})

// =====================================
// ROTATION AXIS SELECTION
// =====================================

document.querySelectorAll('.axis-button').forEach(button => {

  button.addEventListener('click', () => {

    selectedRotationAxis = button.dataset.axis

    // Reset two-hand baseline
    

    // Update active button
    document.querySelectorAll('.axis-button').forEach(axisButton => {
      axisButton.classList.toggle(
        'active',
        axisButton.dataset.axis === selectedRotationAxis
      )
    })

    console.log(
      'Selected rotation axis:',
      selectedRotationAxis.toUpperCase()
    )
  })

})


// =====================================
// 8. OBJECT SELECTION
// =====================================

document.querySelectorAll('.object-card').forEach(card => {
  card.addEventListener('click', () => {

    requestObjectSwitch(card.dataset.object)
    console.log('Requested object:', card.dataset.object)
  })
})

// Start rendering after all module-level bindings and scene objects exist.
renderer.setAnimationLoop(renderStudioFrame)

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    renderer.setAnimationLoop(null)
    previousRenderTimestamp = 0
  } else {
    renderer.setAnimationLoop(renderStudioFrame)
  }
})
