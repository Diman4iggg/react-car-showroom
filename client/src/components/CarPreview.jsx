import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

function createCar(paint) {
  const car = new THREE.Group()
  const glass = new THREE.MeshStandardMaterial({ color: '#25354a', metalness: 0.55, roughness: 0.17 })
  const rubber = new THREE.MeshStandardMaterial({ color: '#15191e', roughness: 0.85 })
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8e2eb', metalness: 0.9, roughness: 0.22 })
  const headlight = new THREE.MeshStandardMaterial({ color: '#d8efff', emissive: '#a3d8ff', emissiveIntensity: 0.65 })
  const taillight = new THREE.MeshStandardMaterial({ color: '#da3646', emissive: '#a51b25', emissiveIntensity: 0.4 })

  function add(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    car.add(mesh)
    return mesh
  }

  function shell(points, width, material, bevel) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))
    shape.closePath()
    add(new THREE.ExtrudeGeometry(shape, {
      depth: width, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1,
    }), material, 0, 0, -width / 2)
  }

  shell([[-2.25, 0.43], [-2.27, 0.75], [-2.03, 1.03], [-0.85, 1.13],
    [1.73, 1.08], [2.18, 0.98], [2.28, 0.58], [2.1, 0.43]], 1.73, paint, 0.11)
  shell([[-0.98, 1.13], [-0.5, 1.65], [-0.24, 1.78], [0.66, 1.74], [1.37, 1.13]], 1.42, glass, 0.075)
  add(new THREE.BoxGeometry(0.94, 0.055, 1.37), paint, 0.18, 1.81)
  add(new THREE.BoxGeometry(0.08, 0.47, 1.56), rubber, 0.22, 1.42)

  for (const side of [-1, 1]) {
    for (const x of [-1.4, 1.4]) {
      add(new THREE.CylinderGeometry(0.44, 0.44, 0.28, 36), rubber, x, 0.45, side * 0.93).rotation.x = Math.PI / 2
      add(new THREE.CylinderGeometry(0.29, 0.29, 0.03, 24), chrome, x, 0.45, side * 1.08).rotation.x = Math.PI / 2
      add(new THREE.CylinderGeometry(0.13, 0.13, 0.035, 18), rubber, x, 0.45, side * 1.10).rotation.x = Math.PI / 2
    }
    add(new THREE.BoxGeometry(0.075, 0.13, 0.42), headlight, -2.29, 0.86, side * 0.62)
    add(new THREE.BoxGeometry(0.07, 0.13, 0.43), taillight, 2.24, 0.85, side * 0.63)
    add(new THREE.BoxGeometry(0.28, 0.1, 0.16), paint, -0.75, 1.18, side * 0.88)
    add(new THREE.BoxGeometry(0.29, 0.036, 0.035), chrome, 0.25, 1.01, side * 0.98)
  }
  add(new THREE.BoxGeometry(0.07, 0.24, 0.74), rubber, -2.32, 0.69)
  add(new THREE.BoxGeometry(0.028, 0.045, 0.76), chrome, -2.36, 0.76)
  return car
}

export default function CarPreview({ paintColor, paintName }) {
  const host = useRef(null)
  const drawing = useRef(null)
  const [unavailable, setUnavailable] = useState(false)
  const [angle, setAngle] = useState(35)

  useEffect(() => {
    const element = host.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      const frame = requestAnimationFrame(() => setUnavailable(true))
      return () => cancelAnimationFrame(frame)
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40)
    camera.position.set(-5.3, 3.3, 7.3)
    camera.lookAt(0, 0.78, 0)
    const environment = new RoomEnvironment()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const lighting = pmrem.fromScene(environment, 0.04)
    scene.environment = lighting.texture
    environment.dispose()
    pmrem.dispose()
    const paint = new THREE.MeshPhysicalMaterial({
      color: '#506e8d', metalness: 0.62, roughness: 0.25, clearcoat: 0.8,
    })
    const car = createCar(paint)
    scene.add(car)
    element.appendChild(renderer.domElement)
    const render = () => renderer.render(scene, camera)
    const resize = new ResizeObserver(() => {
      if (!element.clientWidth || !element.clientHeight) return
      camera.aspect = element.clientWidth / element.clientHeight
      camera.zoom = Math.min(1, camera.aspect / 1.45)
      camera.updateProjectionMatrix()
      renderer.setSize(element.clientWidth, element.clientHeight)
      render()
    })
    resize.observe(element)
    drawing.current = { car, paint, render }
    return () => {
      drawing.current = null
      resize.disconnect()
      const materials = new Set()
      car.traverse((object) => {
        if (!object.isMesh) return
        object.geometry.dispose()
        materials.add(object.material)
      })
      materials.forEach((material) => material.dispose())
      lighting.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  useEffect(() => {
    if (!drawing.current) return
    const { car, paint, render } = drawing.current
    car.rotation.y = THREE.MathUtils.degToRad(angle)
    paint.color.set(paintColor)
    render()
  }, [angle, paintColor])

  return (
    <figure className="car-preview">
      <div className="car-preview-stage" ref={host} aria-hidden="true">
        {unavailable && <span className="paint-swatch" style={{ backgroundColor: paintColor }} />}
      </div>
      <figcaption>
        <span>{unavailable ? '3D недоступно · ' : 'Демонстрационная 3D-модель · '}{paintName}</span>
        {!unavailable && (
          <label>
            Поворот
            <input type="range" min="0" max="360" value={angle}
              onChange={(event) => setAngle(Number(event.target.value))} />
          </label>
        )}
      </figcaption>
    </figure>
  )
}
