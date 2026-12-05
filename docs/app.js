"use strict";

const STORAGE_KEY = "garage-mvc-vehicles";
const vehicleTypes = ["Airplane", "Boat", "Bus", "Car", "Motorcycle"];
const app = document.querySelector("#app");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function loadVehicles() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return [];
  const vehicles = JSON.parse(saved);
  if (!Array.isArray(vehicles)) throw new Error("Saved vehicle data is invalid.");
  return vehicles;
}

function saveVehicles(vehicles) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
}

function navigate(page = "overview", id = "", message = "") {
  const query = new URLSearchParams();
  if (page !== "overview") query.set("page", page);
  if (id) query.set("id", id);
  if (message) query.set("message", message);
  const suffix = query.toString();
  history.pushState({}, "", `${location.pathname}${suffix ? `?${suffix}` : ""}`);
  render();
}

function formatDate(value) {
  return new Date(value).toLocaleString();
}

function getVehicle(id) {
  return loadVehicles().find((vehicle) => String(vehicle.id) === String(id));
}

function notice(message, type = "success") {
  return `<div class="alert alert-${type} alert-dismissible fade show" role="alert">
    ${message}<button type="button" class="btn-close" data-dismiss-alert aria-label="Close"></button>
  </div>`;
}

function overview() {
  const search = new URLSearchParams(location.search).get("search") || "";
  const vehicles = loadVehicles()
    .filter((vehicle) => vehicle.regNo.toLowerCase().startsWith(search.toLowerCase()))
    .sort((a, b) => a.regNo.localeCompare(b.regNo));
  const feedback = new URLSearchParams(location.search).get("message");
  const messages = {
    parked: "Vehicle parked successfully.",
    updated: "Vehicle details updated.",
    checkedout: "Vehicle checked out."
  };

  return `<br><h2>Overview</h2>
    ${feedback && messages[feedback] ? notice(messages[feedback]) : ""}
    <form id="search-form" class="div-search">
      <a href="?page=create" class="btn btn-primary" data-page="create">Park a new vehicle</a>
      <input type="search" name="search" class="christer-search-box" placeholder="Enter RegNo" value="${escapeHtml(search)}" aria-label="Search registration number">
      <button type="submit" class="btn btn-primary">Find</button>
      ${search ? '<a href="./" class="btn btn-secondary">Clear</a>' : ""}
    </form>
    ${vehicles.length ? `<div class="table-wrap"><table class="table">
      <thead><tr><th>Vehicle Type</th><th>Reg No</th><th>Time Of Arrival</th><th></th></tr></thead>
      <tbody>${vehicles.map((vehicle) => `<tr>
        <td>${escapeHtml(vehicle.vehicleType)}</td>
        <td>${escapeHtml(vehicle.regNo)}</td>
        <td>${escapeHtml(formatDate(vehicle.timeOfArrival))}</td>
        <td class="actions">
          <a class="btn btn-primary" href="?page=edit&id=${vehicle.id}">Edit</a>
          <a class="btn btn-primary" href="?page=details&id=${vehicle.id}">Details</a>
          <a class="btn btn-primary" href="?page=checkout&id=${vehicle.id}">Checkout</a>
        </td>
      </tr>`).join("")}</tbody>
    </table></div>` : `<p class="empty-state">${search ? "No vehicles found." : "No vehicles are parked yet."}</p>`}`;
}

