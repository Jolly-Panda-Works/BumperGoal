import * as THREE from 'three';

/** A flat pitch marker, occluded naturally by cars and the ball. */
export class AimArrow extends THREE.Group {
  private material = new THREE.MeshBasicMaterial({ color: 0xffdd59, toneMapped: false });
  private shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 1), this.material);
  private head: THREE.Mesh;

  constructor() {
    super();
    const tip = new THREE.Shape();
    tip.moveTo(-0.2, 0);
    tip.lineTo(0.2, 0);
    tip.lineTo(0, 1);
    tip.closePath();
    this.head = new THREE.Mesh(new THREE.ShapeGeometry(tip), this.material);
    this.shaft.rotation.x = this.head.rotation.x = -Math.PI / 2;
    this.position.y = 0.019;
    this.add(this.shaft, this.head);
    this.setLength(1);
  }

  setDirection(x: number, z: number): void {
    this.rotation.y = Math.atan2(-x, -z);
  }

  setLength(length: number): void {
    const headLength = Math.min(0.44, length * 0.4);
    const shaftLength = length - headLength;
    this.shaft.scale.y = shaftLength;
    this.shaft.position.z = -shaftLength / 2;
    this.head.scale.y = headLength;
    this.head.position.z = -shaftLength;
  }

  setColor(color: THREE.Color): void {
    this.material.color.copy(color);
  }
}
