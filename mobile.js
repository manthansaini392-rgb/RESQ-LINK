
const locationBtn = document.getElementById("locationBtn");
const sosBtn = document.getElementById("sosBtn");
const locationStatus = document.getElementById("locationStatus");
const coordinates = document.getElementById("coordinates");
const form = document.getElementById("sosForm");

const SERVICE_UUID =
    "12345678-1234-1234-1234-123456789000";

const CHARACTERISTIC_UUID =
    "12345678-1234-1234-1234-123456789001";

let userLocation = null;
let bleDevice = null;
let bleCharacteristic = null;

// Create Bluetooth button
const connectBtn = document.createElement("button");
connectBtn.type = "button";
connectBtn.className = "location-btn";
connectBtn.textContent = "CONNECT TO ESP32";

const bleStatus = document.createElement("div");
bleStatus.className = "location-status";
bleStatus.textContent = "Bluetooth not connected.";

locationBtn.insertAdjacentElement("afterend", connectBtn);
connectBtn.insertAdjacentElement("afterend", bleStatus);


// CONNECT TO ESP32
connectBtn.addEventListener("click", async function () {
    try {
        if (!navigator.bluetooth) {
            throw new Error("Web Bluetooth is not supported. Use Chrome on Android.");
        }

        connectBtn.disabled = true;
        bleStatus.textContent = "Searching for ESP32...";

        bleDevice = await navigator.bluetooth.requestDevice({
            filters: [{ services: [SERVICE_UUID] }]
        });

        bleDevice.addEventListener(
            "gattserverdisconnected",
            function () {
                bleCharacteristic = null;
                connectBtn.disabled = false;
                connectBtn.textContent = "CONNECT TO ESP32";
                bleStatus.textContent = "ESP32 disconnected.";
            }
        );

        bleStatus.textContent = "Connecting...";

        const server = await bleDevice.gatt.connect();
        const service = await server.getPrimaryService(SERVICE_UUID);

        bleCharacteristic =
            await service.getCharacteristic(CHARACTERISTIC_UUID);

        const test = new TextEncoder().encode("BLE_TEST_FROM_PHONE");

        await bleCharacteristic.writeValueWithResponse(test);

        bleStatus.textContent = "ESP32 connected successfully!";
        connectBtn.textContent = "ESP32 CONNECTED";

    } catch (error) {
        console.error(error);
        bleStatus.textContent = "Bluetooth error: " + error.message;
        connectBtn.disabled = false;
    }
});


// CAPTURE PHONE GPS
locationBtn.addEventListener("click", function () {

    if (!navigator.geolocation) {
        locationStatus.textContent = "GPS is not supported.";
        return;
    }

    locationBtn.disabled = true;
    locationStatus.textContent = "Getting your location...";

    navigator.geolocation.getCurrentPosition(

        function (position) {
            userLocation = {
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
                accuracy: position.coords.accuracy
            };

            coordinates.innerHTML =
                "Latitude: " + userLocation.latitude.toFixed(6) +
                "<br>Longitude: " + userLocation.longitude.toFixed(6) +
                "<br>Accuracy: " +
                Math.round(userLocation.accuracy) + " metres";

            locationStatus.textContent =
                "Location captured successfully.";

            locationBtn.textContent = "LOCATION UPDATED";
            locationBtn.disabled = false;
            sosBtn.disabled = false;
        },

        function (error) {
            locationStatus.textContent =
                "GPS error: " + error.message;
            locationBtn.disabled = false;
        },

        {
            enableHighAccuracy: true,
            timeout: 20000,
            maximumAge: 0
        }
    );
});


// SEND SOS IN SMALL BLE PACKETS
async function sendSOS(data) {

    if (!bleCharacteristic) {
        throw new Error("Connect to ESP32 first.");
    }

    const message = JSON.stringify(data) + "\n";
    const bytes = new TextEncoder().encode(message);

    // 20 bytes per packet for compatibility with default BLE MTU
    const packetSize = 20;

    for (let i = 0; i < bytes.length; i += packetSize) {

        const packet = bytes.slice(i, i + packetSize);

        await bleCharacteristic.writeValueWithResponse(packet);
    }
}


// RAISE SOS
form.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!userLocation) {
        alert("Please capture GPS location first.");
        return;
    }

    if (!bleCharacteristic) {
        alert("Please connect to ESP32 using Bluetooth first.");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to send this emergency SOS?"
    );

    if (!confirmed) return;

    const sosData = {

        sos_id: "SOS-" + Date.now(),

        name: document.getElementById("name").value.trim(),

        phone: document.getElementById("phone").value.trim(),

        latitude: userLocation.latitude,

        longitude: userLocation.longitude,

        accuracy_metres: userLocation.accuracy,

        disaster: document.getElementById("disaster").value,

        people_trapped: Number(
            document.getElementById("people").value
        ),

        medical_assistance:
            document.getElementById("medical").value,

        timestamp: new Date().toISOString(),

        status: "NEW"
    };

    try {

        sosBtn.disabled = true;
        sosBtn.textContent = "SENDING SOS...";

        await sendSOS(sosData);

        const mapURL =
            "https://www.google.com/maps?q=" +
            sosData.latitude + "," + sosData.longitude;

        document.getElementById("result").hidden = false;

        document.getElementById("resultMessage").textContent =
            "SOS transmitted to ESP32. ID: " + sosData.sos_id +
            ". Person: " + sosData.name +
            ". Disaster: " + sosData.disaster +
            ". People trapped: " + sosData.people_trapped;

        document.getElementById("mapLink").href = mapURL;

        document.getElementById("result").scrollIntoView({
            behavior: "smooth"
        });

        sosBtn.textContent = "SOS SENT TO ESP32";

        bleStatus.textContent =
            "SOS data transmitted to ESP32.";

    } catch (error) {

        console.error(error);

        alert("SOS transmission failed: " + error.message);

        sosBtn.disabled = false;
        sosBtn.textContent = "RAISE SOS";
    }
});


// REGISTER SERVICE WORKER
if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("./service-worker.js")
            .catch(error => console.error(error));
    });
}