function vehicleForm(vehicle = {}) {
  const editing = Boolean(vehicle.id);
  return `<br><h1>${editing ? "Edit" : "Park"}</h1><br><h4>Vehicle</h4><hr>
    <form id="vehicle-form" class="vehicle-form" novalidate>
      <div id="form-error" class="alert alert-danger" hidden role="alert"></div>
      <div class="form-group">
        <label for="vehicleType">Vehicle Type</label>
        <select id="vehicleType" name="vehicleType" class="form-control" required>
          <option value="">Select Vehicle</option>
          ${vehicleTypes.map((type) => `<option value="${type}" ${vehicle.vehicleType === type ? "selected" : ""}>${type}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="regNo">Reg No</label>
        <input id="regNo" name="regNo" class="form-control" maxlength="6" pattern="[A-Za-z]{3}[0-9]{3}" required value="${escapeHtml(vehicle.regNo || "")}" ${editing ? "readonly" : ""}>
        <small class="form-text text-muted">ABC123 format expected</small>
      </div>
      ${[
        ["color", "Color"],
        ["brand", "Brand"],
        ["model", "Model"]
      ].map(([name, label]) => `<div class="form-group">
        <label for="${name}">${label}</label>
        <input id="${name}" name="${name}" class="form-control" maxlength="16" required value="${escapeHtml(vehicle[name] || "")}">
      </div>`).join("")}
      <div class="form-group">
        <label for="noOfWheels">No Of Wheels</label>
        <input id="noOfWheels" name="noOfWheels" type="number" min="0" max="6" step="1" class="form-control" required value="${vehicle.noOfWheels ?? ""}">
      </div>
      <button type="submit" class="btn btn-primary">${editing ? "Save" : "Park"}</button>
      <a href="./" class="btn btn-primary">Overview</a>
    </form>`;
}

function details(vehicle) {
  const fields = [
    ["Vehicle Type", vehicle.vehicleType],
    ["Reg No", vehicle.regNo],
    ["Color", vehicle.color],
    ["Brand", vehicle.brand],
    ["Model", vehicle.model],
    ["No Of Wheels", vehicle.noOfWheels],
    ["Time Of Arrival", formatDate(vehicle.timeOfArrival)]
  ];
  return `<br><h1>Details</h1><div><h4>Vehicle</h4><hr><dl class="row">
    ${fields.map(([label, value]) => `<dt class="col-sm-2">${label}</dt><dd class="col-sm-10">${escapeHtml(value)}</dd>`).join("")}
    </dl></div><a class="btn btn-primary" href="?page=edit&id=${vehicle.id}">Edit</a>
    <a class="btn btn-primary" href="./">Overview</a>`;
}

function fullview() {
  const vehicles = loadVehicles().sort((a, b) => a.regNo.localeCompare(b.regNo));
  return `<br><h2>Full view</h2><a href="?page=create" class="btn btn-primary">Park a new vehicle</a>
    ${vehicles.length ? `<div class="table-wrap"><table class="table table-top">
      <thead><tr><th>Vehicle Type</th><th>Reg No</th><th>Color</th><th>Brand</th><th>Model</th><th>No Of Wheels</th><th>Time Of Arrival</th></tr></thead>
      <tbody>${vehicles.map((vehicle) => `<tr>
        <td>${escapeHtml(vehicle.vehicleType)}</td><td>${escapeHtml(vehicle.regNo)}</td>
        <td>${escapeHtml(vehicle.color)}</td><td>${escapeHtml(vehicle.brand)}</td>
        <td>${escapeHtml(vehicle.model)}</td><td>${escapeHtml(vehicle.noOfWheels)}</td>
        <td>${escapeHtml(formatDate(vehicle.timeOfArrival))}</td>
      </tr>`).join("")}</tbody></table></div>` : '<p class="empty-state mt-3">No vehicles are parked yet.</p>'}
    <a href="./" class="btn btn-primary">Overview</a>`;
}

function checkout(vehicle) {
  return `<br><h1>Checkout</h1><br><h3>Are you sure you want to checkout your vehicle?</h3>
    <div><h4>Vehicle</h4><hr><dl class="row">
      ${[
        ["Vehicle Type", vehicle.vehicleType],
        ["Reg No", vehicle.regNo],
        ["Color", vehicle.color],
        ["Brand", vehicle.brand],
        ["Model", vehicle.model],
        ["No Of Wheels", vehicle.noOfWheels]
      ].map(([label, value]) => `<dt class="col-sm-2">${label}</dt><dd class="col-sm-10">${escapeHtml(value)}</dd>`).join("")}
    </dl></div>
    <button class="btn btn-danger" data-checkout="${vehicle.id}">Checkout without receipt</button>
    <a href="?page=receipt&id=${vehicle.id}" class="btn btn-primary">View receipt</a>
    <a href="./" class="btn btn-primary">Overview</a>`;
}

function receipt(vehicle) {
  const exit = new Date();
  const arrival = new Date(vehicle.timeOfArrival);
  const minutes = Math.max(0, Math.round((exit - arrival) / 60000));
  const parkingCost = minutes;
  const total = 160 + parkingCost + 65 + 45 + 120;
  const durationMs = Math.max(0, exit - arrival);
  const days = Math.floor(durationMs / 86400000);
  const hours = Math.floor((durationMs % 86400000) / 3600000);
  const remainingMinutes = Math.floor((durationMs % 3600000) / 60000);

  return `<div class="card border-dark mb-3 receipt">
    <div class="card-header center"><h2 class="card-title card-title-extension">Parkeringshuset</h2>
      <div class="parking-mark" aria-hidden="true">P</div></div>
    <div class="card-body">
      <p class="leftRight"><span>Organisation no:</span><span>625143-9472</span></p>
      <p class="leftRight"><span>Mail:</span><a href="mailto:kundtjanst@parkeringshuset.se">kundtjanst@parkeringshuset.se</a></p>
      <p class="leftRight"><span>Phone no:</span><span>08-555 555 55</span></p>
      <hr class="separator">
      <h6 class="leftRight"><span>${escapeHtml(vehicle.vehicleType)}:</span><span>${escapeHtml(vehicle.regNo)}</span></h6>
      <p class="leftRight"><span>Entry time:</span><span>${escapeHtml(formatDate(vehicle.timeOfArrival))}</span></p>
      <p class="leftRight"><span>Exit time:</span><span>${escapeHtml(formatDate(exit.toISOString()))}</span></p>
      <p class="leftRight"><span>Duration:</span><span>${days} days ${hours} hours ${remainingMinutes} minutes</span></p>
      <p class="leftRight"><span>In minutes:</span><span>${minutes}</span></p>
      <p class="leftRight"><span>Customer ID:</span><span>${escapeHtml(vehicle.vehicleType)} ${arrival.getMilliseconds()} 400-${vehicle.id}</span></p>
      <p class="leftRight"><span>Starting cost:</span><span>SEK 160</span></p>
      <p class="leftRight"><span>Minutes cost:</span><span>SEK ${parkingCost}</span></p>
      <p class="leftRight"><span>Arrival fee:</span><span>SEK 65</span></p>
      <p class="leftRight"><span>Registration fee:</span><span>SEK 45</span></p>
      <p class="leftRight"><span>Receipt fee:</span><span>SEK 120</span></p>
      <hr class="separator"><h6 class="leftRight"><span>Total:</span><span>SEK ${total}</span></h6>
    </div>
  </div>
  <div class="center">
    <button class="btn btn-danger" data-checkout="${vehicle.id}">Checkout</button>
    <button class="btn btn-info" data-print>Print</button>
    <a href="./" class="btn btn-primary">Overview</a>
  </div>`;
}

function showError(message) {
  const error = document.querySelector("#form-error");
  error.textContent = message;
  error.hidden = false;
}

function bindForm(page, id) {
  const form = document.querySelector("#vehicle-form");
  if (!form) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const values = Object.fromEntries(data.entries());
    if (!form.reportValidity()) return;
    if (!vehicleTypes.includes(values.vehicleType)) return showError("Select a vehicle type.");
    if (!/^[A-Za-z]{3}\d{3}$/.test(values.regNo)) return showError("Registration number must use ABC123 format.");
    if (Number(values.noOfWheels) < 0 || Number(values.noOfWheels) > 6 || !Number.isInteger(Number(values.noOfWheels))) {
      return showError("Number of wheels must be a whole number from 0 to 6.");
    }

    const vehicles = loadVehicles();
    if (page === "create" && vehicles.some((vehicle) => vehicle.regNo.toLowerCase() === values.regNo.toLowerCase())) {
      return showError("A vehicle with this registration number is already parked.");
    }
    if (page === "edit") {
      const index = vehicles.findIndex((vehicle) => String(vehicle.id) === String(id));
      if (index < 0) return navigate();
      vehicles[index] = { ...vehicles[index], ...values, noOfWheels: Number(values.noOfWheels) };
      saveVehicles(vehicles);
      return navigate("overview", "", "updated");
    }

    vehicles.push({
      id: Date.now(),
      ...values,
      noOfWheels: Number(values.noOfWheels),
      timeOfArrival: new Date().toISOString()
    });
    saveVehicles(vehicles);
    navigate("overview", "", "parked");
  });
}

function render() {
  try {
    const params = new URLSearchParams(location.search);
    const page = params.get("page") || "overview";
    const id = params.get("id");
    const vehicle = id ? getVehicle(id) : null;

    if (["edit", "details", "checkout", "receipt"].includes(page) && !vehicle) {
      app.innerHTML = `${notice("Vehicle not found.", "warning")}<a href="./" class="btn btn-primary">Overview</a>`;
      return;
    }
    if (page === "create") app.innerHTML = vehicleForm();
    else if (page === "edit") app.innerHTML = vehicleForm(vehicle);
    else if (page === "details") app.innerHTML = details(vehicle);
    else if (page === "fullview") app.innerHTML = fullview();
    else if (page === "checkout") app.innerHTML = checkout(vehicle);
    else if (page === "receipt") app.innerHTML = receipt(vehicle);
    else app.innerHTML = overview();
    bindForm(page, id);
  } catch (error) {
    app.innerHTML = `<div class="alert alert-danger" role="alert">Could not load vehicle data: ${escapeHtml(error.message)}</div>`;
  }
}

document.addEventListener("click", (event) => {
  const close = event.target.closest("[data-dismiss-alert]");
  if (close) close.closest(".alert").remove();

  const checkoutButton = event.target.closest("[data-checkout]");
  if (checkoutButton) {
    const vehicles = loadVehicles().filter((vehicle) => String(vehicle.id) !== checkoutButton.dataset.checkout);
    saveVehicles(vehicles);
    navigate("overview", "", "checkedout");
  }
  if (event.target.closest("[data-print]")) window.print();
});

document.addEventListener("submit", (event) => {
  if (event.target.id !== "search-form") return;
  event.preventDefault();
  const search = new FormData(event.target).get("search").trim();
  const query = new URLSearchParams();
  if (search) query.set("search", search);
  history.pushState({}, "", `${location.pathname}${query.toString() ? `?${query}` : ""}`);
  render();
});

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-page]");
  if (!link) return;
  event.preventDefault();
  navigate(link.dataset.page);
});

window.addEventListener("popstate", render);
render();
