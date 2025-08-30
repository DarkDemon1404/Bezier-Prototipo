let scene, camera, renderer, controls;
let controlPoints = [];
let curveLine, pointsGroup;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let dragPoint = null;

init();
animate();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf0f0f0);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth/window.innerHeight, 0.1, 1000);
    camera.position.set(20, 20, 20);

    renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.update();

    // Plano de referencia
    const gridHelper = new THREE.GridHelper(50, 50);
    scene.add(gridHelper);

    // Grupo de puntos
    pointsGroup = new THREE.Group();
    scene.add(pointsGroup);

    // Luz
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(20, 30, 20);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0x404040));

    // Eventos
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onWindowResize);

    document.getElementById('addPointBtn').addEventListener('click', addRandomPoint);
    document.getElementById('resetBtn').addEventListener('click', resetScene);
}

function addRandomPoint() {
    const x = Math.random()*20-10;
    const y = Math.random()*10;
    const z = Math.random()*20-10;
    addControlPoint(x, y, z);
}

function addControlPoint(x, y, z) {
    const geometry = new THREE.SphereGeometry(0.5, 16, 16);
    const material = new THREE.MeshStandardMaterial({color: 0xff0000});
    const sphere = new THREE.Mesh(geometry, material);
    sphere.position.set(x, y, z);
    pointsGroup.add(sphere);
    controlPoints.push(sphere);
    updateCurve();
}

function resetScene() {
    controlPoints = [];
    while(pointsGroup.children.length > 0) pointsGroup.remove(pointsGroup.children[0]);
    if(curveLine) scene.remove(curveLine);
}

function onPointerDown(event) {
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(controlPoints);
    if(intersects.length > 0) dragPoint = intersects[0].object;
}

function onPointerMove(event) {
    if(!dragPoint) return;
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = - (event.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
    const point = new THREE.Vector3();
    raycaster.ray.intersectPlane(plane, point);
    dragPoint.position.copy(point);
    updateCurve();
}

function onPointerUp() { dragPoint = null; }

function bezierPoint(points, t){
    let temp = points.map(p => p.position.clone());
    let n = temp.length;
    while(n > 1){
        for(let i=0; i<n-1; i++) temp[i].lerp(temp[i+1], t);
        n--;
    }
    return temp[0];
}

function updateCurve() {
    if(curveLine) scene.remove(curveLine);
    if(controlPoints.length < 2) return;

    const curvePoints = [];
    for(let t=0; t<=1; t+=0.01) curvePoints.push(bezierPoint(controlPoints, t));
    const geometry = new THREE.BufferGeometry().setFromPoints(curvePoints);
    const material = new THREE.LineBasicMaterial({color:0x0000ff, linewidth:2});
    curveLine = new THREE.Line(geometry, material);
    scene.add(curveLine);

    // Líneas de control
    for(let i=0; i<controlPoints.length-1; i++){
        const geom = new THREE.BufferGeometry().setFromPoints([controlPoints[i].position, controlPoints[i+1].position]);
        const line = new THREE.Line(geom, new THREE.LineBasicMaterial({color:0x00ff00, linewidth:1}));
        scene.add(line);
    }
}

function onWindowResize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate(){
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}
