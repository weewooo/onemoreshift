const canvas = document.querySelector(".bench canvas");
const rows = [...document.querySelectorAll(".rack tbody tr")];
const loadouts = new Map(rows.map(row => [row.dataset.id, new Map()]));
const models = new Map();
const get = id => document.getElementById(id);
let selected = 2, id, fitted, yaw = 0, tilt = 7, drag, renderer;

function createRenderer(gl) {
  const program = gl.createProgram();
  function shader(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER, `
    attribute vec3 position, normal, color;
    uniform vec2 angle;
    varying vec3 tint;
    vec3 rotate(vec3 p) {
      vec2 c = cos(angle), s = sin(angle);
      vec3 q = vec3(c.x*p.x+s.x*p.z,p.y,c.x*p.z-s.x*p.x);
      return vec3(q.x,c.y*q.y-s.y*q.z,s.y*q.y+c.y*q.z);
    }
    void main() {
      vec3 p = rotate(position);
      gl_Position = vec4(p.x,p.y*2.,-p.z*.8,1.);
      vec3 n = normalize(rotate(normal));
      float key = max(dot(n,normalize(vec3(-.4,.85,.7))),0.);
      float rim = max(dot(n,normalize(vec3(.3,.55,-.7))),0.);
      float shine = pow(max(dot(n,normalize(vec3(-.2,.52,1.))),0.),14.);
      tint = color*(.83+key*.94)+vec3(.18,.22,.25)*rim+shine*.28;
    }`);
  shader(gl.FRAGMENT_SHADER, `precision mediump float;
    varying vec3 tint;
    void main() { gl_FragColor = vec4(tint,1.); }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for (const [name,type,offset] of [["position",gl.SHORT,0],["normal",gl.BYTE,6],["color",gl.UNSIGNED_BYTE,9]]) {
    const attr = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,3,type,true,12,offset);
  }
  const angle = gl.getUniformLocation(program,"angle");
  let active;
  return () => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const data = models.get(id);
    if (!data) return;
    if (active !== id) {
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      active = id;
    }
    gl.uniform2f(angle,(80+yaw)*Math.PI/180,tilt*Math.PI/180);
    for (const part of ["stock",...fitted.values()])
      gl.drawArrays(gl.TRIANGLES,...catalog.weapons[id].groups[part]);
  };
}

// The local model files contain compressed vertices for the receiver and each fitting.
async function registerModel(key, encoded) {
  const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  models.set(key, new Uint8Array(await new Response(stream).arrayBuffer()));
  if (key === id) draw();
}

let sheet;
function draw() {
  yaw = (yaw + 360) % 360;
  canvas.setAttribute("aria-valuenow",yaw);
  get("angle").textContent = String(yaw).padStart(3,"0") + "°";
  if (!renderer) return;
  if (renderer !== "flat") {
    renderer();
    canvas.dataset.ready = models.get(id) ? id : "";
    return;
  }
  const frame = yaw / 5;
  const src = "assets/bench/" + id + "-" + Math.floor(frame/12) + ".webp";
  if (sheet?.getAttribute("src") !== src) {
    sheet = new Image();
    sheet.onload = draw;
    sheet.src = src;
  }
  if (!sheet.naturalWidth) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0,0,1024,512);
  ctx.drawImage(sheet,frame%3*1024,Math.floor(frame%12/3)*512,1024,512,0,0,1024,512);
  canvas.dataset.ready = id;
}

function requestModel() {
  if (!renderer || renderer === "flat" || models.has(id)) return;
  models.set(id,null);
  const script = document.createElement("script");
  script.src = "assets/bench/" + id + ".js";
  script.onerror = () => {
    models.delete(script.dataset.key);
    get("part-info").textContent = "Model unavailable. Select the weapon to retry.";
  };
  script.dataset.key = id;
  document.head.append(script);
}

const fields = [["Recoil","recoil_pitch","°",2],["Recovery","recoil_recovery","/s",1],["Range","range_m"," m",0],["Reload","reload_time"," s",2]];
function refresh(message = "") {
  const parts = [...fitted.values()].map(key => catalog.parts[key]);
  get("capacity").textContent = fitted.size + " / 2";
  get("stock").disabled = !fitted.size;
  document.querySelectorAll("#slots button").forEach(b => {
    const slot = catalog.parts[b.dataset.key].slot;
    b.setAttribute("aria-pressed",fitted.get(slot) === b.dataset.key);
    b.setAttribute("aria-disabled",fitted.size === 2 && !fitted.has(slot));
  });
  get("values").innerHTML = fields.map(([label,field,unit,digits],i) => {
    const base = catalog.weapons[id].stats[i];
    const factor = parts.reduce((m,p) => m*(p.factors[field] || 1),1);
    const change = Math.round((factor-1)*100);
    const benefit = (i === 0 || i === 3) ? change < 0 : change > 0;
    return '<div><dt>'+label+'</dt><dd>'+(base*factor).toFixed(digits)+unit+
      '<small class="'+(!change?"":benefit?"gain":"loss")+'">'+(change ? (change>0?"+":"")+change+"%" : "Stock")+'</small></dd></div>';
  }).join("");
  get("part-info").textContent = message || "Choose a part to fit it. Select it again to remove it.";
  draw();
}

for (const [slot,label] of [["muzzle","Muzzle"],["fore","Forend"],["grip","Grip"]]) {
  const group = document.createElement("div");
  group.innerHTML = "<h4>"+label+"</h4>";
  for (const [key,part] of Object.entries(catalog.parts)) {
    if (part.slot !== slot) continue;
    const b = document.createElement("button");
    b.dataset.key = key;
    b.textContent = part.name;
    const info = part.name+" · "+part.benefit+" · "+part.cost;
    b.onfocus = b.onmouseenter = () => get("part-info").textContent = info;
    b.onclick = () => {
      if (fitted.get(slot) === key) { fitted.delete(slot); refresh(); }
      else if (fitted.size < 2 || fitted.has(slot)) { fitted.set(slot,key); refresh(info); }
      else refresh("Two slots occupied. Remove a part before fitting a third.");
    };
    group.append(b);
  }
  get("slots").append(group);
}

function resetView() { yaw = 0; tilt = 7; draw(); }
function select(index) {
  selected = (index+rows.length)%rows.length;
  const row = rows[selected];
  id = row.dataset.id;
  fitted = loadouts.get(id);
  rows.forEach(r => r.querySelector("button").setAttribute("aria-pressed",r === row));
  get("weapon-name").textContent = row.dataset.model;
  get("weapon-type").textContent = "0"+(selected+1)+" / 08   ·   "+row.cells[0].textContent;
  document.querySelectorAll(".bench__stats dd").forEach((dd,i) => dd.textContent = row.cells[i+1].textContent);
  requestModel();
  resetView();
  refresh();
}
rows.forEach((row,i) => row.onclick = () => {
  select(i);
  if (canvas.getBoundingClientRect().bottom < 100) canvas.closest(".bench").scrollIntoView({block:"center"});
});
get("prev").onclick = () => select(selected-1);
get("next").onclick = () => select(selected+1);
get("stock").onclick = () => { fitted.clear(); refresh(); };
get("reset-view").onclick = canvas.ondblclick = resetView;
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  drag = {x:e.clientX,y:e.clientY,yaw,tilt};
};
canvas.onlostpointercapture = () => drag = null;
canvas.onpointermove = e => {
  if (!drag) return;
  yaw = (drag.yaw + Math.round((e.clientX-drag.x)*65/canvas.clientWidth)*5)%360;
  tilt = Math.min(42,Math.max(-42,drag.tilt+(e.clientY-drag.y)*.35));
  draw();
};
canvas.onkeydown = e => {
  if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
  e.preventDefault();
  yaw = e.key === "Home" ? 0 : e.key === "End" ? 355 : yaw+(e.key==="ArrowLeft"?-5:5);
  draw();
};
select(2);
new IntersectionObserver(([entry],observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  const gl = window.DecompressionStream && canvas.getContext("webgl",{antialias:true});
  renderer = gl ? createRenderer(gl) : "flat";
  if (!gl) get("rotate-help").textContent = "Drag to rotate · stock view";
  requestModel();
  draw();
},{rootMargin:"450px"}).observe(canvas);
