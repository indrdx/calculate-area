document.getElementById('year').innerText = new Date().getFullYear();

const headerArea=document.getElementById('headerArea');

const map=L.map('map').setView([29.1240,79.0948],16);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map);

let markers=[],polygonLayer=null;

function readInputsNoClose(){
  const pts=[];
  for(let i=1;i<=4;i++){
    const x=parseFloat(document.getElementById('x'+i).value);
    const y=parseFloat(document.getElementById('y'+i).value);
    if(!isNaN(x)&&!isNaN(y)) pts.push([y,x]);
  }
  return pts;
}

function render(pts){
  markers.forEach(m=>map.removeLayer(m)); markers=[];
  if(polygonLayer){map.removeLayer(polygonLayer); polygonLayer=null;}
  if(pts.length===0){updateResult(null);return;}

  const closed=pts.slice(); if(pts.length>=3) closed.push(pts[0]);
  polygonLayer=L.polygon(closed.map(p=>[p[1],p[0]]),{color:'#0b3d91'}).addTo(map);
  pts.forEach((p,i)=>{
    const mk=L.marker([p[1],p[0]]).addTo(map).bindPopup('P'+(i+1));
    markers.push(mk);
  });
  map.fitBounds(polygonLayer.getBounds().pad(0.6));
  compute(closed);
}

function compute(closed){
  try{
    const poly=turf.polygon([closed]);
    const area_m2=turf.area(poly);
    const area_ha=area_m2/10000;
    updateResult({area_m2,area_ha,count:closed.length-1});
  }catch{updateResult(null);}
}

function updateResult(data){
  const res=document.getElementById('result');
  const type=document.getElementById('typeInfo');
  const list=document.getElementById('ptsUl');
  list.innerHTML="";
  if(!data){res.innerText="Area: —";type.innerText="Polygon type: —";headerArea.innerText="TOTAL AREA: —";return;}

  res.innerText=`Area: ${data.area_m2.toFixed(2)} m² (${data.area_ha.toFixed(4)} ha)`;
  headerArea.innerText=`TOTAL AREA: ${data.area_m2.toFixed(2)} m²`;

  type.innerText=(data.count===3)?"Polygon type: Triangle":"Polygon type: Quadrilateral";
  const pts=readInputsNoClose();
  pts.forEach((p,i)=>{
    const li=document.createElement('li');
    li.innerText=`P${i+1}: Lat ${p[1].toFixed(6)}, Lon ${p[0].toFixed(6)}`;
    list.appendChild(li);
  });

  if(pts.length>=2){
    const distList=document.createElement('ul');
    for(let i=0;i<pts.length-1;i++){
      const d=turf.distance(turf.point(pts[i]),turf.point(pts[i+1]),{units:'meters'});
      const li=document.createElement('li');
      li.innerText=`Distance P${i+1}→P${i+2}: ${d.toFixed(2)} m`;
      distList.appendChild(li);
    }
    if(pts.length===4){
      const d=turf.distance(turf.point(pts[3]),turf.point(pts[0]),{units:'meters'});
      const li=document.createElement('li');
      li.innerText=`Distance P4→P1: ${d.toFixed(2)} m`;
      distList.appendChild(li);
    }
    list.appendChild(document.createElement('br'));
    list.appendChild(distList);
  }
}

function calculateArea(){const pts=readInputsNoClose(); if(pts.length<3){alert("कम से कम 3 points चाहिए"); return;} render(pts);}
function clearAll(){for(let i=1;i<=4;i++){document.getElementById('x'+i).value=""; document.getElementById('y'+i).value="";} markers.forEach(m=>map.removeLayer(m)); markers=[]; if(polygonLayer){map.removeLayer(polygonLayer);polygonLayer=null;} updateResult(null);}
function setPointGPS(i){
  if(!navigator.geolocation){alert("No GPS support");return;}
  navigator.geolocation.getCurrentPosition(pos=>{
    document.getElementById('x'+i).value=pos.coords.latitude.toFixed(6);
    document.getElementById('y'+i).value=pos.coords.longitude.toFixed(6);
    render(readInputsNoClose());
  });
}
function autoSquare(m){
  if(!navigator.geolocation){alert("No GPS support");return;}
  navigator.geolocation.getCurrentPosition(pos=>{
    const lat=pos.coords.latitude, lon=pos.coords.longitude;
    const center=turf.point([lon,lat]);
    const half=m/2, radius=Math.sqrt(2)*half;
    const bearings=[315,45,135,225];
    const pts=bearings.map(b=>turf.destination(center,radius,b,{units:'meters'}).geometry.coordinates);
    for(let i=0;i<4;i++){document.getElementById('x'+(i+1)).value=pts[i][1].toFixed(6);document.getElementById('y'+(i+1)).value=pts[i][0].toFixed(6);}
    render(pts);
  });
}
map.on('click',e=>{
  const target=parseInt(document.getElementById('targetPoint').value);
  document.getElementById('x'+target).value=e.latlng.lat.toFixed(6);
  document.getElementById('y'+target).value=e.latlng.lng.toFixed(6);
  render(readInputsNoClose());
});
for(let i=1;i<=4;i++){
  document.getElementById('x'+i).addEventListener('input',()=>render(readInputsNoClose()));
  document.getElementById('y'+i).addEventListener('input',()=>render(readInputsNoClose()));
}
function updateResult(data){
  const res=document.getElementById('result');
  const type=document.getElementById('typeInfo');
  const list=document.getElementById('ptsUl');
  list.innerHTML="";
  if(!data){
    res.innerText="Area: —";
    type.innerText="Polygon type: —";
    headerArea.innerText="TOTAL AREA: —";
    return;
  }

  // Detailed box
  res.innerText=`Area: ${data.area_m2.toFixed(2)} m² (${data.area_ha.toFixed(4)} ha)`;

  // Header big text (both units)
  headerArea.innerText=`TOTAL AREA: ${data.area_m2.toFixed(2)} m² | ${data.area_ha.toFixed(4)} ha`;

  type.innerText=(data.count===3)?"Polygon type: Triangle":"Polygon type: Quadrilateral";

  const pts=readInputsNoClose();
  pts.forEach((p,i)=>{
    const li=document.createElement('li');
    li.innerText=`P${i+1}: Lat ${p[1].toFixed(6)}, Lon ${p[0].toFixed(6)}`;
    list.appendChild(li);
  });

  if(pts.length>=2){
    const distList=document.createElement('ul');
    for(let i=0;i<pts.length-1;i++){
      const d=turf.distance(turf.point(pts[i]),turf.point(pts[i+1]),{units:'meters'});
      const li=document.createElement('li');
      li.innerText=`Distance P${i+1}→P${i+2}: ${d.toFixed(2)} m`;
      distList.appendChild(li);
    }
    if(pts.length===4){
      const d=turf.distance(turf.point(pts[3]),turf.point(pts[0]),{units:'meters'});
      const li=document.createElement('li');
      li.innerText=`Distance P4→P1: ${d.toFixed(2)} m`;
      distList.appendChild(li);
    }
    list.appendChild(document.createElement('br'));
    list.appendChild(distList);
  }
}
