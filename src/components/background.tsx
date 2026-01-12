//@ts-nocheck
'use client';
import '@/styles/background.css';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import chroma from 'chroma-js';

export function Background() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const conf = { fov: 75, cameraZ: 100 };
    let scene, camera, cameraCtrl;
    let renderer;
    let width, height, wWidth, wHeight;
    let ripple;
    const mouse = new THREE.Vector2();
    const mousePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const mousePosition = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    let mouseOver = false;

    // ---------------------------
    // INIT RENDERER Y CÁMARA
    renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true
    });
    camera = new THREE.PerspectiveCamera(conf.fov);
    camera.position.z = conf.cameraZ;

    const updateSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      wWidth = width;
      wHeight = height;
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    ripple = new RippleEffect(renderer, width, height);

    const getGridMP = e => {
      const v = new THREE.Vector3();
      camera.getWorldDirection(v).normalize();
      mouse.x = (e.clientX / width) * 2 - 1;
      mouse.y = -(e.clientY / height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      raycaster.ray.intersectPlane(mousePlane, mousePosition);
      return {
        x: (2 * mousePosition.x) / wWidth,
        y: (2 * mousePosition.y) / wHeight
      };
    };

    renderer.domElement.addEventListener('mousemove', e => {
      mouseOver = true;
      const gp = getGridMP(e);
      ripple.addDrop(gp.x, gp.y, 0.05, 0.1);
    });

    renderer.domElement.addEventListener('mouseleave', () => (mouseOver = false));

    // ---------------------------
    // ESCENA Y LUCES
    scene = new THREE.Scene();
    const lights = [
      new THREE.PointLight(0xffff80),
      new THREE.PointLight(0xde3578),
      new THREE.PointLight(0xff4040),
      new THREE.PointLight(0x0247e5)
    ];

    lights[0].position.set(-wWidth / 2, wHeight / 2, 50);
    lights[1].position.set(wWidth / 2, wHeight / 2, 50);
    lights[2].position.set(-wWidth / 2, -wHeight / 2, 50);
    lights[3].position.set(wWidth / 2, -wHeight / 2, 50);
    lights.forEach(l => scene.add(l));

    renderer.domElement.addEventListener('mouseup', () => {
      lights.forEach(l => (l.color = new THREE.Color(chroma.random().hex())));
    });

    // ---------------------------
    // GRILLA (ejemplo simplificado)
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      metalness: 0.5,
      roughness: 0.5,
      onBeforeCompile: shader => {
        shader.uniforms.hmap = { value: ripple.hMap.texture };
        shader.vertexShader = 'uniform sampler2D hmap;\n' + shader.vertexShader;
        const token = '#include <begin_vertex>';
        const customTransform = `
          vec3 transformed = vec3(position);
          vec4 info = texture2D(hmap, uv);
          vNormal = vec3(info.b, sqrt(1.0 - dot(info.ba, info.ba)), info.a).xzy;
          transformed.z = 20. * info.r;
        `;
        shader.vertexShader = shader.vertexShader.replace(token, customTransform);
      }
    });

    const gridWWidth = wWidth,
      gridWHeight = wHeight;
    const gridWidth = gridWWidth,
      gridHeight = gridWHeight;

    let nx = Math.round(gridWidth / 2),
      ny = Math.round(gridHeight / 20);
    let dx = gridWWidth / nx,
      dy = gridWHeight / ny;

    for (let j = 0; j <= ny; j++) {
      const geometry = new THREE.BufferGeometry();
      const positions = [],
        uvs = [];
      const y = -gridWHeight / 2 + j * dy;
      for (let i = 0; i <= nx; i++) {
        positions.push(-gridWWidth / 2 + i * dx, y, 0);
        uvs.push(i / nx, j / ny);
      }
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
      );
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeBoundingSphere();
      scene.add(new THREE.Line(geometry, material));
    }

    nx = Math.round(gridWidth / 20);
    ny = Math.round(gridHeight / 2);
    dx = gridWWidth / nx;
    dy = gridWHeight / ny;
    for (let i = 0; i <= nx; i++) {
      const geometry = new THREE.BufferGeometry();
      const positions = [],
        uvs = [];
      const x = -gridWWidth / 2 + i * dx;
      for (let j = 0; j <= ny; j++) {
        positions.push(x, -gridWHeight / 2 + j * dy, 0);
        uvs.push(i / nx, j / ny);
      }
      geometry.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(positions, 3)
      );
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeBoundingSphere();
      scene.add(new THREE.Line(geometry, material));
    }

    camera.position.set(0, -gridWHeight / 2, 100);
    camera.lookAt(new THREE.Vector3(0, -gridWHeight / 6, 0));

    // ---------------------------
    // ORBIT CONTROLS
    cameraCtrl = new OrbitControls(camera, renderer.domElement);
    cameraCtrl.enableDamping = true;
    cameraCtrl.dampingFactor = 0.1;
    cameraCtrl.rotateSpeed = 0.5;

    // ---------------------------
    // ANIMACIÓN
    const animate = () => {
      if (!mouseOver) {
        const t = Date.now() * 0.001;
        ripple.addDrop(Math.cos(t) * 0.2, Math.sin(t) * 0.2, 0.05, -0.04);
      }
      ripple.update();
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    };
    animate();

    return () => window.removeEventListener('resize', updateSize);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: 'block', width: '100vw', height: '100vh' }}
    />
  );
}

