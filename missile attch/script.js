const map = L.map("map").setView([12.8, 121.7], 3);

L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
  attribution: "Tactical Map Data &copy; OpenStreetMap",
}).addTo(map);

const PH_BASE = [12.8797, 121.774];
let selectedTarget = null;

const statusText = document.getElementById("status");
const coordsText = document.getElementById("coords");
const launchBtn = document.getElementById("launch-btn");

L.marker(PH_BASE, {
  icon: L.divIcon({
    className: "base-marker",
    html: "<b style='color:#0f0'>PH-BASE</b>",
  }),
}).addTo(map);

// Change this to an array to hold multiple targets
let selectedTargets = [];
let crosshairMarkers = []; // To keep track of markers so we can clear them

// FIX: Single click listener that adds to the list
map.on("click", function (e) {
  const latlng = e.latlng;

  // Add new target to our array
  selectedTargets.push(latlng);

  // Create a new glowing crosshair for this specific point
  const newCrosshair = L.circleMarker(latlng, {
    radius: 12,
    color: "yellow",
    weight: 2,
    fillOpacity: 0.3,
    dashArray: "5, 5",
  }).addTo(map);

  // Store marker so we can remove it after impact
  crosshairMarkers.push(newCrosshair);

  // Update UI
  coordsText.innerText = `Targets Locked: ${selectedTargets.length}`;
  statusText.innerText = "MULTIPLE TARGETS ACQUIRED";
  statusText.style.color = "yellow";
  launchBtn.disabled = false;
});

// Launch logic to handle all targets
launchBtn.addEventListener("click", function () {
  if (selectedTargets.length === 0) return;

  statusText.innerText = "ALL MISSILES DEPLOYED";
  statusText.style.color = "red";
  launchBtn.disabled = true;

  // Loop through every saved target and launch
  selectedTargets.forEach((target, index) => {
    // Delay each launch slightly for a cooler "salvo" effect
    setTimeout(() => {
      playSound("launch");
      launchMissile(target.lat, target.lng);

      // Remove the crosshair marker for this target
      map.removeLayer(crosshairMarkers[index]);
    }, index * 200);
  });

  // Reset the lists after launching
  selectedTargets = [];
  crosshairMarkers = [];
});

// ... keep the top of your script (map init, base marker) ...

function launchMissile(lat, lng) {
  const targetPoint = [lat, lng];
  const midPoint = [(PH_BASE[0] + lat) / 2 + 20, (PH_BASE[1] + lng) / 2];

  const trail = L.curve(["M", PH_BASE, "Q", midPoint, targetPoint], {
    className: "missile-path",
    color: "#ffffff",
    weight: 1,
  }).addTo(map);

  // FIX: Added iconAnchor: [3, 3] to center the 6x6 projectile
  const projectileIcon = L.divIcon({
    className: "missile-sprite",
    iconSize: [6, 6],
    iconAnchor: [3, 3],
  });
  const projectile = L.marker(PH_BASE, { icon: projectileIcon }).addTo(map);

  let startTime = null;
  const duration = 1500;

  function animate(timestamp) {
    if (!startTime) startTime = timestamp;
    let progress = (timestamp - startTime) / duration;

    if (progress < 1) {
      const t = progress;
      const currentLat =
        Math.pow(1 - t, 2) * PH_BASE[0] +
        2 * (1 - t) * t * midPoint[0] +
        Math.pow(t, 2) * lat;
      const currentLng =
        Math.pow(1 - t, 2) * PH_BASE[1] +
        2 * (1 - t) * t * midPoint[1] +
        Math.pow(t, 2) * lng;

      projectile.setLatLng([currentLat, currentLng]);
      requestAnimationFrame(animate);
    } else {
      map.removeLayer(projectile);
      map.removeLayer(trail);
      createExplosion(lat, lng);
    }
  }
  requestAnimationFrame(animate);
}

// Function to play a synthetic "beep" or "explosion" sound using Web Audio API
function playSound(type) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  if (type === "launch") {
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(100, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
  } else if (type === "impact") {
    osc.type = "square";
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
  }

  osc.start();
  osc.stop(ctx.currentTime + 1);
}

// UPDATE: Explosion logic with Shake and Sound
function createExplosion(lat, lng) {
  playSound("impact");

  // Add shake class to map
  const mapContainer = document.getElementById("map");
  mapContainer.classList.add("shake");
  setTimeout(() => mapContainer.classList.remove("shake"), 300);

  const flashIcon = L.divIcon({
    className: "explosion-flash",
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
  const flash = L.marker([lat, lng], { icon: flashIcon }).addTo(map);

  const ringIcon = L.divIcon({
    className: "explosion-ring",
    iconSize: [80, 80],
    iconAnchor: [40, 40],
  });
  const ring = L.marker([lat, lng], { icon: ringIcon }).addTo(map);

  L.circleMarker([lat, lng], {
    radius: Math.random() * 7 + 3,
    color: "#000",
    fillColor: "#ff4500",
    fillOpacity: 0.6,
    weight: 1,
  }).addTo(map);

  setTimeout(() => map.removeLayer(flash), 200);
  setTimeout(() => map.removeLayer(ring), 1000);
}

// Move zoom controls to the top right so the sidebar doesn't hide them
map.zoomControl.setPosition("topright");