// ---------------------------
// FullScreenQuad
class FullScreenQuad {
  constructor(material) {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneBufferGeometry(2, 2);
    this._mesh = new THREE.Mesh(geometry, material);
  }
  get material() {
    return this._mesh.material;
  }
  set material(val) {
    this._mesh.material = val;
  }
  render(renderer) {
    renderer.render(this._mesh, this.camera);
  }
}

// ---------------------------
// RippleEffect
class RippleEffect {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = 512;
    this.height = 512;
    this.delta = new THREE.Vector2(1 / this.width, 1 / this.height);

    this.hMap = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.FloatType,
      depthBuffer: false,
      stencilBuffer: false
    });
    this.hMap1 = new THREE.WebGLRenderTarget(this.width, this.height, {
      type: THREE.FloatType,
      depthBuffer: false,
      stencilBuffer: false
    });

    this.fsQuad = new FullScreenQuad();
    this.initShaders();
  }

  initShaders() {
    const defaultVertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `;

    this.copyMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null } },
      vertexShader: defaultVertexShader,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main() {
          gl_FragColor = texture2D(tDiffuse, vUv);
        }
      `
    });

    this.updateMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        delta: new THREE.Uniform(this.delta)
      },
      vertexShader: defaultVertexShader,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 delta;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(tDiffuse, vUv);
          vec2 dx = vec2(delta.x,0.0);
          vec2 dy = vec2(0.0, delta.y);
          float avg = (texture2D(tDiffuse,vUv-dx).r + texture2D(tDiffuse,vUv-dy).r + texture2D(tDiffuse,vUv+dx).r + texture2D(tDiffuse,vUv+dy).r)*0.25;
          texel.g += (avg - texel.r)*2.0;
          texel.g *= 0.995;
          texel.r += texel.g;
          gl_FragColor = texel;
        }
      `
    });

    this.normalsMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        delta: new THREE.Uniform(this.delta)
      },
      vertexShader: defaultVertexShader,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform vec2 delta;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(tDiffuse, vUv);
          vec3 dx = vec3(delta.x, texture2D(tDiffuse, vec2(vUv.x+delta.x, vUv.y)).r - texel.r, 0.0);
          vec3 dy = vec3(0.0, texture2D(tDiffuse, vec2(vUv.x, vUv.y+delta.y)).r - texel.r, delta.y);
          texel.ba = normalize(cross(dy, dx)).xz;
          gl_FragColor = texel;
        }
      `
    });

    this.dropMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        center: new THREE.Uniform(new THREE.Vector2()),
        radius: { value: 0.05 },
        strength: { value: 0.5 }
      },
      vertexShader: defaultVertexShader,
      fragmentShader: `
        const float PI = 3.1415926535897932384626433832795;
        uniform sampler2D tDiffuse;
        uniform vec2 center;
        uniform float radius;
        uniform float strength;
        varying vec2 vUv;
        void main() {
          vec4 texel = texture2D(tDiffuse,vUv);
          float drop = max(0.0, 1.0 - length(center*0.5+0.5-vUv)/radius);
          drop = 0.5 - cos(drop*PI)*0.5;
          texel.r += drop*strength;
          gl_FragColor = texel;
        }
      `
    });
  }

  update() {
    this.updateHMap();
    this.updateHMapNormals();
  }

  updateHMap() {
    this.updateMat.uniforms.tDiffuse.value = this.hMap.texture;
    this.renderShaderMat(this.updateMat, this.hMap1);
    this.swapBuffers();
  }

  updateHMapNormals() {
    this.normalsMat.uniforms.tDiffuse.value = this.hMap.texture;
    this.renderShaderMat(this.normalsMat, this.hMap1);
    this.swapBuffers();
  }

  addDrop(x, y, radius, strength) {
    this.dropMat.uniforms.tDiffuse.value = this.hMap.texture;
    this.dropMat.uniforms.center.value.set(x, y);
    this.dropMat.uniforms.radius.value = radius;
    this.dropMat.uniforms.strength.value = strength;
    this.renderShaderMat(this.dropMat, this.hMap1);
    this.swapBuffers();
  }

  renderShaderMat(mat, target = null) {
    this.fsQuad.material = mat;
    const oldTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(target);
    this.fsQuad.render(this.renderer);
    this.renderer.setRenderTarget(oldTarget);
  }

  swapBuffers() {
    const tmp = this.hMap;
    this.hMap = this.hMap1;
    this.hMap1 = tmp;
  }
}
